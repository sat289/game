/* =========================================================
   50 HANDCRAFTED LEVELS ACROSS 5 VISUAL CHAPTERS
   ========================================================= */
(function (global) {
  'use strict';

  const CHAPTERS = [
    {
      id: 1,
      short: 'CH 1 (1-10)',
      name: 'Chapter 1: Emerald Cash Roof',
      theme: {
        sky: 0x38bdf8,
        fog: 0x86efac,
        ground: 0x22a854,
        groundAlt: 0x1c9448,
        rim: 0xfacc15,
        building: 0x1e3a5f,
        ambient: 0xffffff
      }
    },
    {
      id: 2,
      short: 'CH 2 (11-20)',
      name: 'Chapter 2: Golden Vault Deck',
      theme: {
        sky: 0xfbbf24,
        fog: 0xfde68a,
        ground: 0x29a36a,
        groundAlt: 0x218c59,
        rim: 0xf59e0b,
        building: 0x453218,
        ambient: 0xfff8dc
      }
    },
    {
      id: 3,
      short: 'CH 3 (21-30)',
      name: 'Chapter 3: Sunset Jungle Plaza',
      theme: {
        sky: 0xf97316,
        fog: 0xfdba74,
        ground: 0x34a842,
        groundAlt: 0x2b8f37,
        rim: 0xfde047,
        building: 0x4a2538,
        ambient: 0xffedd5
      }
    },
    {
      id: 4,
      short: 'CH 4 (31-40)',
      name: 'Chapter 4: Sapphire Sky Arena',
      theme: {
        sky: 0x1d4ed8,
        fog: 0x93c5fd,
        ground: 0x1b9c6e,
        groundAlt: 0x15855d,
        rim: 0x38bdf8,
        building: 0x1e293b,
        ambient: 0xe0f2fe
      }
    },
    {
      id: 5,
      short: 'CH 5 (41-50)',
      name: 'Chapter 5: Diamond King Royale',
      theme: {
        sky: 0x4c1d95,
        fog: 0xc4b5fd,
        ground: 0x1f9d60,
        groundAlt: 0x18824e,
        rim: 0xfef08a,
        building: 0x2e1065,
        ambient: 0xf5f3ff
      }
    }
  ];

  const RIVAL_NAMES = [
    'Bongo', 'Koko', 'ChimpX', 'Brutus', 'Tango', 'Rumble', 'Zazu', 'Mighty',
    'Crusher', 'Rex', 'Brawler', 'KongJr', 'Blitz', 'Titan', 'Fury', 'Apex'
  ];

  const SHIRT_COLORS = [
    0xef4444, 0x3b82f6, 0xa855f7, 0xf97316, 0xec4899, 0x06b6d4, 0x84cc16, 0xe11d48
  ];

  const GLOVE_COLORS = [
    0xdc2626, 0x2563eb, 0x9333ea, 0xea580c, 0xdb2777, 0x0891b2, 0x65a30d, 0xbe123c
  ];

  function buildLevels() {
    const levels = [];
    for (let id = 1; id <= 50; id++) {
      const chIndex = Math.floor((id - 1) / 10);
      const localIdx = (id - 1) % 10; // 0..9 within chapter
      const chapter = CHAPTERS[chIndex];

      // Balanced rival count: Level 1 has 2 rivals, Level 2 has 3, scaling up to 7
      let rivalCount;
      if (id === 1) rivalCount = 2;
      else if (id === 2) rivalCount = 3;
      else if (id <= 6) rivalCount = 3;
      else if (id <= 15) rivalCount = 4;
      else if (id <= 28) rivalCount = 5;
      else if (id <= 42) rivalCount = 6;
      else rivalCount = 7;

      // Arena half-size scales gently so 25 bananas always look clear & spaced
      const arenaHalf = 15 + Math.min(5, Math.floor((id - 1) / 10) + (rivalCount >= 6 ? 1 : 0));

      // Player starts with 10 bananas (Levels 1-10) or slightly higher in deeper chapters
      const playerStart = id <= 10 ? 10 : (id <= 25 ? 12 : (id <= 40 ? 14 : 16));

      const rivals = [];
      for (let r = 0; r < rivalCount; r++) {
        // First rival is slightly weaker or close so player has immediate playmaking opportunities
        let startB;
        if (id === 1) {
          startB = r === 0 ? 7 : 9;
        } else if (id === 2) {
          startB = r === 0 ? 8 : (r === 1 ? 10 : 12);
        } else {
          const base = 7 + Math.floor(id * 0.42);
          const spread = (r - 1) * 3;
          const isBoss = (localIdx === 9 && r === rivalCount - 1);
          startB = Math.max(6, Math.min(62, base + spread + (isBoss ? 14 : 0)));
        }

        const isBoss = (localIdx === 9 && r === rivalCount - 1);
        rivals.push({
          name: isBoss ? `BOSS ${RIVAL_NAMES[(id + r) % RIVAL_NAMES.length]}` : RIVAL_NAMES[(id * 3 + r) % RIVAL_NAMES.length],
          startBananas: startB,
          speed: 5.0 + Math.min(2.6, id * 0.042 + (r % 3) * 0.22 + (isBoss ? 0.35 : 0)),
          aggression: Math.min(0.92, 0.32 + id * 0.011 + (isBoss ? 0.15 : 0)),
          shirtColor: isBoss ? 0x111827 : SHIRT_COLORS[(id + r) % SHIRT_COLORS.length],
          gloveColor: isBoss ? 0xfacc15 : GLOVE_COLORS[(id + r) % GLOVE_COLORS.length]
        });
      }

      levels.push({
        id,
        chapterId: chapter.id,
        chapterName: chapter.name,
        title: localIdx === 9 ? `Chapter ${chapter.id} Boss` : `Arena ${id}`,
        arenaHalf,
        playerStartBananas: playerStart,
        rivals,
        theme: chapter.theme
      });
    }
    return levels;
  }

  global.GAME_CHAPTERS = CHAPTERS;
  global.GAME_LEVELS = buildLevels();
})(window);
