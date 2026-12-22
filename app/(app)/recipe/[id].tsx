import { useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { Bell, BookX, CalendarDays, CalendarPlus, Camera, ImageIcon, Link, Pencil } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedRef, useAnimatedStyle, useScrollOffset } from 'react-native-reanimated';
import { useAttempt } from '@/components/products/use-changes';
import { EffortFact, Fact } from '@/components/recipes/fact';
import { IngredientRow } from '@/components/recipes/ingredient-row';
import { isSpice, useKitchen } from '@/components/recipes/kitchen';
import { Notes } from '@/components/recipes/notes';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { useChangePhoto } from '@/components/recipes/use-photo';
import { useRemoveRecipe } from '@/components/recipes/use-remove-recipe';
import { AisleHeader } from '@/components/ui/aisle';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { Screen, type ScrollProps } from '@/components/ui/screen';
import { Empty, Pending } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { GUTTER } from '@/constants/layout';
import { useMeals } from '@/data/meals';
import { useRecipe, useRecipes, useRestoreRecipe, type RecipeDTO } from '@/data/recipes';
import { formatRelativeDay, shiftMonth } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { isHtmlEmpty } from '@/utils/is-html-empty';
import { useSheets } from '@/lib/sheet-context';

/** How far the rounded content goes over the photo. */
const OVERLAP = 30;

/** The only view of a recipe. The Menu, a product and the list of recipes lead here. */
export default function RecipeScreen() {
  const { t } = useTranslation('recipes');
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const recipes = useRecipes();
  const { data: recipe } = useRecipe(id);
  const restore = useRestoreRecipe();
  const attempt = useAttempt();

  if (recipe) return <Recipe recipe={recipe} />;
  return (
    <Screen leave="back" title={t('recipe')} titleStyle="hidden">
      {recipes.data ? (
        <Empty
          icon={BookX}
          text={t('gone')}
          action={{ label: t('bring_back'), onPress: () => void attempt(() => restore.mutateAsync(id)) }}
        />
      ) : (
        <Pending query={recipes} />
      )}
    </Screen>
  );
}

function Recipe({ recipe }: { recipe: RecipeDTO }) {
  const { t } = useTranslation('recipes');
  const { t: common } = useTranslation();
  const styles = useStyles();
  const router = useRouter();
  const today = useToday();
  const { width, height } = useWindowDimensions();
  const { present } = useSheets();
  const { placeOf } = useKitchen();
  const remove = useRemoveRecipe();
  const photo = useChangePhoto();
  const { data: meals = [] } = useMeals(today, shiftMonth(today, 3));

  const { id, name, notes, source_url, reminder_text } = recipe;
  const planned = meals.find((meal) => meal.recipe_id === id && meal.date >= today);
  const hasPhoto = !!photo.local || recipe.photo_id !== null;
  const photoHeight = Math.min(width, height * 0.48);
  const spices = recipe.ingredients.filter(isSpice);
  const rows = (ingredients: RecipeDTO['ingredients']) =>
    ingredients.map((ingredient) => (
      <IngredientRow key={ingredient.id} ingredient={ingredient} place={placeOf(ingredient.product.id)} />
    ));

  return (
    <Screen
      leave="back"
      title={name}
      titleStyle="hidden"
      right={
        <View style={styles.buttons}>
          {hasPhoto && <IconButton icon={ImageIcon} label={t('photo_change')} onPress={() => void photo.change(recipe)} />}
          <IconButton
            icon={Pencil}
            label={t('change')}
            onPress={() => router.push({ pathname: '/edit-recipe/[id]', params: { id } })}
          />
        </View>
      }
      dock={
        <Button
          icon={CalendarPlus}
          title={t('to_menu')}
          onPress={() => void present('recipe-plan', { data: { recipe } })}
        />
      }
    >
      {(scroll) => (
        <PhotoScroll
          scroll={scroll}
          height={photoHeight}
          photo={hasPhoto && <RecipePhoto recipe={recipe} local={photo.local} size="full" style={styles.photo} />}
        >
          <View style={styles.top}>
            <Text variant="display" accessibilityRole="header">
              {name}
            </Text>
            {(recipe.effort !== 'normal' || planned) && (
              <View style={styles.facts}>
                <EffortFact effort={recipe.effort} />
                {planned && <Fact icon={CalendarDays}>{formatRelativeDay(planned.date, today, common)}</Fact>}
              </View>
            )}
            {!hasPhoto && (
              <Button
                variant="secondary"
                icon={Camera}
                title={t('photo_add')}
                onPress={() => void photo.change(recipe)}
                style={styles.start}
              />
            )}
          </View>

          {rows(recipe.ingredients.filter((ingredient) => !isSpice(ingredient)))}
          {spices.length > 0 && <AisleHeader aisle="przyprawy" name={t('spices')} />}
          {rows(spices)}

          {!!notes && !isHtmlEmpty(notes) && (
            <View style={styles.notes}>
              <Text variant="section" accessibilityRole="header">
                {t('preparation')}
              </Text>
              <Notes>{notes}</Notes>
            </View>
          )}
          <View style={styles.more}>
            {reminder_text && (
              <View style={styles.reminder}>
                <Icon of={Bell} size={20} color="textMuted" />
                <Text style={styles.reminderText}>{reminder_text}</Text>
              </View>
            )}
            {source_url && (
              <Button
                variant="secondary"
                icon={Link}
                title={new URL(source_url).hostname.replace(/^www\./, '')}
                accessibilityLabel={t('source')}
                onPress={() => void openBrowserAsync(source_url)}
                style={styles.start}
              />
            )}
          </View>
          <Button
            variant="link"
            title={t('delete')}
            onPress={() => {
              router.back();
              void remove(recipe);
            }}
            style={styles.delete}
          />
        </PhotoScroll>
      )}
    </Screen>
  );
}

