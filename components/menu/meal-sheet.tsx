import { useQuery } from '@tanstack/react-query';
import { Replace, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { capitalize } from 'remeda';
import { CategoryChips } from '@/components/menu/category-chips';
import { DishChoice } from '@/components/menu/dish-choice';
import { MonthCalendar } from '@/components/menu/month-calendar';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { mealsAheadQuery, useDayMeals, type MealDTO } from '@/data/meals';
import { useRecipes } from '@/data/recipes';
import { formatDay } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** What can be done with a planned meal. Moving it is one tap on a day. */
export function MealSheet({ data }: SheetProps<'meal'>) {
  const { t } = useTranslation('meals');
  const styles = useStyles();
  const { dismiss } = useSheets();
  const { move, swap, changeCategory, remove } = useMealChanges();
  const [mode, setMode] = useState<'move' | 'swap'>('move');
  const { data: ofDay } = useDayMeals(data.meal.date);
  const meal = ofDay?.find(({ id }) => id === data.meal.id) ?? data.meal;
  const close = () => void dismiss('meal', undefined);

  return (
    <Sheet title={meal.name}>
      <CategoryChips value={meal.category} onChange={(category) => void changeCategory(meal, category)} />
      <View style={styles.actions}>
        <Button variant="secondary" icon={Replace} title={t('change')} onPress={() => void dismiss('meal', 'change')} />
        <Button variant="secondary" icon={Trash2} title={t('remove')} onPress={() => { void remove(meal); close(); }} />
      </View>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'move', label: t('move') },
          { value: 'swap', label: t('swap') },
        ]}
      />
      <View style={styles.places}>
        {mode === 'move' ? (
          <MonthCalendar month={meal.date} selected={meal.date} onSelect={(day) => { void move(meal, day); close(); }} />
        ) : (
          <OtherMeals meal={meal} onPick={(other) => { void swap(meal, other); close(); }} />
        )}
      </View>
    </Sheet>
  );
}

function OtherMeals({ meal, onPick }: { meal: MealDTO; onPick: (other: MealDTO) => void }) {
  const { t, i18n } = useTranslation('meals');
  const { data: ahead = [] } = useQuery(mealsAheadQuery(useToday()));
  const { data: recipes = [] } = useRecipes();
  const others = ahead.filter(({ date }) => date !== meal.date);
  if (!others.length) return <Text color="textMuted">{t('nothing_to_swap')}</Text>;
  return others.map((other) => (
    <DishChoice
      key={other.id}
      name={other.name}
      detail={capitalize(formatDay(other.date, i18n.language))}
      recipe={recipes.find(({ id }) => id === other.recipe_id)}
      onPick={() => onPick(other)}
    />
  ));
}

const useStyles = createStyles(() => ({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 10, paddingBottom: 18 },
  places: { paddingTop: 12 },
}));
