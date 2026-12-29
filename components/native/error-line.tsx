import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { appear, vanish } from '@/constants/motion';

type Props = {
  children: string;
  /** About a whole form instead of one field. */
  isLarge?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** What is wrong, under a field or over a form. Never only a color: a symbol and words. */
export function ErrorLine({ children, isLarge, style }: Props) {
  useEffect(() => {
    // Android reads the live region by itself.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(children);
  }, [children]);
  return (
    <MovingView entering={appear} exiting={vanish} style={[styles.line, style]}>
      <View style={styles.symbol}>
        <SystemIcon of="warning" size={isLarge ? 18 : 15} color="danger" />
      </View>
      <Text
        variant={isLarge ? 'subheadline' : 'footnote'}
        color="danger"
        accessibilityLiveRegion="assertive"
        style={styles.words}
      >
        {children}
      </Text>
    </MovingView>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  // In the middle of the first line of the text.
  symbol: { paddingTop: 1 },
  words: { flexShrink: 1 },
});