type PhotoScrollProps = { scroll: ScrollProps; photo: ReactNode; height: number; children: ReactNode };

/** The content goes over the photo. Pulled down, the photo grows instead of leaving a gap. */
function PhotoScroll({ scroll: { ref, onScroll, contentContainerStyle, ...scroll }, photo, height, children }: PhotoScrollProps) {
  const styles = useStyles();
  const list = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(list);
  const stretch = useAnimatedStyle(() => {
    const pulled = Math.max(-offset.get(), 0);
    return { transform: [{ translateY: -pulled / 2 }, { scale: 1 + pulled / height }] };
  });
  return (
    <Animated.ScrollView
      {...scroll}
      ref={(instance) => {
        list(instance);
        ref(instance);
      }}
      onScroll={(event) => {
        // The header stays clear over the photo.
        const { x, y } = event.nativeEvent.contentOffset;
        const contentOffset = { x, y: photo ? y - height + 90 : y };
        onScroll?.({ ...event, nativeEvent: { ...event.nativeEvent, contentOffset } });
      }}
      contentContainerStyle={[contentContainerStyle, !!photo && styles.underPhoto]}
    >
      {photo && <Animated.View style={[{ height }, stretch]}>{photo}</Animated.View>}
      <View style={!!photo && styles.surface}>{children}</View>
    </Animated.ScrollView>
  );
}

const useStyles = createStyles((colors) => ({
  buttons: { flexDirection: 'row', gap: 8 },
  underPhoto: { paddingTop: 0 },
  photo: { flex: 1 },
  surface: {
    marginTop: -OVERLAP,
    paddingTop: 24,
    borderTopLeftRadius: OVERLAP,
    borderTopRightRadius: OVERLAP,
    borderCurve: 'continuous',
    backgroundColor: colors.background,
  },
  top: { gap: 10, paddingHorizontal: GUTTER, paddingBottom: 10 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 },
  start: { alignSelf: 'flex-start' },
  notes: { gap: 12, paddingTop: 32, paddingHorizontal: GUTTER },
  more: { gap: 20, paddingTop: 24, paddingHorizontal: GUTTER },
  reminder: { flexDirection: 'row', gap: 10 },
  reminderText: { flex: 1 },
  delete: { alignSelf: 'center', marginTop: 24 },
}));
