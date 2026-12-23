import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar } from '@/components/native/calendar';
import { Sheet } from '@/components/native/sheet';
import { Failed } from '@/components/native/states';
import { mealsAheadQuery } from '@/data/meals';
import { useShopping, useShoppingChanges } from '@/data/shopping';
import { useMealMarks } from '@/hooks/use-meal-marks';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** The last day to shop for. */
export function DaySheet() {
  const { t } = useTranslation('shopping');
  const today = useToday();
  const { dismiss } = useSheets();
  const { until } = useShopping({ isSheet: true });
  const { setUntil } = useShoppingChanges();
  const meals = useQuery(mealsAheadQuery(today));
  const [month, setMonth] = useState(until ?? today);
  const marks = useMealMarks(meals.data);
  // The query forgets it as soon as it tries again.
  const [failure, setFailure] = useState<Error | null>(null);
  if (meals.error && meals.error !== failure) setFailure(meals.error);
  return (
    <Sheet title={t('until_when')}>
      {/* A day can be chosen also without the dots. */}
      <Calendar
        month={month}
        onMonthChange={setMonth}
        from={today}
        selected={until ?? undefined}
        marks={marks}
        min={today}
        onSelect={(day) => {
          setUntil(day);
          void dismiss('shopping-day');
        }}
      />
      {!meals.data && failure && (
        <Failed isSmall error={failure} what={t('menu_not_loaded')} onRetry={meals.refetch} />
      )}
    </Sheet>
  );
}
