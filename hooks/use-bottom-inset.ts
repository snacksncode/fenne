import { Platform } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';

/** Of the screen itself. In a tab iOS adds the height of its own tab bar, which would then be counted twice. The app is always upright, so it never changes. */
export function useBottomInset() {
  const { bottom } = useSafeAreaInsets();
  return Platform.OS === 'ios' ? (initialWindowMetrics?.insets.bottom ?? bottom) : bottom;
}
