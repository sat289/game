import * as THREE from 'three';

export class WeatherSystem {
  constructor(scene, audio, qualityProfile) {
    this.scene = scene;
    this.audio = audio;
    this.type = 'clear';
    this.rainCount = qualityProfile.rainCount || 350;
    this.rainPoints = null;
    this.thunderTimer = 5;
    this.flashEl = document.getElementById('screen-flash');
    this._buildRain();
  }

  _buildRain() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = Math.random() * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xa5f3fc, size: 0.35, transparent: true, opacity: 0.72 });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  setWeather(type, roadMaterials = []) {
    this.type = type;
    const rainy = type === 'rain' || type === 'heavy_rain' || type === 'thunderstorm';
    this.rainPoints.visible = rainy;
    this.audio.setRain(rainy);
    for (const m of roadMaterials) {
      m.roughness = rainy ? 0.18 : 0.78;
      m.metalness = rainy ? 0.35 : 0.05;
    }
    if (type === 'fog' && this.scene.fog) {
      this.scene.fog.near = 25;
      this.scene.fog.far = 145;
    }
  }

  update(dt, busPos) {
    if (!this.rainPoints.visible) return;
    const pos = this.rainPoints.geometry.attributes.position;
    const fall = this.type === 'heavy_rain' || this.type === 'thunderstorm' ? 46 : 30;
    for (let i = 0; i < this.rainCount; i++) {
      let y = pos.getY(i) - fall * dt;
      if (y < 0) y = 36 + Math.random() * 8;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    this.rainPoints.position.set(busPos.x, 0, busPos.z);

    if (this.type === 'thunderstorm') {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
        this.thunderTimer = 7 + Math.random() * 10;
        this.audio.playSfx('env_thunder', 'env');
        if (this.flashEl) {
          this.flashEl.style.background = 'rgba(224,242,254,0.45)';
          this.flashEl.style.opacity = '1';
          setTimeout(() => { this.flashEl.style.opacity = '0'; }, 140);
        }
      }
    }
  }
}
