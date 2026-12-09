window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Storage = (function() {
  const SAVE_KEY = "telugu_states_railway_tycoon_v1";

  function getDefaultState() {
    return {
      version: 1,
      stationName: "Vijayawada - SCR Grand Junction",
      money: 5500,
      gems: 45,
      rating: 12,
      totalEarned: 5500,
      totalPassengersServed: 0,
      reviewsCollected: 0,
      day: 1,
      gameMinutes: 8 * 60, // Starts at 08:00 AM
      speedMultiplier: 1,
      boostEndTime: 0,
      lastGiftClaimTime: 0,
      lastSaveTimestamp: Date.now(),

      // Settings stored in localStorage
      settings: {
        musicEnabled: true,
        sfxEnabled: true,
        musicVol: 0.55,
        sfxVol: 0.75,
        language: "tenglish", // "tenglish" or "english"
        dayNightAuto: true,
        forceNight: false
      },

      // Platforms unlocked (1..4)
      platformsUnlocked: 1,

      // All Station Rooms & Sites (Separate levels, machines/sofas/tables, construction timers)
      rooms: {
        parking: {
          id: "parking", name: "Parking & Bus Bay", icon: "🅿️",
          unlocked: true, level: 1, slots: 3, maxSlots: 8,
          baseCost: 1200, powerBase: 2, buildingUntil: 0
        },
        entrance: {
          id: "entrance", name: "Entrance Square", icon: "🏛️",
          unlocked: true, level: 1, slots: 2, maxSlots: 6,
          baseCost: 1800, powerBase: 3, buildingUntil: 0
        },
        ticketing: {
          id: "ticketing", name: "Ticketing Hall", icon: "🎫",
          unlocked: true, level: 1, slots: 2, maxSlots: 8,
          baseCost: 2200, powerBase: 4, buildingUntil: 0
        },
        security: {
          id: "security", name: "Security Checkpoint", icon: "🛂",
          unlocked: true, level: 1, slots: 1, maxSlots: 6,
          baseCost: 2600, powerBase: 5, buildingUntil: 0
        },
        waiting: {
          id: "waiting", name: "Waiting Hall & TVs", icon: "🛋️",
          unlocked: true, level: 1, slots: 2, maxSlots: 8,
          baseCost: 1900, powerBase: 4, buildingUntil: 0
        },
        supermarket: {
          id: "supermarket", name: "Station Supermarket", icon: "🛒",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 1400, powerBase: 5, buildingUntil: 0,
          reqRoom: "waiting", reqLevel: 1, buildSec: 12
        },
        dining: {
          id: "dining", name: "Andhra Tiffin & Dining", icon: "🍽️",
          unlocked: false, level: 0, slots: 0, maxSlots: 8,
          earningsLv: 1, speedLv: 1, kioskCount: 1,
          baseCost: 3200, powerBase: 6, buildingUntil: 0,
          reqRoom: "supermarket", reqLevel: 1, buildSec: 18
        },
        restroom: {
          id: "restroom", name: "Clean Restrooms", icon: "🚻",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 4800, powerBase: 4, buildingUntil: 0,
          reqRoom: "ticketing", reqLevel: 2, buildSec: 20
        },
        cafe: {
          id: "cafe", name: "Irani Chai & Cafe", icon: "☕",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 8500, powerBase: 6, buildingUntil: 0,
          reqRoom: "dining", reqLevel: 2, buildSec: 25
        },
        lounge: {
          id: "lounge", name: "AC VIP & Smoking Lounge", icon: "💼",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 14500, powerBase: 8, buildingUntil: 0,
          reqRoom: "cafe", reqLevel: 1, buildSec: 30
        },
        power: {
          id: "power", name: "Power Substation", icon: "⚡",
          unlocked: true, level: 1, slots: 1, maxSlots: 10,
          baseCost: 1600, powerBase: 0, buildingUntil: 0
        }
      },

      // Telugu States Railway Lines
      routesUnlocked: ["vijayawada"],

      // Real Indian Trains Owned
      ownedTrains: [
        { uid: "t1", modelId: "godavari_icf", routeId: "vijayawada", level: 1 },
        { uid: "t2", modelId: "vande_bharat", routeId: "vijayawada", level: 1 }
      ],

      // 24-Hour Schedule: map of "hour_platform" -> train uid
      // e.g. "9_0": "t1" (09:00 on Platform 1)
      schedule: {
        "9_0": "t1",
        "12_0": "t2",
        "15_0": "t1",
        "18_0": "t2",
        "21_0": "t1"
      },

      // Missions & Guide Progress
      guideStep: 0,
      missionsClaimed: [],
      trainsDispatched: 0,
      seasonClaimedFree: [],
      seasonClaimedVip: [],
      seasonVipUnlocked: false
    };
  }

  function deepMerge(target, src) {
    if (!src || typeof src !== "object") return target;
    for (const k of Object.keys(src)) {
      if (src[k] && typeof src[k] === "object" && !Array.isArray(src[k]) && target[k]) {
        deepMerge(target[k], src[k]);
      } else {
        target[k] = src[k];
      }
    }
    return target;
  }

  function load() {
    const def = getDefaultState();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return deepMerge(def, parsed);
    } catch (e) {
      console.warn("Storage load fallback:", e);
      return def;
    }
  }

  function save(state) {
    try {
      state.lastSaveTimestamp = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.warn("Storage save failed:", e);
      return false;
    }
  }

  function computeOfflineEarnings(state) {
    const now = Date.now();
    const diffSec = Math.floor((now - (state.lastSaveTimestamp || now)) / 1000);
    if (diffSec < 45) return 0;
    const cappedSec = Math.min(diffSec, 8 * 3600); // max 8h offline
    const ratePerSec = 1.5 + state.rating * 0.45 + Object.keys(state.schedule).length * 2.2;
    return Math.floor(cappedSec * ratePerSec * 0.35);
  }

  function exportSave(state) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  }

  function resetAll() {
    localStorage.removeItem(SAVE_KEY);
    return getDefaultState();
  }

  return { SAVE_KEY, getDefaultState, load, save, computeOfflineEarnings, exportSave, resetAll };
})();
