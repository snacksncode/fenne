import { useTranslation } from 'react-i18next';
import { MonthCalendar } from '@/components/menu/month-calendar';
import { Sheet } from '@/components/ui/sheet';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Gives the chosen day. */
export function MonthSheet({ data: { month } }: SheetProps<'menu-month'>) {
  const { t } = useTranslation('meals');
  const { dismiss } = useSheets();
  return (
    <Sheet title={t('calendar')}>
      <MonthCalendar month={month} onSelect={(day) => void dismiss('menu-month', day)} />
    </Sheet>
  );
}
