import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Placed, Section, SectionHeader } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { byLetter, byMatch, type Entry } from '@/components/recipes/arrange';
import { useRecipeFilters, type RecipeFilter } from '@/components/recipes/filters';
import { RecipeRow } from '@/components/recipes/recipe-row';
import { useRecipeSearch } from '@/components/recipes/search';
import { useRecipes, type RecipeDTO } from '@/data/recipes';

const NONE: RecipeDTO[] = [];
/** The height of the navigation bar while searching. */
const BAR = 54;

export default function RecipesScreen() {
  const { t, i18n } = useTranslation(['recipes', 'common']);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const list = useRef<FlashListRef<Entry>>(null);
  const [chosen, setChosen] = useState<RecipeFilter>('all');
  const [query, setQuery] = useState('');

  const recipes = useRecipes();
  const { filters, only } = useRecipeFilters(recipes.data ?? NONE);
  const filter = filters.find(({ value }) => value === chosen) ?? filters[0];
  const shown = only(filter.value);
  const search = useRecipeSearch(shown);
  const typed = query.trim();
  const entries = typed ? byMatch(search(query), t('with_ingredient')) : byLetter(shown, i18n.language);

  const create = (name?: string) => router.push({ pathname: '/new-recipe', params: name ? { name } : {} });
  const find = (text: string) => {
    setQuery(text);
    // Other results start from the top, which on iOS is under the bar.
    const top = Platform.OS === 'ios' ? -(insets.top + BAR) : 0;
    list.current?.scrollToOffset({ offset: top, animated: false });
  };

  return (
    <Page
      isTab
      title={filter.value === 'all' ? t('common:tabs.recipes') : filter.label}
      search={{ placeholder: t('search'), isPinned: true, onChange: find }}
      buttons={[
        ...(filters.length > 1
          ? [
              {
                label: t('filters'),
                symbol: 'more' as const,
                items: filters.map(({ value, label }) => ({
                  label,
                  isOn: value === filter.value,
                  onPress: () => setChosen(value),
                })),
              },
            ]
          : []),
        { label: t('new'), symbol: 'add', isMain: true, onPress: () => create() },
      ]}
    >
      {(scroll) =>
        !recipes.data ? (
          <ScrollView {...scroll}>
            <Pending query={recipes} />
          </ScrollView>
        ) : (
          <FlashList
            {...scroll}
            // Another filter and the end of a search start from the top, with the large title.
            key={typed ? 'found' : filter.value}
            ref={list}
            data={entries}
            automaticallyAdjustKeyboardInsets
            maintainVisibleContentPosition={{ disabled: true }}
            keyExtractor={(entry) => (entry.type === 'header' ? entry.title : String(entry.recipe.id))}
            getItemType={({ type }) => type}
            renderItem={({ item: entry, index }) =>
              entry.type === 'header' ? (
                <SectionHeader title={entry.title} />
              ) : (
                <Placed isFirst={entries[index - 1]?.type !== 'recipe'} isLast={entries[index + 1]?.type !== 'recipe'}>
                  {/* The key keeps a reused row from showing the swipe of the previous one. */}
                  <RecipeRow key={entry.recipe.id} recipe={entry.recipe} query={query} />
                </Placed>
              )
            }
            ListEmptyComponent={
              typed ? (
                <Section>
                  <Row name={t('create', { name: typed })} tone="tint" onPress={() => create(typed)} />
                </Section>
              ) : (
                <Empty symbol="recipe" text={t('empty')} action={{ label: t('new'), onPress: () => create() }} />
              )
            }
          />
        )
      }
    </Page>
  );
}
