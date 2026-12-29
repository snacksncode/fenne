import { type ComponentRef, useLayoutEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, View } from 'react-native';

/**
 * The size of a view on which the place of something else depends. It is known before anybody sees the screen, and
 * `onLayout` alone tells it one frame too late, so that everything jumps. Give the view both `ref` and `onLayout`.
 */
export function useSize() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const update = (width: number, height: number) => setSize((now) => (now.width === width && now.height === height ? now : { width, height }));
  useLayoutEffect(() => ref.current?.measure((_x, _y, width, height) => update(width, height)), []);
  return { ...size, place: { ref, onLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => update(layout.width, layout.height) } };
}
