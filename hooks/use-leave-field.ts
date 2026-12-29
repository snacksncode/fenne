import { useEffect } from 'react';
import { Keyboard, Platform } from 'react-native';

export function useLeaveField() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = Keyboard.addListener('keyboardDidHide', Keyboard.dismiss);
    return () => subscription.remove();
  }, []);
}
