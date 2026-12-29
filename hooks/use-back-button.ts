import { useEffect, useEffectEvent } from 'react';
import { BackHandler } from 'react-native';

/** Android's back closes what is open over the screen, before the screen itself. iOS has no such button. */
export function useBackButton(isOpen: boolean, onClose: () => void) {
  const close = useEffectEvent(onClose);
  useEffect(() => {
    if (!isOpen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [isOpen]);
}
