import type { QueryClient } from '@tanstack/react-query';
import { sortBy, unique } from 'remeda';
import { mealsAheadQuery, monthMealsQuery } from '@/data/meals';
import { recipesQuery } from '@/data/recipes';
import { makeReady } from '@/lib/ready-photos';

const SEEN = 4;
const LONGEST = 300;

export async function readyFirstPhotos(client: QueryClient, today: string) {
  const recipes = client.getQueryData(recipesQuery.queryKey) ?? [];
  const meals = client.getQueryData(monthMealsQuery(today).queryKey) ?? client.getQueryData(mealsAheadQuery(today).queryKey) ?? [];
  const next = sortBy(meals.filter(({ date }) => date >= today), ({ date }) => date).slice(0, SEEN);
  const photographed = unique(next.map((meal) => meal.recipe_id)).flatMap((id) => recipes.find((recipe) => recipe.id === id && recipe.photo_id !== null) ?? []);
  if (photographed.length === 0) return;
  await Promise.race([Promise.all(photographed.map(makeReady)), new Promise((resolve) => setTimeout(resolve, LONGEST))]);
}
