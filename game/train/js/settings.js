window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Settings = (function() {
  function openModal() {
    const state = window.RailTycoon.State;
    const s = state.settings;
    const html = `
      <div class="modal-header">
        <div class="modal-title">⚙️ Station Settings & Save</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="setting-row">
          <span>🎵 Telugu Station Music</span>
          <input type="checkbox" id="setMusicOn" ${s.musicEnabled ? "checked" : ""} />
        </div>
        <div class="setting-row">
          <span>🔊 Music Volume</span>
          <input type="range" id="setMusicVol" min="0" max="1" step="0.05" value="${s.musicVol}" />
        </div>
        <div class="setting-row">
          <span>🚆 Train & Station SFX</span>
          <input type="checkbox" id="setSfxOn" ${s.sfxEnabled ? "checked" : ""} />
        </div>
        <div class="setting-row">
          <span>🔔 SFX Volume</span>
          <input type="range" id="setSfxVol" min="0" max="1" step="0.05" value="${s.sfxVol}" />
        </div>
        <div class="setting-row">
          <span>🗣️ Announcement Style</span>
          <select id="setLang" style="background:#0f172a;color:#fff;padding:6px;border-radius:8px;border:1px solid #38bdf8;">
            <option value="tenglish" ${s.language === "tenglish" ? "selected" : ""}>Telugu / Tenglish (SCR)</option>
            <option value="english" ${s.language === "english" ? "selected" : ""}>English (Indian Rail)</option>
          </select>
        </div>
        <div class="setting-row">
          <span>🌙 Night Mode (3D Headlights &amp; Glow)</span>
          <input type="checkbox" id="setForceNight" ${s.forceNight ? "checked" : ""} />
        </div>
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>💾 Local Storage Auto-Save Active</h4>
            <p>All rooms, trains, 24h schedule, rating & cash are stored locally on your device.</p>
          </div>
          <button class="btn-green" id="btnManualSave">SAVE NOW</button>
        </div>
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>🎬 Station Intro Video (MP4)</h4>
            <p>Watch the Telugu States Vande Bharat splash video anytime.</p>
          </div>
          <button class="btn-blue" id="btnReplayIntro">WATCH</button>
        </div>
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>🗑️ Reset Game Data</h4>
            <p>Clears localStorage and restarts a fresh station.</p>
          </div>
          <button class="btn-red" id="btnResetSave">RESET</button>
        </div>
      </div>
    `;
    window.RailTycoon.Main.openModal(html);

    document.getElementById("setMusicOn").onchange = (e) => {
      s.musicEnabled = e.target.checked;
      window.RailTycoon.Audio.applyVolumes();
      window.RailTycoon.Storage.save(state);
    };
    document.getElementById("setMusicVol").oninput = (e) => {
      s.musicVol = parseFloat(e.target.value);
      window.RailTycoon.Audio.applyVolumes();
      window.RailTycoon.Storage.save(state);
    };
    document.getElementById("setSfxOn").onchange = (e) => {
      s.sfxEnabled = e.target.checked;
      window.RailTycoon.Storage.save(state);
    };
    document.getElementById("setSfxVol").oninput = (e) => {
      s.sfxVol = parseFloat(e.target.value);
      window.RailTycoon.Storage.save(state);
    };
    document.getElementById("setLang").onchange = (e) => {
      s.language = e.target.value;
      window.RailTycoon.Notice.triggerSCRAnnouncement();
      window.RailTycoon.Storage.save(state);
    };
    document.getElementById("setForceNight").onchange = (e) => {
      s.forceNight = e.target.checked;
      window.RailTycoon.Storage.save(state);
    };
    document.getElementById("btnManualSave").onclick = () => {
      window.RailTycoon.Storage.save(state);
      window.RailTycoon.Notice.toast("💾 Game Saved to Local Storage!", "cash");
      window.RailTycoon.Audio.play("beep");
    };
    document.getElementById("btnReplayIntro").onclick = () => {
      window.RailTycoon.Main.closeModal();
      document.getElementById("introOverlay").classList.remove("hidden");
    };
    document.getElementById("btnResetSave").onclick = () => {
      if (confirm("Reset all station progress in Local Storage?")) {
        window.RailTycoon.State = window.RailTycoon.Storage.resetAll();
        location.reload();
      }
    };
  }

  function openStatsModal() {
    const s = window.RailTycoon.State;
    const usedPwr = window.RailTycoon.Rooms.getPowerUsed(s);
    const maxPwr = window.RailTycoon.Rooms.getPowerMax(s);
    const activeSched = Object.keys(s.schedule).length;
    const html = `
      <div class="modal-header">
        <div class="modal-title">📊 Station Analytics</div>
        <button class="modal-close" onclick="RailTycoon.Main.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="stat-strip">
          <div class="stat-card"><div class="stat-lbl">STATION DAY</div><div class="stat-num">Day ${s.day}</div></div>
          <div class="stat-card"><div class="stat-lbl">RATING</div><div class="stat-num">★ ${s.rating}</div></div>
          <div class="stat-card"><div class="stat-lbl">POWER</div><div class="stat-num">⚡ ${usedPwr}/${maxPwr}</div></div>
        </div>
        <div class="stat-strip">
          <div class="stat-card"><div class="stat-lbl">PASSENGERS</div><div class="stat-num">${s.totalPassengersServed}</div></div>
          <div class="stat-card"><div class="stat-lbl">TRAINS SENT</div><div class="stat-num">${s.trainsDispatched}</div></div>
          <div class="stat-card"><div class="stat-lbl">REVIEWS</div><div class="stat-num">⭐ ${s.reviewsCollected}</div></div>
        </div>
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>🚆 Active Daily Schedule</h4>
            <p>${activeSched} train slot(s) scheduled • ${s.ownedTrains.length} Indian train(s) owned • ${s.routesUnlocked.length} Telugu State route(s) open.</p>
          </div>
        </div>
        <div class="upgrade-box">
          <div class="upgrade-info">
            <h4>💰 Total Lifetime Revenue</h4>
            <p>₹ ${Math.floor(s.totalEarned).toLocaleString("en-IN")} earned across tickets, dining, supermarket & subsidies.</p>
          </div>
        </div>
      </div>
    `;
    window.RailTycoon.Main.openModal(html);
  }

  return { openModal, openStatsModal };
})();
