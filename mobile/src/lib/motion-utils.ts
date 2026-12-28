export type MotionVector = { x: number; y: number; z: number }

export function getRepMotionIntensity(acceleration: MotionVector, rotation: MotionVector) {
  const accelerationMagnitude = Math.sqrt(acceleration.x ** 2 + acceleration.y ** 2 + acceleration.z ** 2)
  const rotationMagnitude = Math.sqrt(rotation.x ** 2 + rotation.y ** 2 + rotation.z ** 2)
  return Math.max(Math.abs(accelerationMagnitude - 1), rotationMagnitude * 0.2)
}

export function shouldCountMotionCycle(startedAt: number, finishedAt: number, lastRepAt: number) {
  const duration = finishedAt - startedAt
  return duration >= 250 && finishedAt - lastRepAt >= 450
}
