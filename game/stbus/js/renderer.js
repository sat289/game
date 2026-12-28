import * as THREE from 'three';

export function getViewportSize() {
  const vv = window.visualViewport;
  const rawW = Math.max(320, Math.round(vv ? vv.width : window.innerWidth));
  const rawH = Math.max(200, Math.round(vv ? vv.height : window.innerHeight));
  if (document.body.classList.contains('force-css-landscape')) {
    return { width: Math.max(rawW, rawH), height: Math.min(rawW, rawH) };
  }
  return { width: rawW, height: rawH };
}

export function createRenderer(canvas, qualityProfile) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !!qualityProfile.antialias,
    powerPreference: 'high-performance',
    stencil: false,
    depth: true,
  });
  renderer.setPixelRatio(qualityProfile.pixelRatio);
  const { width, height } = getViewportSize();
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = !!qualityProfile.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

export function applyRendererQuality(renderer, qualityProfile) {
  renderer.setPixelRatio(qualityProfile.pixelRatio);
  renderer.shadowMap.enabled = !!qualityProfile.shadows;
  const { width, height } = getViewportSize();
  renderer.setSize(width, height, false);
}
