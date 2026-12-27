import * as THREE from 'three';
import { createRenderer } from './renderer.js';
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
import { MinimapRenderer } from './minimap.js';
import { WeatherSystem } from './weather.js';
import { DayNightSystem } from './dayNight.js';
import { AudioManager } from './audio.js';
import { VFXSystem } from './vfx.js';
import { AnimationManager } from './animations.js';
import { GarageManager } from './garage.js';
import { EconomyManager } from './economy.js';
import { AchievementsManager } from './achievements.js';
import { SaveSystem } from './saveSystem.js';
import { SettingsManager } from './settings.js';
import { UIManager } from './ui.js';

export class STBusSimulatorGame {
  constructor() {
    this.state = 'intro';
    this.selectedMode = 'career';
    this.saveSystem = new SaveSystem();
    this.settings = new SettingsManager(this.saveSystem);
    this.progress = this.saveSystem.loadProgress();
    this.economy = new EconomyManager(this.progress, this.saveSystem);
    this.ui = new UIManager();
    this.audio = new AudioManager(this.settings);
    this.animations = new AnimationManager();
    this.clock = new THREE.Clock();
  }

  async init() {
    // Show ST GAMES Intro -> Loading -> Main Menu
    setTimeout(() => {
      document.getElementById('intro-screen').classList.add('hidden');
      document.getElementById('loading-screen').classList.remove('hidden');
    }, 1500);

    this.ui.setLoading(18, 'Loading ST Bus Fleet, Routes & Traffic Data...');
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

    this.ui.setLoading(45, 'Initializing 3D WebGL Renderer & Indian World...');
    const q = this.settings.getQualityProfile();
    this.renderer = createRenderer(document.getElementById('webgl-canvas'), q);
    this.world = new WorldScene(q);
    this.dayNight = new DayNightSystem(this.world.scene, this.world.sunLight, this.world.hemiLight, this.world.streetLights);
    this.weather = new WeatherSystem(this.world.scene, this.audio, q);
    this.vfx = new VFXSystem(this.world.scene);
    this.navigation = new NavigationSystem(this.world.scene);
    this.minimap = new MinimapRenderer('minimap-canvas');

    await this.world.populateWorld(this.routesData.stops);
    this.ui.setLoading(78, 'Building 3D Buses, Passengers & AI Traffic...');

    this.cameraSys = new CameraSystem(this.progress, this.saveSystem);
    this.vehicle = new BusVehicle(this.world.scene);
    const busSpec = this.getSelectedBus();
    this.physics = new BusPhysics(busSpec);
    await this.vehicle.loadBus(busSpec, this.progress.custom);

    this.achievements = new AchievementsManager(achRes.achievements, this.progress, this.economy, this.audio, this.ui);
    this.rules = new TrafficRulesSystem(trafficRes, this.economy, this.audio, this.ui);
    this.traffic = new TrafficSystem(this.world.scene, trafficRes, q);
    this.passengers = new PassengerSystem(this.world.scene, paxRes, this.animations, this.audio, this.ui);
    this.missions = new MissionManager(missionsRes, routesRes, dlgRes, this.economy, this.achievements, this.audio, this.ui);
    this.garage = new GarageManager(this.buses, this.progress, this.economy, this.achievements, this.audio, () => this._onGarageChanged());
    this.controller = new BusController(this);

    this._bindMenuUI();
    window.addEventListener('resize', () => {
      this.cameraSys.camera.aspect = window.innerWidth / window.innerHeight;
      this.cameraSys.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.ui.setLoading(100, 'Ready to Drive!');
    setTimeout(() => {
      document.getElementById('loading-screen').classList.add('hidden');
      document.getElementById('menu-screen').classList.remove('hidden');
      this.ui.updateMenuStats(this.progress, this.getSelectedBus().name);
      this.state = 'menu';
    }, 1700);

    this._loop();
  }

  getSelectedBus() {
    return this.buses.find(b => b.id === this.progress.selectedBus) || this.buses[0];
  }

  async _onGarageChanged() {
    const spec = this.getSelectedBus();
    this.physics.setSpec(spec);
    await this.vehicle.loadBus(spec, this.progress.custom);
    this.ui.updateMenuStats(this.progress, spec.name);
    this.saveSystem.saveProgress(this.progress);
  }

  _bindMenuUI() {
    document.querySelectorAll('#mode-grid .mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#mode-grid .mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedMode = btn.dataset.mode;
        this.audio.playSfx('ui_click', 'ui');
      });
    });

