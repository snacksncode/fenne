import { useTranslation } from 'react-i18next';
import { formatDayTitle } from '@/date-tools';
import { useToday } from '@/hooks/use-today';

/** Names a day: "Dziś", "Czwartek 24". */
export function useDayTitle() {
  const { t, i18n } = useTranslation();
  const today = useToday();
  return (day: string) => formatDayTitle(day, today, i18n.language, t);
}
