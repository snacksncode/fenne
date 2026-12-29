import { useWindowDimensions } from 'react-native';

export function useLargeText() {
  const { width, fontScale } = useWindowDimensions();
  return width / fontScale < 336;
}
