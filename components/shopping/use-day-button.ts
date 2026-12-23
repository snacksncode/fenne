import { useTranslation } from 'react-i18next';
import type { PageButton } from '@/components/native/page';
import { formatDayRange } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** The days that the shopping is for, in the bar of the first of its screens. Null hides it, undefined means not known yet. */
export function useDayButton(until: string | null | undefined): PageButton[] {
  const { t, i18n } = useTranslation('shopping');
  const today = useToday();
  const { present } = useSheets();
  if (until === null) return [];
  const label = until ? formatDayRange(today, until, i18n.language) : t('choose_days');
  return [{ label, onPress: () => void present('shopping-day') }];
}
