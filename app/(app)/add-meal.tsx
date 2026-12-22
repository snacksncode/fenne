import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import { sortBy } from 'remeda';
import { DishPhoto } from '@/components/menu/dish-photo';
import { useDayTitle } from '@/components/menu/use-day-title';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Row } from '@/components/native/row';
import { SearchPage } from '@/components/native/search-page';
import { Section } from '@/components/native/section';
import { Pending } from '@/components/native/states';
import { useRecipeSearch } from '@/components/recipes/search';
import { CATEGORIES, useDayMeals, useLikelyCategory, useSuggestedRecipes } from '@/data/meals';
import { useRecipes, type MealCategory } from '@/data/recipes';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** What to eat on a day: a recipe or just a name. With `meal`, another dish in the place of that one. */
export default function AddMealScreen() {
  const { t } = useTranslation(['meals', 'common']);
  const { date, meal: mealId } = useLocalSearchParams<{ date: string; meal?: string }>();
  const router = useRouter();
  const { present } = useSheets();
  const dayTitle = useDayTitle();
  const { data: ofDay } = useDayMeals(date);
  const [meal] = useState(ofDay?.find(({ id }) => id === Number(mealId)));
  const { add, changeDish } = useMealChanges();

  const [likely] = useState(useLikelyCategory(date, useToday()));
  const [chosen, setChosen] = useState<MealCategory>();
  const category = meal?.category ?? chosen ?? likely;
  const chooseCategory = async () => {
    const options = CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }));
    const picked = await present('choice', { data: { title: t('category'), options, value: category } });
    setChosen(CATEGORIES.find((value) => value === picked) ?? category);
  };

  // A name written by hand can be corrected.
  const [query, setQuery] = useState(meal && !meal.recipe_id ? meal.name : '');
  const name = query.trim();
  const recipes = useRecipes();
  const search = useRecipeSearch(recipes.data ?? []);
  const suggested = useSuggestedRecipes(date, category);
  const place = (id: number) => {
    const index = suggested?.findIndex((recipe) => recipe.id === id) ?? -1;
    return index < 0 ? Infinity : index;
  };
  const found = name
    ? search(query)
    : sortBy(
        search(''),
        ({ recipe }) => place(recipe.id),
        [({ recipe }) => recipe.meal_types.includes(category), 'desc']
      );

  /** What is being saved: the id of a recipe or what was typed. */
  const [saving, setSaving] = useState<number | string | null>(null);
  /** Leaves only after saving, so that without an answer from the server what was typed stays for another try. */
  const pick = async (dish: string, recipe_id: number | null) => {
    if (saving !== null) return;
    setSaving(recipe_id ?? dish);
    const isSaved = await (meal ? changeDish(meal, dish, recipe_id) : add(dish, { date, category, recipe_id }));
    setSaving(null);
    if (isSaved) router.back();
  };
  return (
    <SearchPage
      title={meal ? t('change') : dayTitle(date)}
      isOnePick
      placeholder={t('dish')}
      query={query}
      onQueryChange={setQuery}
    >
      {!meal && (
        <Section>
          <Row name={t('category')} value={t(`categories.${category}`)} isLink onPress={() => void chooseCategory()} />
        </Section>
      )}
      {/* Until the suggestions are known, so that they never move the rows under a finger. */}
      {(name || suggested) && (
        <Section>
          {!!name && (
            <Row
              name={t('common:quoted', { name })}
              trailing={saving === name ? <ActivityIndicator /> : <DishPhoto recipeId={null} />}
              onPress={() => void pick(name, null)}
            />
          )}
          {found.map(({ recipe }) => (
            <Row
              key={recipe.id}
              name={recipe.name.trim()}
              query={query}
              trailing={saving === recipe.id ? <ActivityIndicator /> : <DishPhoto recipeId={recipe.id} />}
              onPress={() => void pick(recipe.name, recipe.id)}
            />
          ))}
        </Section>
      )}
      {!recipes.data && <Pending query={recipes} />}
      <Section>
        <Row name={t('new_recipe')} tone="tint" onPress={() => router.push({ pathname: '/new-recipe', params: { name } })} />
      </Section>
    </SearchPage>
  );
}
