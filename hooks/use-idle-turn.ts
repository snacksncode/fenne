import { useEffect, useState } from 'react';

/** The first screen gets this long for itself. */
export const FIRST_PAUSE = 800;

const waiting: (() => void)[] = [];
let isRunning = false;
function runNext() {
  const turn = waiting.shift();
  isRunning = !!turn;
  if (!turn) return;
  turn();
  // The next one only once this one has been drawn.
  setTimeout(() => requestIdleCallback(runNext));
}

/** Does it while the phone has nothing else to do, one such thing after another. `pause` is how long it waits before that. Gives back what cancels it. */
export function inIdleTurn(turn: () => void, pause: number) {
  const timer = setTimeout(() => {
    waiting.push(turn);
    if (isRunning) return;
    isRunning = true;
    requestIdleCallback(runNext);
  }, pause);
  return () => {
    clearTimeout(timer);
    const at = waiting.indexOf(turn);
    if (at >= 0) waiting.splice(at, 1);
  };
}

/** Whether it is time to draw something that nobody sees yet: at once with `isNeeded`, otherwise in its idle turn. So the first visit is as quick as the next ones. */
export function useIdleTurn(isNeeded: boolean, pause: number) {
  const [isDrawn, setIsDrawn] = useState(isNeeded);
  if (isNeeded && !isDrawn) setIsDrawn(true);
  useEffect(() => (isDrawn ? undefined : inIdleTurn(() => setIsDrawn(true), pause)), [isDrawn, pause]);
  return isDrawn;
}

/** How long somebody has to stop writing first. */
const SETTLED = 300;

/** The newest value at once with `isNeeded`, otherwise in its idle turn. */
export function useWhenIdle<T>(value: T, isNeeded: boolean) {
  const [kept, keep] = useState({ value });
  if (isNeeded && kept.value !== value) keep({ value });
  const isOld = !isNeeded && kept.value !== value;
  useEffect(() => (isOld ? inIdleTurn(() => keep({ value }), SETTLED) : undefined), [isOld, value]);
  return isNeeded ? value : kept.value;
}
