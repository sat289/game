import * as THREE from 'three';

export function createRenderer(canvas, qualityProfile) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: qualityProfile.shadows, powerPreference: 'high-performance' });
  renderer.setPixelRatio(qualityProfile.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = qualityProfile.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  return renderer;
}
