/**
 * Firebase Realtime Database Online Co-op Module
 * Syncs Players, Friends' Rooms (Beds, 3D Doors, 3D Guns/Buildings), Live Emotes & Dream Hunter!
 */
window.HDFirebase = (function () {
  let db = null, connected = false, roomCode = null, isHost = false, roomRef = null;
  const myUid = "p_" + Math.random().toString(36).slice(2, 9);
  let unsub = [];

  function loadStoredConfig() {
    try { const s = localStorage.getItem("hd_firebase_config"); if (s) return JSON.parse(s); } catch (_) {}
    return HDConfig.FIREBASE_CONFIG;
  }

  function init(customConfig) {
    const cfg = customConfig || loadStoredConfig();
    if (!cfg || !cfg.databaseURL || !window.firebase) { connected = false; return false; }
    try {
      if (!firebase.apps.length) firebase.initializeApp(cfg);
      db = firebase.database();
      connected = true;
      return true;
    } catch (e) { console.warn("Firebase init error:", e); connected = false; return false; }
  }

  function saveConfig(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed.databaseURL) throw new Error("Missing databaseURL field.");
    localStorage.setItem("hd_firebase_config", JSON.stringify(parsed));
    return init(parsed);
  }

  function genCode() {
    const ch = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "ST";
    for (let i = 0; i < 3; i++) s += ch[Math.floor(Math.random() * ch.length)];
    return s;
  }

  async function createRoom(playerName, charIndex) {
    if (!connected) throw new Error("Firebase not connected yet. Open Settings ⚙️ to paste your Firebase config!");
    roomCode = genCode(); isHost = true;
    roomRef = db.ref("haunted_dorm_rooms/" + roomCode);
    await roomRef.set({
      status: "lobby", hostId: myUid, createdAt: Date.now(),
      players: {
        [myUid]: { id: myUid, name: playerName || "Host", charIndex, ready: true, x: 12 * 64, y: 12 * 64, roomId: null, alive: true }
      }
    });
    roomRef.child("players/" + myUid).onDisconnect().remove();
    return roomCode;
  }

  async function joinRoom(code, playerName, charIndex) {
    if (!connected) throw new Error("Firebase not connected yet. Open Settings ⚙️ to paste your Firebase config!");
    roomCode = code.trim().toUpperCase(); isHost = false;
    roomRef = db.ref("haunted_dorm_rooms/" + roomCode);
    const snap = await roomRef.once("value");
    if (!snap.exists()) throw new Error("Room " + roomCode + " not found!");
    const data = snap.val();
    if (data.status !== "lobby") throw new Error("Match already started!");
    if (Object.keys(data.players || {}).length >= 6) throw new Error("Room is full (6/6)!");
    await roomRef.child("players/" + myUid).set({
      id: myUid, name: playerName || "Player", charIndex, ready: false, x: 12 * 64, y: 12 * 64, roomId: null, alive: true
    });
    roomRef.child("players/" + myUid).onDisconnect().remove();
    return roomCode;
  }

  function listenRoom(cb) {
    if (!roomRef) return;
    const h = (snap) => cb(snap.val());
    roomRef.on("value", h);
    unsub.push(() => roomRef.off("value", h));
  }

  function setReady(v) { if (roomRef) roomRef.child(`players/${myUid}/ready`).set(!!v); }
  function startOnlineMatch() { if (roomRef && isHost) roomRef.child("status").set("playing"); }

  function sendEmote(senderName, text) {
    if (!roomRef) return;
    roomRef.child("lastEmote").set({ sender: senderName, text, ts: Date.now() });
  }

  function pushMyState(survivor, room) {
    if (!roomRef) return;
    roomRef.child(`players/${myUid}`).update({
      x: Math.round(survivor.x), y: Math.round(survivor.y),
      roomId: survivor.roomId, sleeping: survivor.sleeping,
      alive: survivor.alive, gold: Math.floor(survivor.gold), power: Math.floor(survivor.power)
    });
    if (room && room.ownerId === myUid) {
      roomRef.child(`rooms/${room.id}`).set({
        ownerId: myUid, bedLv: room.bed.lv, doorLv: room.door.lv,
        doorHp: Math.round(room.door.hp), doorMaxHp: Math.round(room.door.maxHp),
        doorBroken: room.door.broken,
        buildings: room.slots.filter((s) => s.building).map((s) => ({ c: s.c, r: s.r, type: s.building.type, lv: s.building.lv }))
      });
    }
  }

  function pushHunterState(h) {
    if (!roomRef || !isHost) return;
    roomRef.child("hunter").set({
      x: Math.round(h.x), y: Math.round(h.y), lv: h.lv,
      hp: Math.round(h.hp), maxHp: Math.round(h.maxHp),
      spawned: h.spawned, state: h.state, targetRoomId: h.targetRoomId,
      berserkTimer: h.berserkTimer > 0 ? 1 : 0,
      stunTimer: h.stunTimer > 0 ? 1 : 0,
      freezeTimer: h.freezeTimer > 0 ? 1 : 0
    });
  }

  function leaveRoom() {
    unsub.forEach((fn) => fn()); unsub = [];
    if (roomRef) { roomRef.child("players/" + myUid).remove().catch(() => {}); roomRef = null; }
    roomCode = null; isHost = false;
  }

  return {
    init, saveConfig, createRoom, joinRoom, listenRoom,
    setReady, startOnlineMatch, sendEmote, pushMyState, pushHunterState, leaveRoom,
    isConnected: () => connected, isHost: () => isHost,
    getRoomCode: () => roomCode, getUid: () => myUid,
    getStoredConfigString: () => JSON.stringify(loadStoredConfig(), null, 2)
  };
})();
