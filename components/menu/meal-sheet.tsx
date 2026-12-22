import { useTranslation } from 'react-i18next';
import { useDayTitle } from '@/components/menu/use-day-title';
import { useMealActions } from '@/components/menu/use-meal-actions';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { CATEGORIES, useDayMeals } from '@/data/meals';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Everything about a planned meal. */
export function MealSheet({ data }: SheetProps<'meal'>) {
  const { t } = useTranslation('meals');
  const dayTitle = useDayTitle();
  const { present } = useSheets();
  const { data: ofDay } = useDayMeals(data.meal.date);
  const meal = ofDay?.find(({ id }) => id === data.meal.id) ?? data.meal;
  const { changeCategory } = useMealChanges();
  const actions = useMealActions(meal);
  const chooseCategory = async () => {
    const options = CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }));
    const chosen = await present('choice', { data: { title: t('category'), options, value: meal.category } });
    const category = CATEGORIES.find((value) => value === chosen);
    if (category && category !== meal.category) void changeCategory(meal, category);
  };
  return (
    <Sheet title={meal.name.trim()}>
      <Section>
        <Row name={t('day')} value={dayTitle(meal.date)} isLink onPress={() => void actions.move()} />
        <Row name={t('category')} value={t(`categories.${meal.category}`)} isLink onPress={() => void chooseCategory()} />
      </Section>
      <Section>
        <Row name={t('swap')} isLink onPress={() => void actions.swap()} />
        <Row name={t('change')} isLink onPress={() => void actions.changeDish()} />
      </Section>
      <Section>
        <Row name={t('remove')} tone="destructive" onPress={() => void actions.remove()} />
      </Section>
    </Sheet>
  );
}
