import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { GUTTER, radius } from '@/constants/layout';
import { createStyles } from '@/hooks/use-styles';

type Props<Value> = {
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  /** All of them at once, in many lines. Otherwise they are one line to scroll, as wide as the screen. */
  isWrapped?: boolean;
};

/** One choice out of a few. */
export function Chips<Value extends string>({ options, value: current, onChange, isWrapped }: Props<Value>) {
  const styles = useStyles();
  const chips = options.map(({ value, label }) => {
    const isSelected = value === current;
    return (
      <Touchable
        key={value}
        haptic="select"
        accessibilityState={{ selected: isSelected }}
        onPress={() => onChange(value)}
        style={[styles.chip, isSelected && styles.selected]}
      >
        <Text variant="strong" color={isSelected ? 'onText' : 'text'}>
          {label}
        </Text>
      </Touchable>
    );
  });
  if (isWrapped) return <View style={styles.wrapped}>{chips}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.line}
    >
      {chips}
    </ScrollView>
  );
}

const useStyles = createStyles((colors) => ({
  chip: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 17,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    backgroundColor: colors.fill,
  },
  selected: { backgroundColor: colors.text },
  wrapped: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  line: { gap: 8, paddingHorizontal: GUTTER, paddingVertical: 2 },
}));
