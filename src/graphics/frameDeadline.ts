// Carry fractional refresh intervals forward so a 60 FPS target does not
// become 45 FPS on a 90 Hz display or 48 FPS on a 144 Hz display.
export function frameDeadline(now: number, deadline: number, interval: number) {
  if (deadline && now < deadline - 1) return null;
  if (!deadline || now - deadline >= interval) return now + interval;
  return deadline + interval;
}
