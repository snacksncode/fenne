import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { RecipeRow } from '@/components/recipes/recipe-row';
import { useRecipeSearch } from '@/components/recipes/search';
import type { RecipeDTO } from '@/data/recipes';

/** The ones found by the name first, the others say by which ingredient. Nothing found can become a new recipe. */
export function FoundRecipes({ recipes, query }: { recipes: RecipeDTO[]; query: string }) {
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const found = useRecipeSearch(recipes)(query);
  const name = query.trim();
  if (!found.length) {
    return (
      <Section>
        <Row
          name={t('create', { name })}
          height="recipe"
          onPress={() => router.push({ pathname: '/new-recipe', params: { name } })}
        />
      </Section>
    );
  }
  return (
    <Section>
      {found.map(({ recipe, ingredients }) => (
        <RecipeRow key={recipe.id} recipe={recipe} query={query} foundBy={ingredients} />
      ))}
    </Section>
  );
}
