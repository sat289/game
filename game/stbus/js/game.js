import * as THREE from 'three';
import { createRenderer, applyRendererQuality, getViewportSize } from './renderer.js';
import { WorldScene } from './scene.js';
import { CameraSystem } from './camera.js';
import { BusPhysics } from './physics.js';
import { BusVehicle } from './vehicle.js';
import { BusController } from './busController.js';
import { TrafficSystem } from './traffic.js';
import { TrafficRulesSystem } from './trafficRules.js';
import { PassengerSystem } from './passengers.js';
import { MissionManager } from './missions.js';
import { NavigationSystem } from './navigation.js';
import { WeatherSystem } from './weather.js';
import { DayNightSystem } from './dayNight.js';
import { AudioManager } from './audio.js';
import { VFXSystem } from './vfx.js';
import { AnimationManager } from './animations.js';
import { EconomyManager } from './economy.js';
import { AchievementsManager } from './achievements.js';
import { SaveSystem } from './saveSystem.js';
import { SettingsManager } from './settings.js';
import { UIManager } from './ui.js';

export class STBusSimulatorGame {
  constructor() {
    this.state = 'loading';
    this.busIndex = 0;
    this.saveSystem = new SaveSystem();
    this.settings = new SettingsManager(this.saveSystem);
    this.progress = this.saveSystem.loadProgress();
    this.economy = new EconomyManager(this.progress, this.saveSystem);
    this.ui = new UIManager();
    this.audio = new AudioManager(this.settings);
    this.animations = new AnimationManager();
    this.clock = new THREE.Clock();
  }

  _syncAutoLandscape() {
    const vv = window.visualViewport;
    const w = vv ? vv.width : window.innerWidth;
    const h = vv ? vv.height : window.innerHeight;
    const isPortrait = h > w && Math.min(w, h) <= 950;
    document.body.classList.toggle('force-css-landscape', isPortrait);
  }

  async requestFullscreenLandscape() {
    const hint = document.getElementById('fs-drag-hint');
    if (hint) hint.classList.add('hidden');
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (req && !(document.fullscreenElement || document.webkitFullscreenElement)) {
      try {
        const p = req.call(el, { navigationUI: 'hide' });
        if (p && p.then) await p;
      } catch (_) {}
    }
    if (screen.orientation?.lock) {
      try {
        await screen.orientation.lock('landscape');
      } catch (_) {
        try { await screen.orientation.lock('landscape-primary'); } catch (__) {}
      }
    }
    this._syncAutoLandscape();
    this._handleViewportResize();
    setTimeout(() => { this._syncAutoLandscape(); this._handleViewportResize(); }, 180);
  }

  _handleViewportResize() {
    this._syncAutoLandscape();
    if (!this.renderer || !this.cameraSys) return;
    const { width, height } = getViewportSize();
    this.cameraSys.camera.aspect = width / height;
    this.cameraSys.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  async init() {
    this._syncAutoLandscape();

    // Drag or tap anywhere on screen to automatically enter Fullscreen + Landscape!
    const triggerFs = () => {
      if (!(document.fullscreenElement || document.webkitFullscreenElement)) {
        this.requestFullscreenLandscape();
      }
      document.getElementById('fs-drag-hint')?.classList.add('hidden');
      this.audio.unlock();
      this.audio.startEngine();
    };
    window.addEventListener('pointerdown', triggerFs, { once: true, passive: true });
    window.addEventListener('touchmove', triggerFs, { once: true, passive: true });

    this.ui.setLoading(25, 'Loading ST Bus & Roadside Bus Stands...');
    const [busesRes, missionsRes, routesRes, trafficRes, paxRes, achRes, dlgRes] = await Promise.all([
      fetch('data/buses.json').then(r => r.json()),
      fetch('data/missions.json').then(r => r.json()),
      fetch('data/routes.json').then(r => r.json()),
      fetch('data/traffic.json').then(r => r.json()),
      fetch('data/passengers.json').then(r => r.json()),
      fetch('data/achievements.json').then(r => r.json()),
      fetch('assets/dialogue/announcements.json').then(r => r.json()),
    ]);
    this.buses = busesRes.buses;
    this.routesData = routesRes;
    this.trafficData = trafficRes;

    this.ui.setLoading(55, 'Building Solid City & Intersection Signals...');
    const q = this.settings.getQualityProfile();
    this.renderer = createRenderer(document.getElementById('webgl-canvas'), q);
    this.world = new WorldScene(q);
    this.dayNight = new DayNightSystem(this.world.scene, this.world.sunLight, this.world.hemiLight, this.world.streetLights);
    this.weather = new WeatherSystem(this.world.scene, this.audio, q);
    this.vfx = new VFXSystem(this.world.scene);
    this.navigation = new NavigationSystem(this.world.scene);

    await this.world.populateWorld(this.routesData.stops);
    this.ui.setLoading(82, 'Spawning Bus at Central Bus Stand...');

    this.cameraSys = new CameraSystem(this.progress, this.saveSystem);
    this.vehicle = new BusVehicle(this.world.scene);
    const busSpec = this.buses[0];
    this.physics = new BusPhysics(busSpec);
    this.physics.setColliders(this.world.colliders);
    await this.vehicle.loadBus(busSpec, this.progress.custom);

    this.achievements = new AchievementsManager(achRes.achievements, this.progress, this.economy, this.audio, this.ui);
    this.rules = new TrafficRulesSystem(trafficRes, this.economy, this.audio, this.ui);
    this.traffic = new TrafficSystem(this.world.scene, trafficRes, q);
    this.passengers = new PassengerSystem(this.world.scene, paxRes, this.animations, this.audio, this.ui);
    this.missions = new MissionManager(missionsRes, routesRes, dlgRes, this.economy, this.achievements, this.audio, this.ui);
    this.controller = new BusController(this);

    this._bindPauseUI();
    window.addEventListener('resize', () => this._handleViewportResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this._handleViewportResize(), 150));
    document.addEventListener('fullscreenchange', () => this._handleViewportResize());
    document.addEventListener('webkitfullscreenchange', () => this._handleViewportResize());
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this._handleViewportResize());

