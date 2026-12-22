import { useTranslation } from 'react-i18next';
import { MealPlace } from '@/components/menu/meal-place';
import { useMealActions } from '@/components/menu/use-meal-actions';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { SystemIcon } from '@/components/native/system-icon';
import { useDayMeals } from '@/data/meals';
import type { SheetProps } from '@/lib/sheet-context';

/** Everything about a planned meal. */
export function MealSheet({ data }: SheetProps<'meal'>) {
  const { t } = useTranslation('meals');
  const { data: ofDay } = useDayMeals(data.meal.date);
  const meal = ofDay?.find(({ id }) => id === data.meal.id) ?? data.meal;
  const { changeCategory } = useMealChanges();
  const actions = useMealActions(meal);
  return (
    <Sheet title={meal.name.trim()}>
      <MealPlace
        date={meal.date}
        category={meal.category}
        onMove={() => void actions.move()}
        onCategoryChange={(category) => void changeCategory(meal, category)}
      />
      <Section>
        <Row name={t('swap')} leading={<SystemIcon of="swap" />} onPress={() => void actions.swap()} />
        <Row name={t('change')} leading={<SystemIcon of="edit" />} onPress={() => void actions.changeDish()} />
        <Row
          name={t('remove')}
          tone="destructive"
          leading={<SystemIcon of="trash" color="destructive" />}
          onPress={() => void actions.remove()}
        />
      </Section>
    </Sheet>
  );
}
