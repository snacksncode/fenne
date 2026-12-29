import { useEffect, useRef, useState } from 'react';

const WAIT = 500;
const LEAST = 200;

export function useDelayed(isOn: boolean, patience = WAIT): boolean {
  const [isShown, setIsShown] = useState(false);
  const shownAt = useRef(0);
  useEffect(() => {
    if (isOn === isShown) return;
    const wait = isOn ? patience : Math.max(shownAt.current + LEAST - Date.now(), 0);
    const timer = setTimeout(() => {
      if (isOn) shownAt.current = Date.now();
      setIsShown(isOn);
    }, wait);
    return () => clearTimeout(timer);
  }, [isOn, isShown, patience]);
  return isShown;
}
