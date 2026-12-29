import { useNavigation } from 'expo-router';
import { Camera, Check, type LucideIcon, Pencil, X } from 'lucide-react-native';
import { createContext, type ReactNode, use, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { type KeyboardAwareScrollViewRef, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { type AnimatedRef, Extrapolation, interpolate, useAnimatedRef, useAnimatedStyle, useReducedMotion, useScrollOffset } from 'react-native-reanimated';
import { NoGlass } from '@/components/native/glass';
import { Text } from '@/components/native/text';
import { pageCorners, RecipeHero, useRecipeHero } from '@/components/recipes/recipe-hero';
import { BackButton, CloseButton, TopButton } from '@/components/ui/bars';
import type { Pictured } from '@/components/ui/dish-photo';
import { Footer, useFooterHeight } from '@/components/ui/footer';
import { KeyboardScroll } from '@/components/ui/keyboard-scroll';
import { BigButton } from '@/components/ui/options';
import { PortalHost } from '@/components/ui/portal';
import { BAR_GAP } from '@/constants/design';
import { useBackButton } from '@/hooks/use-back-button';
import { useColors } from '@/hooks/use-styles';

const NAME_TOP = 26;
const BUTTON = 44;
const SHOWN_AT = 0.35;

type MainButton = { text: string; Icon: LucideIcon; isQuiet?: boolean; isOff?: boolean; isBusy?: boolean; onPress?: () => void };
const TOOLBAR = 90;
const SUGGESTIONS = 3 * 52 + 24;

type Editing = MainButton & { photo?: string | null; savedPhoto: number | null; isLocked: boolean; hasToolbar: boolean; hasSuggestions: boolean; onClose: () => void };

type Shell = {
  scroll: AnimatedRef<KeyboardAwareScrollViewRef>;
  hasPhoto: boolean;
  show: (view: ViewInstance | null) => void;
  photoQuestion: { isOpen: boolean; open: () => void; close: () => void };
  setEditing: (editing?: Editing) => void;
};
const ShellContext = createContext<Shell | null>(null);
export const useRecipeShell = () => use(ShellContext)!;

type Props = {
  recipe: Pictured;
  isEditing: boolean;
  isChanging?: boolean;
  isCover?: boolean;
  onClose: () => void;
  name?: string;
  nameHeight?: number;
  onChange?: () => void;
  main?: MainButton;
  above?: number;
  children: ReactNode;
};

export function RecipeShell({ recipe, isEditing, isChanging = false, isCover, onClose, name = '', nameHeight = 0, onChange, main, above = 0, children }: Props) {
  const { t } = useTranslation(['recipes', 'common']);
  const c = useColors();
  const { height } = useWindowDimensions();
  const isStill = useReducedMotion();
  const [isAsking, setIsAsking] = useState(false);
  const [editing, setEditing] = useState<Editing>();

  const scroll = useAnimatedRef<KeyboardAwareScrollViewRef>();
  const scrolled = useScrollOffset(scroll as never);
  const photo = isEditing || editing?.savedPhoto !== recipe.photo_id ? editing?.photo : undefined;
  const hero = useRecipeHero({ recipe: photo === undefined ? recipe : { ...recipe, photo_id: null }, local: photo, scrolled });
  const { top, seen, hasPhoto, isOnPhoto } = hero;
  useClock(isOnPhoto, !!isCover);
  const close = (isEditing && editing?.onClose) || onClose;
  useOwnEnd(isEditing, close);

  const footerHeight = useFooterHeight();
  const { progress } = useReanimatedKeyboardAnimation();
  const footer = useAnimatedStyle(() => ({ transform: [{ translateY: progress.get() * footerHeight }] }));

  const nameGone = seen + NAME_TOP + nameHeight - top - 4;
  const barName = useAnimatedStyle(() => ({
    opacity: interpolate(scrolled.get(), [nameGone - 16, nameGone], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrolled.get(), [nameGone - 16, nameGone + 6], [12, 0], Extrapolation.CLAMP) }],
  }));

  const question = { isOpen: isAsking, open: () => !editing?.isLocked && setIsAsking(true), close: () => setIsAsking(false) };
  const now = isEditing ? editing : undefined;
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
                {isCover ? <CloseButton onPress={close} /> : !isEditing && <BackButton />}
              </View>
              {!isEditing && (
                <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.barName, barName]}>
                  <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={1.3}>{name}</Text>
                </Animated.View>
              )}
              <View pointerEvents="box-none" style={{ width: BUTTON }}>
                {isEditing && <TopButton label={t(hasPhoto ? 'photo_change' : 'photo_add')} Icon={Camera} onPress={question.open} />}
              </View>
            </>
          }
        >
          <KeyboardScroll
            ref={scroll}
            bottomOffset={now?.hasSuggestions ? SUGGESTIONS : TOOLBAR}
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
          {quiet && <BigButton {...quiet} isQuiet style={button ? s.quiet : { flex: 1 }} />}
          {button && <BigButton {...button} style={{ flex: 1 }} />}
        </Footer>
        <PortalHost />
      </View>
    </ShellContext>
  );
}

function useClock(isOnPhoto: boolean, isCover: boolean) {
  const navigation = useNavigation();
  useEffect(() => {
    if (Platform.OS === 'ios' && isCover) navigation.setOptions({ statusBarStyle: isOnPhoto ? 'light' : 'auto' });
  }, [navigation, isOnPhoto, isCover]);
}

function useOwnEnd(isOn: boolean, onEnd: () => void) {
  const navigation = useNavigation();
  useBackButton(isOn, onEnd);
  useEffect(() => navigation.setOptions({ gestureEnabled: !isOn }), [navigation, isOn]);
}

const s = StyleSheet.create({
  page: { ...pageCorners, paddingTop: NAME_TOP },
  barName: { flex: 1, alignItems: 'center' },
  quiet: { width: '39%' },
});
