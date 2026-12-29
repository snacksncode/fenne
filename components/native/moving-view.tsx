import { type ComponentProps, createContext, type ReactNode, type RefObject, use, useEffect, useRef, useState } from 'react';
import Animated from 'react-native-reanimated';

type Shown = { isOpening: boolean; rows: ReadonlySet<string> };
const Before = createContext<{ shown: RefObject<Shown>; isSettled: boolean } | null>(null);
const none: ReadonlySet<string> = new Set();

/** How long a screen measures itself after it was opened, in ms. */
const SETTLES = 150;

type Props = {
  /** Of a whole screen: does anybody see it. Until it is seen and has measured itself, nothing in it moves, also when something changes its place. */
  isShown?: boolean;
  /** A long list draws its rows while it is scrolled, so it gives the names of all of them, also of those that are not drawn yet, because scrolling to a row is not its coming. */
  rows?: ReadonlySet<string>;
  /** Nothing in it moves, as in a search: results change with every letter, so they are simply there. It has to be known before the first change, because what goes away does it as it was drawn the last time. */
  isStill?: boolean;
  children: ReactNode;
};
/** What is in it from the beginning is simply there. Only what comes later has its `entering`. Every screen is in one, so nothing jumps when it opens. It is ours, because `skipEntering` of Reanimated does nothing in this version: it asks for its context before React has given it. */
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

/** An `Animated.View` that comes, goes or changes its place. Everything that does goes through it, because only it knows whether the screen has settled. `row` is its name in the `rows` of a `Still`. */
export function MovingView({ entering, exiting, layout, row, ...props }: ComponentProps<typeof Animated.View> & { row?: string }) {
  const before = use(Before);
  const isSettled = before?.isSettled ?? true;
  const [isStill] = useState(() => !isSettled || (!!before && (before.shown.current.isOpening || (row !== undefined && before.shown.current.rows.has(row)))));
  return <Animated.View {...props} entering={isStill ? undefined : entering} exiting={isSettled ? exiting : undefined} layout={isSettled ? layout : undefined} />;
}
