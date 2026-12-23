import { View, type DimensionValue } from 'react-native';
import { createStyles } from '@/hooks/use-styles';

/** In the place of a value that is still being fetched, next to texts that are already known. */
export function Blank({ width = 48, height = 12 }: { width?: DimensionValue; height?: number }) {
  return <View style={[useStyles().blank, { width, height, borderRadius: Math.min(height / 2, 10) }]} />;
}

const useStyles = createStyles((colors) => ({ blank: { backgroundColor: colors.control } }));
