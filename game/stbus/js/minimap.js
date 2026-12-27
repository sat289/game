export class MinimapRenderer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
  }

  render(physics, stops, targetStop, trafficAgents) {
    if (!this.ctx) return;
    const c = this.ctx, w = this.canvas.width, h = this.canvas.height;
    c.fillStyle = '#031219';
    c.fillRect(0, 0, w, h);

    const cx = w / 2, cy = h / 2, scale = 0.24;
    const toMap = (wx, wz) => [cx + (wx - physics.x) * scale, cy - (wz - physics.z) * scale];

    // Main North-South Road & Cross Road
    c.strokeStyle = '#334155';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(...toMap(0, -210));
    c.lineTo(...toMap(0, 410));
    c.moveTo(...toMap(-160, 120));
    c.lineTo(...toMap(160, 120));
    c.stroke();

    // Stops
    for (const s of stops) {
      const [mx, my] = toMap(s.x, s.z);
      c.fillStyle = targetStop && targetStop.id === s.id ? '#32FFDC' : (s.type === 'fuel' ? '#f97316' : '#94a3b8');
      c.beginPath();
      c.arc(mx, my, targetStop && targetStop.id === s.id ? 5 : 3.2, 0, Math.PI * 2);
      c.fill();
    }

    // Traffic dots
    c.fillStyle = '#facc15';
    for (const a of trafficAgents) {
      const [tx, ty] = toMap(a.mesh.position.x, a.mesh.position.z);
      c.fillRect(tx - 1.5, ty - 1.5, 3, 3);
    }

    // Player Bus Arrow
    c.save();
    c.translate(cx, cy);
    c.rotate(physics.rotY);
    c.fillStyle = '#32FFDC';
    c.beginPath();
    c.moveTo(0, -7);
    c.lineTo(5, 6);
    c.lineTo(-5, 6);
    c.closePath();
    c.fill();
    c.restore();
  }
}
