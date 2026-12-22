import { useTranslation } from 'react-i18next';
import type { PageButton } from '@/components/native/page';
import { formatDayRange } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** The days that the shopping is for, in the bar of the first of its screens. */
export function useDayButton(until: string | null | undefined): PageButton[] {
  const { i18n } = useTranslation();
  const today = useToday();
  const { present } = useSheets();
  if (!until) return [];
  return [{ label: formatDayRange(today, until, i18n.language), onPress: () => void present('shopping-day') }];
}
