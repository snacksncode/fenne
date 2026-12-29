import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { ChefHat, Pencil, SearchX, Undo2 } from 'lucide-react-native';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';
import { GUIDE_HEIGHT, GuideBar } from '@/components/guide/guide-bar';
import { TimeChip } from '@/components/ui/time-chip';
import { MovingView } from '@/components/native/moving-view';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { useOnce } from '@/components/native/use-once';
import { IngredientLines } from '@/components/recipes/ingredient-lines';
import { RecipeEditor } from '@/components/recipes/recipe-form';
import { RecipeShell } from '@/components/recipes/recipe-shell';
import { LinesSkeleton } from '@/components/recipes/skeletons';
import { SourceLink } from '@/components/recipes/source-link';
import { Empty } from '@/components/ui/empty';
import { useFooterHeight } from '@/components/ui/footer';
import { BigButton } from '@/components/ui/options';
import { Page } from '@/components/ui/page';
import { Timers, useTimersHeight } from '@/components/ui/timers';
import { BAR_GAP, FIELD_LINE, MARGIN, type } from '@/constants/design';
import { appear, spring, vanish } from '@/constants/motion';
import { useMealOfDay } from '@/data/meals';
import { type RecipeDTO, useRecipe, useRecipes, useRestoreRecipe } from '@/data/recipes';
import { useAttempt } from '@/hooks/use-attempt';
import { useGuide } from '@/hooks/use-guide';
import { useToday } from '@/hooks/use-today';
import { go, goToDay } from '@/lib/navigation';
import { linkInNotes, recipeText } from '@/lib/recipe-text';
import { tied } from '@/utils/tied';

/** The only view of a recipe. The Menu, a product and the box of recipes lead here. */
export default function RecipeScreen() {
  const { t } = useTranslation('recipes');
  const { meal, date, ...params } = useLocalSearchParams<{ id: string; meal?: string; date?: string }>();
  const id = Number(params.id);
  const recipes = useRecipes();
  const { data: recipe } = useRecipe(id);
  // Decided once, so that the page stays the same one when the recipe arrives.
  const [isNamedByMenu] = useState(!recipe && !!meal && !!date);
  // Only when the server really does not have it, and then no refreshing takes that away.
  const [isGone, setIsGone] = useState(false);
  const isMissing = !!recipes.data && !recipe && recipes.fetchStatus === 'idle' && !recipes.error;
  if (isMissing && !isGone) setIsGone(true);
  if (recipe && isGone) setIsGone(false);

  if (isGone && !recipe) return <Gone id={id} />;
  const pending = <Pending query={recipes} what={t('one_not_loaded')} skeleton={<LinesSkeleton />} />;
  const page = (name?: string) => {
    const known = recipe ?? (name !== undefined && { id, name, photo_id: null });
    return known ? <RecipePage known={known} recipe={recipe} pending={pending} /> : <Page title={t('recipe')}>{pending}</Page>;
  };
  return isNamedByMenu ? <NamedByMenu id={id} meal={Number(meal)} date={date!}>{page}</NamedByMenu> : page();
}

/** The Menu already knows the name of what it has opened. */
function NamedByMenu({ id, meal, date, children }: { id: number; meal: number; date: string; children: (name?: string) => ReactNode }) {
  const planned = useMealOfDay(date, meal);
  return children(planned?.recipe_id === id ? planned.name : undefined);
}

function Gone({ id }: { id: number }) {
  const { t } = useTranslation('recipes');
  const restore = useRestoreRecipe();
  const attempt = useAttempt();
  const bringBack = useOnce(() => attempt(() => restore.mutateAsync(id)));
  return (
    <Page title={t('recipe')}>
      <Empty Icon={SearchX} text={t('gone')}>
        <BigButton isQuiet text={t('bring_back')} Icon={Undo2} onPress={bringBack} />
      </Empty>
    </Page>
  );
}

type Props = {
  /** Seen at once. */
  known: Pick<RecipeDTO, 'id' | 'name' | 'photo_id'>;
  recipe?: RecipeDTO;
  /** In the place of the ingredients and the text until there is a `recipe`. */
  pending: ReactNode;
};

function RecipePage({ known, recipe, pending }: Props) {
  const { t } = useTranslation('recipes');
  const isFocused = useIsFocused();
  const footerHeight = useFooterHeight();
  const [nameHeight, setNameHeight] = useState(68);
  const { isOn: isEditing, isChanging, change } = useChange();
  const today = useToday();
  const timers = useTimersHeight();
  const isGuided = useGuide()?.step === 'plan' && !timers;

  const name = known.name.trim();
  const notes = recipe?.notes ?? null;
  const source = recipe && (recipe.source_url ?? linkInNotes(notes));
  // How to make it is only on the page to cook from. While it is not known, the buttons stand as if it was there.
  const canCook = !recipe || recipeText(notes, source).length > 0;
  const isBare = !canCook && !source && recipe.ingredients.length === 0;

  const edit = () => recipe && change(true);
  const end = () => {
    Keyboard.dismiss();
    change(false);
  };
  const cook = { text: t('cook_start'), Icon: ChefHat, isOff: !recipe, onPress: () => go.cook(known.id) };
  return (
    <>
      <RecipeShell
        recipe={known}
        isEditing={isEditing}
        isChanging={isChanging}
        onClose={end}
        name={name}
        nameHeight={nameHeight}
        onChange={isBare ? undefined : edit}
        main={isBare ? { text: t('fill_in'), Icon: Pencil, onPress: edit } : canCook ? cook : undefined}
        above={timers || (isGuided ? GUIDE_HEIGHT + BAR_GAP : 0)}
      >
        {isEditing && recipe ? (
          <RecipeEditor recipe={recipe} onEnd={end} />
        ) : (
          <>
            <Text accessibilityRole="header" variant="title" style={s.name} onLayout={(event) => setNameHeight(event.nativeEvent.layout.height)}>{tied(name)}</Text>
            {!!recipe?.meal_types?.length && <View style={s.times}>{recipe.meal_types.map((time) => <TimeChip key={time} time={time} />)}</View>}
            <MovingView entering={isChanging ? appear : undefined} exiting={vanish} style={s.rest}>
              {recipe ? <IngredientLines recipe={recipe} /> : pending}
              {source && <SourceLink url={source} />}
            </MovingView>
          </>
        )}
      </RecipeShell>
      {isGuided && recipe && isFocused && !isEditing && <GuideBar step="plan" recipe={recipe} bottom={footerHeight + BAR_GAP} onPress={() => goToDay(today)} />}
      <Timers bottom={footerHeight} />
    </>
  );
}

/** Between reading and writing. iOS draws glass that is partly transparent in a much stronger color, so for that moment the pills on the page are without it: first that, and then the change. */
function useChange() {
  const [isOn, setIsOn] = useState(false);
  const [next, setNext] = useState<boolean>();
  useEffect(() => {
    if (next === undefined) return;
    const start = requestAnimationFrame(() => setIsOn(next));
    const end = setTimeout(() => setNext(undefined), spring.duration + 100);
    return () => {
      cancelAnimationFrame(start);
      clearTimeout(end);
    };
  }, [next]);
  return { isOn, isChanging: next !== undefined, change: setNext };
}

const s = StyleSheet.create({
  name: { lineHeight: type.title.fontSize * FIELD_LINE, marginHorizontal: MARGIN },
  times: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 16, marginHorizontal: MARGIN },
  rest: { paddingHorizontal: MARGIN },
});
