import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { createStyles } from '@/hooks/use-styles';

type Props<Value> = {
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** Switches between two or three views or settings with short names. */
export function Segmented<Value extends string>({ options, value: current, onChange }: Props<Value>) {
  const styles = useStyles();
  return (
    <View style={styles.track}>
      {options.map(({ value, label }) => {
        const isSelected = value === current;
        return (
          <Touchable
            key={value}
            haptic="select"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(value)}
            style={[styles.segment, isSelected && styles.selected]}
          >
            <Text variant="strong" color={isSelected ? 'onText' : 'text'} style={styles.label}>
              {label}
            </Text>
          </Touchable>
        );
      })}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  track: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    padding: 3,
    borderRadius: 27,
    borderCurve: 'continuous',
    backgroundColor: colors.fill,
  },
  segment: {
    flexGrow: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 24,
    borderCurve: 'continuous',
  },
  selected: { backgroundColor: colors.text },
  label: { textAlign: 'center' },
}));
