import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { TimerRow } from '@/components/cook/timer-row';
import { Button } from '@/components/native/button';
import { Check } from '@/components/native/check';
import { Page } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { INSET, Section, SectionHeader } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { useAmounts } from '@/components/products/amounts';
import { isSpice } from '@/components/recipes/kitchen';
import { useCooking } from '@/data/cooking';
import { useRecipe, useRecipes, type RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { linkInNotes } from '@/lib/recipe-steps';

export default function CookScreen() {
  const { t } = useTranslation('recipes');
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipes = useRecipes();
  const { data: recipe } = useRecipe(Number(id));
  if (recipe) return <Cook key={recipe.id} recipe={recipe} />;
  return <Page title={t('cook')}>{recipes.data ? <Empty symbol="recipe" text={t('gone')} /> : <Pending query={recipes} />}</Page>;
}

function Cook({ recipe }: { recipe: RecipeDTO }) {
  useKeepAwake();
  const { t } = useTranslation('recipes');
  const router = useRouter();
  const isLargeText = useLargeText();
  const cooking = useCooking(recipe);
  const { isReady, steps, step, index, isLast, timers } = cooking;
  const link = recipe.source_url ?? linkInNotes(recipe.notes);
  const finish = () => {
    cooking.finish();
    router.back();
  };

  const ingredients = (title: string, of: RecipeDTO['ingredients']) => (
    <Ingredients title={title} of={of} checked={cooking.checked} onToggle={cooking.toggle} />
  );
  return (
    <Page title={recipe.name.trim()}>
      {(scroll) => (
        // Another step starts from the top.
        <ScrollView key={index} {...scroll}>
          {isReady && (
            <>
              <Section>
                {timers.map((timer) => (
                  <TimerRow key={timer.id} timer={timer} onStop={() => cooking.stop(timer.id)} />
                ))}
              </Section>
              {step && (
                <>
                  <SectionHeader title={step.section ?? (steps.length > 1 ? t('step', { number: index + 1, count: steps.length }) : t('preparation'))} />
                  <Text variant="title2" accessibilityLiveRegion="polite" style={styles.step}>
                    {step.text}
                  </Text>
                  <Section>
                    {step.timers.map((timer) => (
                      <Row key={timer.start} name={timer.text} action={t('timer_start')} onPress={() => cooking.start(timer)} />
                    ))}
                  </Section>
                  {steps.length > 1 && (
                    <View style={[styles.buttons, isLargeText && styles.stacked]}>
                      <Button title={t('step_back')} isDisabled={index === 0} onPress={() => cooking.goTo(index - 1)} style={styles.button} />
                      {isLast ? (
                        <Button title={t('done')} variant="main" onPress={finish} style={styles.button} />
                      ) : (
                        <Button title={t('step_next')} variant="main" onPress={() => cooking.goTo(index + 1)} style={styles.button} />
                      )}
                    </View>
                  )}
                </>
              )}
              {ingredients(t('ingredients'), recipe.ingredients.filter((ingredient) => !isSpice(ingredient)))}
              {ingredients(t('spices'), recipe.ingredients.filter(isSpice))}
              {!step && link && (
                <Section>
                  <Row name={t('source')} tone="tint" onPress={() => void openBrowserAsync(link)} />
                </Section>
              )}
              {steps.length < 2 && <Button title={t('done')} variant="main" onPress={finish} style={styles.finish} />}
            </>
          )}
        </ScrollView>
      )}
    </Page>
  );
}

type IngredientsProps = {
  title: string;
  of: RecipeDTO['ingredients'];
  checked: number[];
  onToggle: (id: number) => void;
};

function Ingredients({ title, of, checked, onToggle }: IngredientsProps) {
  const { format } = useAmounts();
  return (
    <Section title={title}>
      {of.map(({ id, label, quantity, unit, product }) => {
        const isChecked = checked.includes(id);
        return (
          <Row
            key={id}
            name={(label ?? product.name).trim()}
            value={format(quantity, unit)}
            leading={<Check isChecked={isChecked} />}
            isChecked={isChecked}
            isMuted={isChecked}
            onPress={() => onToggle(id)}
          />
        );
      })}
    </Section>
  );
}

const styles = StyleSheet.create({
  step: { paddingHorizontal: INSET },
  buttons: { flexDirection: 'row', gap: 10, paddingTop: 20, paddingHorizontal: INSET },
  // "Dalej" stays the first to reach.
  stacked: { flexDirection: 'column-reverse' },
  button: { flexGrow: 1, flexBasis: 'auto', minWidth: '40%' },
  finish: { paddingTop: 20, paddingHorizontal: INSET },
});
