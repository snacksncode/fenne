import { ScrollView, StyleSheet } from 'react-native';
import { Button } from '@/components/native/button';
import { MARGIN } from '@/constants/design';

type Props<Value extends string> = {
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** A few short choices next to each other, e.g. units. Longer ones are rows in a sheet. */
export function Chips<Value extends string>({ options, value, onChange }: Props<Value>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.chips}
    >
      {options.map((option) => (
        <Button
          key={option.value}
          title={option.label}
          variant={option.value === value ? 'chosen' : 'quiet'}
          onPress={() => onChange(option.value)}
          style={styles.chip}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { flexGrow: 1, gap: 8, paddingTop: 16, paddingHorizontal: MARGIN },
  chip: { flexGrow: 1, minWidth: 60, maxWidth: 260 },
});
