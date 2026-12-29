import { useEffect } from 'react';
import { Keyboard, Platform } from 'react-native';

/** On Android going back hides the keyboard but leaves the cursor in the field, and everything that waits for the end of writing would wait on. */
export function useLeaveField() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = Keyboard.addListener('keyboardDidHide', Keyboard.dismiss);
    return () => subscription.remove();
  }, []);
}
