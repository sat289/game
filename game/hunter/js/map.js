/**
 * Multi-Wing Haunted Dormitory Map — 8 Distinct Rooms (including Iconic U-Shaped Rooms!)
 * Every room has its own 3D Door, 3D Bed, Build Slots, and 2.5D Wall Drop Shadows baked for 60FPS!
 */
window.HDMap = (function () {
  const COLS = 25;
  const ROWS = 29;
  let grid = [];
  let roomOfTile = [];
  let rooms = [];
  let staticCanvas = null;

  // 8 Balanced Dormitory Rooms with horizontal & vertical 3D doorways
  const ROOM_DEFS = [
    // 0: Top-Left Classic Room
    { id: 0, x: 1,  y: 1,  w: 6, h: 6, door: { c: 5,  r: 6,  rot: 0 }, bed: { c: 2,  r: 2 }, uWall: null },
    // 1: Top-Center Suite
    { id: 1, x: 9,  y: 1,  w: 7, h: 5, door: { c: 12, r: 5,  rot: 0 }, bed: { c: 10, r: 2 }, uWall: null },
    // 2: Top-Right Classic Room
    { id: 2, x: 18, y: 1,  w: 6, h: 6, door: { c: 19, r: 6,  rot: 0 }, bed: { c: 22, r: 2 }, uWall: null },
    // 3: Middle-Left Iconic U-Shaped Room (exact video style!)
    { id: 3, x: 1,  y: 10, w: 6, h: 7, door: { c: 2,  r: 10, rot: 0 }, bed: { c: 5,  r: 11 },
      uWall: [{ c: 3, r: 11 }, { c: 3, r: 12 }, { c: 3, r: 13 }, { c: 3, r: 14 }, { c: 4, r: 11 }, { c: 4, r: 12 }, { c: 4, r: 13 }, { c: 4, r: 14 }] },
    // 4: Middle-Right Iconic U-Shaped Room
    { id: 4, x: 18, y: 10, w: 6, h: 7, door: { c: 22, r: 10, rot: 0 }, bed: { c: 19, r: 11 },
      uWall: [{ c: 20, r: 11 }, { c: 20, r: 12 }, { c: 20, r: 13 }, { c: 20, r: 14 }, { c: 21, r: 11 }, { c: 21, r: 12 }, { c: 21, r: 13 }, { c: 21, r: 14 }] },
    // 5: Bottom-Left Fortress Room
    { id: 5, x: 1,  y: 21, w: 6, h: 7, door: { c: 5,  r: 21, rot: 0 }, bed: { c: 2,  r: 26 }, uWall: null },
    // 6: Bottom-Right Fortress Room
    { id: 6, x: 18, y: 21, w: 6, h: 7, door: { c: 19, r: 21, rot: 0 }, bed: { c: 22, r: 26 }, uWall: null },
    // 7: Center-Bottom Side-Door Room (vertical 3D door!)
    { id: 7, x: 9,  y: 18, w: 7, h: 5, door: { c: 9,  r: 20, rot: Math.PI / 2 }, bed: { c: 14, r: 19 }, uWall: null }
  ];

  function build() {
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    roomOfTile = Array.from({ length: ROWS }, () => Array(COLS).fill(-1));
    rooms = [];

    // Outer dormitory perimeter walls
    for (let c = 0; c < COLS; c++) { grid[0][c] = 1; grid[ROWS - 1][c] = 1; }
    for (let r = 0; r < ROWS; r++) { grid[r][0] = 1; grid[r][COLS - 1] = 1; }

    ROOM_DEFS.forEach((def) => {
      for (let r = def.y; r < def.y + def.h; r++) {
        for (let c = def.x; c < def.x + def.w; c++) {
          const isEdge = r === def.y || r === def.y + def.h - 1 || c === def.x || c === def.x + def.w - 1;
          grid[r][c] = isEdge ? 1 : 2;
          roomOfTile[r][c] = def.id;
        }
      }
      if (def.uWall) {
        def.uWall.forEach((w) => { grid[w.r][w.c] = 1; });
      }
      grid[def.door.r][def.door.c] = 3;
      roomOfTile[def.door.r][def.door.c] = def.id;

      // Find corridor tile directly outside the door
      let outside = { c: def.door.c, r: def.door.r };
      for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const nc = def.door.c + dc, nr = def.door.r + dr;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc] === 0) {
          outside = { c: nc, r: nr };
          break;
        }
      }

      const slots = [];
      for (let r = def.y + 1; r < def.y + def.h - 1; r++) {
        for (let c = def.x + 1; c < def.x + def.w - 1; c++) {
          if (grid[r][c] === 2 && !(c === def.bed.c && r === def.bed.r)) {
            slots.push({ c, r, building: null });
          }
        }
      }

      const d0 = HDConfig.DOORS[0];
      rooms.push({
        id: def.id, x: def.x, y: def.y, w: def.w, h: def.h,
        door: {
          c: def.door.c, r: def.door.r, rot: def.door.rot || 0,
          lv: 1, hp: d0.hp, maxHp: d0.hp,
          broken: false, hitFlash: 0, shakeT: 0,
          shieldTimer: 0, shieldUsed: false,
          freeUpgradeUsed: false, repairAnim: 0
        },
        outside,
        bed: { c: def.bed.c, r: def.bed.r, lv: 1 },
        ownerId: null,
        slots
      });
    });

    bakeStaticLayer();
  }

  function bakeStaticLayer() {
    const T = HDConfig.TILE_SIZE;
    staticCanvas = document.createElement("canvas");
    staticCanvas.width = COLS * T;
    staticCanvas.height = ROWS * T;
    const ctx = staticCanvas.getContext("2d");

    const imgCorr = HDAssets.get("floor_corridor");
    const imgRoom = HDAssets.get("floor_room");
    const imgWall = HDAssets.get("wall_top");
    const imgShad = HDAssets.get("wall_shadow");
    const imgStamp = HDAssets.get("stamp_watermark");

    // Pass 1: Draw all floors and walls
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = grid[r][c];
        const px = c * T, py = r * T;
        if (t === 1) {
          if (imgWall) ctx.drawImage(imgWall, px, py, T, T);
          else { ctx.fillStyle = "#161a1f"; ctx.fillRect(px, py, T, T); }
        } else if (t === 2) {
          if (imgRoom) ctx.drawImage(imgRoom, px, py, T, T);
          else { ctx.fillStyle = "#5c6d7a"; ctx.fillRect(px, py, T, T); }
        } else {
          if (imgCorr) ctx.drawImage(imgCorr, px, py, T, T);
          else { ctx.fillStyle = "#3a3432"; ctx.fillRect(px, py, T, T); }
        }
      }
    }

    // Pass 2: Cast soft 2.5D wall drop shadows onto floor tiles south of walls!
    if (imgShad) {
      for (let r = 1; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c] !== 1 && grid[r - 1][c] === 1) {
            ctx.drawImage(imgShad, c * T, r * T, T, T);
          }
        }
      }
    }

    // Pass 3: Official Translucent ST GAMES HAUNTED DORM Corridor Watermark Seals
    if (imgStamp) {
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.drawImage(imgStamp, 10.5 * T, 11.2 * T, 4 * T, 4 * T);
      ctx.drawImage(imgStamp, 10.8 * T, 6.2 * T, 3.2 * T, 3.2 * T);
      ctx.restore();
    }
  }

  function isWalkable(c, r, canPassDoors, allowedRoomId) {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return false;
    const t = grid[r][c];
    if (t === 1) return false;
    if (t === 3) {
      const rm = rooms[roomOfTile[r][c]];
      if (!rm) return false;
      if (rm.door.broken || rm.ownerId === null || allowedRoomId === rm.id) return true;
      return !!canPassDoors;
    }
    return true;
  }

  function findPath(sc, sr, tc, tr, canPassDoors = false, allowedRoomId = -1) {
    if (sc === tc && sr === tr) return [];
    const visited = new Uint8Array(COLS * ROWS);
    const parent = new Int32Array(COLS * ROWS).fill(-1);
    const queue = [sr * COLS + sc];
    visited[sr * COLS + sc] = 1;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let found = false, head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      const cc = cur % COLS, cr = (cur / COLS) | 0;
      if (cc === tc && cr === tr) { found = true; break; }
      for (let i = 0; i < 4; i++) {
        const nc = cc + dirs[i][0], nr = cr + dirs[i][1];
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        const idx = nr * COLS + nc;
        if (visited[idx]) continue;
        if ((nc === tc && nr === tr) || isWalkable(nc, nr, canPassDoors, allowedRoomId)) {
          visited[idx] = 1;
          parent[idx] = cur;
          queue.push(idx);
        }
      }
    }
    if (!found) return [];
    const path = [];
    let cur = tr * COLS + tc;
    while (cur !== -1 && cur !== sr * COLS + sc) {
      path.push({ c: cur % COLS, r: (cur / COLS) | 0 });
      cur = parent[cur];
    }
    path.reverse();
    return path;
  }

  function getRoomAt(c, r) {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return null;
    const id = roomOfTile[r][c];
    return id >= 0 ? rooms[id] : null;
  }

  return {
    COLS, ROWS, build,
    getRooms: () => rooms,
    getStaticCanvas: () => staticCanvas,
    isWalkable, findPath, getRoomAt,
    getHealSpot: () => ({ c: 12, r: 26 })
  };
})();
