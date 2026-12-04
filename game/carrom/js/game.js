// Main Game Controller for ST Carrom (stgames.online)
// Integrates Physics, Rules, Bot AI, Firebase Multiplayer, VFX, SFX, Dialogues & Shop

import { sfx } from "./sfx.js";
import { VFXManager } from "./vfx.js";
import { DialogueController, DIALOGUE_PACKS, QUICK_EMOJIS } from "./dialogues.js";
import {
  BOARD_SIZE, BASELINE_X_MIN, BASELINE_X_MAX, MAX_SHOT_SPEED,
  createInitialPieces, createStriker, isStrikerPositionValid,
  findValidStrikerX, stepPhysics
} from "./physics.js";
import { createMatchState, evaluateShot, FREESTYLE_TARGET } from "./rules.js";
import { computeBotShot } from "./bot.js";
import { FirebaseMultiplayer } from "./firebase-multiplayer.js";
import { BoardRenderer } from "./renderer.js";

const TURN_DURATION = 25; // seconds per turn

const SHOP_ITEMS = {
  boards: [
    { id: "classic", name: "Classic Rosewood", price: 0, img: "assets/board_classic.png" },
    { id: "royal", name: "Royal Gold VIP", price: 150, img: "assets/board_royal.png" },
    { id: "neon", name: "Cyber Neon ST", price: 300, img: "assets/board_neon.png" }
  ],
  strikers: [
    { id: "classic", name: "Pearl Classic", price: 0, img: "assets/striker_classic.png" },
    { id: "dragon", name: "Dragon King", price: 120, img: "assets/striker_dragon.png" },
    { id: "cyber", name: "ST Cyber Pro", price: 250, img: "assets/striker_cyber.png" }
  ]
};

