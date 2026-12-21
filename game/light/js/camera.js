/**
 * Electron Rush AR — Real Mobile Camera & Video Controller
 * - Opens real rear camera (facingMode: environment) with automatic fallback
 * - Sets playsinline + muted + autoplay so Android & iOS NEVER show a black screen
 * - Also supports loading a real video recorded on the user's mobile phone
 */
window.ElectronCamera = (function () {
  const videoEl = document.getElementById("ar-camera-video");
  const statusText = document.getElementById("camera-status-text");

  let activeStream = null;
  let currentFacing = "environment"; // Rear camera by default
  let objectUrl = null;
  let isLive = false;

  function stop() {
    if (activeStream) {
      activeStream.getTracks().forEach((t) => t.stop());
      activeStream = null;
    }
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
    videoEl.pause();
    videoEl.srcObject = null;
    videoEl.removeAttribute("src");
    isLive = false;
  }

  async function start(facingMode = currentFacing) {
    stop();
    currentFacing = facingMode;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        ok: false,
        reason: "Camera API unavailable in this browser context. Please open over HTTPS or localhost, or load a real mobile video."
      };
    }

    const attempts = [
      {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      },
      { video: { facingMode: facingMode }, audio: false },
      { video: true, audio: false }
    ];

    let lastError = null;
    for (const constraints of attempts) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        activeStream = stream;
        videoEl.muted = true;
        videoEl.playsInline = true;
        videoEl.setAttribute("playsinline", "true");
        videoEl.setAttribute("webkit-playsinline", "true");
        videoEl.srcObject = stream;
        await videoEl.play();
        isLive = true;
        statusText.textContent = facingMode === "environment" ? "REAR CAMERA LIVE" : "FRONT CAMERA LIVE";
        return { ok: true };
      } catch (err) {
        lastError = err;
      }
    }

    const msg = lastError && lastError.name === "NotAllowedError"
      ? "Camera permission was denied. Please allow camera access in browser settings and tap Enable Rear Camera."
      : "Could not start live mobile camera. Make sure you are on HTTPS/localhost or load a real recorded mobile video below.";

    return { ok: false, reason: msg };
  }

  async function loadRealVideoFile(file) {
    if (!file) return { ok: false };
    stop();
    objectUrl = URL.createObjectURL(file);
    videoEl.muted = true;
    videoEl.loop = true;
    videoEl.playsInline = true;
    videoEl.src = objectUrl;
    try {
      await videoEl.play();
      isLive = true;
      statusText.textContent = "REAL MOBILE VIDEO ACTIVE";
      return { ok: true };
    } catch (_) {
      return { ok: false, reason: "Could not play the selected video file." };
    }
  }

  async function switchCamera() {
    const next = currentFacing === "environment" ? "user" : "environment";
    return start(next);
  }

  return {
    start,
    stop,
    switchCamera,
    loadRealVideoFile,
    getFacing: () => currentFacing,
    setPreferredFacing: (f) => { currentFacing = f; },
    isLive: () => isLive
  };
})();
