import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { groupBy } from 'remeda';
import { DishPhoto } from '@/components/menu/dish-photo';
import { useDayTitle } from '@/components/menu/use-day-title';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { Empty, Pending } from '@/components/native/states';
import { mealsAheadQuery } from '@/data/meals';
import { useToday } from '@/hooks/use-today';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** The meals of other days, to change places with. */
export function SwapSheet({ data: { meal } }: SheetProps<'meal-swap'>) {
  const { t } = useTranslation('meals');
  const dayTitle = useDayTitle();
  const { dismiss } = useSheets();
  const ahead = useQuery(mealsAheadQuery(useToday()));
  const others = groupBy(
    (ahead.data ?? []).filter(({ date }) => date !== meal.date),
    ({ date }) => date
  );
  const days = Object.keys(others).sort();
  return (
    <Sheet title={t('swap')}>
      {days.map((day) => (
        <Section key={day} title={dayTitle(day)}>
          {others[day].map((other) => (
            <Row
              key={other.id}
              name={other.name.trim()}
              value={t(`categories.${other.category}`)}
              trailing={<DishPhoto recipeId={other.recipe_id} />}
              onPress={() => void dismiss('meal-swap', other)}
            />
          ))}
        </Section>
      ))}
      {!ahead.data ? <Pending query={ahead} /> : !days.length && <Empty symbol="calendar" text={t('nothing_to_swap')} />}
    </Sheet>
  );
}
