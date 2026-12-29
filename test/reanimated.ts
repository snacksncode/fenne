import { createElement, Fragment, type ReactNode, useRef, useState } from 'react';

/** Reanimated without its native part, for the tests of whole screens. Everything stands still. */
const chain: object = new Proxy({}, { get: () => () => chain });
const shared = <Value>(first: Value) => {
  let value = first;
  return { get: () => value, set: (next: Value) => void (value = next) };
};
const same = (to: unknown) => to;

type ListProps = { data: unknown[]; renderItem: (row: { item: unknown; index: number }) => ReactNode; ListEmptyComponent?: ReactNode };
const FlatList = ({ data, renderItem, ListEmptyComponent }: ListProps) =>
  data.length ? data.map((item, index) => createElement(Fragment, { key: index }, renderItem({ item, index }))) : ListEmptyComponent;

export default { FlatList, View: 'View', ScrollView: 'ScrollView', Text: 'Text', createAnimatedComponent: same };
export const LayoutAnimationConfig = 'View';
export const [FadeIn, FadeOut, LinearTransition, SlideInDown, SlideOutDown, ZoomIn] = Array<object>(6).fill(chain);
export class Keyframe { duration() { return this; } }
export const cubicBezier = () => '';
export const Extrapolation = { CLAMP: 'clamp' };
export const Easing = { bezier: () => same };
export const useAnimatedStyle = () => ({});
export const useAnimatedReaction = () => {};
export const useAnimatedProps = () => ({});
export const useDerivedValue = <Value>(first: () => Value) => useSharedValue(first());
export const useAnimatedScrollHandler = () => () => {};
export const useFrameCallback = () => ({ setActive: () => {} });
export const scrollTo = () => {};
export const useAnimatedRef = () => useRef(null);
export const useSharedValue = <Value>(first: Value) => useState(() => shared(first))[0];
export const useScrollOffset = () => useSharedValue(0);
export const useReducedMotion = () => true;
export const [interpolate, interpolateColor] = [() => 0, () => ''];
export const [withTiming, withSpring, withRepeat] = [same, same, same];
export const cancelAnimation = () => {};
export const withDelay = (_: number, to: unknown) => to;
export const withSequence = (...all: unknown[]) => all.at(-1);
