import { useEffect, useRef, useState } from 'react';

/** A shorter wait shows nothing at all. */
const WAIT = 500;
/** What has appeared stays at least so long, or it would blink. */
const LEAST = 200;

/** For a spinner: true only when `isOn` lasts, and then never just for a blink. A skeleton has nothing to wait for. */
export function useDelayed(isOn: boolean): boolean {
  const [isShown, setIsShown] = useState(false);
  const shownAt = useRef(0);
  useEffect(() => {
    if (isOn === isShown) return;
    const wait = isOn ? WAIT : Math.max(shownAt.current + LEAST - Date.now(), 0);
    const timer = setTimeout(() => {
      if (isOn) shownAt.current = Date.now();
      setIsShown(isOn);
    }, wait);
    return () => clearTimeout(timer);
  }, [isOn, isShown]);
  return isShown;
}
