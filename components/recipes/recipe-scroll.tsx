import { Stack, useIsFocused, useRouter } from 'expo-router';
import { useNavigationState, useRoute } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import type { PageScroll } from '@/components/native/page';
import { Text } from '@/components/native/text';
import { PhotoButton } from '@/components/recipes/photo-button';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { MARGIN } from '@/constants/design';
import type { RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

/** The bar over the top of the content on iOS. */
const BAR = 54;
const EDGE = 28;
/** On the last points of its way the name fades over to the bar. */
const FADE = 16;

/** The photo from edge to edge, if there is one, and over its bottom the name and the rest of the recipe. */
export function RecipeScroll({
  recipe,
  children,
  onEdit,
  onPhotoLost,
  ...scroll
}: PageScroll & {
  recipe: Pick<RecipeDTO, 'id' | 'name' | 'photo_id'>;
  children: ReactNode;
  onEdit: () => void;
  onPhotoLost?: () => void;
}) {
  const { t } = useTranslation(['recipes', 'common']);
  const router = useRouter();
  const styles = useStyles();
  const isFocused = useIsFocused();
  const { key } = useRoute();
  // The cards of iOS leave the top of the photo uncovered.
  const isUnderCard = useNavigationState(
    ({ routes }) =>
      Platform.OS === 'ios' && routes[routes.findIndex((route) => route.key === key) + 1]?.name === 'edit-recipe/[id]'
  );
  const insets = useSafeAreaInsets();
  const isLargeText = useLargeText();
  const photoHeight = useWindowDimensions().height * 0.3;
  const list = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(list);
  const nameEnd = useSharedValue(Infinity);
  const name = recipe.name.trim();
  const hasPhoto = recipe.photo_id !== null;
  // Android has a bar of its own above the photo.
  const hasButtons = hasPhoto && Platform.OS === 'ios';
  const above = hasPhoto ? photoHeight - EDGE : 0;
  const bar = Platform.OS === 'ios' ? insets.top + BAR : 0;
  // Up to here the clock and the battery are over the photo. The photo of a new recipe comes a moment after it, and only
  // scrolling asks this again, so it does not depend on the photo.
  const [isAtPhoto, setIsAtPhoto] = useState(true);
  useAnimatedReaction(
    () => offset.get() < photoHeight - EDGE - insets.top / 2,
    (isAt, wasAt) => {
      if (isAt !== wasAt) scheduleOnRN(setIsAtPhoto, isAt);
    }
  );
  return (
    <>
      <Stack.Screen
        options={{
          headerTitle: () => <BarName name={name} offset={offset} end={nameEnd} />,
          // The system would fog the photo.
          ...(hasPhoto && { scrollEdgeEffects: { top: 'hidden' } }),
          // Said both ways, because options that are left out stay as they were, and a photo can be lost.
          headerBackVisible: !hasButtons,
        }}
      />
      {hasButtons && (
        <>
          <Stack.Toolbar placement="left">
            <Stack.Toolbar.View hidesSharedBackground>
              <PhotoButton symbol="back" label={t('common:back')} onPress={() => router.back()} />
            </Stack.Toolbar.View>
          </Stack.Toolbar>
          <Stack.Toolbar placement="right">
            <Stack.Toolbar.View hidesSharedBackground>
              <PhotoButton symbol="edit" label={t('change')} onPress={onEdit} />
            </Stack.Toolbar.View>
          </Stack.Toolbar>
        </>
      )}
      {/* On Android the clock is over the bar, never over the photo. */}
      {hasButtons && (isFocused || isUnderCard) && isAtPhoto && <StatusBar style="light" />}
      <Animated.ScrollView {...scroll} ref={list} {...(hasPhoto && { contentInsetAdjustmentBehavior: 'never' })}>
        {hasPhoto && (
          <>
            <RecipePhoto recipe={recipe} size="full" onLost={onPhotoLost} style={{ height: photoHeight }} />
            <View style={[styles.shade, { height: bar }]} />
          </>
        )}
        <View style={hasPhoto && styles.sheet}>
          <Text
            variant="title"
            accessibilityRole="header"
            onLayout={({ nativeEvent: { layout } }) => nameEnd.set(above + layout.y + layout.height - bar)}
            style={[styles.name, hasPhoto && styles.underPhoto]}
          >
            {name}
          </Text>
          {children}
          {/* The system makes this room only together with the one for the bar above. */}
          {hasPhoto && <View style={{ height: insets.bottom }} />}
          {/* The buttons are then one above the other. */}
          {isLargeText && <View style={styles.more} />}
        </View>
      </Animated.ScrollView>
      {hasPhoto && <Bar height={bar} offset={offset} end={above - bar} />}
    </>
  );
}

function BarName({ name, offset, end }: { name: string; offset: SharedValue<number>; end: SharedValue<number> }) {
  const shown = useAnimatedStyle(() => ({
    opacity: interpolate(offset.get(), [end.get() - FADE, end.get()], [0, 1], 'clamp'),
  }));
  return (
    // The same name is read from the content.
    <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={shown}>
      <Text
        variant="headline"
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={StyleSheet.flatten({ maxWidth: 230 })}
      >
        {name}
      </Text>
    </Animated.View>
  );
}

/** Instead of the system's, from the moment the photo is gone from under the buttons. */
function Bar({ height, offset, end }: { height: number; offset: SharedValue<number>; end: number }) {
  const styles = useStyles();
  const shown = useAnimatedStyle(() => ({ opacity: interpolate(offset.get(), [end, end + EDGE], [0, 1], 'clamp') }));
  return <Animated.View pointerEvents="none" style={[styles.bar, { height: height + FADE }, shown]} />;
}

const useStyles = createStyles((colors) => ({
  sheet: {
    marginTop: -EDGE,
    borderTopLeftRadius: EDGE,
    borderTopRightRadius: EDGE,
    borderCurve: 'continuous',
    backgroundColor: colors.page,
  },
  // Keeps the clock readable on any photo.
  shade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    experimental_backgroundImage: 'linear-gradient(#00000094, #00000084 35%, #00000000)',
  },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    experimental_backgroundImage: `linear-gradient(${colors.page} 80%, ${colors.page}00)`,
  },
  more: { height: 120 },
  name: { paddingTop: 8, paddingHorizontal: MARGIN },
  underPhoto: { paddingTop: 24 },
}));
