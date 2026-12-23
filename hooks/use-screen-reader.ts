import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

let isOn = false;

const subscribe = (onChange: () => void) => {
  const set = (next: boolean) => {
    isOn = next;
    onChange();
  };
  void AccessibilityInfo.isScreenReaderEnabled().then(set);
  const listener = AccessibilityInfo.addEventListener('screenReaderChanged', set);
  return () => listener.remove();
};

/** VoiceOver or TalkBack reads the screen from the top. */
export const useScreenReader = () => useSyncExternalStore(subscribe, () => isOn);
