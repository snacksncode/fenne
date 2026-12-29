import { useMealsAhead } from '@/data/meals';
import { type RecipeDTO, useRecipes } from '@/data/recipes';
import { useToday } from '@/hooks/use-today';
import { useGuideState } from '@/lib/guide';

export type GuideStep = 'recipe' | 'plan' | 'shop' | 'done';

/** What somebody new does next, and with which dish. Before the first recipe there is no dish. Null for everybody else. */
export function useGuide(): { step: GuideStep; recipe?: RecipeDTO } | null {
  const state = useGuideState();
  const { data: recipes } = useRecipes();
  const { data: meals } = useMealsAhead(useToday());
  if (!state || !recipes || !meals) return null;
  const planned = meals.flatMap((meal) => recipes.find(({ id }) => id === meal.recipe_id) ?? [])[0];
  const recipe = planned ?? recipes.reduce<RecipeDTO | undefined>((last, one) => (last && last.id > one.id ? last : one), undefined);
  if (state === 'done') return { step: 'done', recipe };
  return { step: planned ? 'shop' : recipe ? 'plan' : 'recipe', recipe };
}
