import { ActivityIndicator, type ActivityIndicatorProps } from 'react-native';
import { useColors } from '@/hooks/use-styles';

export function Spinner(props: ActivityIndicatorProps) {
  const c = useColors();
  return <ActivityIndicator color={c.onSurfaceMuted} {...props} />;
}
