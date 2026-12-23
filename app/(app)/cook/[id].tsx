import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CookSkeleton } from '@/components/cook/cook-skeleton';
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
import { useDelayed } from '@/hooks/use-delayed';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { linkInNotes } from '@/lib/recipe-steps';
import { useSheets } from '@/lib/sheet-context';

export default function CookScreen() {
  const { t } = useTranslation(['recipes', 'shopping']);
  const styles = useStyles();
  const isLargeText = useLargeText();
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipes = useRecipes();
  const { data: recipe } = useRecipe(Number(id));
  // A recipe that the other person has just added comes with the next answer.
  const isUnknown = !recipe && (!recipes.data || recipes.isFetching);
  const isWaiting = useDelayed(isUnknown);
  if (recipe && !isWaiting) return <Cook key={recipe.id} recipe={recipe} />;
  const isPending = isUnknown || isWaiting;
  return (
    <Page
      title={t('cook')}
      footer={
        isPending && (
          <View style={[styles.buttons, isLargeText && styles.stacked]}>
            <Button variant="glass" title={t('ingredients')} isDisabled onPress={() => {}} style={!isLargeText && styles.button} />
            <Button variant="main" title={t('step_next')} isDisabled onPress={() => {}} style={!isLargeText && styles.button} />
          </View>
        )
      }
    >
      {isPending ? (
        <Pending query={recipes} what={t('shopping:cook.not_loaded')} skeleton={<CookSkeleton />} />
      ) : (
        <Empty isQuiet symbol="recipe" text={t('gone')} />
      )}
    </Page>
  );
}

function Cook({ recipe }: { recipe: RecipeDTO }) {
  useKeepAwake();
  const { t } = useTranslation(['recipes', 'shopping']);
  const styles = useStyles();
  const router = useRouter();
  const { present } = useSheets();
  const isLargeText = useLargeText();
  const cooking = useCooking(recipe);
  const { isReady, steps, index, isLast, timers } = cooking;
  const link = recipe.source_url ?? linkInNotes(recipe.notes);
  // How high are the things that float at the bottom. A step ends above them instead of going under.
  const [timersHeight, setTimersHeight] = useState(0);
  const [buttonsHeight, setButtonsHeight] = useState(0);
  const floating = buttonsHeight + (timers.length ? timersHeight + BAR_GAP : 0);
  // A second touch would also close the screen under this one.
  const isFinished = useRef(false);
  const finish = () => {
    if (isFinished.current) return;
    isFinished.current = true;
    cooking.finish();
    router.back();
  };
  return (
    <Page
      title={recipe.name.trim()}
      question={
        timers.length > 0 && (
          <View onLayout={heightTo(setTimersHeight)} style={styles.timers}>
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
        <View onLayout={heightTo(setButtonsHeight)} style={[styles.buttons, isLargeText && styles.stacked]}>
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
          <Steps scroll={scroll} cooking={cooking} floating={floating} />
        ) : (
          <ScrollView {...scroll}>
            {isReady && <CookIngredients recipe={recipe} checked={cooking.checked} toggle={cooking.toggle} />}
            {isReady && !recipe.ingredients.length && !link && (
              <Empty
                symbol="recipe"
                text={t('shopping:cook.empty')}
                action={{ label: t('fill_in'), onPress: () => router.push(`/edit-recipe/${recipe.id}`) }}
              />
            )}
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

const heightTo =
  (set: (height: number) => void) =>
  ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
    set(layout.height);

type StepsProps = { scroll: PageScroll; cooking: ReturnType<typeof useCooking>; floating: number };

/** The current step stands at the top, below the end of the previous one. */
function Steps({ scroll, cooking, floating }: StepsProps) {
  const { steps, index, goTo, start } = cooking;
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const isStill = useReducedMotion();
  // Larger letters need all the room for the current step.
  const above = useLargeText() ? FADE : PREVIOUS;
  const list = useRef<ScrollViewInstance>(null);
  const tops = useRef<number[]>([]);
  const [height, setHeight] = useState(0);
  const show = (step: number, animated: boolean) =>
    list.current?.scrollTo({ y: Math.max((tops.current[step] ?? 0) - above, 0), animated });

  const isOpened = useRef(false);
  const follow = useEffectEvent(() => {
    if (isOpened.current) show(index, !isStill);
  });
  useEffect(() => follow(), [index]);
  return (
    <View
      style={{
        flex: 1,
        // On iOS the screen starts under the bar.
        marginTop: Platform.OS === 'ios' ? insets.top + BAR : 0,
        marginBottom: floating + Math.max(insets.bottom, 16),
      }}
    >
      <ScrollView
        {...scroll}
        ref={list}
        contentInsetAdjustmentBehavior="never"
        onLayout={heightTo(setHeight)}
        onContentSizeChange={() => {
          if (isOpened.current || !height) return;
          isOpened.current = true;
          // The places of the steps come right after it.
          requestAnimationFrame(() => show(index, false));
        }}
        // Also the last step can be at the top.
        contentContainerStyle={{ paddingTop: FADE, paddingBottom: Math.max(height - above - SHORTEST, FADE) }}
      >
        {steps.map((step, place) => (
          <Step
            key={place}
            step={step}
            number={steps.length > 1 ? place + 1 : null}
            isWide={steps.length > 9}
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
      <View pointerEvents="none" style={styles.fade} />
    </View>
  );
}

/** The navigation bar. */
const BAR = 44;
/** The words disappear before they reach the name of the recipe. */
const FADE = 16;
/** The height of a step of two lines. */
const SHORTEST = 92;
/** The last line of the previous step, which stays on the screen. */
const PREVIOUS = 52;

const useStyles = createStyles((colors) => ({
  timers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  buttons: { flex: 1, flexDirection: 'row', gap: BAR_GAP },
  stacked: { flexDirection: 'column' },
  button: { flex: 1 },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: FADE,
    experimental_backgroundImage: `linear-gradient(to bottom, ${colors.page} 40%, ${colors.page}00)`,
  },
}));
