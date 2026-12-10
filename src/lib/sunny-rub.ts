export type RubTrace = { x: number; direction: number; distance: number; turns: number; extreme: number; strokeStart: number };
export const newRubTrace = (x = 0): RubTrace => ({ x, direction: 0, distance: 0, turns: 0, extreme: x, strokeStart: x });
/** Small horizontal/diagonal strokes count; ordinary vertical scrolling stays with the page. */
export function startsRub(dx: number, dy: number, touches: number) {
  return touches === 1 && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.1;
}
export function traceRub(previous: RubTrace, x: number): RubTrace {
  if (!Number.isFinite(x)) return previous;
  const delta = x - previous.x;
  if (Math.abs(delta) < 2) return previous;
  const next = { ...previous, x, distance: previous.distance + Math.abs(delta) };
  if (!previous.direction) return { ...next, direction: Math.sign(delta), extreme: x };
  const extendsStroke = previous.direction > 0 ? x > previous.extreme : x < previous.extreme;
  if (extendsStroke) return { ...next, extreme: x };
  // Require a real reversal, so a shaky finger cannot trigger a celebration.
  if (Math.abs(x - previous.extreme) >= 8 && Math.abs(previous.extreme - previous.strokeStart) >= 8) {
    return { ...next, direction: -previous.direction, turns: previous.turns + 1, strokeStart: previous.extreme, extreme: x };
  }
  return next;
}
export function completedRub(trace: RubTrace) { return trace.distance >= 48 && trace.turns >= 1; }
