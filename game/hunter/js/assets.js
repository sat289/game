window.HDAssets = (function () {
  const images = {};
  const manifest = {
    floor_corridor: "assets/floor_corridor.png",
    floor_room: "assets/floor_room.png",
    floor_room_occ: "assets/floor_room_occ.png",
    floor_room_sel: "assets/floor_room_sel.png",
    floor_room_abandoned: "assets/floor_room_abandoned.png",
    wall_top: "assets/wall_top.png",
    wall_shadow_s: "assets/wall_shadow_s.png",
    wall_shadow_e: "assets/wall_shadow_e.png",
    stamp_watermark: "assets/stamp_watermark.png",

    door_lv1: "assets/door_lv1.png",
    door_lv2: "assets/door_lv2.png",
    door_lv3: "assets/door_lv3.png",
    door_lv4: "assets/door_lv4.png",
    door_lv5: "assets/door_lv5.png",
    door_lv6: "assets/door_lv6.png",
    door_lv7: "assets/door_lv7.png",

    gun_base_1: "assets/gun_base_1.png",
    gun_base_2: "assets/gun_base_2.png",
    gun_base_3: "assets/gun_base_3.png",
    gun_lv1: "assets/gun_lv1.png",
    gun_lv2: "assets/gun_lv2.png",
    gun_lv3: "assets/gun_lv3.png",
    gun_lv4: "assets/gun_lv4.png",
    gun_lv5: "assets/gun_lv5.png",
    gun_lv6: "assets/gun_lv6.png",
    gun_lv7: "assets/gun_lv7.png",
    gun_lv8: "assets/gun_lv8.png",

    bed_lv1: "assets/bed_lv1.png",
    bed_lv2: "assets/bed_lv2.png",
    bed_lv3: "assets/bed_lv3.png",
    bed_lv4: "assets/bed_lv4.png",
    bed_lv5: "assets/bed_lv5.png",
    bed_lv6: "assets/bed_lv6.png",

    console: "assets/console.png",
    repair_bench: "assets/repair_bench.png",
    copper_mine: "assets/copper_mine.png",
    silver_mine: "assets/silver_mine.png",
    gold_mine: "assets/gold_mine.png",
    diamond_mine: "assets/diamond_mine.png",
    spell_catapult: "assets/spell_catapult.png",
    energy_shield: "assets/energy_shield.png",
    atm: "assets/atm.png",
    fridge: "assets/fridge.png",
    watchtower: "assets/watchtower.png",
    accelerator: "assets/accelerator.png",
    thorns: "assets/thorns.png",
    ghost_trap: "assets/ghost_trap.png",
    emp_coil: "assets/emp_coil.png",
    overclock_core: "assets/overclock_core.png",

    hunter: "assets/hunter.png",
    hunter_attack: "assets/hunter_attack.png",
    hunter_berserk: "assets/hunter_berserk.png",
    survivor_1: "assets/survivor_1.png",
    survivor_2: "assets/survivor_2.png",
    survivor_3: "assets/survivor_3.png",
    survivor_4: "assets/survivor_4.png",
    survivor_5: "assets/survivor_5.png",
    survivor_6: "assets/survivor_6.png",

    muzzle_flash: "assets/muzzle_flash.png",
    bullet_gold: "assets/bullet_gold.png",
    bullet_cyan: "assets/bullet_cyan.png",
    bullet_plasma: "assets/bullet_plasma.png",
    impact_fx: "assets/impact_fx.png",
    slash_fx: "assets/slash_fx.png",
    shield_fx: "assets/shield_fx.png",
    freeze_fx: "assets/freeze_fx.png",
    mist_fx: "assets/mist_fx.png",
    wrench_fx: "assets/wrench_fx.png",
    stun_fx: "assets/stun_fx.png",
    glow_light: "assets/glow_light.png",

    coin_icon: "assets/coin_icon.png",
    power_icon: "assets/power_icon.png",
    upgrade_arrow: "assets/upgrade_arrow.png",
    entry_arrow: "assets/entry_arrow.png",
    dead_claw: "assets/dead_claw.png"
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