    const fsFn = () => {
      const el = document.documentElement;
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      if (screen.orientation?.lock) screen.orientation.lock('landscape').catch(() => {});
    };
    document.getElementById('btn-fullscreen')?.addEventListener('click', fsFn);
    document.getElementById('btn-force-landscape')?.addEventListener('click', fsFn);

    document.getElementById('btn-play-now')?.addEventListener('click', () => this.startSession());
    document.getElementById('btn-open-garage')?.addEventListener('click', () => { this.garage.render(); document.getElementById('garage-modal').classList.remove('hidden'); });
    document.getElementById('btn-close-garage')?.addEventListener('click', () => document.getElementById('garage-modal').classList.add('hidden'));
    document.getElementById('btn-open-settings')?.addEventListener('click', () => document.getElementById('settings-modal').classList.remove('hidden'));
    document.getElementById('btn-pause-settings')?.addEventListener('click', () => document.getElementById('settings-modal').classList.remove('hidden'));
    document.getElementById('btn-close-settings')?.addEventListener('click', () => document.getElementById('settings-modal').classList.add('hidden'));
    document.getElementById('btn-open-achievements')?.addEventListener('click', () => { this.achievements.renderList(document.getElementById('ach-list')); document.getElementById('achievements-modal').classList.remove('hidden'); });
    document.getElementById('btn-close-ach')?.addEventListener('click', () => document.getElementById('achievements-modal').classList.add('hidden'));

    document.getElementById('btn-save-settings')?.addEventListener('click', () => {
      this.settings.update({
        quality: document.getElementById('set-quality').value,
        lang: document.getElementById('set-lang').value,
        volMusic: parseFloat(document.getElementById('vol-music').value),
        volEngine: parseFloat(document.getElementById('vol-engine').value),
        volHorn: parseFloat(document.getElementById('vol-horn').value),
        volEnv: parseFloat(document.getElementById('vol-env').value),
        volUi: parseFloat(document.getElementById('vol-ui').value),
      });
      this.audio.applyVolumes();
      document.getElementById('settings-modal').classList.add('hidden');
    });

