import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar } from '@/components/native/calendar';
import { Sheet } from '@/components/native/sheet';
import { Pending } from '@/components/native/states';
import { mealsAheadQuery } from '@/data/meals';
import { useShopping, useShoppingChanges } from '@/data/shopping';
import { useMealMarks } from '@/hooks/use-meal-marks';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** The last day to shop for. Days after the last planned meal would change nothing. */
export function DaySheet() {
  const { t } = useTranslation('shopping');
  const today = useToday();
  const { dismiss } = useSheets();
  const { until } = useShopping({ isSheet: true });
  const { setUntil } = useShoppingChanges();
  const meals = useQuery(mealsAheadQuery(today));
  const [month, setMonth] = useState(until ?? today);
  const marks = useMealMarks(meals.data);
  const planned = Object.keys(marks).sort();
  return (
    <Sheet title={t('until_when')}>
      {meals.data ? (
        <Calendar
          month={month}
          onMonthChange={setMonth}
          from={today}
          selected={until ?? undefined}
          marks={marks}
          min={today}
          max={planned.at(-1) ?? today}
          onSelect={(day) => {
            setUntil(day);
            void dismiss('shopping-day');
          }}
        />
      ) : (
        <Pending query={meals} />
      )}
    </Sheet>
  );
}
