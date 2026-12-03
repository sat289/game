window.HDAssets = (function () {
  const images = {};
  const manifest = {
    floor_corridor: "assets/backgrounds/floor_corridor.png",
    floor_room: "assets/backgrounds/floor_room.png",
    floor_room_occ: "assets/backgrounds/floor_room_occ.png",
    floor_room_sel: "assets/backgrounds/floor_room_sel.png",
    wall_top: "assets/backgrounds/wall_top.png",
    wall_shadow_s: "assets/backgrounds/wall_shadow_s.png",
    wall_shadow_e: "assets/backgrounds/wall_shadow_e.png",
    stamp_watermark: "assets/backgrounds/stamp_watermark.png",

    door_lv1: "assets/doors/door_lv1.png",
    door_lv2: "assets/doors/door_lv2.png",
    door_lv3: "assets/doors/door_lv3.png",
    door_lv4: "assets/doors/door_lv4.png",
    door_lv5: "assets/doors/door_lv5.png",
    door_lv6: "assets/doors/door_lv6.png",
    door_lv7: "assets/doors/door_lv7.png",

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

    bed_lv1: "assets/beds/bed_lv1.png",
    bed_lv2: "assets/beds/bed_lv2.png",
    bed_lv3: "assets/beds/bed_lv3.png",
    bed_lv4: "assets/beds/bed_lv4.png",
    bed_lv5: "assets/beds/bed_lv5.png",
    bed_lv6: "assets/beds/bed_lv6.png",

    console: "assets/buildings/console.png",
    repair_bench: "assets/buildings/repair_bench.png",
    copper_mine: "assets/buildings/copper_mine.png",
    silver_mine: "assets/buildings/silver_mine.png",
    gold_mine: "assets/buildings/gold_mine.png",
    diamond_mine: "assets/buildings/diamond_mine.png",
    spell_catapult: "assets/buildings/spell_catapult.png",
    energy_shield: "assets/buildings/energy_shield.png",
    atm: "assets/buildings/atm.png",
    fridge: "assets/buildings/fridge.png",
    watchtower: "assets/buildings/watchtower.png",
    accelerator: "assets/buildings/accelerator.png",
    thorns: "assets/buildings/thorns.png",
    ghost_trap: "assets/buildings/ghost_trap.png",
    emp_coil: "assets/buildings/emp_coil.png",
    overclock_core: "assets/buildings/overclock_core.png",

    hunter: "assets/characters/hunter.png",
    hunter_attack: "assets/characters/hunter_attack.png",
    hunter_berserk: "assets/characters/hunter_berserk.png",
    survivor_1: "assets/characters/survivor_1.png",
    survivor_2: "assets/characters/survivor_2.png",
    survivor_3: "assets/characters/survivor_3.png",
    survivor_4: "assets/characters/survivor_4.png",
    survivor_5: "assets/characters/survivor_5.png",
    survivor_6: "assets/characters/survivor_6.png",

    muzzle_flash: "assets/effects/muzzle_flash.png",
    bullet_gold: "assets/effects/bullet_gold.png",
    bullet_cyan: "assets/effects/bullet_cyan.png",
    bullet_plasma: "assets/effects/bullet_plasma.png",
    impact_fx: "assets/effects/impact_fx.png",
    slash_fx: "assets/effects/slash_fx.png",
    shield_fx: "assets/effects/shield_fx.png",
    freeze_fx: "assets/effects/freeze_fx.png",
    mist_fx: "assets/effects/mist_fx.png",
    wrench_fx: "assets/effects/wrench_fx.png",
    stun_fx: "assets/effects/stun_fx.png",
    glow_light: "assets/effects/glow_light.png",

    coin_icon: "assets/ui/coin_icon.png",
    power_icon: "assets/ui/power_icon.png",
    upgrade_arrow: "assets/ui/upgrade_arrow.png",
    entry_arrow: "assets/ui/entry_arrow.png",
    dead_claw: "assets/ui/dead_claw.png"
  };

  function loadAll() {
    return Promise.all(Object.entries(manifest).map(([k, src]) => new Promise((res) => {
      const img = new Image();
      img.onload = () => { images[k] = img; res(); };
      img.onerror = () => res();
      img.src = src;
    })));
  }

  return { loadAll, get: (k) => images[k] };
})();