    document.getElementById('btn-resume')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart')?.addEventListener('click', () => { document.getElementById('pause-modal').classList.add('hidden'); this.startSession(); });
    document.getElementById('btn-quit-menu')?.addEventListener('click', () => this.returnToMenu());
    document.getElementById('btn-res-replay')?.addEventListener('click', () => { document.getElementById('result-modal').classList.add('hidden'); this.startSession(); });
    document.getElementById('btn-res-menu')?.addEventListener('click', () => { document.getElementById('result-modal').classList.add('hidden'); this.returnToMenu(); });
  }

  async startSession() {
    this.audio.unlock();
    this.audio.playSfx('engine_start', 'engine');
    this.audio.startEngineLoop(true);
    this.audio.setMusic(true);

    const timeVal = document.getElementById('sel-time')?.value || 'day';
    const weatherVal = document.getElementById('sel-weather')?.value || 'clear';
    const trafficVal = document.getElementById('sel-traffic')?.value || 'medium';
    const steerVal = document.getElementById('sel-steer')?.value || 'wheel';

    document.getElementById('wheel-zone').classList.toggle('hidden', steerVal !== 'wheel');
    document.getElementById('arrow-steer-zone').classList.toggle('hidden', steerVal === 'wheel');

    this.dayNight.apply(timeVal);
    this.weather.setWeather(weatherVal, this.world.roadMaterials);
    if (weatherVal === 'rain' || weatherVal === 'heavy_rain' || weatherVal === 'thunderstorm') {
      this.achievements.unlock('rain_master');
    }

    const spec = this.getSelectedBus();
    this.physics.setSpec(spec);
    this.physics.reset(-4.5, -178, 0);
    this.passengers.capacity = spec.capacity;
    this.passengers.onboard = 0;
    this.passengers.satisfaction = 100;
    this.rules.finesCount = 0;

    await this.traffic.spawnTraffic(trafficVal);
    await this.passengers.spawnAtStops(this.routesData.stops);
    this.missions.startMode(this.selectedMode, this.settings.data.lang);

    document.getElementById('menu-screen').classList.add('hidden');
    document.getElementById('game-container').classList.remove('hidden');
    this.state = 'playing';
  }

  returnToMenu() {
    this.state = 'menu';
    this.audio.startEngineLoop(false);
    this.audio.setMusic(false);
    document.getElementById('pause-modal').classList.add('hidden');
    document.getElementById('game-container').classList.add('hidden');
    document.getElementById('menu-screen').classList.remove('hidden');
    this.ui.updateMenuStats(this.progress, this.getSelectedBus().name);
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      document.getElementById('pause-modal').classList.remove('hidden');
    } else if (this.state === 'paused') {
      this.state = 'playing';
      document.getElementById('pause-modal').classList.add('hidden');
    }
  }

  honk(type) {
    this.audio.playSfx(type, 'horn');
    this.traffic.reactToHorn(this.vehicle.group.position);
  }

  toggleDoor() {
    if (this.physics.getSpeedKmh() > 5) {
      this.ui.showFine('Stop the bus before opening doors!');
      return;
    }
    this.vehicle.doorOpen = !this.vehicle.doorOpen;
    this.audio.playSfx(this.vehicle.doorOpen ? 'door_open' : 'door_close', 'ui');
    document.getElementById('btn-door')?.classList.toggle('active', this.vehicle.doorOpen);
  }

  toggleHandbrake() {
    this.physics.handbrake = !this.physics.handbrake;
    this.audio.playSfx('air_brake', 'engine');
    document.getElementById('btn-handbrake')?.classList.toggle('active', this.physics.handbrake);
  }

  setGear(g) {
    this.physics.gear = g;
    this.audio.playSfx('gear_shift', 'engine');
    document.querySelectorAll('#gear-strip .gear-btn').forEach(b => b.classList.toggle('active', b.dataset.gear === g));
  }

  cycleGear() {
    const order = ['D', 'N', 'R', 'P'];
    this.setGear(order[(order.indexOf(this.physics.gear) + 1) % order.length]);
  }

  toggleHeadlights() {
    this.vehicle.headlightsOn = !this.vehicle.headlightsOn;
    this.audio.playSfx('headlight_switch', 'ui');
    document.getElementById('btn-lights')?.classList.toggle('active', this.vehicle.headlightsOn);
  }

  toggleInteriorLight() {
    this.vehicle.interiorLightOn = !this.vehicle.interiorLightOn;
    this.audio.playSfx('headlight_switch', 'ui');
    document.getElementById('btn-interior')?.classList.toggle('active', this.vehicle.interiorLightOn);
  }

  toggleWipers() {
    this.vehicle.wipersOn = !this.vehicle.wipersOn;
    this.audio.playSfx('wiper_sweep', 'ui');
    const ov = document.getElementById('wiper-overlay');
    if (ov) { ov.classList.toggle('hidden', !this.vehicle.wipersOn); ov.classList.toggle('sweeping', this.vehicle.wipersOn); }
    document.getElementById('btn-wiper')?.classList.toggle('active', this.vehicle.wipersOn);
  }

  toggleEngine() {
    this.physics.engineOn = !this.physics.engineOn;
    this.audio.playSfx(this.physics.engineOn ? 'engine_start' : 'engine_shutdown', 'engine');
    this.audio.startEngineLoop(this.physics.engineOn);
    document.getElementById('btn-engine')?.classList.toggle('active', this.physics.engineOn);
  }

  toggleIndicator(side) {
    if (side === 'left') { this.vehicle.indicatorLeft = !this.vehicle.indicatorLeft; this.vehicle.indicatorRight = false; }
    else { this.vehicle.indicatorRight = !this.vehicle.indicatorRight; this.vehicle.indicatorLeft = false; }
    document.getElementById('btn-ind-l')?.classList.toggle('active', this.vehicle.indicatorLeft);
    document.getElementById('btn-ind-r')?.classList.toggle('active', this.vehicle.indicatorRight);
  }

  toggleHazard() {
    this.vehicle.hazard = !this.vehicle.hazard;
    document.getElementById('btn-hazard')?.classList.toggle('active', this.vehicle.hazard);
  }

  switchCamera() {
    const name = this.cameraSys.nextMode();
    this.audio.playSfx('ui_click', 'ui');
    this.ui.showToast('CAMERA VIEW', `Switched to ${name} Camera`);
  }

  refuelAndRepair() {
    const cost = 200;
    if (this.economy.spendCash(cost)) {
      this.physics.fuel = 100;
      this.physics.health = 100;
      this.audio.playSfx('reward_cash', 'ui');
      this.achievements.unlock('fuel_smart');
      this.ui.showToast('ST FUEL & SERVICE STATION', 'Diesel tank 100% full & bus repaired (-₹200)!');
    }
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    const nowSec = performance.now() * 0.001;

    if (this.state === 'playing') {
      const input = this.controller.sample();
      this.physics.step(input, dt);

      this.vehicle.group.position.set(this.physics.x, 0, this.physics.z);
      this.vehicle.group.rotation.y = this.physics.rotY;
      this.vehicle.updateLights(nowSec);
      this.animations.updateBusAnimations(this.vehicle, this.physics, dt);

      this.rules.update(dt, this.physics, this.world.signalLights);
      this.traffic.update(dt, this.physics, this.rules, this.vfx);
      this.weather.update(dt, this.vehicle.group.position);
      this.vfx.update(dt, this.vehicle.group, this.physics.getSpeedKmh(), this.physics.engineOn);
      this.audio.update(this.physics.getSpeedKmh(), this.physics.engineOn, this.physics.speedMs < -0.5, this.vehicle.indicatorLeft || this.vehicle.indicatorRight || this.vehicle.hazard, nowSec);

      // Mission & Stop proximity checks
      const targetStop = this.missions.getCurrentStop();
      const distM = this.navigation.update(this.vehicle.group, targetStop);

      // Fuel station check
      const fuelStop = this.routesData.stops.find(s => s.type === 'fuel');
      const nearFuel = fuelStop && Math.hypot(this.physics.x - fuelStop.x, this.physics.z - fuelStop.z) < 16;
      document.getElementById('btn-refuel')?.classList.toggle('hidden', !nearFuel);

      if (nearFuel && this.physics.getSpeedKmh() < 5) {
        this.ui.setZonePrompt('⛽ At ST Fuel Station — Tap FUEL icon to Refill & Repair (₹200)');
      } else if (targetStop && distM < 15) {
        if (this.physics.getSpeedKmh() > 3) {
          this.ui.setZonePrompt(`🚏 ${targetStop.name} — Slow down and stop!`);
        } else if (!this.vehicle.doorOpen) {
          this.ui.setZonePrompt(`🚪 Tap DOOR (O) to Board/Drop Passengers at ${targetStop.name}`);
        } else {
          this.ui.setZonePrompt(`👥 Boarding passengers at ${targetStop.name}...`);
          const res = this.passengers.update(dt, nowSec, this.vehicle.group.position, targetStop, this.vehicle.doorOpen, this.physics.getSpeedKmh());
          if (res?.action === 'boarded') {
            this.missions.earnedFares += res.fare;
            this.economy.addCash(res.fare);
          } else if (res?.action === 'stop_done') {
            this.missions.advanceStop(this.settings.data.lang, this.rules, outcome => {
              this.state = 'result';
              this.ui.showResult(outcome, this.progress);
            });
          }
        }
      } else {
        this.ui.setZonePrompt('');
      }

      // Time trial countdown & Fuel empty check
      if (this.missions.timeLeft > 0) {
        this.missions.timeLeft -= dt;
        if (this.missions.timeLeft <= 0) {
          this.state = 'result';
          this.ui.showResult({ success: false, reason: 'Time Trial clock expired!', fines: this.rules.finesCount }, this.progress);
        }
      }
      if (this.physics.fuel <= 0 && this.physics.getSpeedKmh() === 0) {
        this.state = 'result';
        this.ui.showResult({ success: false, reason: 'Out of diesel! Visit ST Fuel Station next time.', fines: this.rules.finesCount }, this.progress);
      }

      this.cameraSys.update(this.vehicle.group, dt);
      this.ui.updateHud(this.physics, this.progress, this.passengers, this.missions, distM, this.cameraSys.getModeName());
      this.minimap.render(this.physics, this.routesData.stops, targetStop, this.traffic.agents);
      this.renderer.render(this.world.scene, this.cameraSys.camera);
    }
  }
}
