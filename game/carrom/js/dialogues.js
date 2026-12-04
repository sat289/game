// Quick-Chat Dialogues (English + Tenglish Fun Pack), Emoji Reactions,
// Contextual Bot AI Quips, and Animated Center Announcer Banners
import { sfx } from "./sfx.js";

export const QUICK_EMOJIS = ["🔥", "😂", "😎", "👏", "😱", "👑", "💪", "🎯"];

export const DIALOGUE_PACKS = {
  en: [
    "Nice Shot! 🔥",
    "Watch This! 🎯",
    "Queen is Mine! 👑",
    "Oops! 😅",
    "Unlucky! 😬",
    "Good Luck! 🤝",
    "Rematch? 🔁",
    "GG Well Played! 🏆"
  ],
  tenglish: [
    "Mass Shot Guru! 🔥",
    "Chudu Ippudu! 😎",
    "Queen Naadhe! 👑",
    "Ayyo Miss Ayyindi! 😅",
    "Thaggedhe Le! 💪",
    "Oka Chance Ivvava! 😂",
    "Malli Aadaama? 🔁",
    "Super Game Bro! 🏆"
  ]
};

export const BOT_QUIPS = {
  matchStart: [
    "Ready? Let's break the board! 🔥",
    "Show me your best striker skills! 🎯",
    "Game on! Queen is mine today 👑"
  ],
  playerScore: [
    "Clean pocket! 👏",
    "Whoa, sharp angle! 🔥",
    "Nice one! My turn soon 😎"
  ],
  playerCombo: [
    "On fire!! Slow down! 😱",
    "Mass combo shot! 🔥🎯",
    "Leave some coins for me! 😂"
  ],
  playerQueen: [
    "Don't miss the cover now! 👀",
    "Pressure's on to cover the Queen! 👑",
    "Bold move going for the Queen!"
  ],
  playerCover: [
    "Queen covered! Respect 👑👏",
    "Clutch shot! That was smooth 🔥"
  ],
  playerFoul: [
    "Oops! Striker down! 😂",
    "Thanks for the free coin! 😎",
    "Easy on the power there! 😅"
  ],
  botScore: [
    "Calculated! 🎯",
    "Straight into the pocket! 😎",
    "Boom! That's how it's done 🔥"
  ],
  botCombo: [
    "Unstoppable streak! 💪🔥",
    "Thaggedhe le! Another one! 🎯"
  ],
  botQueen: [
    "Queen secured! Watch this cover 👑",
    "Time to claim the crown! 👑"
  ],
  botMiss: [
    "So close! Your chance 😬",
    "Board powder tricked me! 😅"
  ],
  playerWin: [
    "GG! You're a true Carrom King! 🏆",
    "What a match! Rematch anytime! 🤝"
  ],
  botWin: [
    "Victory is mine! Want a rematch? 😎",
    "Good game! Try Pro mode next! 🏆"
  ]
};

export class DialogueController {
  constructor() {
    this.timers = { bottom: null, top: null, banner: null };
  }

  showBubble(position, text) {
    // position: "bottom" (local player) or "top" (opponent / bot)
    const el = document.getElementById(position === "bottom" ? "bubble-bottom" : "bubble-top");
    if (!el) return;
    el.textContent = text;
    el.classList.remove("show");
    void el.offsetWidth; // trigger reflow for animation replay
    el.classList.add("show");
    sfx.play("emote_pop", 0.65);

    clearTimeout(this.timers[position]);
    this.timers[position] = setTimeout(() => {
      el.classList.remove("show");
    }, 3200);
  }

  botSay(eventKey, chance = 0.78) {
    if (Math.random() > chance) return;
    const list = BOT_QUIPS[eventKey];
    if (!list || !list.length) return;
    const msg = list[Math.floor(Math.random() * list.length)];
    this.showBubble("top", msg);
  }

  showBanner(title, subtitle = "", tone = "gold", duration = 1750) {
    const banner = document.getElementById("game-banner");
    const tEl = document.getElementById("banner-title");
    const sEl = document.getElementById("banner-sub");
    if (!banner || !tEl || !sEl) return;

    banner.className = `game-banner tone-${tone}`;
    tEl.textContent = title;
    sEl.textContent = subtitle;
    sEl.style.display = subtitle ? "block" : "none";

    void banner.offsetWidth;
    banner.classList.add("visible");

    clearTimeout(this.timers.banner);
    this.timers.banner = setTimeout(() => {
      banner.classList.remove("visible");
    }, duration);
  }
}
