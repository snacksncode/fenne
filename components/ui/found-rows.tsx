import { type ReactNode, startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type ScrollViewInstance, StyleSheet, View } from 'react-native';
import Animated, { type ScrollHandlerProcessed } from 'react-native-reanimated';

/** What fits over the keyboard. The rest comes right after it. */
const FIRST = 8;

type Props<Item> = {
  items: Item[];
  keyOf: (item: Item) => string;
  children: (item: Item, index: number) => ReactNode;
  /** What it was found by. Another one is shown from the beginning. */
  query: string;
  /** The best one is right above the field and the others go up from it. */
  isRising?: boolean;
  /** Free space, from `useSheetSpace`. */
  underHeader: ReactNode;
  underFloating: ReactNode;
  onScroll?: ScrollHandlerProcessed;
};

/** What a search has found, when it is only a few rows. They change with every letter, so they are simply there, and the ones that still fit are not drawn anew. */
export function FoundRows<Item>({ items, keyOf, children, query, isRising, underHeader, underFloating, onScroll }: Props<Item>) {
  const scroll = useRef<ScrollViewInstance>(null);
  useLayoutEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [query]);
  const keys = items.map(keyOf);
  // What was drawn before stays, and of the rest first only what is seen.
  const [drawn, setDrawn] = useState<string[]>([]);
  const isAll = keys.every((key, index) => index < FIRST || drawn.includes(key));
  useEffect(() => {
    if (isAll) return;
    const frame = requestAnimationFrame(() => startTransition(() => setDrawn(keys)));
    return () => cancelAnimationFrame(frame);
  }, [isAll, keys]);
  const way = isRising && s.rising;
  return (
    <Animated.ScrollView
      ref={scroll}
      onScroll={onScroll}
      showsVerticalScrollIndicator={false}
      automaticallyAdjustsScrollIndicatorInsets={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      style={way}
    >
      {isRising ? underFloating : underHeader}
      {items.map((item, index) => {
        const key = keys[index]!;
        return (index < FIRST || drawn.includes(key)) && <View key={key} style={way}>{children(item, index)}</View>;
      })}
      {isRising ? underHeader : underFloating}
    </Animated.ScrollView>
  );
}

const s = StyleSheet.create({
  rising: { transform: [{ scaleY: -1 }] },
});
