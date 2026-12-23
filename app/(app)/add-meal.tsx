import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { sortBy } from 'remeda';
import { DishPhoto } from '@/components/menu/dish-photo';
import { MealPlace } from '@/components/menu/meal-place';
import { useFailure } from '@/components/menu/use-failure';
import { useMealChanges } from '@/components/menu/use-meal-changes';
import { Row } from '@/components/native/row';
import { SearchPage } from '@/components/native/search-page';
import { Section } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Failed, Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { useRecipeSearch } from '@/components/recipes/search';
import { useLikelyCategory, useMealOfDay, useSuggestedRecipes } from '@/data/meals';
import { useRecipes, type MealCategory } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';

/** What to eat on a day: a recipe or just a name. With `meal`, another dish in the place of that one. */
export default function AddMealScreen() {
  const { t } = useTranslation(['meals', 'common']);
  const { date: firstDate, meal: mealId } = useLocalSearchParams<{ date: string; meal?: string }>();
  const [date, setDate] = useState(firstDate);
  const router = useRouter();
  const { present } = useSheets();
  const isLargeText = useLargeText();
  const [meal] = useState(useMealOfDay(firstDate, Number(mealId)));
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
  const failure = useFailure(recipes);
  const isNew = recipes.data?.length === 0;
  const isOwnFirst = !!failure || isNew;
  const search = useRecipeSearch(recipes.data ?? []);
  const suggested = useSuggestedRecipes(date, category);
  const found = search(query);
  const shown = name
    ? found
    : sortBy(
        found,
        [({ recipe }) => !!suggested?.recipes.some(({ id }) => id === recipe.id), 'desc'],
        [({ recipe }) => !!suggested && recipe.meal_types.includes(suggested.category), 'desc']
      );

  // Closed by hand while saving, it must not close another screen afterwards.
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
  /** Known at once, unlike the state, when a row is touched twice. */
  const isSaving = useRef(false);
  /** What is being saved: the id of a recipe or what was typed. */
  const [saving, setSaving] = useState<number | string | null>(null);
  /** Leaves only after saving, so that without an answer from the server what was typed stays for another try. */
  const pick = async (dish: string, recipe_id: number | null) => {
    if (isSaving.current) return;
    isSaving.current = true;
    // When only the answer gets lost, the meal is in the Menu and something else is likely next. Another try has to ask
    // for the same meal, or there would be two.
    setChosen(category);
    setSaving(recipe_id ?? dish);
    const isSaved = await (meal ? changeDish(meal, dish, recipe_id) : add(dish, { date, category, recipe_id }));
    isSaving.current = false;
    setSaving(null);
    if (isSaved && isOpen.current) router.back();
  };
  const row = ({ recipe, ingredients }: (typeof found)[number]) => (
    <Row
      key={recipe.id}
      name={recipe.name.trim()}
      query={query}
      detail={ingredients.join(', ')}
      // The same with a second line and without it.
      height={name ? 'recipe' : undefined}
      trailing={saving === recipe.id ? <ActivityIndicator /> : <DishPhoto recipeId={recipe.id} isSmall />}
      onPress={() => void pick(recipe.name, recipe.id)}
    />
  );
  const own = (
    <Section>
      {!!name && (
        <Row
          name={t(meal ? 'common:quoted' : 'common:add_named', { name })}
          trailing={saving === name && <ActivityIndicator />}
          onPress={() => void pick(name, null)}
        />
      )}
      <Row
        name={t('new_recipe')}
        tone="tint"
        onPress={() => router.push({ pathname: '/new-recipe', params: { name } })}
      />
    </Section>
  );
  return (
    <SearchPage
      title={meal ? t('change') : t('add_dish')}
      placeholder={t('dish')}
      query={query}
      onQueryChange={setQuery}
      top={
        !meal && (
          <View style={{ paddingBottom: isLargeText ? 0 : 8 }}>
            <MealPlace date={date} category={category} onMove={() => void chooseDay()} onCategoryChange={setChosen} />
          </View>
        )
      }
    >
      {/* Until the suggestions are known, so that they never move the rows under a finger. */}
      {(name || suggested) && <Section>{shown.map(row)}</Section>}
      {/* A dish can be planned by its name also without them, so that way is the closest one then. */}
      {isOwnFirst && own}
      {failure ? (
        <Failed isSmall error={failure} what={t('recipes_not_loaded')} onRetry={() => recipes.refetch()} />
      ) : (
        !recipes.data && <Pending query={recipes} skeleton={<SkeletonRows count={3} />} />
      )}
      {!name && isNew && (
        <View style={{ alignItems: 'center', gap: 6, padding: 24 }}>
          <Text variant="headline">{t('no_recipes')}</Text>
          <Text variant="subheadline" color="labelMuted" style={{ textAlign: 'center' }}>
            {t('no_recipes_detail')}
          </Text>
        </View>
      )}
      {!isOwnFirst && own}
    </SearchPage>
  );
}
