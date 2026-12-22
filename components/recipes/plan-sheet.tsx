import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { capitalize } from 'remeda';
import { DateMark } from '@/components/menu/date-mark';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Pills } from '@/components/native/pills';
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
  const { dismiss } = useSheets();
  const { add } = useMealChanges();
  const { data: meals = [] } = useMeals(today, shiftMonth(today, 3));
  const [category, setCategory] = useState(recipe.meal_types[0] ?? 'lunch');
  const [weeks, setWeeks] = useState(1);
  const [chosen, setChosen] = useState<string | null>(null);

  const plan = async (date: string) => {
    if (chosen) return;
    setChosen(date);
    const isSaved = await add(recipe.name, { date, category, recipe_id: recipe.id });
    if (isSaved) void dismiss('recipe-plan');
    else setChosen(null);
  };
  return (
    <Sheet title={t('to_menu')}>
      <View style={{ paddingTop: 16 }}>
        <Pills
          pills={CATEGORIES.map((value) => ({
            label: capitalize(t(`meals:categories.${value}`)),
            isChosen: value === category,
            onPress: () => setCategory(value),
          }))}
        />
      </View>
      <Section>
        {getNextDays(today, weeks * 7).map((day) => {
          // What is already there, so that nothing is planned twice.
          const planned = meals.filter(({ date }) => date === day).map(({ name }) => name.trim());
          return (
            <View
              key={day}
              accessible
              accessibilityRole="button"
              accessibilityLabel={[formatNearDay(day, today, i18n.language, common), ...planned].join(', ')}
              onAccessibilityTap={() => void plan(day)}
            >
              <Row
                height="meal"
                start="date"
                leading={<DateMark date={day} />}
                name={planned.join(', ')}
                isMuted
                trailing={<SystemIcon of={chosen === day ? 'check' : 'add'} color="tint" />}
                onPress={() => void plan(day)}
              />
            </View>
          );
        })}
        {weeks < 8 && <Row name={t('later_days')} tone="tint" onPress={() => setWeeks(weeks + 1)} />}
      </Section>
    </Sheet>
  );
}
