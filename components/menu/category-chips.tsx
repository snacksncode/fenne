import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { capitalize } from 'remeda';
import { Chips } from '@/components/ui/chips';
import { CATEGORIES } from '@/data/meals';
import type { MealCategory } from '@/data/recipes';

/** What kind of a meal it is. For sheets, where it reaches both edges. */
export function CategoryChips(props: { value: MealCategory; onChange: (category: MealCategory) => void }) {
  const { t } = useTranslation('meals');
  return (
    <View style={{ marginHorizontal: -22 }}>
      <Chips {...props} options={CATEGORIES.map((value) => ({ value, label: capitalize(t(`categories.${value}`)) }))} />
    </View>
  );
}
