import { GlassView } from 'expo-glass-effect';
import { View, type ViewProps } from 'react-native';
import { useGlass } from '@/hooks/use-glass';
import { createStyles, useColors } from '@/hooks/use-styles';

type Props = ViewProps & {
  /** The system's own reaction to a touch, for glass that is a button. */
  isInteractive?: boolean;
};

/**
 * Only for bars and buttons that float above the content. Neither the glass nor its parents may have an opacity
 * below 1, because the system then stops drawing it.
 */
export function Glass({ isInteractive, style, ...props }: Props) {
  const styles = useStyles();
  const colors = useColors();
  if (useGlass()) return <GlassView {...props} tintColor={colors.glass} isInteractive={isInteractive} style={style} />;
  return <View {...props} style={[styles.solid, style]} />;
}

const useStyles = createStyles((colors) => ({
  solid: { backgroundColor: colors.bar, boxShadow: '0 1px 3px #00000033, 0 4px 10px #0000001a' },
}));
