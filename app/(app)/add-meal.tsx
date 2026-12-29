import { useLocalSearchParams } from 'expo-router';
import { Search } from 'lucide-react-native';
import { type ComponentProps, useDeferredValue, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, type TextInputInstance, View } from 'react-native';
import { capitalize } from 'remeda';
import { NewDish } from '@/components/add-meal/new-dish';
import { useDishGroups } from '@/components/add-meal/use-dish-groups';
import { Pending } from '@/components/native/states';
import { useRecipeTimes } from '@/components/recipes/filters';
import { FirstRecipe } from '@/components/recipes/first-recipe';
import { RecipeList } from '@/components/recipes/recipe-list';
import { RecipePages } from '@/components/recipes/recipe-pages';
import { CardsSkeleton } from '@/components/recipes/skeletons';
import { TimeBar } from '@/components/recipes/time-strip';
import { useTimePages } from '@/components/recipes/use-time-pages';
import { Dock, GlassField, useDockDrop, useDockHeight } from '@/components/ui/bars';
import { SheetHeader } from '@/components/ui/sheet-screen';
import { CATEGORIES, useLikelyCategory } from '@/data/meals';
import { type MealCategory, type RecipeDTO, useRecipes } from '@/data/recipes';
import { formatDay } from '@/date-tools';
import { useFocusOnOpen } from '@/hooks/use-focus-on-open';
import { usePutDish } from '@/hooks/use-put-dish';
import { useSize } from '@/hooks/use-size';
import { useToday } from '@/hooks/use-today';
import { haptics } from '@/lib/haptics';
import { go } from '@/lib/navigation';
import { useRecipeLayout } from '@/lib/recipe-layout';

type DishesProps = Omit<ComponentProps<typeof RecipeList>, 'groups' | 'choice' | 'time' | 'query' | 'after'> & {
  recipes: RecipeDTO[];
  date: string;
  category: MealCategory;
  name: string;
  /** For a name that no recipe has. */
  newDish: Omit<ComponentProps<typeof NewDish>, 'isUnder'>;
};
/** What fits one time of the day. */
function Dishes({ recipes, date, category, name, newDish, ...props }: DishesProps) {
  const { groups, isNew } = useDishGroups(recipes, { date, category, name });
  const after = isNew ? <NewDish {...newDish} isUnder={groups.some(({ items }) => items.length > 0)} /> : undefined;
  return <RecipeList {...props} after={after} groups={groups} choice={`${groups.at(-1)?.id} ${name}`} time={category} query={name} />;
}

/** What to eat on a day: a recipe or just a name. With `replace`, another dish in the place of that one. */
export default function AddMealScreen() {
  const { t, i18n } = useTranslation(['meals', 'common']);
  const today = useToday();
  const params = useLocalSearchParams<{ date?: string; replace?: string; category?: MealCategory }>();
  const date = params.date ?? today;
  const { replaced, put: putDish } = usePutDish(date, params.replace);
  const likely = useLikelyCategory(date, today);
  const [chosen, setChosen] = useState(replaced?.category ?? params.category);
  const category = chosen ?? likely;
  const [query, setQuery] = useState('');
  // The field never waits for the cards.
  const name = useDeferredValue(query.trim());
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

  /** It can still be touched while it goes away. */
  const isPut = useRef(false);
  const put = (dish: { name: string; recipe_id: number | null }) => {
    if (isPut.current) return;
    isPut.current = true;
    void putDish({ ...dish, category }, '/');
    haptics.done();
    go.back();
  };
  // Without the written name in it, or every letter would draw all the cards.
  const pick = (recipe: RecipeDTO) => put({ name: recipe.name, recipe_id: recipe.id });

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
            onPick={pick}
            newDish={{
              title: t(replaced ? 'change_to' : 'common:add_named', { name }),
              onWithRecipe: () => {
                Keyboard.dismiss();
                go.newDish(name, { date, category, replace: params.replace });
              },
              onWithout: () => put({ name, recipe_id: null }),
            }}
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
