import { useEffect, useState } from 'react';

export const FIRST_PAUSE = 800;

const waiting: (() => void)[] = [];
let isRunning = false;
function runNext() {
  const turn = waiting.shift();
  isRunning = !!turn;
  if (!turn) return;
  turn();
  setTimeout(() => requestIdleCallback(runNext));
}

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

export function useIdleTurn(isNeeded: boolean, pause: number) {
  const [isDrawn, setIsDrawn] = useState(isNeeded);
  if (isNeeded && !isDrawn) setIsDrawn(true);
  useEffect(() => (isDrawn ? undefined : inIdleTurn(() => setIsDrawn(true), pause)), [isDrawn, pause]);
  return isDrawn;
}

const SETTLED = 300;

export function useWhenIdle<T>(value: T, isNeeded: boolean) {
  const [kept, keep] = useState({ value });
  if (isNeeded && kept.value !== value) keep({ value });
  const isOld = !isNeeded && kept.value !== value;
  useEffect(() => (isOld ? inIdleTurn(() => keep({ value }), SETTLED) : undefined), [isOld, value]);
  return isNeeded ? value : kept.value;
}
