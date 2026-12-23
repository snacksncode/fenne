import { useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/native/button';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { useAmounts } from '@/components/products/amounts';
import { useAttempt } from '@/components/products/use-changes';
import { isSpice } from '@/components/recipes/kitchen';
import { RecipeScroll } from '@/components/recipes/recipe-scroll';
import { Steps } from '@/components/recipes/steps';
import { BAR_GAP } from '@/constants/design';
import { useDayMeals } from '@/data/meals';
import { useRecipe, useRecipes, useRestoreRecipe, type RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { useToday } from '@/hooks/use-today';
import { linkInNotes, recipeSteps } from '@/lib/recipe-steps';
import { useSheets } from '@/lib/sheet-context';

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

/** `mealId` and `date` come from the Menu, where this recipe is planned. */
function Recipe({ recipe, mealId, date }: { recipe: RecipeDTO; mealId: number; date?: string }) {
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const { present } = useSheets();
  const isLargeText = useLargeText();
  const today = useToday();
  const meal = useDayMeals(date ?? today).data?.find((other) => other.id === mealId);
  const { id, ingredients, notes } = recipe;
  const steps = recipeSteps(notes);
  const source = recipe.source_url ?? linkInNotes(notes);
  const canCook = ingredients.length > 0 || steps.length > 0;
  const edit = () => router.push({ pathname: '/edit-recipe/[id]', params: { id } });
  return (
    <Page
      title=""
      isOpenAbove={recipe.photo_id !== null}
      buttons={[{ label: t('change'), symbol: 'edit', onPress: edit }]}
      footer={
        <View style={[styles.footer, isLargeText && styles.stacked]}>
          <Button
            variant={canCook ? 'glass' : 'main'}
            title={t(meal ? 'change_in_menu' : 'to_menu')}
            style={!canCook && !isLargeText && styles.wide}
            onPress={() => void (meal ? present('meal', { data: { meal } }) : present('recipe-plan', { data: { recipe } }))}
          />
          {canCook && (
            <Button
              variant="main"
              title={t('cook_start')}
              style={!isLargeText && styles.wide}
              onPress={() => router.push({ pathname: '/cook/[id]', params: { id } })}
            />
          )}
        </View>
      }
    >
      {(scroll) => (
        <RecipeScroll {...scroll} recipe={recipe}>
          <Ingredients title={t('ingredients')} of={ingredients.filter((ingredient) => !isSpice(ingredient))} />
          <Ingredients title={t('spices')} of={ingredients.filter(isSpice)} />
          <Steps title={t('preparation')} steps={steps} />
          {!canCook && (
            <Section>
              <Row name={t('fill_in')} tone="tint" onPress={edit} />
            </Section>
          )}
          {source && (
            <Section>
              <Row name={t('source')} tone="tint" onPress={() => void openBrowserAsync(source)} />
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

const styles = StyleSheet.create({
  footer: { flex: 1, flexDirection: 'row', gap: BAR_GAP },
  stacked: { flexDirection: 'column' },
  wide: { flex: 1 },
});
