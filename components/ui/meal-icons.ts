import { CakeSlice, Cookie, EggFried, Moon, Soup, type LucideIcon } from 'lucide-react-native';
import type { MealCategory } from '@/data/recipes';

export const mealIcons: Record<MealCategory, LucideIcon> = {
  breakfast: EggFried,
  lunch: Soup,
  dinner: Moon,
  snack: Cookie,
  baking: CakeSlice,
};
