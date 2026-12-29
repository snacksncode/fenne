import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { useTabsBottom } from '@/components/ui/bars';
import { BAR_GAP, BUTTON_HEIGHT, FLOAT } from '@/constants/design';

/** From the bottom of the screen to the top of the buttons in a `Footer`. */
export const useFooterHeight = () => useTabsBottom() + BUTTON_HEIGHT;

/** One or two `BigButton`s at the bottom of a screen without the tabs. The one with `flex: 1` takes the free width. */
export function Footer({ style, children }: { style?: StyleProp<AnimatedStyle<ViewStyle>>; children: ReactNode }) {
  const bottom = useTabsBottom();
  return <Animated.View pointerEvents="box-none" style={[s.footer, { paddingBottom: bottom }, style]}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: BAR_GAP, paddingHorizontal: FLOAT },
});
