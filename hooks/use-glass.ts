import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

const isAvailable = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

/** Liquid Glass: iOS 26 and newer, unless the person asked for less transparency. */
export function useGlass() {
  const [isReduced, setIsReduced] = useState(false);
  useEffect(() => {
    if (!isAvailable) return;
    void AccessibilityInfo.isReduceTransparencyEnabled().then(setIsReduced);
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setIsReduced);
    return () => subscription.remove();
  }, []);
  return isAvailable && !isReduced;
}