    // Automatically start directly at ST City Central Bus Stand (NO Main Menu / NO Garage!)
    await this.startAtBusStand();

    this.ui.setLoading(100, 'Ready!');
    setTimeout(() => {
      document.getElementById('loading-screen')?.classList.add('hidden');
      this._handleViewportResize();
    }, 350);

    this._loop();
  }

  _bindPauseUI() {
    document.getElementById('btn-resume')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart')?.addEventListener('click', () => {
      document.getElementById('pause-modal')?.classList.add('hidden');
      this.startAtBusStand();
    });
    document.getElementById('btn-next-bus')?.addEventListener('click', async () => {
      this.busIndex = (this.busIndex + 1) % this.buses.length;
      const spec = this.buses[this.busIndex];
      this.physics.setSpec(spec);
      await this.vehicle.loadBus(spec, this.progress.custom);
      const lbl = document.getElementById('pause-bus-label');
      if (lbl) lbl.textContent = spec.name;
      this.ui.showToast('BUS SWITCHED', spec.name);
    });
    document.getElementById('btn-cycle-quality')?.addEventListener('click', () => {
      const tiers = ['low', 'medium', 'high', 'ultra'];
      const cur = this.settings.data.graphicsQuality || 'high';
      const next = tiers[(tiers.indexOf(cur) + 1) % tiers.length];
      this.settings.data.graphicsQuality = next;
      this.settings.save();
      const q = this.settings.getQualityProfile();
      applyRendererQuality(this.renderer, q);
      const b = document.getElementById('btn-cycle-quality');
      if (b) b.textContent = `Quality: ${next.toUpperCase()}`;
    });
  }

  async startAtBusStand() {
    this.state = 'playing';
    // Spawn bus cleanly inside ST City Central Bus Stand bay (x = 6.2, z = -165) facing +Z
    this.physics.reset(6.2, -165, 0);
    this.vehicle.doorOpen = false;
    this.vehicle.doorOffset = 0;
    this.vehicle.group.position.set(6.2, 0.03, -165);
    this.vehicle.group.rotation.set(0, 0, 0);
    this.cameraSys.index = 0;
    this.cameraSys.snapToBus(this.vehicle.group);

    this.dayNight.apply('day');
    this.weather.setWeather('clear', this.world.roadMaterials);
    this.missions.startMode('career', 0);
    await this.passengers.spawnAtStops(this.routesData.stops);
    await this.traffic.spawn('medium');

    const lbl = document.getElementById('pause-bus-label');
    if (lbl) lbl.textContent = this.buses[this.busIndex].name;
    this.ui.showToast('BUS STAND', 'Open Door to board waiting passengers, then drive!');
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      document.getElementById('pause-modal')?.classList.remove('hidden');
    } else if (this.state === 'paused') {
      this.state = 'playing';
      document.getElementById('pause-modal')?.classList.add('hidden');
    }
  }

  honk(type) { this.audio.playSfx(type, 'horn'); }

  toggleDoor() {
    if (this.physics.getSpeedKmh() > 6) {
      this.ui.showFine('Stop the bus before opening the door!');
      return;
    }
    this.vehicle.doorOpen = !this.vehicle.doorOpen;
    this.audio.playSfx(this.vehicle.doorOpen ? 'door_open' : 'door_close', 'vehicle');
    document.getElementById('btn-door')?.classList.toggle('active', this.vehicle.doorOpen);
  }

  toggleHeadlights() {
    this.vehicle.headlightMode = (this.vehicle.headlightMode + 1) % 3;
    document.getElementById('btn-lights')?.classList.toggle('active', this.vehicle.headlightMode > 0);
    this.audio.playSfx('ui_click', 'ui');
  }

  toggleIndicator(side) {
    if (side === 'left') { this.vehicle.indicatorLeft = !this.vehicle.indicatorLeft; this.vehicle.indicatorRight = false; }
    else { this.vehicle.indicatorRight = !this.vehicle.indicatorRight; this.vehicle.indicatorLeft = false; }
    document.getElementById('btn-ind-l')?.classList.toggle('active', this.vehicle.indicatorLeft);
    document.getElementById('btn-ind-r')?.classList.toggle('active', this.vehicle.indicatorRight);
    this.audio.playSfx('indicator_tick', 'vehicle');
  }

  switchCamera() {
    const name = this.cameraSys.nextMode();
    this.ui.showToast('CAMERA', name);
    this.audio.playSfx('ui_click', 'ui');
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const rawDt = Math.min(0.05, this.clock.getDelta());
    const nowSec = this.clock.elapsedTime;

    if (this.state === 'playing') {
      const inp = this.controller.sample();
      this.physics.step(inp, rawDt);

      this.vehicle.group.position.set(this.physics.renderX, this.physics.y, this.physics.renderZ);
      this.vehicle.group.rotation.y = this.physics.renderRotY;

      this.animations.updateBusMotion(this.vehicle, this.physics, rawDt);
      this.vehicle.updateLights(nowSec, this.physics);
      this.cameraSys.update(this.vehicle.group, rawDt, this.physics.getSpeedKmh());

      this.audio.updateEngine(this.physics.rpm, this.physics.engineOn);
      this.traffic.update(rawDt, this.rules.signalState, this.vehicle.group.position);
      this.rules.update(rawDt, this.physics, this.world.signalLights);
      this.vfx.update(rawDt, this.vehicle.group.position, this.physics.getSpeedKmh(), this.physics.engineOn);

      // Detect nearest roadside bus stand within 12m
      let nearbyStop = null;
      let nearestDist = Infinity;
      for (const s of this.routesData.stops) {
        const d = Math.hypot(s.x - this.physics.x, s.z - this.physics.z);
        if (d < nearestDist) { nearestDist = d; if (d < 12) nearbyStop = s; }
      }

      const curStop = this.missions.getCurrentStop() || this.routesData.stops[0];
      const activeStop = nearbyStop || curStop;
      const distM = Math.round(Math.hypot(curStop.x - this.physics.x, curStop.z - this.physics.z));
      this.navigation.update(curStop, this.vehicle.group.position, nowSec);

      // Pulse door icon & show prompt when stopped at ANY roadside bus stand with waiting passengers
      const doorBtn = document.getElementById('btn-door');
      const hasWaiting = nearbyStop && this.passengers.hasWaitingAtStop(nearbyStop.id);
      if (doorBtn) doorBtn.classList.toggle('pulse-ready', !!(hasWaiting && !this.vehicle.doorOpen && this.physics.getSpeedKmh() < 6));

      if (nearbyStop && hasWaiting) {
        if (this.physics.getSpeedKmh() >= 6) {
          this.ui.setZonePrompt(`Slow down to stop at ${nearbyStop.name}`);
        } else if (!this.vehicle.doorOpen) {
          this.ui.setZonePrompt(`Tap Door Icon to board passengers at ${nearbyStop.name}`);
        } else {
          this.ui.setZonePrompt(`Passengers boarding at ${nearbyStop.name}...`);
        }
      } else {
        this.ui.setZonePrompt('');
      }

      // Smooth 3D passenger walking & boarding animation!
      const paxEvt = this.passengers.update(rawDt, nowSec, this.vehicle.group, nearbyStop, this.vehicle.doorOpen, this.physics.getSpeedKmh());
      if (paxEvt?.action === 'boarded') {
        this.economy.addCash(paxEvt.fare);
        this.ui.showToast('PASSENGER BOARDED', `+₹${paxEvt.fare} • Onboard: ${this.passengers.onboard}`);
      } else if (paxEvt?.action === 'stop_done' && nearbyStop && curStop && nearbyStop.id === curStop.id) {
        const done = this.missions.advanceStop();
        if (done) {
          this.ui.showToast('ROUTE COMPLETE', 'All bus stands served! Keep driving or Restart.');
        } else {
          this.ui.showToast('ALL BOARDED', 'Close door and drive to the next bus stand!');
        }
      }

      this.ui.updateHud(this.physics, this.progress, this.passengers, this.missions, distM, nowSec);
    }

    this.renderer.render(this.world.scene, this.cameraSys.camera);
  }
}
