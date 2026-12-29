import { useEffect, useRef } from 'react';
import { Platform, type TextInputInstance } from 'react-native';

const isIos = Platform.OS === 'ios';

export function useFocus() {
  const ref = useRef<TextInputInstance>(null);
  useEffect(() => {
    if (isIos) ref.current?.focus();
  }, []);
  return { ref, autoFocus: !isIos };
}
