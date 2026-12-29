import { useState } from 'react';
import { type SharedValue, useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** How far a list moves before other rows are drawn, so that there are never many at once. */
const STEP = 160;

/** How far a long list has been moved, for drawing only what is near the screen. */
export function useMoved(scrolled: SharedValue<number>) {
  const [step, setStep] = useState(0);
  useAnimatedReaction(
    () => Math.max(0, Math.floor(scrolled.get() / STEP)),
    (now, before) => {
      if (now !== before) scheduleOnRN(setStep, now);
    }
  );
  return step * STEP;
}
