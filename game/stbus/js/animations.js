export class AnimationManager {
  updateBusAnimations(vehicle, physics, dt) {
    // Smooth sliding door animation
    const targetDoor = vehicle.doorOpen ? -1.05 : 0.0;
    vehicle.doorOffset += (targetDoor - vehicle.doorOffset) * Math.min(1, dt * 6);
    if (vehicle.parts.door) {
      vehicle.parts.door.position.z = vehicle.baseDoorZ + vehicle.doorOffset;
    }

    // Wheel rotation & front steering angle
    const spin = (physics.speedMs / 0.54) * dt;
    for (const w of vehicle.parts.wheels) {
      w.rotation.x += spin;
    }
    if (vehicle.parts.wheelFL) vehicle.parts.wheelFL.rotation.y = physics.steerAngle * 0.55;
    if (vehicle.parts.wheelFR) vehicle.parts.wheelFR.rotation.y = physics.steerAngle * 0.55;

    // Subtle heavy bus suspension roll & pitch
    if (vehicle.parts.body) {
      const targetRoll = -physics.steerAngle * (physics.speedMs * 0.008);
      const targetPitch = -physics.lastAccel * 0.004;
      vehicle.parts.body.rotation.z += (targetRoll - vehicle.parts.body.rotation.z) * Math.min(1, dt * 6);
      vehicle.parts.body.rotation.x += (targetPitch - vehicle.parts.body.rotation.x) * Math.min(1, dt * 6);
    }
  }

  updatePassengerWalk(mesh, t) {
    mesh.position.y = Math.abs(Math.sin(t * 7)) * 0.09;
    mesh.rotation.z = Math.sin(t * 7) * 0.06;
  }
}
