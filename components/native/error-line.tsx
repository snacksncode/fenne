import { useEffect } from 'react';
import { AccessibilityInfo, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  children: string;
  /** About a whole form instead of one field. */
  isLarge?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** What is wrong, under a field or over a form. Never only a color: a symbol and words. */
export function ErrorLine({ children, isLarge, style }: Props) {
  const styles = useStyles();
  useEffect(() => {
    // Android reads the live region by itself.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(children);
  }, [children]);
  return (
    <View style={[styles.line, style]}>
      <View style={styles.symbol}>
        <SystemIcon of="warning" size={isLarge ? 18 : 15} color="destructive" />
      </View>
      <Text
        variant={isLarge ? 'subheadline' : 'footnote'}
        color="destructive"
        accessibilityLiveRegion="assertive"
        style={styles.words}
      >
        {children}
      </Text>
    </View>
  );
}

const useStyles = createStyles(() => ({
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  // In the middle of the first line of the text.
  symbol: { paddingTop: 1 },
  words: { flexShrink: 1 },
}));
