import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useEffectEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CookIngredients } from '@/components/cook/ingredients';
import { Step } from '@/components/cook/step';
import { TimerPill } from '@/components/cook/timer-pill';
import { Button } from '@/components/native/button';
import { Page, type PageScroll } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { BAR_GAP } from '@/constants/design';
import { useCooking } from '@/data/cooking';
import { useRecipe, useRecipes, type RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { linkInNotes } from '@/lib/recipe-steps';
import { useSheets } from '@/lib/sheet-context';

export default function CookScreen() {
  const { t } = useTranslation('recipes');
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipes = useRecipes();
  const { data: recipe } = useRecipe(Number(id));
  if (recipe) return <Cook key={recipe.id} recipe={recipe} />;
  return (
    <Page title={t('cook')}>
      {recipes.data ? <Empty symbol="recipe" text={t('gone')} /> : <Pending query={recipes} />}
    </Page>
  );
}

function Cook({ recipe }: { recipe: RecipeDTO }) {
  useKeepAwake();
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const router = useRouter();
  const { present } = useSheets();
  const isLargeText = useLargeText();
  const cooking = useCooking(recipe);
  const { isReady, steps, index, isLast, timers } = cooking;
  const link = recipe.source_url ?? linkInNotes(recipe.notes);
  const finish = () => {
    cooking.finish();
    router.back();
  };
  return (
    <Page
      title={recipe.name.trim()}
      question={
        timers.length > 0 && (
          <View style={styles.timers}>
            {timers.map((timer) => (
              <TimerPill
                key={timer.id}
                timer={timer}
                number={timers.length > 1 && steps.length > 1 ? timer.step + 1 : null}
                onPress={() => cooking.goTo(timer.step)}
                onStop={() => cooking.stop(timer.id)}
              />
            ))}
          </View>
        )
      }
      footer={
        <View style={[styles.buttons, isLargeText && styles.stacked]}>
          {steps.length > 0 && recipe.ingredients.length > 0 && (
            <Button
              title={t('ingredients')}
              variant="glass"
              onPress={() => void present('cook-ingredients', { data: { recipe } })}
              style={!isLargeText && styles.button}
            />
          )}
          <Button
            title={t(isLast ? 'done' : 'step_next')}
            variant="main"
            onPress={() => (isLast ? finish() : cooking.goTo(index + 1))}
            style={!isLargeText && styles.button}
          />
        </View>
      }
    >
      {(scroll) =>
        isReady && steps.length ? (
          <Steps scroll={scroll} cooking={cooking} />
        ) : (
          <ScrollView {...scroll}>
            {isReady && <CookIngredients recipe={recipe} checked={cooking.checked} toggle={cooking.toggle} />}
            {link && (
              <Section>
                <Row name={t('source')} tone="tint" onPress={() => void openBrowserAsync(link)} />
              </Section>
            )}
          </ScrollView>
        )
      }
    </Page>
  );
}

/** The current step stands near the top, with the end of the previous one above it. */
function Steps({ scroll, cooking }: { scroll: PageScroll; cooking: ReturnType<typeof useCooking> }) {
  const { steps, index, goTo, start } = cooking;
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const isStill = useReducedMotion();
  const list = useRef<ScrollViewInstance>(null);
  const tops = useRef<number[]>([]);
  // On iOS the content goes under the bar.
  const covered = Platform.OS === 'ios' ? insets.top + BAR : 0;
  const show = (step: number, animated: boolean) =>
    list.current?.scrollTo({ y: Math.max((tops.current[step] ?? 0) - covered - PREVIOUS, 0), animated });

  const isOpened = useRef(false);
  const follow = useEffectEvent(() => {
    if (isOpened.current) show(index, !isStill);
  });
  useEffect(() => follow(), [index]);
  return (
    <>
      <ScrollView
        {...scroll}
        ref={list}
        // The system would make room for the bar only after the first step is shown, and move it.
        contentInsetAdjustmentBehavior="never"
        onContentSizeChange={() => {
          if (isOpened.current) return;
          isOpened.current = true;
          // The places of the steps come right after it.
          requestAnimationFrame(() => show(index, false));
        }}
        // Also the last step can be at the top.
        contentContainerStyle={{ paddingTop: covered + 10, paddingBottom: height - covered - PREVIOUS - SHORTEST }}
      >
        {steps.map((step, place) => (
          <Step
            key={place}
            step={step}
            number={steps.length > 1 ? place + 1 : null}
            title={step.section !== steps[place - 1]?.section ? step.section : null}
            isCurrent={place === index}
            onSelect={() => goTo(place)}
            onTimer={start}
            onLayout={({ nativeEvent: { layout } }) => {
              tops.current[place] = layout.y;
            }}
          />
        ))}
      </ScrollView>
      {/* The blur of the system is too weak for such large words. */}
      {Platform.OS === 'ios' && <View pointerEvents="none" style={[styles.top, { height: covered + 16 }]} />}
    </>
  );
}

/** The navigation bar. */
const BAR = 44;
/** The height of a step of two lines. */
const SHORTEST = 92;
/** How much of the previous step stays on the screen. */
const PREVIOUS = 60;

const useStyles = createStyles((colors) => ({
  timers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  buttons: { flex: 1, flexDirection: 'row', gap: BAR_GAP },
  stacked: { flexDirection: 'column' },
  button: { flex: 1 },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    experimental_backgroundImage: `linear-gradient(to bottom, ${colors.page} 80%, ${colors.page}00)`,
  },
}));
