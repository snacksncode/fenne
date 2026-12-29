import { useRef } from 'react';

const AGAIN_AFTER = 500;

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
    void Promise.allSettled([pause, result]).then(unlock);
  }
}
