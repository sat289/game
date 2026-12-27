export class GarageManager {
  constructor(buses, progress, economy, achievements, audio, onChange) {
    this.buses = buses;
    this.progress = progress;
    this.economy = economy;
    this.achievements = achievements;
    this.audio = audio;
    this.onChange = onChange;
    this.previewId = progress.selectedBus || buses[0].id;
    this._bindUI();
  }

  _bindUI() {
    document.querySelectorAll('#g-swatches .swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        this.progress.custom.tint = sw.dataset.col;
        this.audio.playSfx('ui_click', 'ui');
        this.achievements.unlock('collector');
        this.onChange();
      });
    });

    const buyBtn = document.getElementById('btn-garage-buy');
    if (buyBtn) buyBtn.addEventListener('click', () => this.selectOrBuy(this.previewId));

    const resetBtn = document.getElementById('btn-garage-reset');
    if (resetBtn) resetBtn.addEventListener('click', () => {
      this.progress.custom = { operator: 'ST EXPRESS', tint: '#ffffff', horn: 'horn_air', finish: 'gloss' };
      this.onChange();
      this.render();
    });
  }

  selectOrBuy(id) {
    const bus = this.buses.find(b => b.id === id);
    if (!bus) return;
    if (!this.progress.unlockedBuses.includes(id)) {
      if (!this.economy.spendCash(bus.price)) {
        alert(`Need ₹${bus.price} to unlock ${bus.name}. Complete trips to earn cash!`);
        return;
      }
      this.progress.unlockedBuses.push(id);
      this.achievements.unlock('collector');
    }
    this.progress.selectedBus = id;
    const op = document.getElementById('g-operator');
    const hn = document.getElementById('g-horn');
    const fn = document.getElementById('g-finish');
    if (op) this.progress.custom.operator = op.value || 'ST EXPRESS';
    if (hn) this.progress.custom.horn = hn.value;
    if (fn) this.progress.custom.finish = fn.value;
    this.audio.playSfx('reward_cash', 'ui');
    this.onChange();
    this.render();
  }

  render() {
    const list = document.getElementById('garage-bus-list');
    if (!list) return;
    list.innerHTML = this.buses.map(b => {
      const owned = this.progress.unlockedBuses.includes(b.id);
      const sel = this.previewId === b.id;
      return `<div class="garage-bus-item ${sel ? 'selected' : ''}" data-id="${b.id}">
        <img src="${b.livery}" alt="${b.name}" />
        <div class="garage-bus-meta">
          <h4>${b.name}</h4>
          <small>${b.category} • ${b.capacity} Seats • ${owned ? 'OWNED' : '₹' + b.price}</small>
        </div>
      </div>`;
    }).join('');

    list.querySelectorAll('.garage-bus-item').forEach(el => {
      el.addEventListener('click', () => {
        this.previewId = el.dataset.id;
        this.audio.playSfx('ui_click', 'ui');
        this.render();
      });
    });

    const cur = this.buses.find(b => b.id === this.previewId) || this.buses[0];
    const owned = this.progress.unlockedBuses.includes(cur.id);
    const nEl = document.getElementById('g-selected-name');
    const sEl = document.getElementById('g-selected-specs');
    const bEl = document.getElementById('btn-garage-buy');
    if (nEl) nEl.textContent = cur.name;
    if (sEl) sEl.textContent = `${cur.category} | Max ${cur.maxSpeed} km/h | ${cur.capacity} Seats | Tank ${cur.fuelTank}L`;
    if (bEl) bEl.textContent = owned ? (this.progress.selectedBus === cur.id ? '✓ ACTIVE BUS (SAVE CUSTOM)' : 'SELECT THIS BUS') : `UNLOCK FOR ₹${cur.price}`;
  }
}
