import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from '@/components/native/text';
import { DAY_WIDTH } from '@/constants/design';
import { getWeekday } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useLargeText } from '@/hooks/use-large-text';
import { useToday } from '@/hooks/use-today';

/** The day in the left column: "śr" and a large 24. */
export function DateMark({ date }: { date: string }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const today = useToday();
  const isToday = date === today;
  const isLargeText = useLargeText();
  return (
    <View style={[styles.mark, isToday && styles.raised, isLargeText && styles.wide]}>
      <Text
        variant="footnote"
        color={isToday ? 'label' : 'labelMuted'}
        numberOfLines={1}
        maxFontSizeMultiplier={1.1}
        style={styles.name}
      >
        {isToday ? t('today') : t('weekdays').split(' ')[getWeekday(date)]}
      </Text>
      <View style={[styles.number, isToday && styles.today]}>
        <Text
          variant="day"
          color={isToday ? 'onText' : date < today ? 'labelMuted' : 'label'}
          maxFontSizeMultiplier={1.1}
        >
          {Number(date.slice(-2))}
        </Text>
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  mark: { width: DAY_WIDTH, alignItems: 'center' },
  // The stamp ends where the small line under the name of a dish does.
  raised: { marginBottom: 4 },
  // Around the larger number of today. The other days have the same, so that all numbers stand in one line.
  wide: { width: DAY_WIDTH + 4 },
  // A long name of a day stays whole in a narrow column.
  name: { marginHorizontal: -6 },
  // Wider than the number itself, which would break in two at the smallest rounding.
  number: { alignSelf: 'stretch', alignItems: 'center', marginHorizontal: -4 },
  // Around the number, which stays in line with the others.
  today: { marginTop: 1, paddingTop: 3, paddingBottom: 1, borderRadius: 12, borderCurve: 'continuous', backgroundColor: colors.text },
}));
