export class AchievementsManager {
  constructor(list, progress, economy, audio, ui) {
    this.list = list || [];
    this.progress = progress;
    this.economy = economy;
    this.audio = audio;
    this.ui = ui;
  }

  unlock(id) {
    if (this.progress.achievements.includes(id)) return false;
    const item = this.list.find(a => a.id === id);
    if (!item) return false;
    this.progress.achievements.push(id);
    this.economy.addCash(item.reward);
    this.audio.playSfx('achievement', 'ui');
    this.ui.showToast('ACHIEVEMENT UNLOCKED', `${item.icon} ${item.title} (+₹${item.reward})`);
    return true;
  }

  renderList(containerEl) {
    if (!containerEl) return;
    containerEl.innerHTML = this.list.map(a => {
      const done = this.progress.achievements.includes(a.id);
      return `<div class="glass-panel" style="padding:10px;border-color:${done ? '#22c55e' : 'rgba(50,255,220,0.3)'}">
        <div style="font-size:22px">${a.icon}</div>
        <b style="font-size:13px">${a.title}</b>
        <p style="font-size:11px;color:#cbd5e1;margin:3px 0">${a.desc}</p>
        <small style="color:${done ? '#22c55e' : '#32FFDC'};font-weight:800">${done ? 'UNLOCKED' : 'Reward ₹' + a.reward}</small>
      </div>`;
    }).join('');
  }
}
