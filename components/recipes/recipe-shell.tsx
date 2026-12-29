import { useNavigation } from 'expo-router';
import { Camera, Check, type LucideIcon, Pencil, X } from 'lucide-react-native';
import { createContext, type ReactNode, use, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { type KeyboardAwareScrollViewRef, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { type AnimatedRef, Extrapolation, interpolate, useAnimatedRef, useAnimatedStyle, useReducedMotion, useScrollOffset } from 'react-native-reanimated';
import { NoGlass } from '@/components/native/glass';
import { MovingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { pageCorners, RecipeHero, useRecipeHero } from '@/components/recipes/recipe-hero';
import { BackButton, CloseButton, TopButton } from '@/components/ui/bars';
import type { Pictured } from '@/components/ui/dish-photo';
import { Footer, useFooterHeight } from '@/components/ui/footer';
import { KeyboardScroll } from '@/components/ui/keyboard-scroll';
import { BigButton } from '@/components/ui/options';
import { PortalHost } from '@/components/ui/portal';
import { BAR_GAP } from '@/constants/design';
import { bubblesAway, bubblesUp } from '@/constants/motion';
import { useBackButton } from '@/hooks/use-back-button';
import { useColors } from '@/hooks/use-styles';

/** From the edge of the page to the name. */
const NAME_TOP = 26;
const BUTTON = 44;
/** How far down the screen is what the page was scrolled to. */
const SHOWN_AT = 0.35;

/** The big button at the bottom, the main thing to do here. */
type MainButton = { text: string; Icon: LucideIcon; isQuiet?: boolean; isOff?: boolean; isBusy?: boolean; onPress?: () => void };
/** Free between a field and the keyboard: for the toolbar, or for three products. */
const TOOLBAR = 90;
const SUGGESTIONS = 3 * 52 + 24;

/** What is being written says it to the page around it. */
type Editing = MainButton & { /** A picture that is not saved yet, null for a deleted one. */ photo?: string | null; /** The saved one under it. */ savedPhoto: number | null; /** Nothing can be changed for a moment. */ isLocked: boolean; /** The tools for writing stand in the place of the button. */ hasToolbar: boolean; /** Under the field where an ingredient is written. */ hasSuggestions: boolean; /** Asks about the changes first. */ onClose: () => void };

type Shell = {
  scroll: AnimatedRef<KeyboardAwareScrollViewRef>;
  hasPhoto: boolean;
  /** Scrolls the page to something on it. */
  show: (view: ViewInstance | null) => void;
  /** The question where a photo comes from. */
  photoQuestion: { isOpen: boolean; open: () => void; close: () => void };
  /** Nothing, when the changes were given up. */
  setEditing: (editing?: Editing) => void;
};
const ShellContext = createContext<Shell | null>(null);
export const useRecipeShell = () => use(ShellContext)!;

type Props = {
  recipe: Pictured;
  /** Then a `RecipeEditor` is in it. Only the buttons and the fields change, and the page stays where it was. */
  isEditing: boolean;
  /** The page is changing between the two. */
  isChanging?: boolean;
  /** It opened to be written in, over the whole screen, so it has nothing to go back to. */
  isCover?: boolean;
  /** The end of the changes, or of the whole screen when it covers everything. Once there is a `RecipeEditor`, it closes itself. */
  onClose: () => void;
  /** Shown at the top once the page is scrolled past its name, `nameHeight` high. */
  name?: string;
  nameHeight?: number;
  /** Of a recipe that is only looked at. */
  onChange?: () => void;
  main?: MainButton;
  /** What else stands above the buttons takes this much. */
  above?: number;
  children: ReactNode;
};

/** The page of a recipe: the photo, the page over it and the buttons. The same one is there for reading and for writing. */
export function RecipeShell({ recipe, isEditing, isChanging = false, isCover, onClose, name = '', nameHeight = 0, onChange, main, above = 0, children }: Props) {
  const { t } = useTranslation(['recipes', 'common']);
  const c = useColors();
  const { height } = useWindowDimensions();
  const isStill = useReducedMotion();
  const [isAsking, setIsAsking] = useState(false);
  const [editing, setEditing] = useState<Editing>();

  const scroll = useAnimatedRef<KeyboardAwareScrollViewRef>();
  const scrolled = useScrollOffset(scroll as never);
  // A new or a deleted photo takes the place of the saved one, also after the changes when it was saved with them.
  const photo = isEditing || editing?.savedPhoto !== recipe.photo_id ? editing?.photo : undefined;
  const hero = useRecipeHero({ recipe: photo === undefined ? recipe : { ...recipe, photo_id: null }, local: photo, scrolled });
  const { top, seen, hasPhoto, isOnPhoto } = hero;
  useClock(isOnPhoto, !!isCover);
  const close = (isEditing && editing?.onClose) || onClose;
  useOwnEnd(isEditing, close);

  const footerHeight = useFooterHeight();
  const { progress } = useReanimatedKeyboardAnimation();
  // Orange would shine through the keyboard, so the buttons go below the screen. Glass that begins transparent would never be drawn.
  const footer = useAnimatedStyle(() => ({ transform: [{ translateY: progress.get() * footerHeight }] }));

  /** The scroll at which the name is gone under the bar. */
  const nameGone = seen + NAME_TOP + nameHeight - top - 4;
  const barName = useAnimatedStyle(() => ({
    opacity: interpolate(scrolled.get(), [nameGone - 16, nameGone], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrolled.get(), [nameGone - 16, nameGone + 6], [12, 0], Extrapolation.CLAMP) }],
  }));

  const question = { isOpen: isAsking, open: () => !editing?.isLocked && setIsAsking(true), close: () => setIsAsking(false) };
  const now = isEditing ? editing : undefined;
  // The button is there before the first word from the editor, so it stays the same one.
  const show = (view: ViewInstance | null) =>
    view?.measureInWindow((_x, y) => scroll.current?.scrollTo({ y: scrolled.get() + y - height * SHOWN_AT, animated: !isStill }));
  const saving = { text: now?.text ?? t('save'), Icon: now?.Icon ?? Check, isQuiet: now?.isQuiet, isOff: now?.isOff, isBusy: now?.isBusy, onPress: now?.onPress };
  const button = !isEditing ? main : now?.hasToolbar ? undefined : saving;
  const closing = isCover || now?.hasToolbar ? undefined : { text: t('common:close'), Icon: X, isOff: now?.isLocked, onPress: close };
  const quiet = isEditing ? closing : onChange && { text: t('change'), Icon: Pencil, onPress: onChange };
  return (
    <ShellContext value={{ scroll, show, hasPhoto, photoQuestion: question, setEditing }}>
      <View style={{ flex: 1, backgroundColor: c.page }}>
        <RecipeHero
          hero={hero}
          bar={
            <>
              <View pointerEvents="box-none" style={{ width: BUTTON }}>
                {isCover ? <CloseButton onPress={close} /> : !isEditing && <MovingView entering={bubblesUp} exiting={bubblesAway}><BackButton /></MovingView>}
              </View>
              {!isEditing && (
                <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.barName, barName]}>
                  <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={1.3}>{name}</Text>
                </Animated.View>
              )}
              {/* Also when it is empty, it keeps the name in the middle of the screen. */}
              <View pointerEvents="box-none" style={{ width: BUTTON }}>
                {isEditing && (
                  <MovingView entering={bubblesUp} exiting={bubblesAway}>
                    <TopButton label={t(hasPhoto ? 'photo_change' : 'photo_add')} Icon={Camera} onPress={question.open} />
                  </MovingView>
                )}
              </View>
            </>
          }
        >
          <KeyboardScroll
            ref={scroll}
            bottomOffset={now?.hasSuggestions ? SUGGESTIONS : TOOLBAR}
            // What is written while it is being sent would be lost.
            pointerEvents={now?.isLocked ? 'none' : 'auto'}
            style={{ flex: 1 }}
          >
            <Pressable accessible={false} disabled={!isEditing} onPress={question.open} style={{ height: seen }} />
            <View style={[s.page, { minHeight: height - seen, paddingBottom: footerHeight + BAR_GAP + 32 + above, backgroundColor: c.page }]}>
              <NoGlass value={isChanging}>{children}</NoGlass>
            </View>
          </KeyboardScroll>
        </RecipeHero>
        <Footer style={isEditing && footer}>
          {/* The same two buttons stand there for reading and for writing, and only the words on them change. Glass that changes its size is drawn anew in every frame. */}
          {quiet && <BigButton {...quiet} isQuiet style={button ? s.quiet : { flex: 1 }} />}
          {button && <BigButton {...button} style={{ flex: 1 }} />}
        </Footer>
        <PortalHost />
      </View>
    </ShellContext>
  );
}

/** The clock over a photo. iOS ignores `StatusBar` on a screen that covers everything, because it asks that one for its own style. */
function useClock(isOnPhoto: boolean, isCover: boolean) {
  const navigation = useNavigation();
  useEffect(() => {
    if (Platform.OS === 'ios' && isCover) navigation.setOptions({ statusBarStyle: isOnPhoto ? 'light' : 'auto' });
  }, [navigation, isOnPhoto, isCover]);
}

/** Going back first ends the changes, and only then leaves the recipe. */
function useOwnEnd(isOn: boolean, onEnd: () => void) {
  const navigation = useNavigation();
  useBackButton(isOn, onEnd);
  useEffect(() => navigation.setOptions({ gestureEnabled: !isOn }), [navigation, isOn]);
}

const s = StyleSheet.create({
  page: { ...pageCorners, paddingTop: NAME_TOP },
  barName: { flex: 1, alignItems: 'center' },
  // Of a known width, so it stays the same with every word on it.
  quiet: { width: '39%' },
});
