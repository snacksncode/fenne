import { FlashList, type FlashListProps, type FlashListRef } from '@shopify/flash-list';
import { useCallback, useLayoutEffect, useRef } from 'react';
import type { PageScroll } from '@/components/native/page';

type Props<Item> = Omit<FlashListProps<Item>, keyof PageScroll | 'keyExtractor' | 'maintainVisibleContentPosition'> & {
  data: Item[];
  keyExtractor: (item: Item) => string;
  scroll: PageScroll;
  /** The offset of the very top. */
  top: number;
  /** Another one goes back to the top. */
  resetKey?: unknown;
};

/** More than a row with its aisle, which one person can remove. */
const MANY = 2;
/** Hardly moved is still the top. */
const NEAR = 20;

/**
 * A long list whose rows also come from somebody else. They do not move what is being read, but at the very top the new
 * ones have to be seen. The list could do it by itself, but it counts also the rows under the bar and can stop past its
 * end, where there is nothing.
 */
export function SteadyList<Item>({ data, scroll, top, resetKey, ...props }: Props<Item>) {
  const { keyExtractor } = props;
  const list = useRef<FlashListRef<Item>>(null);
  const offset = useRef(top);
  /** The first row under the bar and its place. Empty at the top. */
  const anchor = useRef<{ key: string; y: number } | null>(null);
  const before = useRef({ length: data.length, resetKey });

  const setAnchor = () => {
    anchor.current = null;
    if (!list.current || offset.current <= top + NEAR) return;
    const start = offset.current - top - list.current.getFirstItemOffset();
    for (const [index, item] of data.entries()) {
      const place = list.current.getLayout(index);
      if (!place || place.y < start) continue;
      anchor.current = { key: keyExtractor(item), y: place.y };
      return;
    }
  };
  const keepPlace = () => {
    const kept = anchor.current;
    if (!kept) return;
    const index = data.findIndex((item) => keyExtractor(item) === kept.key);
    const place = index < 0 ? undefined : list.current?.getLayout(index);
    if (!place) return setAnchor();
    if (place.y === kept.y) return;
    offset.current += place.y - kept.y;
    anchor.current = { key: kept.key, y: place.y };
    list.current?.scrollToOffset({ offset: offset.current, animated: false });
  };

  useLayoutEffect(() => {
    const isReset = resetKey !== before.current.resetKey || data.length < before.current.length - MANY;
    before.current = { length: data.length, resetKey };
    if (!isReset) return;
    anchor.current = null;
    offset.current = top;
    list.current?.scrollToOffset({ offset: top, animated: false });
  }, [data.length, resetKey, top]);

  const { ref: giveToPage } = scroll;
  // Always the same one, because a new one would be called on every drawing.
  const ref = useCallback(
    (next: FlashListRef<Item> | null) => {
      list.current = next;
      giveToPage(next);
    },
    [giveToPage]
  );

  return (
    <FlashList
      {...scroll}
      {...props}
      ref={ref}
      data={data}
      maintainVisibleContentPosition={{ disabled: true }}
      onCommitLayoutEffect={keepPlace}
      onScroll={(event) => {
        scroll.onScroll?.(event);
        offset.current = event.nativeEvent.contentOffset.y;
        setAnchor();
      }}
    />
  );
}
