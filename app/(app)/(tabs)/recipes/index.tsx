import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { Page } from '@/components/native/page';
import { Placed } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { byLetter } from '@/components/recipes/arrange';
import { useRecipeFilters, type RecipeFilter } from '@/components/recipes/filters';
import { FoundRecipes } from '@/components/recipes/found-recipes';
import { RecipeRow } from '@/components/recipes/recipe-row';
import { GROUP_SPACE } from '@/constants/design';
import { useRecipes, type RecipeDTO } from '@/data/recipes';

const NONE: RecipeDTO[] = [];

/** The cookbook of the household. */
export default function RecipesScreen() {
  const { t, i18n } = useTranslation(['recipes', 'common']);
  const router = useRouter();
  const [chosen, setChosen] = useState<RecipeFilter>('all');
  const [query, setQuery] = useState('');

  const recipes = useRecipes();
  const { filters, only } = useRecipeFilters(recipes.data ?? NONE);
  const filter = filters.find(({ value }) => value === chosen) ?? filters[0];
  const shown = only(filter.value);
  const entries = byLetter(shown, i18n.language);
  const hasNothing = recipes.data?.length === 0;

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
              results: !!query.trim() && <FoundRecipes recipes={shown} query={query} />,
            }
      }
      add={{ label: t('new'), onPress: () => router.push('/new-recipe') }}
      buttons={
        filters.length > 1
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
        !recipes.data ? (
          <ScrollView {...scroll}>
            <Pending query={recipes} />
          </ScrollView>
        ) : (
          <FlashList
            {...scroll}
            // Another filter starts from the top.
            key={filter.value}
            data={entries}
            maintainVisibleContentPosition={{ disabled: true }}
            keyExtractor={({ recipe }) => String(recipe.id)}
            renderItem={({ item: { recipe, letter }, index }) => (
              <View style={!!letter && index > 0 && { paddingTop: GROUP_SPACE }}>
                <Placed isFirst={!!letter || index === 0} isLast={index === entries.length - 1 || !!entries[index + 1].letter}>
                  {/* The key keeps a reused row from showing the swipe of the previous one. */}
                  <RecipeRow key={recipe.id} recipe={recipe} letter={letter} />
                </Placed>
              </View>
            )}
            ListEmptyComponent={<Empty text={t('empty')} />}
          />
        )
      }
    </Page>
  );
}
