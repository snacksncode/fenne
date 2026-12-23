import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Pending } from '@/components/native/states';
import { useRecipes } from '@/data/recipes';
import { useDelayed } from '@/hooks/use-delayed';

/** All recipes with the product, also those that nobody has planned. */
export function UsedIn({ productId }: { productId: number }) {
  const { t } = useTranslation('products');
  const router = useRouter();
  const recipes = useRecipes();
  const isHeld = useDelayed(!recipes.data);
  if (!recipes.data || isHeld) {
    return <Pending isSmall query={recipes} what={t('recipes_not_loaded')} skeleton={<SkeletonRows count={3} />} />;
  }

  const used = recipes.data.filter(({ ingredients }) => ingredients.some(({ product }) => product.id === productId));
  return (
    <Section title={used.length ? t('in_recipes') : undefined}>
      {used.map(({ id, name }) => (
        <Row
          key={id}
          name={name.trim()}
          isLink
          onPress={() => router.push({ pathname: '/recipe/[id]', params: { id } })}
        />
      ))}
    </Section>
  );
}
