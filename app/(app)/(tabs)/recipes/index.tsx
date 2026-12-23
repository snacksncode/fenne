import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { Page } from '@/components/native/page';
import { Placed } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Empty, Pending } from '@/components/native/states';
import { byLetter, MANY } from '@/components/recipes/arrange';
import { useRecipeFilters, type RecipeFilter } from '@/components/recipes/filters';
import { FoundRecipes } from '@/components/recipes/found-recipes';
import { RecipeRow } from '@/components/recipes/recipe-row';
import { GROUP_SPACE } from '@/constants/design';
import { useRecipes, type RecipeDTO } from '@/data/recipes';
import { useDelayed } from '@/hooks/use-delayed';

const NONE: RecipeDTO[] = [];

/** The cookbook of the household. */
export default function RecipesScreen() {
  const { t, i18n } = useTranslation(['recipes', 'common']);
  const router = useRouter();
  const [chosen, setChosen] = useState<RecipeFilter>('all');
  const [query, setQuery] = useState('');

  const recipes = useRecipes();
  const isPending = useDelayed(!recipes.data) || !recipes.data;
  const hasNothing = recipes.data?.length === 0;
  const { filters, only } = useRecipeFilters(recipes.data ?? NONE, hasNothing ? 'all' : chosen);
  const filter = filters.find(({ value }) => value === chosen) ?? filters[0];
  const shown = only(filter.value);
  const entries = byLetter(shown, i18n.language);
  // Whether a group of the same letter starts here.
  const isStart = (index: number) => index === 0 || (entries.length >= MANY && !!entries[index].letter);
  // Over the keyboard there is less room.
  const pending = (isSmall: boolean) => (
    <Pending
      query={recipes}
      isSmall={isSmall}
      what={t('not_loaded')}
      skeleton={isSmall ? <SkeletonRows height="recipe" /> : <SkeletonRows count={8} start="letter" />}
    />
  );

  return (
    <Page
      isTab
      title={filter.value === 'all' ? t('common:tabs.recipes') : filter.label}
      search={
        hasNothing && !query
          ? undefined
          : {
              placeholder: t('search'),
              onChange: setQuery,
              results:
                !!query.trim() &&
                (isPending ? (
                  pending(true)
                ) : (
                  <FoundRecipes recipes={shown} others={filter.value === 'all' ? undefined : recipes.data} query={query} />
                )),
            }
      }
      add={{ label: t('new'), onPress: () => router.push('/new-recipe') }}
      buttons={
        // It keeps its place, but nobody knows yet what it will offer.
        isPending
          ? [{ label: t('filters'), symbol: 'more', isDisabled: true }]
          : filters.length > 1
          ? [
              {
                label: t('filters'),
                symbol: 'more',
                items: filters.map(({ value, label }) => ({
                  label,
                  isOn: value === filter.value,
                  onPress: () => setChosen(value),
                })),
              },
            ]
          : []
      }
    >
      {(scroll) =>
        isPending ? (
          <ScrollView {...scroll}>{pending(false)}</ScrollView>
        ) : (
          <FlashList
            {...scroll}
            // Another filter starts from the top.
            key={filter.value}
            data={entries}
            maintainVisibleContentPosition={{ disabled: true }}
            keyExtractor={({ recipe }) => String(recipe.id)}
            renderItem={({ item: { recipe, letter }, index }) => (
              <View style={isStart(index) && index > 0 && { paddingTop: GROUP_SPACE }}>
                <Placed isFirst={isStart(index)} isLast={index === entries.length - 1 || isStart(index + 1)}>
                  {/* The key keeps a reused row from showing the swipe of the previous one. */}
                  <RecipeRow key={recipe.id} recipe={recipe} letter={letter} />
                </Placed>
              </View>
            )}
            ListEmptyComponent={
              hasNothing ? (
                <Empty symbol="recipe" text={t('empty')} detail={t('empty_detail')} />
              ) : (
                <Empty
                  symbol="recipe"
                  isQuiet
                  text={t(filter.value === 'home' ? 'empty_home' : 'empty_filter')}
                  action={{ label: t('show_all'), onPress: () => setChosen('all') }}
                />
              )
            }
          />
        )
      }
    </Page>
  );
}
