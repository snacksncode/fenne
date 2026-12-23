import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { useAbovePlus, type DayPlace } from '@/components/menu/day-scroll';
import { MealPicture } from '@/components/menu/meal-picture';
import { useMealActions } from '@/components/menu/use-meal-actions';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Row } from '@/components/native/row';
import { CATEGORIES, type MealDTO } from '@/data/meals';
import { useRecipe } from '@/data/recipes';
import { useSheets } from '@/lib/sheet-context';

type Props = {
  meal: MealDTO;
  isPast: boolean;
  /** Where its day is, from `useStickyDate`. */
  day: SharedValue<DayPlace>;
};

/** A planned meal. Touching it opens its recipe or, without one, what can be done with it. */
export function MealRow({ meal, isPast, day }: Props) {
  const { t } = useTranslation('meals');
  const router = useRouter();
  const { present } = useSheets();
  const { move, swap, changeDish, remove } = useMealActions(meal);
  const { changeCategory } = useMealChanges();
  const { data: recipe, dataUpdatedAt } = useRecipe(meal.recipe_id ?? 0);
  // A deleted recipe leaves its name in the Menu, but there is nothing to open. Before the recipes are on the phone it is
  // not known to be deleted, and its screen waits for them.
  const isDeleted = dataUpdatedAt > 0 && !recipe;
  const { style, onRowLayout } = useAbovePlus(day);
  return (
    <View onLayout={onRowLayout}>
      <Row
        name={meal.name.trim()}
        spoken={t(`categories.${meal.category}`).toLocaleLowerCase()}
        start="date"
        height="meal"
        isMuted={isPast}
        trailing={<MealPicture meal={meal} isMuted={isPast} style={style} />}
        onPress={() =>
          meal.recipe_id && !isDeleted
            ? router.push({ pathname: '/recipe/[id]', params: { id: meal.recipe_id, meal: meal.id, date: meal.date } })
            : void present('meal', { data: { meal } })
        }
        actions={[
          { label: t('move'), symbol: 'calendar', isInSwipe: true, onPress: () => void move() },
          { label: t('swap'), symbol: 'swap', onPress: () => void swap() },
          { label: t('change'), symbol: 'edit', onPress: () => void changeDish() },
          {
            label: t('category'),
            symbol: 'time',
            choices: CATEGORIES.map((category) => ({
              label: t(`categories.${category}`),
              onPress: () => void changeCategory(meal, category),
            })),
          },
          { label: t('remove'), symbol: 'trash', isInSwipe: true, isDestructive: true, onPress: () => void remove() },
        ]}
      />
    </View>
  );
}
