import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { partition, sortBy } from 'remeda';
import { DishPhoto } from '@/components/menu/dish-photo';
import { MealPlace } from '@/components/menu/meal-place';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Row } from '@/components/native/row';
import { SearchPage } from '@/components/native/search-page';
import { Section } from '@/components/native/section';
import { Pending } from '@/components/native/states';
import { useRecipeSearch } from '@/components/recipes/search';
import { GROUP_SPACE } from '@/constants/design';
import { useDayMeals, useLikelyCategory, useSuggestedRecipes } from '@/data/meals';
import { useRecipes, type MealCategory } from '@/data/recipes';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** What to eat on a day: a recipe or just a name. With `meal`, another dish in the place of that one. */
export default function AddMealScreen() {
  const { t } = useTranslation(['meals', 'common']);
  const { date: firstDate, meal: mealId } = useLocalSearchParams<{ date: string; meal?: string }>();
  const [date, setDate] = useState(firstDate);
  const router = useRouter();
  const { present } = useSheets();
  const { data: ofDay } = useDayMeals(date);
  const [meal] = useState(ofDay?.find(({ id }) => id === Number(mealId)));
  const { add, changeDish } = useMealChanges();

  const likely = useLikelyCategory(date, useToday());
  const [chosen, setChosen] = useState<MealCategory>();
  const category = meal?.category ?? chosen ?? likely;
  const chooseDay = async () => {
    const day = await present('menu-day', { data: { title: t('day'), selected: date } });
    if (day) setDate(day);
  };

  // A name written by hand can be corrected.
  const [query, setQuery] = useState(meal && !meal.recipe_id ? meal.name : '');
  const name = query.trim();
  const recipes = useRecipes();
  const search = useRecipeSearch(recipes.data ?? []);
  const suggested = useSuggestedRecipes(date, category);
  const found = search(query);
  const [first, others] = name
    ? [[], found]
    : partition(found, ({ recipe }) => !!suggested?.some(({ id }) => id === recipe.id));
  const fitting = name ? others : sortBy(others, [({ recipe }) => recipe.meal_types.includes(category), 'desc']);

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
  const row = ({ recipe }: (typeof found)[number]) => (
    <Row
      key={recipe.id}
      name={recipe.name.trim()}
      query={query}
      trailing={saving === recipe.id ? <ActivityIndicator /> : <DishPhoto recipeId={recipe.id} isSmall />}
      onPress={() => void pick(recipe.name, recipe.id)}
    />
  );
  // Where all the suggested ones begin and where the rest does in them.
  const [listTop, setListTop] = useState(0);
  const [restTop, setRestTop] = useState(0);
  return (
    <SearchPage
      title={meal ? t('change') : t('add_dish')}
      placeholder={t('dish')}
      query={query}
      onQueryChange={setQuery}
    >
      {(visible) => (
        <>
          {!meal && (
            <MealPlace date={date} category={category} onMove={() => void chooseDay()} onCategoryChange={setChosen} />
          )}
          {/* Until the suggestions are known, so that they never move the rows under a finger. */}
          {(name || suggested) && (
            // Closer to the day and the time than groups are to each other.
            <View
              onLayout={({ nativeEvent }) => setListTop(nativeEvent.layout.y)}
              style={!meal && { marginTop: 14 - GROUP_SPACE }}
            >
              <Section>
                {!!name && (
                  <Row
                    name={t('common:quoted', { name })}
                    trailing={saving === name && <ActivityIndicator />}
                    onPress={() => void pick(name, null)}
                  />
                )}
                {(name ? fitting : first).map(row)}
              </Section>
              {!name && (
                <View
                  onLayout={({ nativeEvent }) => setRestTop(nativeEvent.layout.y)}
                  style={{ paddingTop: spaceForTitle(visible - listTop - restTop) }}
                >
                  <Section title={first.length ? t('common:tabs.recipes') : undefined}>{fitting.map(row)}</Section>
                </View>
              )}
            </View>
          )}
          {!recipes.data && <Pending query={recipes} />}
          <Section>
            <Row
              name={t('new_recipe')}
              tone="tint"
              onPress={() => router.push({ pathname: '/new-recipe', params: { name } })}
            />
          </Section>
        </>
      )}
    </SearchPage>
  );
}

/** The title of the rest is whole above the keyboard or begins under it, never cut. `left` is the room it has there. */
const spaceForTitle = (left: number) => (left > GROUP_SPACE && left < TITLE + 12 ? left : 0);
/** With the space above it, in the largest text. */
const TITLE = 60;
