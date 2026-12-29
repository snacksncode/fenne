import { type ComponentRef, useLayoutEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, View } from 'react-native';

export function useSize() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const update = (width: number, height: number) => setSize((now) => (now.width === width && now.height === height ? now : { width, height }));
  useLayoutEffect(() => ref.current?.measure((_x, _y, width, height) => update(width, height)), []);
  return { ...size, place: { ref, onLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => update(layout.width, layout.height) } };
}
