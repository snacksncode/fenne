import { View } from 'react-native';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { MARGIN } from '@/constants/design';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  /** `isChosen` only where something is chosen, so not for the one that shows more. */
  pills: { label: string; isChosen?: boolean; onPress: () => void }[];
};

/** A few short values next to each other, all of them in sight. */
export function Pills({ pills }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.pills}>
      {pills.map(({ label, isChosen, onPress }) => (
        <Touch
          key={label}
          accessibilityLabel={label}
          accessibilityState={{ selected: isChosen }}
          onPress={() => {
            haptics.select();
            onPress();
          }}
          style={[styles.pill, isChosen && styles.chosen]}
        >
          <Text variant="section" color={isChosen ? 'onText' : 'label'}>
            {label}
          </Text>
        </Touch>
      ))}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: MARGIN },
  pill: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: colors.control,
  },
  chosen: { backgroundColor: colors.text },
}));
