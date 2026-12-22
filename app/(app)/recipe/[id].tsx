import { useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedRef, useAnimatedStyle, useScrollOffset } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/native/button';
import { Page, type PageScroll } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { INSET, Section, SectionHeader } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { useAmounts } from '@/components/products/amounts';
import { useAttempt } from '@/components/products/use-changes';
import { isSpice } from '@/components/recipes/kitchen';
import { Notes } from '@/components/recipes/notes';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { useDayMeals } from '@/data/meals';
import { useRecipe, useRecipes, useRestoreRecipe, type RecipeDTO } from '@/data/recipes';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { useSheets } from '@/lib/sheet-context';
import { isHtmlEmpty } from '@/utils/is-html-empty';

/** The only view of a recipe. The Menu, a product and the list of recipes lead here. */
export default function RecipeScreen() {
  const { t } = useTranslation('recipes');
  const params = useLocalSearchParams<{ id: string; meal?: string; date?: string }>();
  const id = Number(params.id);
  const recipes = useRecipes();
  const { data: recipe } = useRecipe(id);
  const restore = useRestoreRecipe();
  const attempt = useAttempt();

  if (recipe) return <Recipe recipe={recipe} mealId={Number(params.meal)} date={params.date} />;
  return (
    <Page title={t('recipe')}>
      {recipes.data ? (
        <Empty
          symbol="recipe"
          text={t('gone')}
          action={{ label: t('bring_back'), onPress: () => void attempt(() => restore.mutateAsync(id)) }}
        />
      ) : (
        <Pending query={recipes} />
      )}
    </Page>
  );
}

/** The bar over the top of the content on iOS. */
const BAR = 54;

/** `mealId` and `date` come from the Menu, where this recipe is planned. */
function Recipe({ recipe, mealId, date }: { recipe: RecipeDTO; mealId: number; date?: string }) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { present } = useSheets();
  const today = useToday();
  const meal = useDayMeals(date ?? today).data?.find((other) => other.id === mealId);
  const [isNameInBar, setIsNameInBar] = useState(false);
  const offset = useRef(0);
  const nameEnd = useRef(Infinity);
  const showName = () => setIsNameInBar(offset.current > nameEnd.current - (Platform.OS === 'ios' ? insets.top + BAR : 0));
  const { id, name, ingredients, notes, source_url } = recipe;
  const hasNotes = !!notes && !isHtmlEmpty(notes);
  return (
    <Page
      title={isNameInBar ? name : ''}
      buttons={[
        { label: t('change'), symbol: 'edit', onPress: () => router.push({ pathname: '/edit-recipe/[id]', params: { id } }) },
        meal
          ? { label: t('change_in_menu'), isMain: true, onPress: () => void present('meal', { data: { meal } }) }
          : { label: t('to_menu'), isMain: true, onPress: () => void present('recipe-plan', { data: { recipe } }) },
      ]}
    >
      {(scroll) => (
        <PhotoScroll
          {...scroll}
          recipe={recipe}
          onScroll={(next) => {
            offset.current = next;
            showName();
          }}
        >
          <Text
            variant="title"
            accessibilityRole="header"
            onLayout={({ nativeEvent: { layout } }) => {
              nameEnd.current = layout.y + layout.height;
              showName();
            }}
            style={[styles.name, recipe.photo_id !== null && styles.underPhoto]}
          >
            {name.trim()}
          </Text>
          {(ingredients.length > 0 || hasNotes) && (
            <Button title={t('cook_start')} onPress={() => router.push({ pathname: '/cook/[id]', params: { id } })} style={styles.cook} />
          )}
          <Ingredients title={t('ingredients')} of={ingredients.filter((ingredient) => !isSpice(ingredient))} />
          <Ingredients title={t('spices')} of={ingredients.filter(isSpice)} />
          {hasNotes && (
            <>
              <SectionHeader title={t('preparation')} />
              <Notes>{notes}</Notes>
            </>
          )}
          {source_url && (
            <Section>
              <Row name={t('source')} tone="tint" onPress={() => void openBrowserAsync(source_url)} />
            </Section>
          )}
        </PhotoScroll>
      )}
    </Page>
  );
}

function Ingredients({ title, of }: { title: string; of: RecipeDTO['ingredients'] }) {
  const router = useRouter();
  const { format } = useAmounts();
  return (
    <Section title={title}>
      {of.map(({ id, label, quantity, unit, product }) => (
        <Row
          key={id}
          name={(label ?? product.name).trim()}
          value={format(quantity, unit)}
          onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
        />
      ))}
    </Section>
  );
}

type PhotoScrollProps = PageScroll & { recipe: RecipeDTO; onScroll: (offset: number) => void; children: ReactNode };

/** With a photo, it starts at the very top, under the bar. Pulled down, the photo grows instead of leaving a gap. */
function PhotoScroll({ recipe, onScroll, children, ...scroll }: PhotoScrollProps) {
  const { width, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const list = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(list);
  const height = Math.min(width, screenHeight * 0.48);
  const stretch = useAnimatedStyle(() => {
    const pulled = Math.max(-offset.get(), 0);
    return { transform: [{ translateY: -pulled / 2 }, { scale: 1 + pulled / height }] };
  });
  const hasPhoto = recipe.photo_id !== null;
  return (
    <Animated.ScrollView
      {...scroll}
      ref={list}
      {...(hasPhoto && {
        contentInsetAdjustmentBehavior: 'never',
        contentContainerStyle: { paddingBottom: insets.bottom + 32 },
      })}
      onScroll={({ nativeEvent }) => onScroll(nativeEvent.contentOffset.y)}
    >
      {hasPhoto && (
        <Animated.View style={[{ height }, stretch]}>
          <RecipePhoto recipe={recipe} size="full" style={{ flex: 1 }} />
        </Animated.View>
      )}
      {children}
    </Animated.ScrollView>
  );
}

const useStyles = createStyles(() => ({
  name: { paddingTop: 8, paddingHorizontal: INSET },
  underPhoto: { paddingTop: 20 },
  cook: { marginTop: 16, marginHorizontal: INSET },
}));
