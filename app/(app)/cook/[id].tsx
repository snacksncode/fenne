import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { CookingPot, Pencil, SearchX } from 'lucide-react-native';
import { Fragment, type ReactNode, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import Animated, { type SharedValue, useAnimatedRef, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CookParagraph, CookTips } from '@/components/cook/cook-text';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { IngredientLines } from '@/components/recipes/ingredient-lines';
import { LinesSkeleton } from '@/components/recipes/skeletons';
import { SourceLink } from '@/components/recipes/source-link';
import { TextPicture } from '@/components/recipes/text-picture';
import { CloseButton, useTabsBottom } from '@/components/ui/bars';
import { Empty } from '@/components/ui/empty';
import { BigButton } from '@/components/ui/options';
import { PageHeader, usePageScroll, usePageTop } from '@/components/ui/page';
import { Timers, useTimersHeight } from '@/components/ui/timers';
import { MARGIN } from '@/constants/design';
import { useCooking } from '@/data/cooking';
import { type RecipeDTO, recipePicture, useRecipe, useRecipes } from '@/data/recipes';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { go } from '@/lib/navigation';
import { linkInNotes, type Paragraph, recipeText } from '@/lib/recipe-text';
import { tied } from '@/utils/tied';

/** The recipe to cook from, all on one page like in a cookbook: what it needs and how to make it. */
export default function CookScreen() {
  const { t } = useTranslation(['recipes', 'shopping']);
  const { id, timer } = useLocalSearchParams<{ id: string; timer?: string }>();
  const pageTop = usePageTop();
  const recipes = useRecipes();
  const { data: recipe } = useRecipe(Number(id));
  // A recipe that the other person has just added comes with the next answer.
  const isUnknown = !recipe && (!recipes.data || recipes.isFetching);
  if (recipe) return <Cook key={recipe.id} recipe={recipe} touched={timer} />;
  return (
    <Frame>
      <View style={{ flex: 1, paddingHorizontal: MARGIN, paddingTop: pageTop }}>
        {isUnknown ? (
          <Pending query={recipes} what={t('shopping:cook.not_loaded')} skeleton={<LinesSkeleton />} />
        ) : (
          <Empty Icon={SearchX} text={t('gone')} />
        )}
      </View>
    </Frame>
  );
}

function Frame({ name = '', nameHeight = 0, scrolled, children }: { name?: string; nameHeight?: number; scrolled?: SharedValue<number>; children: ReactNode }) {
  const c = useColors();
  const still = useSharedValue(0);
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      {children}
      {/* The large name is on the page, because it has to be seen whole. */}
      <PageHeader title="" smallTitle={name} largeHeight={nameHeight} scrolled={scrolled ?? still} right={<CloseButton />} />
    </View>
  );
}

type CookProps = { recipe: RecipeDTO; /** The timer that led here. */ touched?: string };

function Cook({ recipe, touched }: CookProps) {
  useKeepAwake();
  const cooking = useCooking(recipe);
  return cooking.isReady ? <CookPage recipe={recipe} touched={touched} cooking={cooking} /> : <Frame>{null}</Frame>;
}

