const SAVE_KEY = 'st_indian_bus_save_v1';
const SETTINGS_KEY = 'st_indian_bus_settings_v1';

export class SaveSystem {
  loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      cash: 3000,
      drivingScore: 100,
      selectedBus: 'andhra_express',
      unlockedBuses: ['andhra_express', 'school_bus', 'university_shuttle', 'diamond_tourist'],
      custom: { operator: 'ST EXPRESS', tint: '#ffffff', horn: 'horn_air', finish: 'gloss' },
      achievements: [],
      odometerKm: 0,
      completedMissions: 0,
      cameraIndex: 0,
    };
  }

  saveProgress(data) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (_) {}
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      quality: 'medium',
      lang: 'en',
      volMusic: 0.35,
      volEngine: 0.45,
      volHorn: 0.75,
      volEnv: 0.40,
      volUi: 0.65,
      steerMode: 'wheel',
      transmission: 'auto',
    };
  }

  saveSettings(s) {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (_) {}
  }
}
