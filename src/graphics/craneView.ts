export interface CraneView {
  rotate(angle: number): void;
  destroy(): void;
}

export interface AnimatedCraneView extends CraneView {
  lowerHook(progress: number): void;
}

export interface QuayView extends AnimatedCraneView {
  moveAlongQuay(position: number): void;
}

export function craneCamera(angle: number, aspect: number) {
  const radius = Math.max(7.25, 9.65 / aspect);
  return { x: Math.sin(angle) * radius, y: 3.8, z: Math.cos(angle) * radius };
}

export const initialCraneAngle = 0.63;
export const craneFieldOfView = 38;
export const craneTarget = { x: 0, y: 1.65, z: 0 };
