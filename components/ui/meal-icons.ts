import { CakeSlice, Cookie, EggFried, Moon, Soup, type LucideIcon } from 'lucide-react-native';
import type { MealCategory } from '@/data/recipes';

/** The symbols of the times of the day. Their colors are in `useMealColors()`. */
export const mealIcons: Record<MealCategory, LucideIcon> = {
  breakfast: EggFried,
  lunch: Soup,
  dinner: Moon,
  snack: Cookie,
  baking: CakeSlice,
};
