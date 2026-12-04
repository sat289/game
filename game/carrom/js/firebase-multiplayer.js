// Firebase Realtime Database Multiplayer Engine for ST Carrom
// Supports Private Friend Rooms, Random Matchmaking Queue, Live Aim Preview,
// Authoritative Shot & Board Sync, Live Emotes, Presence, and Leaderboard

import {
  ref, set, get, update, remove, onValue, onDisconnect, runTransaction, off
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { db, firebaseReady } from "./firebase-config.js";

function randomCode(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "ST";
  for (let i = 2; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export class FirebaseMultiplayer {
  constructor() {
    this.roomId = null;
    this.role = null; // 1 (host) or 2 (guest)
    this.playerId = this._getOrCreatePlayerId();
    this.listeners = [];
    this.lastAimSent = 0;
    this.lastProcessedShotId = null;
    this.lastProcessedEmoteId = null;
    this.lastProcessedSyncSeq = -1;
    this.presenceActive = false;
  }

  _getOrCreatePlayerId() {
    let id = localStorage.getItem("st_carrom_uid");
    if (!id) {
      id = "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
      localStorage.setItem("st_carrom_uid", id);
    }
    return id;
  }

  isAvailable() {
    return firebaseReady && !!db;
  }

  startPresence(onOnlineCountChange) {
    if (!this.isAvailable() || this.presenceActive) return;
    this.presenceActive = true;
    const myPresenceRef = ref(db, `carrom_online/${this.playerId}`);
    set(myPresenceRef, { ts: Date.now() }).catch(() => {});
    onDisconnect(myPresenceRef).remove().catch(() => {});

    const allRef = ref(db, "carrom_online");
    onValue(allRef, snap => {
      const val = snap.val();
      const count = val ? Object.keys(val).length : 1;
      if (onOnlineCountChange) onOnlineCountChange(count);
    });
  }

  cleanupRoomListeners() {
    for (const { r, cb } of this.listeners) {
      try { off(r, "value", cb); } catch (e) {}
    }
    this.listeners = [];
    this.lastProcessedShotId = null;
    this.lastProcessedEmoteId = null;
    this.lastProcessedSyncSeq = -1;
  }

  async leaveRoom() {
    if (this.isAvailable() && this.roomId && this.role) {
      try {
        await update(ref(db, `carrom_rooms/${this.roomId}/players/p${this.role}`), {
          online: false,
          leftAt: Date.now()
        });
      } catch (e) {}
    }
    this.cleanupRoomListeners();
    this.roomId = null;
    this.role = null;
  }

  // ==============================
  // PRIVATE FRIEND ROOMS
  // ==============================
  async createPrivateRoom(playerName, ruleMode = "classic") {
    if (!this.isAvailable()) throw new Error("Firebase is offline. Check internet connection.");
    const roomId = randomCode(6);
    const roomRef = ref(db, `carrom_rooms/${roomId}`);
    const payload = {
      roomId,
      ruleMode,
      status: "waiting",
      createdAt: Date.now(),
      players: {
        p1: { id: this.playerId, name: playerName, online: true }
      }
    };
    await set(roomRef, payload);
    onDisconnect(ref(db, `carrom_rooms/${roomId}/players/p1/online`)).set(false);
    this.roomId = roomId;
    this.role = 1;
    return roomId;
  }

  async joinPrivateRoom(roomCode, playerName) {
    if (!this.isAvailable()) throw new Error("Firebase is offline.");
    const code = roomCode.trim().toUpperCase();
    if (code.length < 4) throw new Error("Enter a valid room code.");
    const roomRef = ref(db, `carrom_rooms/${code}`);

    const result = await runTransaction(roomRef, (current) => {
      if (!current) return current; // Room doesn't exist
      if (current.players && current.players.p2 && current.players.p2.id !== this.playerId) {
        return; // Abort: room full
      }
      current.players = current.players || {};
      current.players.p2 = { id: this.playerId, name: playerName, online: true };
      current.status = "playing";
      current.startedAt = Date.now();
      return current;
    });

    if (!result.committed || !result.snapshot.exists()) {
      throw new Error("Room not found or already full!");
    }

    const data = result.snapshot.val();
    onDisconnect(ref(db, `carrom_rooms/${code}/players/p2/online`)).set(false);
    this.roomId = code;
    this.role = 2;
    return data;
  }

  // ==============================
  // RANDOM ONLINE MATCHMAKING
  // ==============================
  async startRandomMatchmaking(playerName, ruleMode, onMatched) {
    if (!this.isAvailable()) throw new Error("Firebase is offline.");
    const queueRef = ref(db, `carrom_queue/${ruleMode}`);
    const myInviteRef = ref(db, `carrom_invites/${this.playerId}`);
    await remove(myInviteRef).catch(() => {});

    let matchedRoomData = null;

    await runTransaction(queueRef, (waiting) => {
      const now = Date.now();
      // Check if someone else is waiting (fresh within 40 seconds)
      if (waiting && waiting.id !== this.playerId && (now - (waiting.ts || 0) < 40000)) {
        const newRoomId = randomCode(6);
        matchedRoomData = {
          roomId: newRoomId,
          opponent: waiting,
          ruleMode
        };
        return null; // Pop them from queue!
      }
      // Otherwise place ourselves in queue
      return { id: this.playerId, name: playerName, ts: now };
    });

    if (matchedRoomData) {
      // We paired with a waiting player! Create the room & send them the invite
      const { roomId, opponent } = matchedRoomData;
      const roomData = {
        roomId,
        ruleMode,
        status: "playing",
        isRandom: true,
        createdAt: Date.now(),
        players: {
          p1: { id: opponent.id, name: opponent.name, online: true },
          p2: { id: this.playerId, name: playerName, online: true }
        }
      };
      await set(ref(db, `carrom_rooms/${roomId}`), roomData);
      await set(ref(db, `carrom_invites/${opponent.id}`), { roomId, ruleMode, ts: Date.now() });
      onDisconnect(ref(db, `carrom_rooms/${roomId}/players/p2/online`)).set(false);
      this.roomId = roomId;
      this.role = 2;
      onMatched(roomData, 2);
      return () => {};
    }

    // We are now waiting in queue -> set disconnect cleanup & listen for invite
    onDisconnect(queueRef).remove().catch(() => {});

    const inviteCb = async (snap) => {
      const inv = snap.val();
      if (!inv || !inv.roomId) return;
      off(myInviteRef, "value", inviteCb);
      await remove(myInviteRef).catch(() => {});
      const roomSnap = await get(ref(db, `carrom_rooms/${inv.roomId}`));
      if (roomSnap.exists()) {
        this.roomId = inv.roomId;
        this.role = 1;
        onDisconnect(ref(db, `carrom_rooms/${inv.roomId}/players/p1/online`)).set(false);
        onMatched(roomSnap.val(), 1);
      }
    };
    onValue(myInviteRef, inviteCb);

    // Return cancel function
    return async () => {
      off(myInviteRef, "value", inviteCb);
      await runTransaction(queueRef, (w) => (w && w.id === this.playerId ? null : w)).catch(() => {});
    };
  }

  // ==============================
  // LIVE ROOM SUBSCRIPTION & SYNC
  // ==============================
  subscribeRoom(handlers) {
    if (!this.isAvailable() || !this.roomId) return;
    this.cleanupRoomListeners();

    const roomRef = ref(db, `carrom_rooms/${this.roomId}`);
    const cb = (snap) => {
      const data = snap.val();
      if (!data) return;

      if (handlers.onRoomUpdate) handlers.onRoomUpdate(data);

      // Process opponent live aim preview
      if (data.aim && data.aim.player !== this.role && handlers.onRemoteAim) {
        handlers.onRemoteAim(data.aim);
      }

      // Process new shot
      if (data.lastShot && data.lastShot.shotId !== this.lastProcessedShotId) {
        this.lastProcessedShotId = data.lastShot.shotId;
        if (data.lastShot.shooter !== this.role && handlers.onRemoteShot) {
          handlers.onRemoteShot(data.lastShot);
        }
      }

      // Process authoritative board snapshot after turn settles
      if (data.boardSync && data.boardSync.turnSeq > this.lastProcessedSyncSeq) {
        this.lastProcessedSyncSeq = data.boardSync.turnSeq;
        if (data.boardSync.by !== this.role && handlers.onBoardSync) {
          handlers.onBoardSync(data.boardSync);
        }
      }

      // Process remote quick-chat emote / dialogue
      if (data.emote && data.emote.id !== this.lastProcessedEmoteId) {
        this.lastProcessedEmoteId = data.emote.id;
        if (data.emote.player !== this.role && handlers.onRemoteEmote) {
          handlers.onRemoteEmote(data.emote);
        }
      }

      // Process rematch
      if (data.rematch && data.rematch.p1 && data.rematch.p2 && handlers.onRematchReady) {
        handlers.onRematchReady();
      }
    };

    onValue(roomRef, cb);
    this.listeners.push({ r: roomRef, cb });
  }

  sendAimUpdate(x, aimVx, aimVy, isAiming) {
    if (!this.isAvailable() || !this.roomId) return;
    const now = performance.now();
    if (isAiming && now - this.lastAimSent < 65) return;
    this.lastAimSent = now;
    set(ref(db, `carrom_rooms/${this.roomId}/aim`), {
      player: this.role,
      x: Math.round(x),
      aimVx: Math.round(aimVx),
      aimVy: Math.round(aimVy),
      isAiming: !!isAiming,
      ts: Date.now()
    }).catch(() => {});
  }

  sendShot(strikerX, vx, vy) {
    if (!this.isAvailable() || !this.roomId) return;
    const shotId = `${this.role}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    this.lastProcessedShotId = shotId;
    set(ref(db, `carrom_rooms/${this.roomId}/lastShot`), {
      shotId,
      shooter: this.role,
      strikerX,
      vx,
      vy,
      ts: Date.now()
    }).catch(() => {});
  }

  sendBoardSync(pieces, matchState) {
    if (!this.isAvailable() || !this.roomId) return;
    this.lastProcessedSyncSeq = matchState.turnSeq;
    const compactPieces = pieces.map(p => ({
      id: p.id,
      type: p.type,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      pocketed: !!p.pocketed
    }));
    set(ref(db, `carrom_rooms/${this.roomId}/boardSync`), {
      by: this.role,
      turnSeq: matchState.turnSeq,
      turn: matchState.turn,
      scores: matchState.scores,
      queenPending: matchState.queenPending || null,
      queenOwner: matchState.queenOwner || null,
      winner: matchState.winner || null,
      winReason: matchState.winReason || "",
      pieces: compactPieces,
      ts: Date.now()
    }).catch(() => {});
  }

  sendEmote(text) {
    if (!this.isAvailable() || !this.roomId) return;
    const id = `${this.role}_${Date.now()}`;
    this.lastProcessedEmoteId = id;
    set(ref(db, `carrom_rooms/${this.roomId}/emote`), {
      id,
      player: this.role,
      text,
      ts: Date.now()
    }).catch(() => {});
  }

  async requestRematch() {
    if (!this.isAvailable() || !this.roomId || !this.role) return;
    await set(ref(db, `carrom_rooms/${this.roomId}/rematch/p${this.role}`), true);
  }

  async clearRematchFlags() {
    if (!this.isAvailable() || !this.roomId) return;
    this.lastProcessedSyncSeq = -1;
    await remove(ref(db, `carrom_rooms/${this.roomId}/rematch`)).catch(() => {});
    await remove(ref(db, `carrom_rooms/${this.roomId}/boardSync`)).catch(() => {});
    await remove(ref(db, `carrom_rooms/${this.roomId}/lastShot`)).catch(() => {});
  }

  // ==============================
  // GLOBAL LEADERBOARD
  // ==============================
  async updateLeaderboard(profile) {
    if (!this.isAvailable()) return;
    try {
      await set(ref(db, `carrom_leaderboard/${this.playerId}`), {
        name: profile.name,
        wins: profile.wins,
        coins: profile.coins,
        updatedAt: Date.now()
      });
    } catch (e) {}
  }

  async fetchLeaderboard() {
    if (!this.isAvailable()) return [];
    try {
      const snap = await get(ref(db, "carrom_leaderboard"));
      const val = snap.val();
      if (!val) return [];
      return Object.entries(val)
        .map(([id, d]) => ({ id, ...d }))
        .sort((a, b) => (b.wins || 0) - (a.wins || 0) || (b.coins || 0) - (a.coins || 0))
        .slice(0, 15);
    } catch (e) {
      return [];
    }
  }
}
