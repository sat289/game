export class MissionManager {
  constructor(missionsData, routesData, dialogues, economy, achievements, audio, ui) {
    this.missions = missionsData.missions;
    this.stops = routesData.stops;
    this.routes = routesData.routes;
    this.dialogues = dialogues;
    this.economy = economy;
    this.achievements = achievements;
    this.audio = audio;
    this.ui = ui;
    this.activeMission = null;
    this.routeQueue = [];
    this.currentStopIdx = 0;
    this.timeLeft = 0;
    this.earnedFares = 0;
    this.completed = false;
  }

  startMode(mode, lang = 'en') {
    this.activeMission = this.missions.find(m => m.mode === mode) || this.missions[0];
    const stopIds = this.routes[this.activeMission.routeId] || ['city_bus_stand', 'airport_terminal'];
    this.routeQueue = stopIds.map(id => this.stops.find(s => s.id === id)).filter(Boolean);
    this.currentStopIdx = 0;
    this.timeLeft = this.activeMission.timeLimitSec || 0;
    this.earnedFares = 0;
    this.completed = false;
    this.audio.playSfx('mission_start', 'ui');
    this.announce('welcome', lang);
    return this.activeMission;
  }

  getCurrentStop() {
    return this.routeQueue[this.currentStopIdx] || null;
  }

  announce(key, lang = 'en') {
    const entry = this.dialogues[key];
    if (!entry) return;
    this.audio.playSfx('announce_chime', 'ui');
    this.ui.showToast('ST ANNOUNCEMENT', entry[lang] || entry.en);
  }

  advanceStop(lang, rules, onComplete) {
    this.currentStopIdx++;
    if (this.currentStopIdx >= this.routeQueue.length) {
      this.completed = true;
      const bonus = this.activeMission.reward || 800;
      this.economy.addCash(bonus);
      this.audio.playSfx('mission_complete', 'ui');
      this.announce('complete', lang);
      this.achievements.unlock('first_trip');
      if (rules.finesCount === 0) this.achievements.unlock('safe_driver');
      if (this.activeMission.mode === 'airport') this.achievements.unlock('airport_vip');
      onComplete({ success: true, reward: bonus + this.earnedFares, fines: rules.finesCount });
    } else {
      const next = this.getCurrentStop();
      this.announce(next.announceKey || 'boarding', lang);
    }
  }
}
