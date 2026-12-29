import { useEffect, useRef } from 'react';
import { Platform, type TextInputInstance } from 'react-native';

const isIos = Platform.OS === 'ios';

/**
 * Instead of `autoFocus` in a field that comes in place of another one with the cursor. iOS uses the old field again, and it
 * gives the cursor back a moment after the new one took it. The keyboard would then stay without a field. Android is the
 * other way round: there only `autoFocus` waits until the field is on the screen, and without that no keyboard comes.
 */
export function useFocus() {
  const ref = useRef<TextInputInstance>(null);
  useEffect(() => {
    if (isIos) ref.current?.focus();
  }, []);
  return { ref, autoFocus: !isIos };
}
