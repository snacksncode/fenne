import { Platform } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';

export function useBottomInset() {
  const { bottom } = useSafeAreaInsets();
  return Platform.OS === 'ios' ? (initialWindowMetrics?.insets.bottom ?? bottom) : bottom;
}
