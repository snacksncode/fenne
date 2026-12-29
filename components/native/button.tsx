import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { useOnce } from '@/components/native/use-once';
import { BAR_HEIGHT } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  title: string;
  isLoading?: boolean;
  /** With a promise, other touches are ignored until it ends. */
  onPress: () => unknown;
};

/** For what failed: another try. Every other big button is `BigButton`. */
export function Button({ title, isLoading, onPress }: Props) {
  const colors = useColors();
  const press = useOnce(() => {
    haptics.tap();
    return onPress();
  });
  return (
    <GlassTouch
      accessibilityLabel={title}
      accessibilityState={{ disabled: isLoading, busy: isLoading }}
      disabled={isLoading}
      onPress={press}
      style={styles.button}
    >
      <View style={[styles.content, isLoading && styles.hidden]}>
        <Text variant="headline" color="onControl" numberOfLines={2} style={styles.title}>
          {title}
        </Text>
      </View>
      {isLoading && <ActivityIndicator color={colors.onControl} style={styles.spinner} />}
    </GlassTouch>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    borderCurve: 'continuous',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  title: { flexShrink: 1, textAlign: 'center' },
  hidden: { opacity: 0 },
  spinner: { position: 'absolute', alignSelf: 'center' },
});
