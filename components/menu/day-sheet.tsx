import { Month } from '@/components/menu/month-card';
import { Sheet } from '@/components/native/sheet';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Choosing a day from the calendar. */
export function DaySheet({ data: { title, selected } }: SheetProps<'menu-day'>) {
  const { dismiss } = useSheets();
  return (
    <Sheet title={title}>
      <Month selected={selected} onSelect={(day) => void dismiss('menu-day', day)} />
    </Sheet>
  );
}
