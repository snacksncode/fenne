import { CalendarDays } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { daysUntil, parseISO } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** Up to which day the shopping is, e.g. "do soboty". */
export function DayButton({ until }: { until: string }) {
  const { t } = useTranslation('shopping');
  const styles = useStyles();
  const today = useToday();
  const { present } = useSheets();

  const date = parseISO(until);
  const days = daysUntil(until, today);
  const day =
    days <= 0
      ? t('until_today')
      : days < 7
        ? t('until', { day: t('weekdays').split(' ')[date.getDay()] })
        : t('until_date', { date });
  return (
    <Touchable accessibilityHint={t('change_day')} onPress={() => void present('shopping-day')}>
      <Glass isInteractive style={styles.button}>
        <Icon of={CalendarDays} />
        <Text variant="strong" maxFontSizeMultiplier={1.4}>
          {day}
        </Text>
      </Glass>
    </Touchable>
  );
}

const useStyles = createStyles(() => ({
  button: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderCurve: 'continuous',
  },
}));
