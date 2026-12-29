import { ActivityIndicator, type ActivityIndicatorProps } from 'react-native';
import { useColors } from '@/hooks/use-styles';

/** For a place without a colour of its own. Without one Android would draw it in the colour of the system. */
export function Spinner(props: ActivityIndicatorProps) {
  const c = useColors();
  return <ActivityIndicator color={c.onSurfaceMuted} {...props} />;
}