class STCarromGame {
  constructor() {
    this.profile = this._loadProfile();
    this.vfx = new VFXManager();
    this.dialogues = new DialogueController();
    this.mp = new FirebaseMultiplayer();
    this.renderer = new BoardRenderer(document.getElementById("carrom-canvas"));
    this.renderer.boardTheme = this.profile.board;
    this.renderer.strikerSkin = this.profile.striker;

    this.mode = null; // "bot" | "local" | "friend" | "random"
    this.ruleMode = "classic"; // "classic" | "freestyle"
    this.botDifficulty = "medium";
    this.localRole = 1; // 1 for bottom, 2 for online Player 2
    this.opponentName = "Opponent";

    this.pieces = createInitialPieces();
    this.striker = createStriker(1);
    this.matchState = createMatchState("classic");

    this.phase = "menu"; // "menu" | "ready" | "simulating" | "bot_thinking" | "gameover"
    this.shotPocketed = [];
    this.aiming = { active: false, vx: 0, vy: 0, dragStart: null };
    this.turnTimer = TURN_DURATION;
    this.lastTickSec = TURN_DURATION;
    this.cancelMatchmaking = null;
    this.matchmakingTimer = null;
    this.botAnim = null;
    this.activeChatLang = "tenglish";

    this._bindUI();
    this._bindCanvasInput();
    this._renderProfileUI();
    this._renderQuickChatPanel();
    this._checkUrlInvite();

    // Start online presence counter
    this.mp.startPresence((count) => {
      const el = document.getElementById("online-count");
      if (el) el.textContent = `${Math.max(1, count)} Online`;
    });

    // Main 60FPS requestAnimationFrame loop
    this.lastFrameTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _loadProfile() {
    const def = {
      name: "ST Player",
      coins: 200,
      wins: 0,
      matches: 0,
      board: "classic",
      striker: "classic",
      ownedBoards: ["classic"],
      ownedStrikers: ["classic"]
    };
    try {
      const saved = JSON.parse(localStorage.getItem("st_carrom_profile") || "null");
      return saved ? { ...def, ...saved } : def;
    } catch (e) {
      return def;
    }
  }

  _saveProfile() {
    localStorage.setItem("st_carrom_profile", JSON.stringify(this.profile));
    this._renderProfileUI();
    this.mp.updateLeaderboard(this.profile);
  }

  _renderProfileUI() {
    document.getElementById("wallet-coins").textContent = this.profile.coins;
    document.getElementById("profile-name-display").textContent = this.profile.name;
    const muteBtn = document.getElementById("btn-sound");
    muteBtn.textContent = sfx.muted ? "🔇" : "🔊";
  }

  _checkUrlInvite() {
    const params = new URLSearchParams(window.location.search);
    const roomCode = params.get("room");
    if (roomCode) {
      document.getElementById("join-code-input").value = roomCode.toUpperCase();
      this._openModal("modal-friends");
    }
  }

  // ==============================
  // UI BINDINGS & MODALS
  // ==============================
  _bindUI() {
    // Sound toggle
    document.getElementById("btn-sound").onclick = () => {
      sfx.toggleMute();
      this._renderProfileUI();
    };

    // Rule Mode segmented toggle
    document.querySelectorAll(".rule-pill").forEach(btn => {
      btn.onclick = () => {
        sfx.play("ui_click");
        document.querySelectorAll(".rule-pill").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.ruleMode = btn.dataset.rule;
      };
    });

    // Lobby Mode Cards
    document.getElementById("card-bot").onclick = () => {
      sfx.play("ui_click");
      this._openModal("modal-bot");
    };
    document.getElementById("card-friends").onclick = () => {
      sfx.play("ui_click");
      this._openModal("modal-friends");
    };
    document.getElementById("card-random").onclick = () => {
      sfx.play("ui_click");
      this._startRandomMatchFlow();
    };
    document.getElementById("card-local").onclick = () => {
      sfx.play("ui_click");
      this.startMatch({ mode: "local", ruleMode: this.ruleMode, opponentName: "Player 2" });
    };

    // Bot Difficulty Start
    document.querySelectorAll(".diff-btn").forEach(btn => {
      btn.onclick = () => {
        sfx.play("ui_click");
        this.botDifficulty = btn.dataset.diff;
        this._closeModals();
        const names = { easy: "Rookie Bot", medium: "Smart Bot", hard: "Pro AI Master" };
        this.startMatch({ mode: "bot", ruleMode: this.ruleMode, opponentName: names[this.botDifficulty] });
      };
    });

    // Friends Room Create & Join
    document.getElementById("btn-create-room").onclick = () => this._createFriendRoom();
    document.getElementById("btn-join-room").onclick = () => this._joinFriendRoom();
    document.getElementById("btn-copy-code").onclick = () => {
      const code = document.getElementById("created-room-code").textContent;
      navigator.clipboard?.writeText(code);
      this.dialogues.showBanner("COPIED!", `Room code ${code} copied`, "cyan", 1200);
    };
    document.getElementById("btn-copy-link").onclick = () => {
      const code = document.getElementById("created-room-code").textContent;
      const url = `${window.location.origin}${window.location.pathname}?room=${code}`;
      navigator.clipboard?.writeText(url);
      this.dialogues.showBanner("INVITE LINK COPIED!", "Send it to your friend!", "cyan", 1300);
    };
    document.getElementById("btn-whatsapp-share").onclick = () => {
      const code = document.getElementById("created-room-code").textContent;
      const url = `${window.location.origin}${window.location.pathname}?room=${code}`;
      const msg = encodeURIComponent(`🎯 Join my ST Carrom Match on stgames.online!\nRoom Code: *${code}*\nPlay now: ${url}`);
      window.open(`https://wa.me/?text=${msg}`, "_blank");
    };
    document.getElementById("btn-cancel-wait").onclick = async () => {
      sfx.play("ui_click");
      await this.mp.leaveRoom();
      this._closeModals();
    };

    // Random Matchmaking cancel & bot fallback
    document.getElementById("btn-cancel-random").onclick = async () => {
      sfx.play("ui_click");
      clearTimeout(this.matchmakingTimer);
      if (this.cancelMatchmaking) await this.cancelMatchmaking();
      this.cancelMatchmaking = null;
      this._closeModals();
    };
    document.getElementById("btn-fallback-bot").onclick = async () => {
      sfx.play("ui_click");
      clearTimeout(this.matchmakingTimer);
      if (this.cancelMatchmaking) await this.cancelMatchmaking();
      this.cancelMatchmaking = null;
      this._closeModals();
      this.botDifficulty = "medium";
      this.startMatch({ mode: "bot", ruleMode: this.ruleMode, opponentName: "Online Bot 🤖" });
    };

    // Top Utility Buttons
    document.getElementById("btn-shop").onclick = () => {
      sfx.play("ui_click");
      this._renderShop();
      this._openModal("modal-shop");
    };
    document.getElementById("btn-leaderboard").onclick = () => {
      sfx.play("ui_click");
      this._openLeaderboard();
    };
    document.getElementById("btn-rules").onclick = () => {
      sfx.play("ui_click");
      this._openModal("modal-rules");
    };
    document.getElementById("btn-edit-profile").onclick = () => {
      sfx.play("ui_click");
      document.getElementById("input-player-name").value = this.profile.name;
      this._openModal("modal-profile");
    };
    document.getElementById("btn-save-profile").onclick = () => {
      const val = document.getElementById("input-player-name").value.trim();
      if (val) {
        this.profile.name = val.slice(0, 16);
        this._saveProfile();
      }
      sfx.play("ui_click");
      this._closeModals();
    };

    // Close modal buttons
    document.querySelectorAll(".modal-close").forEach(btn => {
      btn.onclick = () => {
        sfx.play("ui_click");
        this._closeModals();
      };
    });

    // Striker Position Slider (mobile-friendly!)
    const slider = document.getElementById("striker-slider");
    slider.addEventListener("input", () => {
      if (!this._canLocalShoot()) return;
      const t = parseFloat(slider.value) / 100;
      const mappedT = this.renderer.flipped ? (1 - t) : t;
      this.striker.x = BASELINE_X_MIN + (BASELINE_X_MAX - BASELINE_X_MIN) * mappedT;
      if (this._isOnline()) {
        this.mp.sendAimUpdate(this.striker.x, 0, 0, false);
      }
    });

    // In-Game Chat & Exit Controls
    document.getElementById("btn-chat-toggle").onclick = () => {
      sfx.play("ui_click");
      document.getElementById("chat-drawer").classList.toggle("open");
    };
    document.querySelectorAll(".chat-lang-tab").forEach(tab => {
      tab.onclick = () => {
        sfx.play("ui_click");
        document.querySelectorAll(".chat-lang-tab").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        this.activeChatLang = tab.dataset.lang;
        this._renderQuickChatPanel();
      };
    });
    document.getElementById("btn-exit-match").onclick = async () => {
      sfx.play("ui_click");
      await this.mp.leaveRoom();
      this._showScreen("screen-lobby");
      this.phase = "menu";
    };

    // Gameover modal actions
    document.getElementById("btn-play-again").onclick = () => this._handleRematchClick();
    document.getElementById("btn-gameover-home").onclick = async () => {
      sfx.play("ui_click");
      await this.mp.leaveRoom();
      this._closeModals();
      this._showScreen("screen-lobby");
      this.phase = "menu";
    };

    window.addEventListener("resize", () => this.renderer.resize());
  }

  _renderQuickChatPanel() {
    const emojiRow = document.getElementById("chat-emoji-row");
    emojiRow.innerHTML = "";
    QUICK_EMOJIS.forEach(em => {
      const b = document.createElement("button");
      b.className = "emoji-btn";
      b.textContent = em;
      b.onclick = () => this._sendDialogue(em);
      emojiRow.appendChild(b);
    });

    const list = document.getElementById("chat-dialogue-list");
    list.innerHTML = "";
    DIALOGUE_PACKS[this.activeChatLang].forEach(line => {
      const b = document.createElement("button");
      b.className = "dialogue-btn";
      b.textContent = line;
      b.onclick = () => this._sendDialogue(line);
      list.appendChild(b);
    });
  }

  _sendDialogue(text) {
    document.getElementById("chat-drawer").classList.remove("open");
    this.dialogues.showBubble("bottom", text);
    if (this._isOnline()) {
      this.mp.sendEmote(text);
    } else if (this.mode === "bot" && Math.random() < 0.65) {
      setTimeout(() => this.dialogues.botSay("playerScore", 1), 900);
    }
  }

  _openModal(id) {
    this._closeModals();
    document.getElementById("modal-backdrop").classList.add("open");
    document.getElementById(id).classList.add("open");
  }

  _closeModals() {
    document.getElementById("modal-backdrop").classList.remove("open");
    document.querySelectorAll(".modal").forEach(m => m.classList.remove("open"));
  }

  _showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");
    if (id === "screen-game") {
      setTimeout(() => this.renderer.resize(), 40);
    }
  }

