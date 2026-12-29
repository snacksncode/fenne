import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

export const hasLiquidGlass = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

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

export const useGlass = () => useSyncExternalStore(subscribe, () => hasLiquidGlass && !isReduced);
