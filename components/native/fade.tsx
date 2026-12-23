import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createStyles } from '@/hooks/use-styles';

/** Under what floats at the bottom, so that no row can be read through it. The first thing in what floats. */
export function Fade() {
  const styles = useStyles();
  return <View pointerEvents="none" style={styles.bottom} />;
}

/** Under the navigation bar of iOS: the page itself, instead of the fog of the system that covers whole rows. */
export function Cover({ isBarHidden }: { isBarHidden?: boolean }) {
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  if (Platform.OS !== 'ios') return null;
  return (
    <View pointerEvents="none" style={styles.cover}>
      <View style={[styles.solid, { height: isBarHidden ? top : top + BAR }]} />
      <Edge />
    </View>
  );
}

/** Under anything that a list goes behind. */
export function Edge() {
  return <View pointerEvents="none" style={useStyles().edge} />;
}

/** To the lower edge of its buttons. */
const BAR = 46;
const BOTTOM = 28;
const EDGE = 14;
const useStyles = createStyles(({ page }) => ({
  bottom: {
    ...StyleSheet.absoluteFill,
    top: -BOTTOM,
    experimental_backgroundImage: `linear-gradient(to bottom, ${page}00 0px, ${page} ${BOTTOM + 2}px)`,
  },
  cover: { position: 'absolute', top: 0, left: 0, right: 0 },
  solid: { backgroundColor: page },
  edge: { height: EDGE, experimental_backgroundImage: `linear-gradient(to bottom, ${page}, ${page}00)` },
}));
