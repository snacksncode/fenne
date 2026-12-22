import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from '@/components/native/text';
import { DATE_MARK } from '@/constants/design';
import { getWeekday } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';

/** The day in the left column: "śr" and a large 24. */
export function DateMark({ date }: { date: string }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const today = useToday();
  const isToday = date === today;
  return (
    <View style={styles.mark}>
      <Text variant="footnote" color={isToday ? 'label' : 'labelMuted'} numberOfLines={1} maxFontSizeMultiplier={1.15}>
        {isToday ? t('today') : t('weekdays').split(' ')[getWeekday(date)]}
      </Text>
      <View style={[styles.number, isToday && styles.today]}>
        <Text
          variant="date"
          color={isToday ? 'onText' : date < today ? 'labelMuted' : 'label'}
          maxFontSizeMultiplier={1.3}
        >
          {Number(date.slice(-2))}
        </Text>
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  mark: { width: DATE_MARK, alignItems: 'center' },
  number: { alignSelf: 'stretch', alignItems: 'center' },
  today: { marginTop: 2, paddingVertical: 4, borderRadius: 10, borderCurve: 'continuous', backgroundColor: colors.text },
}));
