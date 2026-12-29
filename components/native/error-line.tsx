import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { appear, vanish } from '@/constants/motion';

type Props = {
  children: string;
  isLarge?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function ErrorLine({ children, isLarge, style }: Props) {
  useEffect(() => {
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
  symbol: { paddingTop: 1 },
  words: { flexShrink: 1 },
});
