// buildings/building_logic.js
// REAL-WORLD INTERACTIVE BUILDING LOGICS CONTROLLER
// Drop-in module shared by preview.html and Car game/index.html!
window.ApexBuildingLogic = (function () {
  let dmartCartItems = [];

  const DMART_ITEMS = [
    { name: 'Bathing Soap Pack', price: 99 },
    { name: 'Dry Fruits 500g', price: 299 },
    { name: 'Snacks Offer (Buy 1 Get 1)', price: 35 },
    { name: 'Oral Care Combo', price: 145 },
    { name: 'Cold Drink 2L Pack', price: 85 }
  ];

  // Executes real-world logic when player interacts inside any building!
  // ctx = { coins, hp, nitro, wantedStars, setCoins, setHP, setNitro, setWantedStars, cycleTime, showAlert, saveGame }
  function execute(action, ctx) {
    const alert = ctx.showAlert || (() => {});
    const coins = Number(ctx.coins || 0);

    if (action === 'dmart_shop') {
      const item = DMART_ITEMS[Math.floor(Math.random() * DMART_ITEMS.length)];
      dmartCartItems.push(item);
      const total = dmartCartItems.reduce((s, it) => s + it.price, 0);
      alert(`🛒 Added "${item.name}" (₹${item.price})! Cart: ${dmartCartItems.length} items (₹${total}) — Go to Billing Counter!`, '#146c43');
      return { ok: true, cartCount: dmartCartItems.length, cartTotal: total };
    }

    if (action === 'dmart_checkout') {
      const bill = dmartCartItems.length
        ? dmartCartItems.reduce((s, it) => s + it.price, 0)
        : 150;
      if (coins < bill) {
        alert(`❌ Need ${bill} C to pay D-Mart bill (you have ${coins} C)!`, '#dc2626');
        return { ok: false };
      }
      ctx.setCoins(coins - bill);
      ctx.setHP(Math.min(100, (ctx.hp || 100) + 45));
      ctx.setNitro(100);
      const count = dmartCartItems.length || 1;
      dmartCartItems = [];
      if (ctx.saveGame) ctx.saveGame();
      alert(`✅ D-Mart Bill Paid (-${bill} C for ${count} item${count > 1 ? 's' : ''})! +45% HP & 100% Boost!`, '#16a34a');
      return { ok: true };
    }

    if (action === 'hospital_heal') {
      if ((ctx.hp || 100) >= 100) {
        alert('🏥 Doctor: "Your vitals are 100% healthy (76 BPM)!"', '#0f766e');
        return { ok: true };
      }
      if (coins < 200) {
        alert('❌ Need 200 C for Emergency Hospital Treatment!', '#dc2626');
        return { ok: false };
      }
      ctx.setCoins(coins - 200);
      ctx.setHP(100);
      if (ctx.saveGame) ctx.saveGame();
      alert('🏥 Treated at City Hospital (-200 C)! Health restored to 100% HP!', '#0f766e');
      return { ok: true };
    }

    if (action === 'mall_food') {
      if (coins < 120) { alert('❌ Need 120 C for Food Court Meal!', '#dc2626'); return { ok: false }; }
      ctx.setCoins(coins - 120);
      ctx.setHP(Math.min(100, (ctx.hp || 100) + 35));
      if (ctx.saveGame) ctx.saveGame();
      alert('🍕 Delicious Food Court Meal (-120 C)! +35% Health restored!', '#d97706');
      return { ok: true };
    }

    if (action === 'mall_vip') {
      if (coins < 250) { alert('❌ Need 250 C for Mega Mall VIP Shopping!', '#dc2626'); return { ok: false }; }
      ctx.setCoins(coins - 250);
      ctx.setNitro(100);
      if (ctx.saveGame) ctx.saveGame();
      alert('🛍️ Mega Mall Shopping Complete (-250 C)! Nitro Boost 100% + Style XP!', '#7c3aed');
      return { ok: true };
    }

    if (action === 'police_bail') {
      const stars = Number(ctx.wantedStars || 0);
      if (stars <= 0) {
        alert('🚓 Duty Officer: "Your record is clean (0 Wanted Stars). Drive safely!"', '#1e3a8a');
        return { ok: true };
      }
      const fine = stars * 300;
      if (coins < fine) { alert(`❌ Need ${fine} C to clear ${stars}★ Wanted Level!`, '#dc2626'); return { ok: false }; }
      ctx.setCoins(coins - fine);
      ctx.setWantedStars(0);
      if (ctx.saveGame) ctx.saveGame();
      alert(`🚓 Fine Paid (-${fine} C)! All Wanted Stars cleared at Police HQ!`, '#1d4ed8');
      return { ok: true };
    }

    if (action === 'casino_spin') {
      const bet = 250;
      if (coins < bet) { alert('❌ Need 250 C to spin the Roulette Wheel!', '#dc2626'); return { ok: false }; }
      const roll = Math.random();
      let win = 0, msg = '';
      if (roll > 0.92) {
        win = 2500; msg = '🎉 777 JACKPOT! You won +2,500 COINS at Grand Casino!';
      } else if (roll > 0.68) {
        win = 1000; msg = '🎰 BIG WIN! Roulette hit your color! +1,000 COINS!';
      } else if (roll > 0.44) {
        win = 500; msg = '🪙 NICE WIN! +500 COINS!';
      } else {
        win = 0; msg = '🎲 House won this spin (-250 C). Try your luck again!';
      }
      ctx.setCoins(coins - bet + win);
      if (ctx.saveGame) ctx.saveGame();
      alert(msg, win > 0 ? '#d97706' : '#7f1d1d');
      return { ok: true, win };
    }

    if (action === 'safehouse_rest') {
      ctx.setHP(100);
      ctx.setNitro(100);
      if (ctx.cycleTime) ctx.cycleTime();
      if (ctx.saveGame) ctx.saveGame();
      alert('🛏️ Rested at Skyline Safe House! Progress Saved • 100% HP • Time Advanced!', '#0284c7');
      return { ok: true };
    }

    return { ok: false };
  }

  return { execute };
})();
