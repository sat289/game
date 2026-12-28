import * as THREE from 'three';

export function getViewportSize() {
  const vv = window.visualViewport;
  const w = Math.max(320, Math.round(vv ? vv.width : window.innerWidth));
  const h = Math.max(200, Math.round(vv ? vv.height : window.innerHeight));
  return { width: w, height: h };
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
