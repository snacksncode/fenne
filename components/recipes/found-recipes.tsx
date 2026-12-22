import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { partition } from 'remeda';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { RecipeRow } from '@/components/recipes/recipe-row';
import { useRecipeSearch } from '@/components/recipes/search';
import type { RecipeDTO } from '@/data/recipes';

/** The ones found by the name first. Nothing found can become a new recipe. */
export function FoundRecipes({ recipes, query }: { recipes: RecipeDTO[]; query: string }) {
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const found = useRecipeSearch(recipes)(query);
  const [others, named] = partition(found, ({ ingredients }) => ingredients.length > 0);
  const name = query.trim();
  if (!found.length) {
    return (
      <Section>
        <Row
          name={t('create', { name })}
          tone="tint"
          height="recipe"
          onPress={() => router.push({ pathname: '/new-recipe', params: { name } })}
        />
      </Section>
    );
  }
  return (
    <>
      <Section>
        {named.map(({ recipe }) => (
          <RecipeRow key={recipe.id} recipe={recipe} query={query} />
        ))}
      </Section>
      <Section title={t('with_ingredient')}>
        {others.map(({ recipe }) => (
          <RecipeRow key={recipe.id} recipe={recipe} />
        ))}
      </Section>
    </>
  );
}
