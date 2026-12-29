import { useLocalSearchParams } from 'expo-router';
import { Search } from 'lucide-react-native';
import { type ComponentProps, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type TextInputInstance, View } from 'react-native';
import { capitalize } from 'remeda';
import { useDishGroups } from '@/components/add-meal/use-dish-groups';
import { Pending } from '@/components/native/states';
import { useRecipeTimes } from '@/components/recipes/filters';
import { FirstRecipe } from '@/components/recipes/first-recipe';
import type { DishItem } from '@/components/recipes/recipe-groups';
import { RecipeList } from '@/components/recipes/recipe-list';
import { RecipePages } from '@/components/recipes/recipe-pages';
import { CardsSkeleton } from '@/components/recipes/skeletons';
import { TimeBar } from '@/components/recipes/time-strip';
import { useTimePages } from '@/components/recipes/use-time-pages';
import { Dock, GlassField, useDockDrop, useDockHeight } from '@/components/ui/bars';
import { SheetHeader } from '@/components/ui/sheet-screen';
import { CATEGORIES, useLikelyCategory, useMealOfDay } from '@/data/meals';
import { type MealCategory, type RecipeDTO, useRecipes } from '@/data/recipes';
import { formatDay } from '@/date-tools';
import { useFocusOnOpen } from '@/hooks/use-focus-on-open';
import { useMealChanges } from '@/hooks/use-meal-changes';
import { useSaveAndLeave } from '@/hooks/use-save-and-leave';
import { useSize } from '@/hooks/use-size';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';
import { go } from '@/lib/navigation';
import { useRecipeLayout } from '@/lib/recipe-layout';

type DishesProps = Omit<ComponentProps<typeof RecipeList>, 'groups' | 'choice' | 'time' | 'query'> & { recipes: RecipeDTO[]; date: string; category: MealCategory; name: string };
/** What fits one time of the day. */
function Dishes({ recipes, date, category, name, ...props }: DishesProps) {
  const groups = useDishGroups(recipes, { date, category, name });
  return <RecipeList {...props} groups={groups} choice={`${groups.at(-1)?.id} ${name}`} time={category} query={name} />;
}

/** What to eat on a day: a recipe or just a name. With `replace`, another dish in the place of that one. */
export default function AddMealScreen() {
  const { t, i18n } = useTranslation(['meals', 'common']);
  const today = useToday();
  const params = useLocalSearchParams<{ date?: string; replace?: string; category?: MealCategory }>();
  const date = params.date ?? today;
  const [replaced] = useState(useMealOfDay(date, Number(params.replace)));
  const { add, changeDish } = useMealChanges();
  const { save } = useSaveAndLeave();
  const likely = useLikelyCategory(date, today);
  const [chosen, setChosen] = useState(replaced?.category ?? params.category);
  const category = chosen ?? likely;
  const [query, setQuery] = useState('');
  const name = query.trim();
  const [saving, setSaving] = useState<DishItem>();
  const field = useRef<TextInputInstance>(null);
  const { height: header, place } = useSize();
  const dock = useDockHeight({ hasDock: true });
  const drop = useDockDrop({});

  const recipes = useRecipes();
  const all = recipes.data ?? [];
  // Without recipes there is a better thing to begin with than a name.
  const hasRecipes = all.length > 0;
  useFocusOnOpen(field, hasRecipes);
  const layout = useRecipeLayout();
  const times = useRecipeTimes({ hasAll: false });
  const page = CATEGORIES.indexOf(category);
  const choose = (next: number) => setChosen(CATEGORIES[next]);
  const pages = useTimePages(times.length, page, choose);

  const pick = (item: DishItem) =>
    save(async () => {
      const [dish, recipe_id] = 'recipe' in item ? [item.recipe.name, item.recipe.id] : [item.name, null];
      // When only the answer gets lost, the dish is in the Menu and another time is likely next. Another try has to ask
      // for the same dish, or there would be two.
      setChosen(category);
      setSaving(item);
      const isSaved = await (replaced ? changeDish(replaced, { name: dish, recipe_id, category }) : add(dish, { date, category, recipe_id }));
      if (!isSaved) setSaving(undefined);
      return isSaved;
    }, haptics.done);

  return (
    <View onAccessibilityEscape={go.back} style={{ flex: 1 }}>
      <RecipePages layout={layout} times={times} chosen={page} pages={pages} top={header + 16}>
        {({ value }, list) => (
          <Dishes
            {...list}
            recipes={all}
            date={date}
            category={value!}
            name={name}
            bottom={dock}
            covered={drop}
            pick={{ onPick: (item) => void pick(item), saving, nameOf: (typed) => t(replaced ? 'change_to' : 'common:add_named', { name: typed }) }}
            empty={!recipes.data ? <Pending isSmall query={recipes} what={t('recipes_not_loaded')} skeleton={<CardsSkeleton />} /> : !hasRecipes && !name ? <FirstRecipe /> : undefined}
          />
        )}
      </RecipePages>
      <SheetHeader title={t(replaced ? 'change_dish' : `add_for.${category}`)} subtitle={capitalize(formatDay(date, i18n.language))} place={place} scrolled={pages.scrolled}>
        <TimeBar times={times} at={pages.at} chosen={page} onChoose={choose} />
      </SheetHeader>
      <Dock>
        <GlassField ref={field} placeholder={t('dish')} Icon={Search} value={query} onChange={setQuery} isFocused={hasRecipes} />
      </Dock>
    </View>
  );
}
