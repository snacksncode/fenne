import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { RecipeRow } from '@/components/recipes/recipe-row';
import { useRecipeSearch } from '@/components/recipes/search';
import type { RecipeDTO } from '@/data/recipes';

type Props = {
  recipes: RecipeDTO[];
  /** Searched only when nothing fits among `recipes`, so that nobody adds again what a filter hides. */
  others?: RecipeDTO[];
  query: string;
};

/** The ones found by the name first, the others say by which ingredient. Nothing found can become a new recipe. */
export function FoundRecipes({ recipes, others, query }: Props) {
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const found = useRecipeSearch(recipes)(query);
  const name = query.trim();
  if (!found.length && others) return <FoundRecipes recipes={others} query={query} />;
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
