import { Apple, CakeSlice, Coffee, Moon, Soup, type LucideIcon } from 'lucide-react-native';
import { useColorScheme } from 'react-native';
import { mealColors } from '@/constants/colors';
import type { MealCategory } from '@/data/recipes';

const icons: Record<MealCategory, LucideIcon> = {
  breakfast: Coffee,
  lunch: Soup,
  dinner: Moon,
  snack: Apple,
  baking: CakeSlice,
};

/** The symbol and the colors of a time of the day, the same on every screen. */
export function useMealTime(category: MealCategory) {
  const isDark = useColorScheme() === 'dark';
  const [background, color] = mealColors[category][isDark ? 'dark' : 'light'];
  return { icon: icons[category], background, color };
}
