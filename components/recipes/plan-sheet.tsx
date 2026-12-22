import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { capitalize } from 'remeda';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { SystemIcon } from '@/components/native/system-icon';
import { CATEGORIES, useMeals } from '@/data/meals';
import { formatNearDay, getNextDays, shiftMonth } from '@/date-tools';
import { useToday } from '@/hooks/use-today';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Puts a recipe in the Menu. Touching a day is enough. */
export function PlanSheet({ data: { recipe } }: SheetProps<'recipe-plan'>) {
  const { t, i18n } = useTranslation(['recipes', 'meals']);
  const { t: common } = useTranslation();
  const today = useToday();
  const { present, dismiss } = useSheets();
  const { add } = useMealChanges();
  const { data: meals = [] } = useMeals(today, shiftMonth(today, 3));
  const [category, setCategory] = useState(recipe.meal_types[0] ?? 'lunch');
  const [weeks, setWeeks] = useState(1);
  const [chosen, setChosen] = useState<string | null>(null);

  const nameOf = (value: (typeof CATEGORIES)[number]) => capitalize(t(`meals:categories.${value}`));
  const chooseCategory = async () => {
    const options = CATEGORIES.map((value) => ({ value, label: nameOf(value) }));
    const value = await present('choice', { data: { title: t('meal'), options, value: category } });
    if (value) setCategory(value as typeof category);
  };
  const plan = async (date: string) => {
    if (chosen) return;
    setChosen(date);
    const isSaved = await add(recipe.name, { date, category, recipe_id: recipe.id });
    if (isSaved) void dismiss('recipe-plan');
    else setChosen(null);
  };
  const days = getNextDays(today, weeks * 7);
  return (
    <Sheet title={t('to_menu')}>
      <Section>
        <Row name={t('meal')} value={nameOf(category)} isLink onPress={() => void chooseCategory()} />
      </Section>
      <Section>
        {days.map((day) => (
          <Row
            key={day}
            name={capitalize(formatNearDay(day, today, i18n.language, common))}
            // What is already there, so that nothing is planned twice.
            value={chosen === day ? undefined : meals.find((meal) => meal.date === day && meal.category === category)?.name}
            trailing={chosen === day && <SystemIcon of="check" size={17} color="tint" weight="semibold" />}
            onPress={() => void plan(day)}
          />
        ))}
        {weeks < 8 && <Row name={t('later_days')} tone="tint" onPress={() => setWeeks(weeks + 1)} />}
      </Section>
    </Sheet>
  );
}
