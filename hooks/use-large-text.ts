import { useWindowDimensions } from 'react-native';

/** The text is so large for this screen that things usually side by side have to go one under another. */
export function useLargeText() {
  const { width, fontScale } = useWindowDimensions();
  return width / fontScale < 336;
}