function CookPage({ recipe, touched, cooking }: CookProps & { cooking: ReturnType<typeof useCooking> }) {
  const { t } = useTranslation(['recipes', 'shopping']);
  const { top } = useSafeAreaInsets();
  const bottom = useTabsBottom();
  const { timers, start } = cooking;
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const content = useRef<ViewInstance>(null);
  const places = useRef(new Map<string, ViewInstance | null>());
  const { scrolled, onScroll } = usePageScroll();
  const [nameHeight, setNameHeight] = useState(0);
  const name = recipe.name.trim();
  const source = recipe.source_url ?? linkInNotes(recipe.notes);
  const paragraphs = recipeText(recipe.notes, source);
  const timersHeight = useTimersHeight();
  const isBare = paragraphs.length === 0 && recipe.ingredients.length === 0;

  /** To the paragraph of a timer, with a bit of what is before it. */
  const show = (key: string, animated: boolean) => {
    if (!content.current) return;
    places.current.get(key)?.measureLayout(content.current, (_x, y) => scroll.current?.scrollTo({ y: Math.max(0, y - 80), animated }));
  };
  // Everything else opens the page at its top. Before the first frame, so that nothing is seen moving.
  const showTouched = useEffectEvent(() => {
    const timer = timers.find(({ id }) => id === touched);
    if (timer) show(timer.paragraph, false);
  });
  useLayoutEffect(() => showTouched(), [touched]);
  const write = (paragraph: Paragraph) => (
    <CookParagraph
      key={paragraph.key}
      ref={(view) => void places.current.set(paragraph.key, view)}
      paragraph={paragraph}
      clockOf={(at) => {
        const own = timers.find((timer) => timer.paragraph === paragraph.key && timer.start === at);
        return !own ? 'ready' : own.endsAt === null ? 'paused' : 'running';
      }}
      onTimer={(timer) => {
        // One that counts is left alone.
        if (start(paragraph, timer)) haptics.tap();
      }}
    />
  );

  return (
    <Frame name={name} nameHeight={nameHeight} scrolled={scrolled}>
      <Animated.ScrollView
        ref={scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: MARGIN, paddingTop: top + 4 + NAME_DROP, paddingBottom: bottom + timersHeight + 24 }}
      >
        <View ref={content} collapsable={false} style={{ flexGrow: 1 }}>
          <Text accessibilityRole="header" variant="title" onLayout={(event) => setNameHeight(event.nativeEvent.layout.height)} style={s.name}>{tied(name)}</Text>
          <IngredientLines recipe={recipe} />
          {blocksOf(paragraphs).map((block, index) => {
            const [first] = block;
            const before = paragraphs[paragraphs.indexOf(first!) - 1];
            return (
              <Fragment key={first!.key}>
                {/* A text that begins with the name of its part needs no other one. */}
                {index === 0 && first!.kind !== 'heading' && <Text accessibilityRole="header" variant="dish" style={{ marginTop: PART_SPACE }}>{t('preparation')}</Text>}
                <View style={{ marginTop: first!.kind === 'heading' ? PART_SPACE : !before || before.kind === 'heading' ? 8 : first!.kind === 'tip' ? 14 : 22 }}>
                  {first!.kind === 'picture' ? <TextPicture source={recipePicture(recipe.id, first!.text)} size={first!.size} /> : first!.kind === 'tip' ? <CookTips>{block.map(write)}</CookTips> : write(first!)}
                </View>
              </Fragment>
            );
          })}
          {isBare && (
            <Empty isNew Icon={CookingPot} text={t('shopping:cook.empty')}>
              <BigButton isQuiet text={t('fill_in')} Icon={Pencil} onPress={() => go.editRecipe(recipe.id)} />
            </Empty>
          )}
          {source && <SourceLink url={source} />}
        </View>
      </Animated.ScrollView>
      <Timers bottom={bottom} onOpen={(timer) => (timer.recipe.id === recipe.id ? show(timer.paragraph, true) : go.otherTimer(timer))} />
    </Frame>
  );
}

/** Every paragraph by itself, and tips that follow each other together. */
const blocksOf = (paragraphs: Paragraph[]) =>
  paragraphs.reduce<Paragraph[][]>((blocks, paragraph) => {
    const last = blocks.at(-1);
    if (paragraph.kind === 'tip' && last?.[0]!.kind === 'tip') last.push(paragraph);
    else blocks.push([paragraph]);
    return blocks;
  }, []);

/** So that the first line of the name is in the middle of the button beside it. */
const NAME_DROP = 4;
const PART_SPACE = 40;
const s = StyleSheet.create({
  name: { paddingRight: 56 },
});
