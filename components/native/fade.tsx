import { StyleSheet, View } from 'react-native';
import { createStyles } from '@/hooks/use-styles';

/** Under the glass at the bottom, so that no row can be read through it. The first thing in what floats. */
export function Fade() {
  const styles = useStyles();
  return <View pointerEvents="none" style={styles.fade} />;
}

const REACH = 28;
const useStyles = createStyles(({ page }) => ({
  fade: {
    ...StyleSheet.absoluteFill,
    top: -REACH,
    experimental_backgroundImage: `linear-gradient(to bottom, ${page}00 0px, ${page}d9 ${REACH + 10}px, ${page} ${REACH + 50}px)`,
  },
}));
