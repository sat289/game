/**
 * Electron Rush AR — Auto-Landscape 16:9 Controller
 * - Forces 16:9 ratio on ALL screens (Loading, Lobby, Mode Select, Gameplay)
 * - Auto-rotates viewport 90deg in portrait so users are NEVER asked to rotate
 * - Silently requests Fullscreen + Landscape orientation lock on first tap
 */
(function () {
  const STAGE_W = 1280;
  const STAGE_H = 720;

  const root = document.getElementById("viewport-root");
  const stage = document.getElementById("game-stage");

  let isAutoRotated = false;
  let currentScale = 1;
  let lockAttempted = false;

  function updateLayout() {
    const winW = window.innerWidth;
    const winH = window.innerHeight;

    // If screen is taller than wide (portrait), rotate automatically without asking
    isAutoRotated = winH > winW;
    root.classList.toggle("auto-rotated", isAutoRotated);

    const availW = isAutoRotated ? winH : winW;
    const availH = isAutoRotated ? winW : winH;

    // Strict 16:9 scaling inside available landscape dimensions
    currentScale = Math.min(availW / STAGE_W, availH / STAGE_H);
    stage.style.transform = `scale(${currentScale})`;
  }

  async function tryNativeLandscapeLock() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        await el.requestFullscreen().catch(() => {});
      } else if (!document.webkitFullscreenElement && el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock("landscape").catch(() => {});
      }
    } catch (_) {
      // Fallback CSS auto-rotation handles landscape seamlessly with zero errors
    }
    updateLayout();
  }

  // Trigger silent native landscape lock on very first user touch/click (browser security policy)
  function onFirstGesture() {
    if (lockAttempted) return;
    lockAttempted = true;
    tryNativeLandscapeLock();
  }

  window.addEventListener("pointerdown", onFirstGesture, { passive: true });
  window.addEventListener("resize", updateLayout);
  window.addEventListener("orientationchange", () => setTimeout(updateLayout, 120));

  // Initial layout immediately on page load
  updateLayout();

  // Export helper for converting pointer events to 1280x720 canvas coordinates
  window.ElectronViewport = {
    STAGE_W,
    STAGE_H,
    isAutoRotated: () => isAutoRotated,
    forceLock: tryNativeLandscapeLock,
    clientToStage(clientX, clientY) {
      const rect = stage.getBoundingClientRect();
      if (!isAutoRotated) {
        return {
          x: ((clientX - rect.left) / rect.width) * STAGE_W,
          y: ((clientY - rect.top) / rect.height) * STAGE_H
        };
      }
      // When rotated 90deg clockwise, stage X runs along screen Y and stage Y runs right-to-left along screen X
      const normX = (clientY - rect.top) / rect.height;
      const normY = 1 - (clientX - rect.left) / rect.width;
      return {
        x: normX * STAGE_W,
        y: normY * STAGE_H
      };
    }
  };
})();
