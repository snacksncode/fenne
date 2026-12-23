import { Platform, StyleSheet, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

/**
 * Under what floats at the bottom, so that no row can be read through it. The first thing in what floats. With `height`
 * only that far from the bottom, for a button in the corner that hides no rows. `above` is how far over the button or
 * the field the page is already solid, so that no scraps of a row stick out.
 */
export function Fade({ height, above = 5 }: { height?: number; above?: number }) {
  const styles = useStyles();
  return (
    <View
      pointerEvents="none"
      style={[
        styles.bottom,
        height === undefined ? { top: -above - BOTTOM } : { top: undefined, height: height + BOTTOM },
      ]}
    />
  );
}

/** Under the navigation bar of iOS: the page itself, instead of the fog of the system that covers whole rows. */
export function Cover({ isBarHidden }: { isBarHidden?: boolean }) {
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  if (Platform.OS !== 'ios') return null;
  return (
    <View pointerEvents="none" style={styles.cover}>
      <View style={[styles.solid, { height: isBarHidden ? top : top + BAR }]} />
      <Edge isLong={isBarHidden} />
    </View>
  );
}

/** Under the keyboard, whose glass would show the rows behind it. */
export function KeyboardBack() {
  const styles = useStyles();
  return (
    <KeyboardStickyView pointerEvents="none" style={styles.keyboard}>
      <View style={styles.back} />
    </KeyboardStickyView>
  );
}

/**
 * Under anything that a list goes behind. `isLong` over what was found, which always ends at the top with half a row. In
 * large text that would reach the letters of a row that fits.
 */
export function Edge({ isLong }: { isLong?: boolean }) {
  const styles = useStyles();
  const isLargeText = useLargeText();
  return <View pointerEvents="none" style={[styles.edge, isLong && !isLargeText && styles.long]} />;
}

/** A little below its buttons, so that nothing of a row sticks out between them and the edge. */
export const BAR = 51;
const BOTTOM = 14;
/** How far over the buttons at the bottom of a page it is solid, and where it no longer reaches. */
export const FOOTER_FADE = 9;
export const FOOTER_SPACE = FOOTER_FADE + BOTTOM + 5;
const EDGE = 10;
const useStyles = createStyles(({ page }) => ({
  bottom: {
    ...StyleSheet.absoluteFill,
    experimental_backgroundImage: `linear-gradient(to bottom, ${page}00 0px, ${page} ${BOTTOM}px)`,
  },
  keyboard: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 0 },
  back: { height: 500, backgroundColor: page },
  cover: { position: 'absolute', top: 0, left: 0, right: 0 },
  solid: { backgroundColor: page },
  edge: { height: EDGE, experimental_backgroundImage: `linear-gradient(to bottom, ${page}, ${page}00)` },
  long: { height: 2 * EDGE },
}));
