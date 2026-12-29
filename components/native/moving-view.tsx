import { type ComponentProps, createContext, type ReactNode, type RefObject, use, useEffect, useRef, useState } from 'react';
import Animated from 'react-native-reanimated';

type Shown = { isOpening: boolean; rows: ReadonlySet<string> };
const Before = createContext<{ shown: RefObject<Shown>; isSettled: boolean } | null>(null);
const none: ReadonlySet<string> = new Set();

const SETTLES = 150;

type Props = {
  isShown?: boolean;
  rows?: ReadonlySet<string>;
  isStill?: boolean;
  children: ReactNode;
};
export function Still({ isShown, rows = none, isStill, children }: Props) {
  const outer = use(Before);
  const isScreen = isShown !== undefined;
  const [hasSettled, setHasSettled] = useState(false);
  const shown = useRef<Shown>({ isOpening: true, rows: none });
  useEffect(() => {
    shown.current = { isOpening: false, rows };
  }, [rows]);
  useEffect(() => {
    if (!isShown) return;
    const settling = setTimeout(() => setHasSettled(true), SETTLES);
    return () => clearTimeout(settling);
  }, [isShown]);
  return <Before value={{ shown, isSettled: !isStill && (isScreen ? hasSettled : (outer?.isSettled ?? true)) }}>{children}</Before>;
}

export function MovingView({ entering, exiting, layout, row, ...props }: ComponentProps<typeof Animated.View> & { row?: string }) {
  const before = use(Before);
  const isSettled = before?.isSettled ?? true;
  const [isStill] = useState(() => !isSettled || (!!before && (before.shown.current.isOpening || (row !== undefined && before.shown.current.rows.has(row)))));
  return <Animated.View {...props} entering={isStill ? undefined : entering} exiting={isSettled ? exiting : undefined} layout={isSettled ? layout : undefined} />;
}

export const FloatingView = Animated.View;
