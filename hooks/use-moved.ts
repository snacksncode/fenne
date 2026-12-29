import { useState } from 'react';
import { type SharedValue, useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** How far a list moves before other rows are drawn, so that there are never many at once. */
const STEP = 160;

/** How far a long list has been moved, for drawing only what is near the screen. With another `choice` it begins from the top. */
export function useMoved(scrolled: SharedValue<number>, choice?: string) {
  const [step, setStep] = useState(0);
  const [shown, setShown] = useState(choice);
  if (choice !== shown) {
    setShown(choice);
    setStep(0);
  }
  useAnimatedReaction(
    () => Math.max(0, Math.floor(scrolled.get() / STEP)),
    (now, before) => {
      if (before === null ? now > 0 : now !== before) scheduleOnRN(setStep, now);
    }
  );
  return step * STEP;
}
