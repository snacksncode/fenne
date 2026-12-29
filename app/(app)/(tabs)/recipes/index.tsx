import { Import, PencilLine, Plus, SearchX, X } from 'lucide-react-native';
import { cloneElement, useDeferredValue, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Pending } from '@/components/native/states';
import { FirstRecipe } from '@/components/recipes/first-recipe';
import { useRecipeTimes } from '@/components/recipes/filters';
import { LayoutButton } from '@/components/recipes/layout-button';
import { type DishGroup, groupsByTime } from '@/components/recipes/recipe-groups';
import { RecipeList, type RecipeListRef } from '@/components/recipes/recipe-list';
import { RecipePages } from '@/components/recipes/recipe-pages';
import { useRecipeSearch } from '@/components/recipes/search';
import { CardsSkeleton } from '@/components/recipes/skeletons';
import { TimeBar } from '@/components/recipes/time-strip';
import { useMenuWidth } from '@/components/recipes/use-menu-width';
import { useTimePages } from '@/components/recipes/use-time-pages';
import { Dock, DockButton, GlassField, useDockDrop, useDockHeight, useTabsBottom } from '@/components/ui/bars';
import { Empty } from '@/components/ui/empty';
import { BigButton } from '@/components/ui/options';
import { Page, PageHeader, ProfileButton, usePagePull, usePageTop } from '@/components/ui/page';
import { PopMenu } from '@/components/ui/pop-menu';
import { useTimersHeight } from '@/components/ui/timers';
import { TAB_BAR_HEIGHT, TIMES_HEIGHT } from '@/constants/design';
import { type MealCategory, type RecipeDTO, useRecipes } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';
import { useGuideState } from '@/lib/guide';
import { go } from '@/lib/navigation';
import { useRecipeLayout } from '@/lib/recipe-layout';
import { useTabAgain } from '@/lib/tab-signals';
import { sortByName } from '@/utils/in-language';

/** The cookbook of the household. */
export default function RecipesScreen() {
  const { t } = useTranslation(['recipes', 'common']);
  const recipes = useRecipes();
  // Somebody new surely has none, so nothing that looks like them flashes before the first one.
  const isNew = useGuideState() === 'on';
  if (!recipes.data) {
    return (
      <Page tab="recipes" title={t('common:tabs.recipes')}>
        <Pending query={recipes} what={t('not_loaded')} skeleton={isNew ? <View /> : <CardsSkeleton />} />
      </Page>
    );
  }
  return recipes.data.length === 0 ? <NoRecipes /> : <Cookbook recipes={recipes.data} />;
}

function NoRecipes() {
  const { t } = useTranslation();
  return <Page tab="recipes" title={t('tabs.recipes')}><FirstRecipe /></Page>;
}

function Cookbook({ recipes }: { recipes: RecipeDTO[] }) {
  const { t, i18n } = useTranslation(['recipes', 'common']);
  const c = useColors();
  const menuWidth = useMenuWidth();
  const layout = useRecipeLayout();
  const [chosen, setChosen] = useState(0);
  const [query, setQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const lists = useRef<(RecipeListRef | null)[]>([]);
  const times = useRecipeTimes({ hasAll: true });
  const pages = useTimePages(times.length, chosen, setChosen);
  const { scrolled } = pages;
  const top = usePageTop() + TIMES_HEIGHT;
  const { pot, refreshControl } = usePagePull(scrolled, TIMES_HEIGHT);
  const dock = useDockHeight({ hasDock: true, hasTabs: true }) + useTimersHeight();
  const drop = useDockDrop({ hasTabs: true });
  const tabs = useTabsBottom() + TAB_BAR_HEIGHT;

  const search = useRecipeSearch(recipes);
  // The field never waits for the cards.
  const word = useDeferredValue(query.trim());
  const found = word ? search(word) : [];
  const byName = sortByName(recipes, i18n.language, ({ name }) => name);
  const groupsOf = (time: MealCategory | null): DishGroup[] => {
    if (word) return [{ id: 'found', items: found.filter(({ recipe }) => !time || recipe.meal_types.includes(time)) }];
    if (time) return [{ id: time, items: byName.filter(({ meal_types }) => meal_types.includes(time)).map((recipe) => ({ recipe, ingredients: [] })) }];
    return groupsByTime(byName);
  };
  const write = (next: string) => {
    // A search begins in all of them, so that nobody adds again what is only in another time.
    if (!query.trim() && next.trim()) setChosen(0);
    setQuery(next);
  };

  const isStill = useReducedMotion();
  useTabAgain('recipes', () => lists.current[chosen]?.toTop(!isStill));

  const close = () => setIsAdding(false);
  const add = () => {
    Keyboard.dismiss();
    setIsAdding(!isAdding);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      {pot}
      <RecipePages layout={layout} times={times} chosen={chosen} pages={pages} top={top}>
        {({ value, Icon }, page, isInView) => (
          <RecipeList
            {...page}
            ref={(list) => { lists.current[times.findIndex((time) => time.value === value)] = list; }}
            groups={groupsOf(value)}
            choice={word}
            time={value}
            query={word}
            bottom={dock}
            covered={drop}
            // Every page always has one: when it comes or goes, everything in the scroll is made anew and all the pictures flash.
            refreshControl={isInView ? refreshControl : cloneElement(refreshControl, { refreshing: false })}
            empty={
              <Empty fieldBottom={tabs} Icon={word ? SearchX : Icon} text={word ? t('no_match', { name: word }) : t('empty')}>
                {!!word && found.length === 0 && <BigButton isQuiet text={t('create', { name: word })} Icon={Plus} onPress={() => go.newRecipe(word)} />}
              </Empty>
            }
          />
        )}
      </RecipePages>
      <PageHeader
        tab="recipes"
        title={t('common:tabs.recipes')}
        scrolled={scrolled}
        right={<><LayoutButton /><ProfileButton /></>}
        below={{ height: TIMES_HEIGHT, content: <TimeBar times={times} at={pages.at} chosen={chosen} onChoose={setChosen} /> }}
      />
      <Dock hasTabs isDimmed={isAdding}>
        <GlassField placeholder={t('search')} value={query} onChange={write} />
        <DockButton isMain isRaised label={t(isAdding ? 'common:close' : 'add')} Icon={isAdding ? X : Plus} onPress={add} />
      </Dock>
      <PopMenu
        hasTabs
        isOpen={isAdding}
        onClose={close}
        width={menuWidth(232)}
        options={[
          { name: t('own'), Icon: PencilLine, onPress: () => go.newRecipe() },
          { name: t('import'), Icon: Import, onPress: () => go.importing() },
        ]}
      />
    </View>
  );
}
