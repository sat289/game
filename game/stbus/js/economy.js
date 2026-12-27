export class EconomyManager {
  constructor(progress, saveSystem) {
    this.progress = progress;
    this.saveSystem = saveSystem;
  }

  addCash(amount) {
    this.progress.cash = Math.max(0, Math.round(this.progress.cash + amount));
    this.saveSystem.saveProgress(this.progress);
    return this.progress.cash;
  }

  spendCash(amount) {
    if (this.progress.cash < amount) return false;
    this.progress.cash = Math.round(this.progress.cash - amount);
    this.saveSystem.saveProgress(this.progress);
    return true;
  }

  applyFine(amount) {
    this.progress.cash = Math.max(0, Math.round(this.progress.cash - amount));
    this.progress.drivingScore = Math.max(0, Math.round(this.progress.drivingScore - 5));
    this.saveSystem.saveProgress(this.progress);
  }

  rewardScore(delta) {
    this.progress.drivingScore = Math.min(100, Math.max(0, Math.round(this.progress.drivingScore + delta)));
    this.saveSystem.saveProgress(this.progress);
  }
}
