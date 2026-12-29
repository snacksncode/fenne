import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

/** iOS 26 and newer. It never changes while the app is open. */
export const hasLiquidGlass = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

/** One listener for all the glass there is. */
let isReduced = false;
const all = new Set<() => void>();
const set = (next: boolean) => {
  if (next === isReduced) return;
  isReduced = next;
  all.forEach((onChange) => onChange());
};
if (hasLiquidGlass) {
  void AccessibilityInfo.isReduceTransparencyEnabled().then(set);
  AccessibilityInfo.addEventListener('reduceTransparencyChanged', set);
}

const subscribe = (onChange: () => void) => {
  all.add(onChange);
  return () => void all.delete(onChange);
};

/** Liquid Glass: iOS 26 and newer, unless the person asked for less transparency. */
export const useGlass = () => useSyncExternalStore(subscribe, () => hasLiquidGlass && !isReduced);
