import { useTranslation } from 'react-i18next';
import { CookIngredients } from '@/components/cook/ingredients';
import { Sheet } from '@/components/native/sheet';
import { useCooking } from '@/data/cooking';
import type { RecipeDTO } from '@/data/recipes';
import type { SheetProps } from '@/lib/sheet-context';

declare module '@/lib/sheet-context' {
  interface Sheets {
    'cook-ingredients': { data: { recipe: RecipeDTO } };
  }
}

function IngredientsSheet({ data: { recipe } }: SheetProps<'cook-ingredients'>) {
  const { t } = useTranslation('recipes');
  const { checked, toggle } = useCooking(recipe);
  return (
    <Sheet title={t('ingredients')}>
      <CookIngredients recipe={recipe} checked={checked} toggle={toggle} />
    </Sheet>
  );
}

export const cookSheets = { 'cook-ingredients': IngredientsSheet };
