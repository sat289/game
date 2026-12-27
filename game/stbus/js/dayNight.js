import * as THREE from 'three';

export class DayNightSystem {
  constructor(scene, sunLight, hemiLight, streetLights) {
    this.scene = scene;
    this.sun = sunLight;
    this.hemi = hemiLight;
    this.streetLights = streetLights || [];
    this.mode = 'day';
  }

  apply(mode) {
    this.mode = mode;
    const presets = {
      sunrise: { sky: 0xfb923c, fog: 0xfdba74, sunInt: 1.4, sunCol: 0xffd29d, sunPos: [90, 42, 40], hemi: 0.65, lamps: 0.4 },
      day: { sky: 0x38bdf8, fog: 0xbae6fd, sunInt: 2.1, sunCol: 0xfff8e7, sunPos: [80, 140, 60], hemi: 0.9, lamps: 0.0 },
      sunset: { sky: 0xc2410c, fog: 0x9a3412, sunInt: 1.3, sunCol: 0xff8c42, sunPos: [-95, 36, 45], hemi: 0.55, lamps: 0.7 },
      night: { sky: 0x050b16, fog: 0x071324, sunInt: 0.25, sunCol: 0x60a5fa, sunPos: [40, 110, -40], hemi: 0.22, lamps: 1.5 },
    };
    const p = presets[mode] || presets.day;
    this.scene.background = new THREE.Color(p.sky);
    this.scene.fog = new THREE.Fog(p.fog, 95, 440);
    this.sun.intensity = p.sunInt;
    this.sun.color.setHex(p.sunCol);
    this.sun.position.set(...p.sunPos);
    this.hemi.intensity = p.hemi;
    for (const l of this.streetLights) l.intensity = p.lamps;
  }
}
