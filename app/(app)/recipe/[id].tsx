import { useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import { Button } from '@/components/native/button';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Placed, Section } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Empty, Pending } from '@/components/native/states';
import { useAmounts } from '@/components/products/amounts';
import { useAttempt } from '@/components/products/use-changes';
import { Heading } from '@/components/recipes/heading';
import { isSpice } from '@/components/recipes/kitchen';
import { MenuButton } from '@/components/recipes/menu-button';
import { useLost } from '@/components/recipes/recipe-photo';
import { RecipeScroll } from '@/components/recipes/recipe-scroll';
import { Steps } from '@/components/recipes/steps';
import { BAR_GAP } from '@/constants/design';
import { useDayMeals, type MealDTO } from '@/data/meals';
import { useRecipe, useRecipes, useRestoreRecipe, type RecipeDTO } from '@/data/recipes';
import { useDelayed } from '@/hooks/use-delayed';
import { useLargeText } from '@/hooks/use-large-text';
import { useToday } from '@/hooks/use-today';
import { linkInNotes, recipeSteps } from '@/lib/recipe-steps';

/** The only view of a recipe. The Menu, a product and the list of recipes lead here. */
export default function RecipeScreen() {
  const { t } = useTranslation('recipes');
  const params = useLocalSearchParams<{ id: string; meal?: string; date?: string }>();
  const id = Number(params.id);
  const mealId = Number(params.meal);
  const today = useToday();
  const recipes = useRecipes();
  const { data: recipe } = useRecipe(id);
  const meal = useDayMeals(params.date ?? today).data?.find((other) => other.id === mealId);
  const restore = useRestoreRecipe();
  const attempt = useAttempt();
  const isRestoring = useRef(false);
  const isPending = useDelayed(!recipe) || !recipe;
  // Only when the server really does not have it, and then no refreshing takes that away.
  const [isGone, setIsGone] = useState(false);
  const isMissing = !!recipes.data && !recipe && recipes.fetchStatus === 'idle' && !recipes.error;
  if (isMissing && !isGone) setIsGone(true);
  if (recipe && isGone) setIsGone(false);

  const bringBack = async () => {
    if (isRestoring.current) return;
    isRestoring.current = true;
    await attempt(() => restore.mutateAsync(id));
    isRestoring.current = false;
  };
  if (isGone && !recipe) {
    return (
      <Page title={t('recipe')}>
        <Empty
          symbol="recipe"
          isQuiet
          text={t('gone')}
          action={{
            label: t('bring_back'),
            onPress: () => void bringBack(),
          }}
        />
      </Page>
    );
  }
  const pending = (
    <Pending
      query={recipes}
      what={t('one_not_loaded')}
      skeleton={
        <>
          <Heading>{t('ingredients')}</Heading>
          <SkeletonRows count={8} hasValue height="home" />
        </>
      }
    />
  );
  // The Menu already knows the name.
  const known = recipe ?? (meal?.recipe_id === id ? { id, name: meal.name, photo_id: null } : null);
  if (!known) return <Page title={t('recipe')}>{pending}</Page>;
  return <Recipe known={known} recipe={isPending ? undefined : recipe} meal={meal} pending={pending} />;
}

type Props = {
  /** Seen at once. */
  known: Pick<RecipeDTO, 'id' | 'name' | 'photo_id'>;
  recipe?: RecipeDTO;
  /** Where this recipe is planned, when it was opened from the Menu. */
  meal?: MealDTO;
  /** In the place of the ingredients and the steps until there is a `recipe`. */
  pending: ReactNode;
};

function Recipe({ known, recipe, meal, pending }: Props) {
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const isLargeText = useLargeText();
  const [lost, lose] = useLost<number>();
  const { id, photo_id } = known;
  const hasPhoto = photo_id !== null && !lost.includes(photo_id);
  const steps = recipeSteps(recipe?.notes ?? null);
  const source = recipe && (recipe.source_url ?? linkInNotes(recipe.notes));
  // While it is not known, the buttons stand as in most recipes.
  const canCook = !recipe || recipe.ingredients.length > 0 || steps.length > 0;
  const edit = () => router.push({ pathname: '/edit-recipe/[id]', params: { id } });
  return (
    <Page
      title=""
      isOpenAbove={hasPhoto}
      // On a photo they are different.
      buttons={
        hasPhoto && Platform.OS === 'ios'
          ? []
          : [{ label: t('change'), symbol: 'edit', isDisabled: !recipe, onPress: edit }]
      }
      footer={
        <View style={[styles.footer, isLargeText && styles.stacked]}>
          <MenuButton
            recipe={recipe}
            meal={meal}
            variant={canCook ? 'glass' : 'main'}
            style={!canCook && !isLargeText && styles.wide}
          />
          {canCook && (
            <Button
              variant="main"
              title={t('cook_start')}
              isDisabled={!recipe}
              style={!isLargeText && styles.wide}
              onPress={() => router.push({ pathname: '/cook/[id]', params: { id } })}
            />
          )}
        </View>
      }
    >
      {(scroll) => (
        <RecipeScroll
          {...scroll}
          recipe={hasPhoto ? known : { ...known, photo_id: null }}
          onEdit={edit}
          onPhotoLost={() => photo_id !== null && lose(photo_id)}
        >
          {recipe ? (
            <>
              <Ingredients title={t('ingredients')} of={recipe.ingredients.filter((ingredient) => !isSpice(ingredient))} />
              <Ingredients title={t('spices')} of={recipe.ingredients.filter(isSpice)} />
              <Steps title={t('preparation')} steps={steps} />
            </>
          ) : (
            pending
          )}
          {!canCook && (
            <Section>
              <Row name={t('fill_in')} isLink onPress={edit} />
            </Section>
          )}
          {source && (
            <Section>
              <Row name={t('source')} isLink onPress={() => void openBrowserAsync(source)} />
            </Section>
          )}
        </RecipeScroll>
      )}
    </Page>
  );
}

function Ingredients({ title, of }: { title: string; of: RecipeDTO['ingredients'] }) {
  const router = useRouter();
  const { format } = useAmounts();
  return (
    <View>
      {of.length > 0 && <Heading>{title}</Heading>}
      {of.map(({ id, label, quantity, unit, product }, index) => (
        <Placed key={id} isFirst={index === 0} isLast={index === of.length - 1}>
          <Row
            height="home"
            name={label?.trim() || product.name.trim()}
            value={format(quantity, unit)}
            onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
          />
        </Placed>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { flex: 1, flexDirection: 'row', gap: BAR_GAP },
  stacked: { flexDirection: 'column' },
  wide: { flex: 1 },
});
