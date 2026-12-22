import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { BookOpen, Plus } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useRecipeFilters, type RecipeFilter } from '@/components/recipes/filters';
import { Highlighted } from '@/components/recipes/highlighted';
import { RecipeLink } from '@/components/recipes/recipe-link';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { RecipeRow, ROW_PHOTO } from '@/components/recipes/recipe-row';
import { RecipeTile } from '@/components/recipes/recipe-tile';
import { useRecipeSearch, type FoundRecipe } from '@/components/recipes/search';
import { SearchBar } from '@/components/recipes/search-bar';
import { AccountButton } from '@/components/ui/account-button';
import { Chips } from '@/components/ui/chips';
import { Icon } from '@/components/ui/icon';
import { LargeTitle, Screen } from '@/components/ui/screen';
import { Empty, Pending } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { GUTTER } from '@/constants/layout';
import { useRecipes, type RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { nameKey } from '@/utils/name-key';

const NONE: RecipeDTO[] = [];
/** With the space around every tile it gives 16 at the edges and 12 between tiles. */
const EDGE = 10;

export default function RecipesScreen() {
  const { t } = useTranslation(['recipes', 'common']);
  const styles = useStyles();
  const router = useRouter();
  const isLargeText = useLargeText();
  const keyboard = useKeyboardState();
  const list = useRef<FlashListRef<FoundRecipe>>(null);
  const [chosen, setChosen] = useState<RecipeFilter>('all');
  const [query, setQuery] = useState('');

  const recipes = useRecipes();
  const { filters, only, missing } = useRecipeFilters(recipes.data ?? NONE);
  const filter = filters.some(({ value }) => value === chosen) ? chosen : 'all';
  const search = useRecipeSearch(only(filter));
  const found = search(query);

  const name = query.trim();
  const isSearching = !!name;
  const isNew = isSearching && !recipes.data?.some((recipe) => nameKey(recipe.name) === nameKey(name));
  const open = (id: number) => router.push({ pathname: '/recipe/[id]', params: { id } });
  const create = () => router.push({ pathname: '/new-recipe', params: isNew ? { name } : {} });
  // Other results start from the top.
  const show = (change: () => void) => {
    change();
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };

  return (
    <Screen
      title={t('common:tabs.recipes')}
      right={<AccountButton />}
      dock={
        <SearchBar
          query={query}
          onQueryChange={(text) => show(() => setQuery(text))}
          onSubmit={() => (found[0] ? open(found[0].recipe.id) : create())}
          onAdd={create}
        />
      }
    >
      {({ ref, contentContainerStyle, ...scroll }) => (
        <FlashList
          {...scroll}
          ref={(instance) => {
            list.current = instance;
            ref(instance);
          }}
          contentContainerStyle={{
            ...contentContainerStyle,
            paddingBottom: contentContainerStyle.paddingBottom + (keyboard.isVisible ? keyboard.height : 0),
            paddingHorizontal: EDGE,
          }}
          data={found}
          numColumns={2}
          overrideItemLayout={(layout) => {
            layout.span = isSearching || isLargeText ? 2 : 1;
          }}
          maintainVisibleContentPosition={{ disabled: true }}
          keyboardDismissMode="on-drag"
          keyExtractor={({ recipe }) => String(recipe.id)}
          getItemType={({ recipe }) => (isSearching ? 'row' : recipe.photo_id ? 'photo' : 'card')}
          renderItem={({ item: { recipe, ingredients } }) =>
            isSearching ? (
              <RecipeLink recipe={recipe} style={styles.row}>
                <RecipeRow
                  name={recipe.name}
                  query={query}
                  photo={<RecipePhoto recipe={recipe} style={styles.photo} />}
                >
                  {ingredients[0] && (
                    <Highlighted variant="detail" color="textMuted" numberOfLines={1} query={query}>
                      {ingredients[0]}
                    </Highlighted>
                  )}
                </RecipeRow>
              </RecipeLink>
            ) : (
              <View style={styles.tile}>
                <RecipeTile recipe={recipe} missing={filter === 'home' ? missing(recipe) : undefined} />
              </View>
            )
          }
          ListHeaderComponent={
            <View style={styles.header}>
              <LargeTitle>{t('common:tabs.recipes')}</LargeTitle>
              {filters.length > 1 && (
                <Chips options={filters} value={filter} onChange={(value) => show(() => setChosen(value))} />
              )}
            </View>
          }
          ListEmptyComponent={
            isNew ? null : recipes.data ? (
              <Empty icon={BookOpen} text={t('empty')} action={{ label: t('new'), onPress: create }} />
            ) : (
              <Pending query={recipes} />
            )
          }
          ListFooterComponent={
            isNew ? (
              <Touchable onPress={create} accessibilityLabel={`${t('new')}: ${name}`} style={styles.row}>
                <Icon of={Plus} strokeWidth={2.8} />
                <Text variant="name" numberOfLines={1} style={styles.newName}>
                  {name}
                </Text>
              </Touchable>
            ) : null
          }
        />
      )}
    </Screen>
  );
}

const useStyles = createStyles(() => ({
  header: { marginHorizontal: -EDGE, paddingBottom: 9 },
  tile: { paddingHorizontal: 6, paddingVertical: 7 },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: GUTTER - EDGE },
  photo: { width: ROW_PHOTO, height: ROW_PHOTO, borderRadius: 14 },
  newName: { flex: 1 },
}));
