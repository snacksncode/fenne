import { useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance } from 'react-native';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { MARGIN } from '@/constants/design';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  /** `isChosen` only where something is chosen, so not for the one that shows more. */
  pills: { label: string; isChosen?: boolean; onPress: () => void }[];
};

/** A few short values in one line. A line longer than the screen moves sideways. */
export function Pills({ pills }: Props) {
  const styles = useStyles();
  const row = useRef<ScrollViewInstance>(null);
  // What is chosen from the start has to be in sight. Later a finger is already there.
  const [atStart] = useState(() => pills.findIndex(({ isChosen }) => isChosen));
  return (
    <ScrollView
      ref={row}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.pills}
    >
      {pills.map(({ label, isChosen, onPress }, index) => (
        <Touch
          key={label}
          accessibilityLabel={label}
          accessibilityState={{ selected: isChosen }}
          onLayout={
            index === atStart
              ? ({ nativeEvent: { layout } }) => {
                  if (index > 1) row.current?.scrollTo({ x: layout.x - 3 * MARGIN, animated: false });
                }
              : undefined
          }
          onPress={() => {
            haptics.select();
            onPress();
          }}
          style={[styles.pill, isChosen && styles.chosen]}
        >
          <Text variant="section" color={isChosen ? 'onText' : 'label'} maxFontSizeMultiplier={2}>
            {label}
          </Text>
        </Touch>
      ))}
    </ScrollView>
  );
}

const useStyles = createStyles((colors) => ({
  pills: { gap: 8, paddingHorizontal: MARGIN },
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
