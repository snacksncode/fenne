import { useState } from 'react';
import { Calendar } from '@/components/native/calendar';
import { Sheet } from '@/components/native/sheet';
import { useMeals } from '@/data/meals';
import { getMonthRange } from '@/date-tools';
import { useMealMarks } from '@/hooks/use-meal-marks';
import { useToday } from '@/hooks/use-today';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Choosing a day from the calendar. A dot is under every day with a meal. */
export function DaySheet({ data: { title, selected } }: SheetProps<'menu-day'>) {
  const { dismiss } = useSheets();
  const today = useToday();
  const [month, setMonth] = useState(selected ?? today);
  const { from, to } = getMonthRange(month);
  const { data: meals } = useMeals(from, to);
  const marks = useMealMarks(meals);
  return (
    <Sheet title={title}>
      <Calendar
        month={month}
        onMonthChange={setMonth}
        selected={selected}
        marks={marks}
        onSelect={(day) => void dismiss('menu-day', day)}
      />
    </Sheet>
  );
}
