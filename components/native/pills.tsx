import { useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance } from 'react-native';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { MARGIN } from '@/constants/design';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { fitPills } from '@/utils/fit-pills';

type Props = {
  /** `isChosen` only where something is chosen, so not for the one that shows more. */
  pills: { label: string; isChosen?: boolean; onPress: () => void }[];
};

/** A few short values in one line. A line longer than the screen moves sideways. */
export function Pills({ pills }: Props) {
  const styles = useStyles();
  const row = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [words, setWords] = useState<Record<string, number>>({});
  const { padding, gap } = fitPills(
    pills.map(({ label }) => words[label] ?? 0),
    width
  );
  // What is chosen from the start has to be in sight. Later a finger is already there.
  const [atStart] = useState(() => pills.findIndex(({ isChosen }) => isChosen));
  return (
    <ScrollView
      ref={row}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      contentContainerStyle={[styles.pills, { gap }]}
    >
      {pills.map(({ label, isChosen, onPress }, index) => (
        <Touch
          key={label}
          accessibilityLabel={label}
          accessibilityState={{ selected: isChosen }}
          onLayout={
            index === atStart
              ? ({ nativeEvent: { layout } }) => {
                  const isHidden = !!width && layout.x + layout.width > width;
                  if (isHidden) row.current?.scrollTo({ x: layout.x - 3 * MARGIN, animated: false });
                }
              : undefined
          }
          onPress={() => {
            haptics.select();
            onPress();
          }}
          style={[styles.pill, { paddingHorizontal: padding }, isChosen && styles.chosen]}
        >
          <Text
            variant="section"
            color={isChosen ? 'onText' : 'label'}
            numberOfLines={1}
            maxFontSizeMultiplier={2}
            style={styles.word}
            onLayout={({ nativeEvent: { layout } }) => setWords((all) => ({ ...all, [label]: layout.width }))}
          >
            {label}
          </Text>
        </Touch>
      ))}
    </ScrollView>
  );
}

const useStyles = createStyles((colors) => ({
  pills: { paddingHorizontal: MARGIN },
  pill: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 22,
    backgroundColor: colors.control,
  },
  // Never wider than the screen.
  word: { maxWidth: 260 },
  chosen: { backgroundColor: colors.text },
}));
