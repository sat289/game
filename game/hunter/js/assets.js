/**
 * Complete PNG Asset Preloader — loads every separate 2.5D/3D PNG image cleanly.
 */
window.HDAssets = (function () {
  const images = {};
  const manifest = {
    // Backgrounds & Map Tiles
    floor_corridor: "assets/backgrounds/floor_corridor.png",
    floor_room: "assets/backgrounds/floor_room.png",
    floor_room_occ: "assets/backgrounds/floor_room_occ.png",
    wall_top: "assets/backgrounds/wall_top.png",
    wall_shadow: "assets/backgrounds/wall_shadow.png",
    stamp_watermark: "assets/backgrounds/stamp_watermark.png",

    // 3D Doors
    door_lv1: "assets/doors/door_lv1.png",
    door_lv2: "assets/doors/door_lv2.png",
    door_lv3: "assets/doors/door_lv3.png",
    door_lv4: "assets/doors/door_lv4.png",
    door_lv5: "assets/doors/door_lv5.png",
    door_lv6: "assets/doors/door_lv6.png",

    // 3D Gun Bases & Rotating Heads
    gun_base_1: "assets/guns/gun_base_1.png",
    gun_base_2: "assets/guns/gun_base_2.png",
    gun_base_3: "assets/guns/gun_base_3.png",
    gun_lv1: "assets/guns/gun_lv1.png",
    gun_lv2: "assets/guns/gun_lv2.png",
    gun_lv3: "assets/guns/gun_lv3.png",
    gun_lv4: "assets/guns/gun_lv4.png",
    gun_lv5: "assets/guns/gun_lv5.png",
    gun_lv6: "assets/guns/gun_lv6.png",
    gun_lv7: "assets/guns/gun_lv7.png",
    gun_lv8: "assets/guns/gun_lv8.png",

    // 2.5D Beds
    bed_lv1: "assets/beds/bed_lv1.png",
    bed_lv2: "assets/beds/bed_lv2.png",
    bed_lv3: "assets/beds/bed_lv3.png",
    bed_lv4: "assets/beds/bed_lv4.png",
    bed_lv5: "assets/beds/bed_lv5.png",
    bed_lv6: "assets/beds/bed_lv6.png",

    // Buildings
    console: "assets/buildings/console.png",
    repair_bench: "assets/buildings/repair_bench.png",
    copper_mine: "assets/buildings/copper_mine.png",
    gold_mine: "assets/buildings/gold_mine.png",
    spell_catapult: "assets/buildings/spell_catapult.png",
    energy_shield: "assets/buildings/energy_shield.png",
    atm: "assets/buildings/atm.png",
    fridge: "assets/buildings/fridge.png",
    watchtower: "assets/buildings/watchtower.png",
    accelerator: "assets/buildings/accelerator.png",
    thorns: "assets/buildings/thorns.png",

    // Characters
    hunter: "assets/characters/hunter.png",
    hunter_attack: "assets/characters/hunter_attack.png",
    survivor_1: "assets/characters/survivor_1.png",
    survivor_2: "assets/characters/survivor_2.png",
    survivor_3: "assets/characters/survivor_3.png",
    survivor_4: "assets/characters/survivor_4.png",
    survivor_5: "assets/characters/survivor_5.png",
    survivor_6: "assets/characters/survivor_6.png",

    // Effects
    muzzle_flash: "assets/effects/muzzle_flash.png",
    bullet_gold: "assets/effects/bullet_gold.png",
    bullet_cyan: "assets/effects/bullet_cyan.png",
    bullet_plasma: "assets/effects/bullet_plasma.png",
    impact_fx: "assets/effects/impact_fx.png",
    slash_fx: "assets/effects/slash_fx.png",
    shield_fx: "assets/effects/shield_fx.png",
    mist_fx: "assets/effects/mist_fx.png",
    wrench_fx: "assets/effects/wrench_fx.png",
    stun_fx: "assets/effects/stun_fx.png",
    glow_light: "assets/effects/glow_light.png",

    // UI Icons
    coin_icon: "assets/ui/coin_icon.png",
    power_icon: "assets/ui/power_icon.png",
    upgrade_arrow: "assets/ui/upgrade_arrow.png",
    entry_arrow: "assets/ui/entry_arrow.png"
  };

  function loadAll() {
    return Promise.all(Object.entries(manifest).map(([key, src]) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { images[key] = img; resolve(); };
      img.onerror = () => resolve();
      img.src = src;
    })));
  }

  return { loadAll, get: (k) => images[k] };
})();
