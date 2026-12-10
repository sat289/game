window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Storage = (function() {
  // Fresh v2 key so the station starts cleanly from Step 1 (Build Main Gate -> Ticket Taker -> Security -> Waiting Hall -> Buy First Train!)
  const SAVE_KEY = "telugu_states_railway_tycoon_3d_v2";

  function formatCash(num) {
    const n = Math.floor(num || 0);
    if (n >= 10000000) return (n / 10000000).toFixed(2) + "Cr";
    if (n >= 100000) return (n / 100000).toFixed(2) + "L";
    return n.toLocaleString("en-IN");
  }

  function getDefaultState() {
    return {
      version: 2,
      stationName: "Vijayawada - SCR Grand Junction",
      money: 5000,
      gems: 40,
      rating: 9,
      totalEarned: 5000,
      totalPassengersServed: 0,
      reviewsCollected: 0,
      day: 1,
      gameMinutes: 8 * 60, // Starts at 08:00 AM
      speedMultiplier: 1,
      boostEndTime: 0,
      lastGiftClaimTime: 0,
      freeChestsLeft: 1, // 1 Free Starter Indian Train Chest after building Waiting Hall!
      lastSaveTimestamp: Date.now(),

      settings: {
        musicEnabled: true,
        sfxEnabled: true,
        musicVol: 0.55,
        sfxVol: 0.75,
        language: "tenglish",
        dayNightAuto: true,
        forceNight: false
      },

      // Platforms unlocked: Platform 1 track is physically present; Platforms 2-4 locked
      platformsUnlocked: 1,

      // TRUE BUILD-ONE-BY-ONE STATION! Starts empty — you build Main Gate, Ticket Taker, Security, Waiting Hall, Supermarket, Dining, etc. one by one!
      rooms: {
        entrance: {
          id: "entrance", name: "Main Gate & Bus Stop", icon: "🚪",
          desc: "Build the Main Gate & APSRTC Bus Stop so passengers start arriving at your junction!",
          unitName: "Bus Stop & Gate",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 800, powerBase: 4, buildingUntil: 0, buildSec: 4
        },
        ticketing: {
          id: "ticketing", name: "Ticket Taker & Counters", icon: "🎫",
          desc: "Build Ticket Counters & hire Ticket Taker staff (TTE) to sell railway tickets!",
          unitName: "Ticket Counter",
          unlocked: false, level: 0, slots: 0, maxSlots: 8,
          baseCost: 1000, powerBase: 6, buildingUntil: 0, buildSec: 5,
          reqRoom: "entrance", reqLevel: 1
        },
        security: {
          id: "security", name: "Security Check (RPF)", icon: "🛂",
          desc: "Install X-Ray Baggage Scanners & RPF Security Officers for safe platform entry.",
          unitName: "X-Ray Scanner",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 1100, powerBase: 6, buildingUntil: 0, buildSec: 5,
          reqRoom: "ticketing", reqLevel: 1
        },
        waiting: {
          id: "waiting", name: "Waiting Hall & Sofas", icon: "🛋️",
          desc: "Build comfortable Waiting Chairs & LED TVs so passengers relax before boarding!",
          unitName: "Waiting Bench",
          unlocked: false, level: 0, slots: 0, maxSlots: 8,
          baseCost: 1000, powerBase: 6, buildingUntil: 0, buildSec: 5,
          reqRoom: "security", reqLevel: 1
        },
        parking: {
          id: "parking", name: "Parking & Auto Stand", icon: "🅿️",
          desc: "Open Parking Bays for Indian Auto-rickshaws, Taxis & Cars for extra passenger flow & fees.",
          unitName: "Parking Bay",
          unlocked: false, level: 0, slots: 0, maxSlots: 8,
          baseCost: 1200, powerBase: 4, buildingUntil: 0, buildSec: 6,
          reqRoom: "entrance", reqLevel: 1
        },
        supermarket: {
          id: "supermarket", name: "Station Supermarket", icon: "🛒",
          desc: "Sell snacks, water bottles & travel essentials with a Cashier and Snack Racks.",
          unitName: "Snack Rack",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 1400, powerBase: 8, buildingUntil: 0, buildSec: 8,
          reqRoom: "waiting", reqLevel: 1
        },
        dining: {
          id: "dining", name: "Andhra Tiffin & Dining", icon: "🍽️",
          desc: "Serve hot Idli, Dosa & Biryani on an automated food conveyor belt with Chef staff!",
          unitName: "Dining Table",
          unlocked: false, level: 0, slots: 0, maxSlots: 8,
          earningsLv: 1, speedLv: 1,
          baseCost: 3200, powerBase: 8, buildingUntil: 0, buildSec: 12,
          reqRoom: "supermarket", reqLevel: 1
        },
        restroom: {
          id: "restroom", name: "Clean Restrooms", icon: "🚻",
          desc: "Personal hygiene is very important! Clean restrooms boost Station Rating & Subsidy.",
          unitName: "Restroom Stall",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 4800, powerBase: 5, buildingUntil: 0, buildSec: 14,
          reqRoom: "ticketing", reqLevel: 2
        },
        cafe: {
          id: "cafe", name: "Irani Chai & Cafe", icon: "☕",
          desc: "Serve hot Irani Chai & Filter Coffee to waiting travelers for big profits!",
          unitName: "Chai Table",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 8500, powerBase: 6, buildingUntil: 0, buildSec: 16,
          reqRoom: "dining", reqLevel: 2
        },
        lounge: {
          id: "lounge", name: "AC VIP Lounge", icon: "💼",
          desc: "Luxury AC Executive Lounge with plush sofas for Vande Bharat & Rajdhani passengers.",
          unitName: "VIP Sofa",
          unlocked: false, level: 0, slots: 0, maxSlots: 6,
          baseCost: 14500, powerBase: 8, buildingUntil: 0, buildSec: 20,
          reqRoom: "cafe", reqLevel: 1
        },
        power: {
          id: "power", name: "Power Substation", icon: "⚡",
          desc: "Supplies electricity (⚡) to all rooms, X-ray scanners, LED TVs & shops.",
          unitName: "Generator",
          unlocked: true, level: 1, slots: 1, maxSlots: 10,
          baseCost: 1400, powerBase: 0, buildingUntil: 0
        }
      },

      // Telugu States Railway Lines (Vijayawada open first)
      routesUnlocked: ["vijayawada"],

      // STARTS WITH 0 TRAINS! Build station first, then open Train Chest / Buy Your First Indian Train!
      ownedTrains: [],

      // STARTS WITH EMPTY SCHEDULE! Assign your train after buying it!
      schedule: {},

      // Step-by-Step Story Guide Progress
      // 0: Intro -> Build Main Gate
      // 1: Build Ticket Taker
      // 2: Build Security Check
      // 3: Build Waiting Hall
      // 4: Buy / Claim First Indian Train
      // 5: Schedule Train on Platform 1
      // 6: Free Play Tycoon!
      storyStep: 0,
      guideShownStep: -1,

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
      return def;
    }
  }

  function save(state) {
    try {
      state.lastSaveTimestamp = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function computeOfflineEarnings(state) {
    if (state.ownedTrains.length === 0 || Object.keys(state.schedule).length === 0) return 0;
    const now = Date.now();
    const diffSec = Math.floor((now - (state.lastSaveTimestamp || now)) / 1000);
    if (diffSec < 60) return 0;
    const cappedSec = Math.min(diffSec, 4 * 3600);
    const ratePerSec = 0.8 + state.rating * 0.25 + Object.keys(state.schedule).length * 1.4;
    return Math.min(25000, Math.floor(cappedSec * ratePerSec * 0.25));
  }

  function resetAll() {
    localStorage.removeItem(SAVE_KEY);
    return getDefaultState();
  }

  return { SAVE_KEY, formatCash, getDefaultState, load, save, computeOfflineEarnings, resetAll };
})();
