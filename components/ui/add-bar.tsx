import { Plus, Search } from 'lucide-react-native';
import { View } from 'react-native';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  /** "Co kupić?" or, with `add`, "Szukaj w domu". */
  label: string;
  onPress: () => void;
  /** A separate button, when the bar itself is for searching. */
  add?: { label: string; onPress: () => void };
};

/** For the dock of a screen. It looks like a field, but writing happens in the sheet that it opens. */
export function AddBar({ label, onPress, add }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.bar}>
      <Touchable accessibilityLabel={label} onPress={onPress} style={styles.touchable}>
        <Glass isInteractive style={[styles.field, !add && styles.fieldWithPlus]}>
          {add && <Icon of={Search} color="textMuted" />}
          <Text variant="strong" color="textMuted" numberOfLines={1} style={styles.label}>
            {label}
          </Text>
          {!add && (
            <View style={styles.plus}>
              <Icon of={Plus} color="onPrimary" strokeWidth={2.8} />
            </View>
          )}
        </Glass>
      </Touchable>
      {add && <IconButton icon={Plus} variant="primary" size={54} label={add.label} onPress={add.onPress} />}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  touchable: { flex: 1 },
  field: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    borderRadius: 27,
    borderCurve: 'continuous',
  },
  fieldWithPlus: { paddingRight: 5 },
  label: { flex: 1 },
  plus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
}));
