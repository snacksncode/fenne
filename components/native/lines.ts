import { createContext, use, useEffect, useRef, useState } from 'react';
import type { ViewInstance } from 'react-native';

type Lines = Map<ViewInstance, boolean>;

/** Lines between the rows of a list, and whether each of them is shown. */
export const LinesContext = createContext<Lines | null>(null);

/** The `ref` of a line between rows. */
export function useLine() {
  const lines = use(LinesContext);
  const line = useRef<ViewInstance>(null);
  useEffect(() => {
    const view = line.current;
    if (!view || !lines) return;
    lines.set(view, true);
    return () => {
      lines.delete(view);
    };
  }, [lines]);
  return line;
}

/**
 * For a list that goes under a title: a line whose row is already there does not hang under it alone. `check` belongs
 * to every scroll, with the place where the list starts to be seen.
 */
export function useLonelyLines() {
  const [lines] = useState<Lines>(() => new Map());
  const isWaiting = useRef(false);
  const check = (edge: () => number) => {
    if (isWaiting.current) return;
    isWaiting.current = true;
    requestAnimationFrame(() => {
      isWaiting.current = false;
      const from = edge();
      for (const [line, isShown] of lines) {
        const { top } = line.getBoundingClientRect();
        const isAlone = top < from + TEXT_TO_LINE;
        if (isAlone !== isShown) continue;
        lines.set(line, !isAlone);
        line.setNativeProps({ style: { opacity: isAlone ? 0 : 1 } });
      }
    });
  };
  return { lines, check };
}

/** As much of the text above a line as makes it a row again. */
const TEXT_TO_LINE = 26;