  // ==============================
  // SHOP & LEADERBOARD
  // ==============================
  _renderShop() {
    const renderGrid = (containerId, items, ownedList, activeId, type) => {
      const grid = document.getElementById(containerId);
      grid.innerHTML = "";
      items.forEach(item => {
        const owned = ownedList.includes(item.id);
        const equipped = activeId === item.id;
        const card = document.createElement("div");
        card.className = `shop-card ${equipped ? "equipped" : ""}`;
        card.innerHTML = `
          <img src="${item.img}" alt="${item.name}">
          <div class="shop-name">${item.name}</div>
          <button class="shop-action-btn ${equipped ? "btn-equipped" : owned ? "btn-equip" : "btn-buy"}">
            ${equipped ? "✓ Equipped" : owned ? "Equip" : `🪙 ${item.price}`}
          </button>
        `;
        card.querySelector("button").onclick = () => {
          sfx.play("ui_click");
          if (owned) {
            if (type === "board") {
              this.profile.board = item.id;
              this.renderer.boardTheme = item.id;
            } else {
              this.profile.striker = item.id;
              this.renderer.strikerSkin = item.id;
            }
            this._saveProfile();
            this._renderShop();
          } else if (this.profile.coins >= item.price) {
            this.profile.coins -= item.price;
            ownedList.push(item.id);
            if (type === "board") {
              this.profile.board = item.id;
              this.renderer.boardTheme = item.id;
            } else {
              this.profile.striker = item.id;
              this.renderer.strikerSkin = item.id;
            }
            sfx.play("queen_pocket", 0.8);
            this._saveProfile();
            this._renderShop();
          } else {
            sfx.play("foul_buzz", 0.5);
            this.dialogues.showBanner("NEED MORE COINS", "Win matches to earn ST Coins!", "red", 1400);
          }
        };
        grid.appendChild(card);
      });
    };

    renderGrid("shop-boards-grid", SHOP_ITEMS.boards, this.profile.ownedBoards, this.profile.board, "board");
    renderGrid("shop-strikers-grid", SHOP_ITEMS.strikers, this.profile.ownedStrikers, this.profile.striker, "striker");
  }

