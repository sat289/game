export class BusPhysics {
  constructor(spec) {
    this.setSpec(spec);
    this.reset();
  }

  setSpec(spec) {
    this.maxSpeedMs = ((spec?.maxSpeed || 95) / 3.6);
    this.accelRate = (spec?.accel || 14) * 0.55;
    this.brakeRate = (spec?.brake || 25) * 0.72;
    this.steerRate = spec?.steerSpeed || 1.75;
    this.fuelCapacity = spec?.fuelTank || 100;
  }

  reset(x = -5.2, z = -175, rotY = 0) {
    this.x = x;
    this.z = z;
    this.rotY = rotY;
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
    this.odometerMeters = 0;
  }

  step(input, dt) {
    const prevSpeed = this.speedMs;
    const throttle = (this.engineOn && this.fuel > 0 && !this.handbrake) ? input.gas : 0;
    const brake = input.brake;
    const revPedal = (this.engineOn && this.fuel > 0 && !this.handbrake) ? input.reverse : 0;

    // Effective gear logic (supports automatic + dedicated reverse pedal)
    if (this.gear === 'P' || this.handbrake) {
      this.speedMs *= Math.max(0, 1 - dt * 6.5);
    } else if (revPedal > 0.1 || this.gear === 'R') {
      const rPush = Math.max(revPedal, this.gear === 'R' ? throttle : 0);
      this.speedMs -= rPush * this.accelRate * 0.55 * dt;
      this.speedMs = Math.max(-this.maxSpeedMs * 0.3, this.speedMs);
    } else if (this.gear === 'D') {
      this.speedMs += throttle * this.accelRate * dt;
      this.speedMs = Math.min(this.maxSpeedMs, this.speedMs);
    }

    // Air braking
    if (brake > 0.05) {
      const sign = Math.sign(this.speedMs);
      this.speedMs -= sign * brake * this.brakeRate * dt;
      if (Math.sign(this.speedMs) !== sign) this.speedMs = 0;
    }

    // Natural rolling drag (heavy Indian bus inertia)
    const drag = 1 - Math.min(0.9, dt * 0.42);
    this.speedMs *= drag;
    if (Math.abs(this.speedMs) < 0.04 && throttle === 0 && revPedal === 0) this.speedMs = 0;

    // Smooth steering response
    const targetSteer = input.steer * 0.65;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * 7);

    // Turning scales with bus wheelbase & speed
    const turnFactor = Math.min(1, Math.abs(this.speedMs) / 4.5);
    const dirSign = this.speedMs >= 0 ? 1 : -1;
    this.rotY -= this.steerAngle * this.steerRate * turnFactor * dirSign * dt;

    // Integrate position
    const dx = Math.sin(this.rotY) * this.speedMs * dt;
    const dz = Math.cos(this.rotY) * this.speedMs * dt;
    this.x = Math.max(-210, Math.min(210, this.x + dx));
    this.z = Math.max(-210, Math.min(410, this.z + dz));
    this.odometerMeters += Math.hypot(dx, dz);

    // Fuel consumption & RPM
    if (this.engineOn) {
      const load = Math.abs(throttle) + Math.abs(revPedal);
      this.fuel = Math.max(0, this.fuel - (0.04 + load * 0.24) * dt);
      this.rpm = Math.round(780 + (Math.abs(this.speedMs) / this.maxSpeedMs) * 2100 + load * 450);
      this.engineTemp = Math.min(98, 80 + (this.rpm - 800) / 140);
    } else {
      this.rpm = 0;
    }
    this.lastAccel = (this.speedMs - prevSpeed) / Math.max(0.001, dt);
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speedMs) * 3.6);
  }
}
