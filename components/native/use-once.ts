import { useRef } from 'react';

/** Longer than between the two touches of a double one, and than a screen needs to show that it is busy. */
const AGAIN_AFTER = 500;

/**
 * For a button that sends: another touch does nothing right after the first one, before React draws the button as busy,
 * nor until the promise of `onPress` ends, if it gives one.
 */
export function useOnce(onPress: () => unknown) {
  const isLocked = useRef(false);
  return () => {
    if (isLocked.current) return;
    isLocked.current = true;
    run(onPress, () => {
      isLocked.current = false;
    });
  };
}

function run(onPress: () => unknown, unlock: () => void) {
  const pause = new Promise((resolve) => setTimeout(resolve, AGAIN_AFTER));
  let result: unknown;
  try {
    result = onPress();
  } finally {
    // Also after an error, or the button would never work again.
    void Promise.allSettled([pause, result]).then(unlock);
  }
}
