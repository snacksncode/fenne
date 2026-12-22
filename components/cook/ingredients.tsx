import { useTranslation } from 'react-i18next';
import { Check } from '@/components/native/check';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { useAmounts } from '@/components/products/amounts';
import { isSpice } from '@/components/recipes/kitchen';
import type { useCooking } from '@/data/cooking';
import type { RecipeDTO } from '@/data/recipes';

type Props = Pick<ReturnType<typeof useCooking>, 'checked' | 'toggle'> & { recipe: RecipeDTO };

/** To check off while cooking, the spices at the end. */
export function CookIngredients({ recipe: { ingredients }, checked, toggle }: Props) {
  const { t } = useTranslation('recipes');
  const { format } = useAmounts();
  const rows = (of: RecipeDTO['ingredients']) =>
    of.map(({ id, label, quantity, unit, product }) => (
      <Row
        key={id}
        name={(label ?? product.name).trim()}
        value={format(quantity, unit)}
        leading={<Check isChecked={checked.includes(id)} />}
        isChecked={checked.includes(id)}
        isMuted={checked.includes(id)}
        onPress={() => toggle(id)}
      />
    ));
  return (
    <>
      <Section>{rows(ingredients.filter((ingredient) => !isSpice(ingredient)))}</Section>
      <Section title={t('spices')}>{rows(ingredients.filter(isSpice))}</Section>
    </>
  );
}
