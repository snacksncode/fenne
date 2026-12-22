import { useRouter } from 'expo-router';
import { useAtomValue } from 'jotai';
import { ArrowLeftRight, Ellipsis } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { DishRow } from '@/components/menu/dish-row';
import { dragAtom, mealRow } from '@/components/menu/drag';
import { landedAtom } from '@/components/menu/use-meal-changes';
import { useMenuSheets } from '@/components/menu/use-menu-sheets';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { Touchable } from '@/components/ui/touchable';
import { radius } from '@/constants/layout';
import { ease, spring } from '@/constants/motion';
import type { MealDTO } from '@/data/meals';
import { useRecipe } from '@/data/recipes';
import { createStyles } from '@/hooks/use-styles';

/** A planned meal. Touching it opens the recipe, holding it starts a drag. */
export function MealRow({ meal, isPast }: { meal: MealDTO; isPast: boolean }) {
  const { t } = useTranslation('meals');
  const styles = useStyles();
  const router = useRouter();
  const { showOptions } = useMenuSheets();
  // A deleted recipe leaves its name in the Menu, but there is nothing to open.
  const { data: recipe } = useRecipe(meal.recipe_id ?? 0);
  const drag = useAtomValue(dragAtom);
  const isDragged = drag?.meal.id === meal.id;
  const isSwapped = drag?.target?.meal?.id === meal.id;

  const open = () => void showOptions(meal);
  return (
    <View ref={mealRow(meal)} style={[styles.row, isDragged && styles.dragged]}>
      <Landing id={meal.id} />
      {isSwapped && <View style={styles.light} />}
      <Touchable
        onPress={recipe ? () => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } }) : open}
        style={styles.dish}
      >
        <DishRow name={meal.name} detail={t(`categories.${meal.category}`)} recipe={recipe} isMuted={isPast} />
      </Touchable>
      {isSwapped ? (
        <View style={styles.swap}>
          <Icon of={ArrowLeftRight} />
        </View>
      ) : (
        <IconButton variant="plain" icon={Ellipsis} label={t('options', { name: meal.name })} onPress={open} />
      )}
    </View>
  );
}

/** Lights up behind a meal that has just been added or moved here. */
function Landing({ id }: { id: number }) {
  const styles = useStyles();
  const landed = useAtomValue(landedAtom);
  const mine = landed?.id === id ? landed : null;
  const light = useSharedValue(0);
  useEffect(() => {
    if (mine) light.set(withSequence(withSpring(1, spring), withDelay(300, withTiming(0, ease))));
  }, [mine, light]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: light.get(), transform: [{ scale: 0.92 + 0.08 * light.get() }] }));
  return <Animated.View pointerEvents="none" style={[styles.light, animatedStyle]} />;
}

const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center' },
  dragged: { opacity: 0.25 },
  light: {
    position: 'absolute',
    inset: 0,
    left: -10,
    borderRadius: radius.row + 6,
    borderCurve: 'continuous',
    backgroundColor: colors.fill,
  },
  dish: { flex: 1, flexDirection: 'row' },
  swap: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
}));
