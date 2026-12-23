import { createContext, use, useEffect, useRef, useState } from 'react';
import type { ViewInstance } from 'react-native';

type Lines = Map<ViewInstance, (isAlone: boolean) => void>;

/** Lines between the rows of a list, each with what hides it. */
export const LinesContext = createContext<Lines | null>(null);

/** How far a large title of its own moves the content down, for what stands at the same height on every screen. */
export const TitleHeightContext = createContext(0);

/** The `ref` of a line between rows, and whether to hide it. */
export function useLine() {
  const lines = use(LinesContext);
  const line = useRef<ViewInstance>(null);
  const [isAlone, setIsAlone] = useState(false);
  useEffect(() => {
    const view = line.current;
    if (!view || !lines) return;
    lines.set(view, setIsAlone);
    return () => {
      lines.delete(view);
    };
  }, [lines]);
  return { line, isAlone };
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
      for (const [line, setIsAlone] of lines) setIsAlone(line.getBoundingClientRect().top < from + TEXT_TO_LINE);
    });
  };
  return { lines, check };
}

/** As much of the text above a line as makes it a row again. */
const TEXT_TO_LINE = 26;
