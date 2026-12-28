export class BusPhysics {
  constructor(spec) {
    this.FIXED_DT = 1 / 60;
    this.accumulator = 0;
    this.transmission = 'auto';
    this.colliders = [];
    this.lastCollisionTime = 0;
    this.setSpec(spec);
    this.reset();
  }

  setColliders(colliders) {
    this.colliders = colliders || [];
  }

  setSpec(spec) {
    // Fast, smooth, enjoyable Indian bus driving feel
    this.maxSpeedMs = Math.max(124, spec?.maxSpeed || 124) / 3.6;
    this.accelRate = Math.max(11.5, (spec?.accel || 16) * 0.78);
    this.brakeRate = 24.0;
    this.steerRate = 1.85;
    this.fuelCapacity = spec?.fuelTank || 100;
  }

  reset(x = 6.2, z = -165, rotY = 0) {
    this.x = x;
    this.z = z;
    this.y = 0.03;
    this.rotY = rotY;
    this.prevX = x;
    this.prevZ = z;
    this.prevRotY = rotY;
    this.renderX = x;
    this.renderZ = z;
    this.renderRotY = rotY;
    this.speedMs = 0;
    this.steerAngle = 0;
    this.gear = 'D';
    this.handbrake = false;
    this.engineOn = true;
    this.fuel = 100;
    this.health = 100;
    this.rpm = 800;
    this.engineTemp = 82;
    this.lastAccel = 0;
    this.isBraking = false;
    this.isReversing = false;
    this.odometerMeters = 0;
    this.accumulator = 0;
    this.didCollide = false;
  }

  step(input, rawDt) {
    const clampedDt = Math.min(0.05, Math.max(0, rawDt));
    this.accumulator += clampedDt;
    this.didCollide = false;

    while (this.accumulator >= this.FIXED_DT) {
      this.prevX = this.x;
      this.prevZ = this.z;
      this.prevRotY = this.rotY;
      this._fixedTick(input, this.FIXED_DT);
      this.accumulator -= this.FIXED_DT;
    }

    const alpha = this.accumulator / this.FIXED_DT;
    this.renderX = this.prevX + (this.x - this.prevX) * alpha;
    this.renderZ = this.prevZ + (this.z - this.prevZ) * alpha;
    this.renderRotY = this.prevRotY + (this.rotY - this.prevRotY) * alpha;
  }

  _resolveSolidCollisions() {
    // Check 3 hull spheres along bus centerline (front, center, rear) against every solid house/building box
    const sinR = Math.sin(this.rotY);
    const cosR = Math.cos(this.rotY);
    const radius = 1.48;
    const offsets = [-3.9, 0, 3.9];

    for (const box of this.colliders) {
      for (const off of offsets) {
        const px = this.x + sinR * off;
        const pz = this.z + cosR * off;
        const closestX = Math.max(box.minX, Math.min(px, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(pz, box.maxZ));
        const dx = px - closestX;
        const dz = pz - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          this.didCollide = true;
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            this.x += (dx / dist) * push;
            this.z += (dz / dist) * push;
          } else {
            // Inside box center fallback: push out along shortest axis
            const dLeft = Math.abs(px - box.minX);
            const dRight = Math.abs(box.maxX - px);
            const dBack = Math.abs(pz - box.minZ);
            const dFront = Math.abs(box.maxZ - pz);
            const m = Math.min(dLeft, dRight, dBack, dFront);
            if (m === dLeft) this.x -= (dLeft + radius);
            else if (m === dRight) this.x += (dRight + radius);
            else if (m === dBack) this.z -= (dBack + radius);
            else this.z += (dFront + radius);
          }
          // Dampen speed smoothly on solid wall impact
          this.speedMs *= 0.35;
          if (Math.abs(this.speedMs) > 2.5) {
            this.health = Math.max(15, this.health - 0.8);
          }
        }
      }
    }
  }

  _fixedTick(input, dt) {
    const prevSpeed = this.speedMs;
    const throttle = this.engineOn ? input.gas : 0;
    const brake = input.brake;
    const revPedal = this.engineOn ? input.reverse : 0;

    this.isBraking = brake > 0.08;
    this.isReversing = revPedal > 0.1 && this.speedMs <= 0.2;

    if (revPedal > 0.1) {
      this.gear = 'R';
      this.speedMs -= revPedal * this.accelRate * 0.65 * dt;
      this.speedMs = Math.max(-this.maxSpeedMs * 0.32, this.speedMs);
    } else if (throttle > 0.05) {
      this.gear = 'D';
      const torque = Math.max(0.42, 1 - (Math.abs(this.speedMs) / (this.maxSpeedMs + 0.1)) * 0.5);
      this.speedMs += throttle * this.accelRate * torque * dt;
      if (this.speedMs > this.maxSpeedMs) this.speedMs = this.maxSpeedMs;
    }

    if (brake > 0.05) {
      const s = Math.sign(this.speedMs);
      const stopDelta = brake * this.brakeRate * dt;
      if (Math.abs(this.speedMs) <= stopDelta) this.speedMs = 0;
      else this.speedMs -= s * stopDelta;
    }

    // Smooth rolling resistance
    const drag = 0.24 + Math.abs(this.speedMs) * 0.008;
    this.speedMs *= Math.max(0, 1 - drag * dt);
    if (Math.abs(this.speedMs) < 0.04 && throttle === 0 && revPedal === 0) this.speedMs = 0;

    // Silky speed-sensitive steering
    const speedRatio = Math.min(1, Math.abs(this.speedMs) / this.maxSpeedMs);
    const maxSteer = 0.58 * (1 - speedRatio * 0.45);
    const targetSteer = input.steer * maxSteer;
    const returnRate = Math.abs(input.steer) < 0.05 ? 10.5 : 8.0;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * returnRate);

    const moveRatio = Math.min(1, Math.abs(this.speedMs) / 2.6);
    const dirSign = this.speedMs >= 0 ? 1 : -1;
    this.rotY -= this.steerAngle * this.steerRate * moveRatio * dirSign * dt;

    const dx = Math.sin(this.rotY) * this.speedMs * dt;
    const dz = Math.cos(this.rotY) * this.speedMs * dt;
    this.x = Math.max(-135, Math.min(135, this.x + dx));
    this.z = Math.max(-195, Math.min(390, this.z + dz));

    // Solid House & Building Collision Resolution (bus NEVER goes inside houses!)
    this._resolveSolidCollisions();

    this.y = 0.03;
    this.odometerMeters += Math.hypot(dx, dz);

    const load = Math.abs(throttle) + Math.abs(revPedal);
    const targetRpm = 800 + (Math.abs(this.speedMs) / this.maxSpeedMs) * 2100 + load * 450;
    this.rpm += (targetRpm - this.rpm) * Math.min(1, dt * 7);
    this.lastAccel = (this.speedMs - prevSpeed) / dt;
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speedMs) * 3.6);
  }
}