  async _openLeaderboard() {
    this._openModal("modal-leaderboard");
    const list = document.getElementById("leaderboard-list");
    list.innerHTML = `<div class="lb-loading">Loading Global Top Players...</div>`;
    const rows = await this.mp.fetchLeaderboard();
    if (!rows.length) {
      list.innerHTML = `<div class="lb-loading">No online records yet — win a match to claim #1! 🏆</div>`;
      return;
    }
    list.innerHTML = rows.map((r, i) => `
      <div class="lb-row ${r.id === this.mp.playerId ? "lb-me" : ""}">
        <span class="lb-rank">${i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}</span>
        <span class="lb-name">${this._escape(r.name || "Player")}</span>
        <span class="lb-stats">${r.wins || 0}W • 🪙${r.coins || 0}</span>
      </div>
    `).join("");
  }

  _escape(str) {
    return str.replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  // ==============================
  // MULTIPLAYER ROOM FLOWS
  // ==============================
  async _createFriendRoom() {
    sfx.play("ui_click");
    const errEl = document.getElementById("friend-error");
    errEl.textContent = "";
    try {
      const code = await this.mp.createPrivateRoom(this.profile.name, this.ruleMode);
      document.getElementById("created-room-code").textContent = code;
      this._openModal("modal-waiting-friend");
      this.mp.subscribeRoom({
        onRoomUpdate: (data) => {
          if (data.status === "playing" && data.players && data.players.p2 && this.phase === "menu") {
            this._closeModals();
            this.startMatch({
              mode: "friend",
              ruleMode: data.ruleMode || this.ruleMode,
              role: 1,
              opponentName: data.players.p2.name || "Friend"
            });
            this._attachInMatchListeners();
          }
        }
      });
    } catch (e) {
      errEl.textContent = e.message;
    }
  }

  async _joinFriendRoom() {
    sfx.play("ui_click");
    const errEl = document.getElementById("friend-error");
    errEl.textContent = "";
    const code = document.getElementById("join-code-input").value.trim();
    try {
      const roomData = await this.mp.joinPrivateRoom(code, this.profile.name);
      this._closeModals();
      this.startMatch({
        mode: "friend",
        ruleMode: roomData.ruleMode || "classic",
        role: 2,
        opponentName: (roomData.players && roomData.players.p1 && roomData.players.p1.name) || "Host"
      });
      this._attachInMatchListeners();
    } catch (e) {
      errEl.textContent = e.message;
    }
  }

  async _startRandomMatchFlow() {
    this._openModal("modal-random-search");
    document.getElementById("random-status-text").textContent = `Searching ${this.ruleMode === "classic" ? "Disc Pool" : "Freestyle"} opponent...`;
    document.getElementById("btn-fallback-bot").style.display = "none";

    try {
      this.cancelMatchmaking = await this.mp.startRandomMatchmaking(
        this.profile.name,
        this.ruleMode,
        (roomData, role) => {
          clearTimeout(this.matchmakingTimer);
          this.cancelMatchmaking = null;
          this._closeModals();
          const opp = role === 1 ? roomData.players.p2 : roomData.players.p1;
          this.startMatch({
            mode: "random",
            ruleMode: roomData.ruleMode || this.ruleMode,
            role,
            opponentName: (opp && opp.name) || "Online Player"
          });
          this._attachInMatchListeners();
        }
      );

      // Show "Play vs Smart Bot" option after 10 seconds if traffic is quiet
      this.matchmakingTimer = setTimeout(() => {
        document.getElementById("random-status-text").textContent = "Still searching online... or jump in vs Smart Bot!";
        document.getElementById("btn-fallback-bot").style.display = "inline-flex";
      }, 10000);
    } catch (e) {
      document.getElementById("random-status-text").textContent = "Offline mode — play vs Smart Bot!";
      document.getElementById("btn-fallback-bot").style.display = "inline-flex";
    }
  }

  _attachInMatchListeners() {
    this.mp.subscribeRoom({
      onRoomUpdate: (data) => {
        const oppKey = this.localRole === 1 ? "p2" : "p1";
        if (data.players && data.players[oppKey] && data.players[oppKey].online === false && this.phase !== "gameover") {
          this.matchState.winner = this.localRole;
          this.matchState.winReason = `${this.opponentName} disconnected!`;
          this._triggerGameOver();
        }
      },
      onRemoteAim: (aim) => {
        if (this.phase !== "ready") return;
        this.striker.x = aim.x;
        this.aiming.active = aim.isAiming;
        this.aiming.vx = aim.aimVx;
        this.aiming.vy = aim.aimVy;
      },
      onRemoteShot: (shot) => {
        if (this.phase !== "ready") return;
        this.striker.x = shot.strikerX;
        this._executeShot(shot.vx, shot.vy, false);
      },
      onBoardSync: (sync) => {
        // Apply authoritative positions from the shooter once settled
        this._applyBoardSync(sync);
      },
      onRemoteEmote: (emote) => {
        this.dialogues.showBubble("top", emote.text);
      },
      onRematchReady: () => {
        if (this.phase === "gameover") {
          if (this.localRole === 1) this.mp.clearRematchFlags();
          this._closeModals();
          this.startMatch({
            mode: this.mode,
            ruleMode: this.ruleMode,
            role: this.localRole,
            opponentName: this.opponentName
          });
          this._attachInMatchListeners();
        }
      }
    });
  }

  _applyBoardSync(sync) {
    if (!sync.pieces) return;
    for (const sp of sync.pieces) {
      const localP = this.pieces.find(p => p.id === sp.id);
      if (localP) {
        localP.x = sp.x;
        localP.y = sp.y;
        localP.vx = 0;
        localP.vy = 0;
        localP.pocketed = sp.pocketed;
      }
    }
    this.matchState.turn = sync.turn;
    this.matchState.scores = sync.scores;
    this.matchState.queenPending = sync.queenPending;
    this.matchState.queenOwner = sync.queenOwner;
    this.matchState.turnSeq = sync.turnSeq;
    this.matchState.winner = sync.winner;
    this.matchState.winReason = sync.winReason;

    if (this.matchState.winner) {
      this._triggerGameOver();
    } else {
      this._prepareNextTurn();
    }
  }

  // ==============================
  // MATCH LIFECYCLE
  // ==============================
  _isOnline() {
    return this.mode === "friend" || this.mode === "random";
  }

  _canLocalShoot() {
    if (this.phase !== "ready") return false;
    if (this.mode === "local") return true;
    if (this.mode === "bot") return this.matchState.turn === 1;
    return this.matchState.turn === this.localRole;
  }

  startMatch({ mode, ruleMode, role = 1, opponentName = "Bot" }) {
    this.mode = mode;
    this.ruleMode = ruleMode;
    this.localRole = role;
    this.opponentName = opponentName;

    // Flip board 180° for online Player 2 so they also shoot from the bottom!
    this.renderer.flipped = this._isOnline() && this.localRole === 2;

    this.pieces = createInitialPieces();
    this.matchState = createMatchState(ruleMode);
    this.vfx.clear();
    this.aiming = { active: false, vx: 0, vy: 0, dragStart: null };
    this.botAnim = null;

    this._showScreen("screen-game");
    this._setupHUDMeta();
    this._prepareNextTurn();

    sfx.play("turn_chime", 0.75);
    this.dialogues.showBanner(
      "BREAK SHOT!",
      ruleMode === "classic" ? "Disc Pool • Clear Your Coins!" : `Freestyle • First to ${FREESTYLE_TARGET} Pts!`,
      "gold",
      2000
    );

    if (this.mode === "bot") {
      setTimeout(() => this.dialogues.botSay("matchStart", 0.9), 700);
    }
  }

  _setupHUDMeta() {
    const bottomRole = this.localRole;
    const topRole = bottomRole === 1 ? 2 : 1;

    document.getElementById("name-bottom").textContent = this.mode === "local" ? "Player 1" : this.profile.name;
    document.getElementById("name-top").textContent = this.opponentName;

    const avTop = document.getElementById("avatar-top");
    if (this.mode === "bot") {
      avTop.src = this.botDifficulty === "hard" ? "assets/avatar_bot_pro.png" : "assets/avatar_bot_easy.png";
    } else {
      avTop.src = "assets/avatar_friend.png";
    }

    const badgeBottom = document.getElementById("color-badge-bottom");
    const badgeTop = document.getElementById("color-badge-top");
    if (this.ruleMode === "classic") {
      badgeBottom.textContent = bottomRole === 1 ? "⚪ WHITE" : "⚫ BLACK";
      badgeTop.textContent = topRole === 1 ? "⚪ WHITE" : "⚫ BLACK";
    } else {
      badgeBottom.textContent = `🎯 / ${FREESTYLE_TARGET}`;
      badgeTop.textContent = `🎯 / ${FREESTYLE_TARGET}`;
    }

    const roomPill = document.getElementById("hud-room-pill");
    if (this._isOnline() && this.mp.roomId) {
      roomPill.textContent = `ROOM: ${this.mp.roomId}`;
      roomPill.style.display = "inline-block";
    } else {
      roomPill.style.display = "none";
    }
  }

  _prepareNextTurn() {
    this.phase = "ready";
    this.shotPocketed = [];
    this.aiming = { active: false, vx: 0, vy: 0, dragStart: null };
    this.turnTimer = TURN_DURATION;
    this.lastTickSec = TURN_DURATION;

    const currentPlayer = this.matchState.turn;
    const validX = findValidStrikerX(currentPlayer, 512, this.pieces);
    this.striker = createStriker(currentPlayer, validX);

    // Sync slider UI
    const slider = document.getElementById("striker-slider");
    const norm = (validX - BASELINE_X_MIN) / (BASELINE_X_MAX - BASELINE_X_MIN);
    slider.value = Math.round((this.renderer.flipped ? (1 - norm) : norm) * 100);
    slider.disabled = !this._canLocalShoot();

    this._updateHUD();

    // If Bot's turn, start animated Bot thinking & shot
    if (this.mode === "bot" && currentPlayer === 2) {
      this.phase = "bot_thinking";
      const plan = computeBotShot(this.pieces, this.matchState, this.botDifficulty);
      this.botAnim = {
        elapsed: 0,
        startX: this.striker.x,
        plan
      };
    }
  }

  _updateHUD() {
    const bRole = this.localRole;
    const tRole = bRole === 1 ? 2 : 1;

    if (this.ruleMode === "classic") {
      document.getElementById("score-bottom").textContent = `${this.matchState.scores[bRole]} / 9`;
      document.getElementById("score-top").textContent = `${this.matchState.scores[tRole]} / 9`;
    } else {
      document.getElementById("score-bottom").textContent = `${this.matchState.scores[bRole]} pts`;
      document.getElementById("score-top").textContent = `${this.matchState.scores[tRole]} pts`;
    }

    // Active turn glow
    const isBottomTurn = this.matchState.turn === bRole;
    document.getElementById("card-player-bottom").classList.toggle("active-turn", isBottomTurn);
    document.getElementById("card-player-top").classList.toggle("active-turn", !isBottomTurn);

    // Queen status badges
    const qBottom = document.getElementById("queen-bottom");
    const qTop = document.getElementById("queen-top");
    qBottom.style.display = (this.matchState.queenPending === bRole || this.matchState.queenOwner === bRole) ? "inline-flex" : "none";
    qBottom.textContent = this.matchState.queenPending === bRole ? "👑 Cover Queen!" : "👑 Queen";
    qTop.style.display = (this.matchState.queenPending === tRole || this.matchState.queenOwner === tRole) ? "inline-flex" : "none";
    qTop.textContent = this.matchState.queenPending === tRole ? "👑 Covering..." : "👑 Queen";
  }

  // ==============================
  // CANVAS POINTER / TOUCH INPUT
  // ==============================
  _bindCanvasInput() {
    const canvas = document.getElementById("carrom-canvas");

    const onDown = (e) => {
      sfx.init();
      if (!this._canLocalShoot()) return;
      const pt = this.renderer.screenToBoard(e.clientX, e.clientY);
      const dist = Math.hypot(pt.x - this.striker.x, pt.y - this.striker.y);

      if (dist <= this.striker.r * 2.6) {
        canvas.setPointerCapture?.(e.pointerId);
        this.aiming.active = true;
        this.aiming.vx = 0;
        this.aiming.vy = 0;
      } else if (Math.abs(pt.y - this.striker.y) < 62) {
        // Direct tap/drag along baseline repositions striker smoothly
        this.striker.x = Math.max(BASELINE_X_MIN, Math.min(BASELINE_X_MAX, pt.x));
        const norm = (this.striker.x - BASELINE_X_MIN) / (BASELINE_X_MAX - BASELINE_X_MIN);
        document.getElementById("striker-slider").value = Math.round((this.renderer.flipped ? (1 - norm) : norm) * 100);
        if (this._isOnline()) this.mp.sendAimUpdate(this.striker.x, 0, 0, false);
      }
    };

    const onMove = (e) => {
      if (!this.aiming.active || !this._canLocalShoot()) return;
      const pt = this.renderer.screenToBoard(e.clientX, e.clientY);
      // Pull-back sling vector (drag opposite to desired shot direction)
      const dx = this.striker.x - pt.x;
      const dy = this.striker.y - pt.y;
      const pull = Math.hypot(dx, dy);
      const maxPull = 195;
      const powerRatio = Math.min(1, Math.max(0, (pull - 12) / (maxPull - 12)));
      const spd = powerRatio * MAX_SHOT_SPEED;

      if (pull > 12) {
        this.aiming.vx = (dx / pull) * spd;
        this.aiming.vy = (dy / pull) * spd;
      } else {
        this.aiming.vx = 0;
        this.aiming.vy = 0;
      }

      if (this._isOnline()) {
        this.mp.sendAimUpdate(this.striker.x, this.aiming.vx, this.aiming.vy, true);
      }
    };

    const onUp = () => {
      if (!this.aiming.active) return;
      const vx = this.aiming.vx;
      const vy = this.aiming.vy;
      this.aiming.active = false;
      this.aiming.vx = 0;
      this.aiming.vy = 0;

      const spd = Math.hypot(vx, vy);
      const valid = isStrikerPositionValid(this.striker.x, this.striker.y, this.pieces);

      if (spd >= 95 && valid) {
        if (this._isOnline()) {
          this.mp.sendShot(this.striker.x, vx, vy);
        }
        this._executeShot(vx, vy, true);
      } else if (spd >= 95 && !valid) {
        sfx.play("foul_buzz", 0.5);
        this.vfx.addShake(6);
        this.dialogues.showBanner("MOVE STRIKER!", "Cannot overlap another coin", "red", 1100);
      } else if (this._isOnline()) {
        this.mp.sendAimUpdate(this.striker.x, 0, 0, false);
      }
    };

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  _executeShot(vx, vy, isLocalInitiated) {
    this.phase = "simulating";
    this.shotPocketed = [];
    this.aiming.active = false;
    this.striker.vx = vx;
    this.striker.vy = vy;
    this.lastShooterWasLocal = isLocalInitiated;
    document.getElementById("striker-slider").disabled = true;

    const power = Math.hypot(vx, vy) / MAX_SHOT_SPEED;
    sfx.play("wood_clack", 0.45 + power * 0.55, 0.95 + Math.random() * 0.1);
  }

  // ==============================
  // MAIN GAME LOOP
  // ==============================
  _loop(now) {
    const dt = Math.min(0.033, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    const timeSec = now / 1000;

    // 1. Update Turn Timer (in ready phase)
    if (this.phase === "ready" && this.mode !== "local") {
      this.turnTimer -= dt;
      const secLeft = Math.ceil(this.turnTimer);
      if (secLeft <= 5 && secLeft > 0 && secLeft !== this.lastTickSec) {
        this.lastTickSec = secLeft;
        sfx.play("tick", 0.45);
      }
      this._updateTimerRing();
      if (this.turnTimer <= 0) {
        this._handleTurnTimeout();
      }
    }

    // 2. Update Animated Bot Shot
    if (this.phase === "bot_thinking" && this.botAnim) {
      this.botAnim.elapsed += dt;
      const e = this.botAnim.elapsed;
      const { startX, plan } = this.botAnim;
      if (e < 0.65) {
        // Smoothly slide striker into position
        const t = e / 0.65;
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        this.striker.x = startX + (plan.strikerX - startX) * ease;
      } else if (e < 1.35) {
        // Show aiming pull-back smoothly
        this.striker.x = plan.strikerX;
        const p = Math.min(1, (e - 0.65) / 0.55);
        this.aiming.active = true;
        this.aiming.vx = plan.vx * p;
        this.aiming.vy = plan.vy * p;
      } else {
        this.botAnim = null;
        this._executeShot(plan.vx, plan.vy, false);
      }
    }

    // 3. Step Physics Simulation
    if (this.phase === "simulating") {
      const stillMoving = stepPhysics(this.pieces, this.striker, dt, {
        onPieceHit: (a, b, spd, hx, hy) => {
          const isStriker = a.type === "striker" || b.type === "striker";
          sfx.playCollision(spd, isStriker ? "striker" : "coin");
          this.vfx.spawnImpact(hx, hy, Math.min(1, spd / 1100));
        },
        onWallHit: (b, spd) => {
          sfx.playCollision(spd, "wall");
          if (spd > 280) this.vfx.spawnImpact(b.x, b.y, Math.min(0.6, spd / 1300), "#e8d2a6");
        },
        onPocket: (body, pk) => {
          this.shotPocketed.push(body);
          let label = "";
          let col = "#ffd85e";
          if (body.type === "queen") {
            sfx.play("queen_pocket", 0.9);
            label = "QUEEN! 👑";
            col = "#ff4d7d";
          } else if (body.type === "striker") {
            sfx.play("foul_buzz", 0.85);
            label = "FOUL!";
            col = "#ff4d4d";
            this.vfx.addShake(11);
          } else {
            sfx.play("pocket_drop", 0.88);
            if (this.ruleMode === "freestyle") {
              label = body.type === "white" ? "+20" : "+10";
            } else {
              label = body.type === "white" ? "WHITE!" : "BLACK!";
            }
            col = body.type === "white" ? "#fff6d6" : "#6ce5ff";
          }
          this.vfx.spawnPocketEffect(body, pk.x, pk.y, label, col);
        }
      });

      if (!stillMoving) {
        this._onShotSettled();
      }
    }

    // 4. Update VFX & Render Canvas
    this.vfx.update(dt);
    const strikerValid = isStrikerPositionValid(this.striker.x, this.striker.y, this.pieces);
    this.renderer.render({
      pieces: this.pieces,
      striker: this.striker,
      aiming: this.aiming,
      strikerValid,
      canShootNow: this._canLocalShoot(),
      vfx: this.vfx,
      time: timeSec
    });

    requestAnimationFrame((t) => this._loop(t));
  }

  _updateTimerRing() {
    const ratio = Math.max(0, Math.min(1, this.turnTimer / TURN_DURATION));
    const circ = 163.36; // 2 * pi * 26
    const offset = circ * (1 - ratio);
    const bRole = this.localRole;
    const isBottom = this.matchState.turn === bRole;

    const ringBottom = document.getElementById("timer-ring-bottom");
    const ringTop = document.getElementById("timer-ring-top");
    ringBottom.style.strokeDashoffset = isBottom ? offset : circ;
    ringTop.style.strokeDashoffset = !isBottom ? offset : circ;

    const urgent = this.turnTimer <= 6;
    ringBottom.style.stroke = urgent && isBottom ? "#ff3b5c" : "#00f0ff";
    ringTop.style.stroke = urgent && !isBottom ? "#ff3b5c" : "#ffd85e";
  }

  _handleTurnTimeout() {
    this.aiming.active = false;
    sfx.play("foul_buzz", 0.55);
    this.dialogues.showBanner("TIME UP!", "Turn passes to opponent", "red", 1300);

    // Only the active player (or host in bot mode) advances state
    if (!this._isOnline() || this.matchState.turn === this.localRole) {
      this.matchState.comboCount = 0;
      this.matchState.turn = this.matchState.turn === 1 ? 2 : 1;
      this.matchState.turnSeq += 1;
      if (this._isOnline()) {
        this.mp.sendBoardSync(this.pieces, this.matchState);
      }
      this._prepareNextTurn();
    }
  }

  _onShotSettled() {
    const shooter = this.matchState.turn;
    const { keepTurn, strikerFoul, events } = evaluateShot(this.matchState, this.pieces, this.shotPocketed);

    // Show announcer banners & contextual bot quips
    const mainEvt = events[0];
    if (mainEvt) {
      if (mainEvt.type === "foul") {
        this.dialogues.showBanner("STRIKER FOUL!", events[1]?.text || "Turn lost", "red", 1600);
        if (this.mode === "bot" && shooter === 1) this.dialogues.botSay("playerFoul", 0.9);
      } else if (mainEvt.type === "queen_covered") {
        sfx.play("queen_pocket", 0.95);
        this.dialogues.showBanner("QUEEN COVERED! 👑", this.ruleMode === "freestyle" ? "+50 Bonus Points!" : "Crown Secured!", "gold", 1800);
        if (this.mode === "bot" && shooter === 1) this.dialogues.botSay("playerCover", 0.95);
      } else if (mainEvt.type === "queen_pending") {
        this.dialogues.showBanner("QUEEN POCKETED!", "Pocket your coin next to cover!", "gold", 1800);
        if (this.mode === "bot") this.dialogues.botSay(shooter === 1 ? "playerQueen" : "botQueen", 0.95);
      } else if (mainEvt.type === "queen_returned") {
        sfx.play("foul_buzz", 0.65);
        this.dialogues.showBanner("QUEEN RETURNED!", "Failed to cover the Queen", "red", 1600);
      } else if (mainEvt.type === "multi" || mainEvt.type === "combo") {
        this.dialogues.showBanner(mainEvt.text, "Extra Turn!", "cyan", 1400);
        if (this.mode === "bot") this.dialogues.botSay(shooter === 1 ? "playerCombo" : "botCombo", 0.85);
      } else if (mainEvt.type === "score") {
        if (this.mode === "bot") this.dialogues.botSay(shooter === 1 ? "playerScore" : "botScore", 0.55);
      }
    } else if (this.mode === "bot" && shooter === 2) {
      this.dialogues.botSay("botMiss", 0.45);
    }

    // In Online mode, the shooter pushes the authoritative settled board state
    if (this._isOnline() && this.lastShooterWasLocal) {
      this.mp.sendBoardSync(this.pieces, this.matchState);
    }

    if (this.matchState.winner) {
      this._triggerGameOver();
    } else {
      if (!keepTurn && !strikerFoul) {
        sfx.play("turn_chime", 0.5);
      }
      this._prepareNextTurn();
    }
  }

  _triggerGameOver() {
    this.phase = "gameover";
    const w = this.matchState.winner;
    const isWin = w === this.localRole || (this.mode === "local" && w !== "draw");
    const isDraw = w === "draw";

    let reward = 0;
    if (!isDraw && this.mode !== "local") {
      this.profile.matches += 1;
      if (isWin) {
        this.profile.wins += 1;
        reward = this.mode === "bot"
          ? (this.botDifficulty === "hard" ? 180 : this.botDifficulty === "medium" ? 100 : 50)
          : 150;
        this.profile.coins += reward;
      } else {
        reward = 20; // Participation bonus
        this.profile.coins += reward;
      }
      this._saveProfile();
    }

    if (isWin) {
      sfx.play("win_fanfare", 0.9);
      this.vfx.spawnConfetti();
      if (this.mode === "bot") this.dialogues.botSay("playerWin", 1);
    } else {
      sfx.play("lose_tone", 0.8);
      if (this.mode === "bot") this.dialogues.botSay("botWin", 1);
    }

    const titleEl = document.getElementById("go-title");
    const subEl = document.getElementById("go-subtitle");
    const rewardEl = document.getElementById("go-reward");
    const rematchBtn = document.getElementById("btn-play-again");

    if (this.mode === "local") {
      titleEl.textContent = isDraw ? "MATCH DRAW!" : `PLAYER ${w} WINS! 🏆`;
    } else {
      titleEl.textContent = isDraw ? "MATCH DRAW!" : isWin ? "VICTORY! 🏆" : "DEFEAT!";
    }
    subEl.textContent = this.matchState.winReason || "Match Completed";
    rewardEl.textContent = reward > 0 ? `+${reward} 🪙 ST Coins Earned!` : "Great Match!";
    rematchBtn.textContent = this._isOnline() ? "🔁 Request Rematch" : "🔁 Play Again";
    rematchBtn.disabled = false;

    setTimeout(() => this._openModal("modal-gameover"), 650);
  }

  async _handleRematchClick() {
    sfx.play("ui_click");
    if (this._isOnline()) {
      const btn = document.getElementById("btn-play-again");
      btn.textContent = "Waiting for opponent...";
      btn.disabled = true;
      await this.mp.requestRematch();
    } else {
      this._closeModals();
      this.startMatch({
        mode: this.mode,
        ruleMode: this.ruleMode,
        role: 1,
        opponentName: this.opponentName
      });
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.stCarrom = new STCarromGame();
});
