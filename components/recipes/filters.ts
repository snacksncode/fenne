import { LayoutGrid, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { mealIcons } from '@/components/ui/meal-icons';
import { CATEGORIES } from '@/data/meals';
import type { MealCategory } from '@/data/recipes';
import { useColors, useMealColors } from '@/hooks/use-styles';

/** What the recipes can be narrowed to: one time of the day, or none. */
export type RecipeTime = {
  value: MealCategory | null;
  name: string;
  Icon: LucideIcon;
  /** Of the symbol, and of what lies under the name in a bar. */
  color: string;
  fill: string;
};

/** All of them after each other. `hasAll` is for where nothing has to be chosen. */
export function useRecipeTimes({ hasAll }: { hasAll: boolean }): RecipeTime[] {
  const { t } = useTranslation(['recipes', 'meals']);
  const c = useColors();
  const meals = useMealColors();
  const times = CATEGORIES.map((value) => {
    const { onTile, selected } = meals[value];
    return { value, name: t(hasAll ? `many.${value}` : `meals:categories.${value}`), Icon: mealIcons[value], color: onTile, fill: selected };
  });
  return hasAll ? [{ value: null, name: t('filter_all'), Icon: LayoutGrid, color: c.onSurfaceMuted, fill: c.tile }, ...times] : times;
}
