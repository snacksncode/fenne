import { useIsFocused, useRouter, useScrollToTop } from 'expo-router';
import { ChevronLeft, CloudOff, X } from 'lucide-react-native';
import { useEffect, useState, type ReactNode, type RefCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { MessageBar, RefusedChangeBar } from '@/components/ui/message-bar';
import { Text } from '@/components/ui/text';
import { FLOATING_GUTTER, GUTTER, HEADER_HEIGHT } from '@/constants/layout';
import { ease } from '@/constants/motion';
import { useIsOnline } from '@/hooks/use-is-online';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

export type ScrollProps = Pick<
  ScrollViewProps,
  'onScroll' | 'scrollEventThrottle' | 'contentInsetAdjustmentBehavior' | 'keyboardShouldPersistTaps'
> & {
  contentContainerStyle: { paddingTop: number; paddingBottom: number };
  // Every kind of list has its own type here.
  ref: RefCallback<any>;
};

type Props = {
  title: string;
  /**
   * - `large`: scrolls away with the content and then shows up smaller in the header
   * - `plain`: only scrolls away, when a wide button on the right leaves no room for it in the header
   * - `pinned`: always in the header, e.g. the name of a month
   * - `hidden`: shows up in the header after scrolling, for a screen that has its own way to show the name
   */
  titleStyle?: 'large' | 'plain' | 'pinned' | 'hidden';
  /** Adds a button on the left that leaves the screen. */
  leave?: 'back' | 'close';
  /** Buttons on the right of the header. */
  right?: ReactNode;
  /** Stays at the bottom, above the tabs: the main button or `AddBar`. */
  dock?: ReactNode;
  /**
   * The content, scrolled by the screen. A long list or a form scrolls by itself: give a function and pass what it
   * gets to the list. A large title is then `<LargeTitle>` in the list's header.
   */
  children: ReactNode | ((scroll: ScrollProps) => ReactNode);
};

/** Every screen: the header, the content under it and the dock with messages. */
export function Screen({ title, titleStyle = 'large', leave, right, dock, children }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  // On iOS the tabs are a part of the inset, so the dock needs some room above them.
  const isAboveTabs = insets.bottom > (initialWindowMetrics?.insets.bottom ?? 0);
  const isFocused = useIsFocused();
  const [isScrolled, setIsScrolled] = useState(false);
  const [dockHeight, setDockHeight] = useState(0);
  const [list, setList] = useState<ScrollViewInstance | null>(null);
  // After another touch of the tab that is already open.
  useScrollToTop({ current: list });

  // Next to the button that leaves the screen there is no room for a large title, so it goes below.
  const isTitleLarge = titleStyle === 'large' || titleStyle === 'plain';
  const titleRoom = leave && isTitleLarge ? HEADER_HEIGHT : 0;
  const scroll: ScrollProps = {
    ref: setList,
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
      setIsScrolled(nativeEvent.contentOffset.y > 30),
    scrollEventThrottle: 16,
    // The paddings below already leave room for the header, the dock and the tabs.
    contentInsetAdjustmentBehavior: 'never',
    keyboardShouldPersistTaps: 'handled',
    contentContainerStyle: { paddingTop: insets.top + HEADER_HEIGHT + titleRoom, paddingBottom: dockHeight + 24 },
  };

  return (
    <View style={styles.screen}>
      {typeof children === 'function' ? (
        children(scroll)
      ) : (
        <ScrollView {...scroll}>
          {isTitleLarge && <LargeTitle>{title}</LargeTitle>}
          {children}
        </ScrollView>
      )}

      <View pointerEvents="box-none" style={[styles.header, { paddingTop: insets.top + 5 }]}>
        <Fade isVisible={isScrolled || titleStyle === 'pinned'} style={styles.headerShade} />
        {leave && <LeaveButton kind={leave} />}
        <Fade isVisible={(isScrolled && titleStyle !== 'plain') || titleStyle === 'pinned'} style={styles.headerTitle}>
          <Text
            variant={titleStyle === 'pinned' ? 'title' : 'heading'}
            accessibilityRole="header"
            numberOfLines={1}
            maxFontSizeMultiplier={1.6}
            style={!leave && styles.firstInHeader}
          >
            {title}
          </Text>
        </Fade>
        <OfflineSign />
        {right}
      </View>

      <View
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => setDockHeight(nativeEvent.layout.height)}
        style={[styles.dock, { paddingBottom: Math.max(insets.bottom + (isAboveTabs ? 8 : 0), FLOATING_GUTTER) }]}
      >
        {dock && <View pointerEvents="none" style={styles.dockShade} />}
        {isFocused && <RefusedChangeBar />}
        {isFocused && <MessageBar />}
        {dock}
      </View>
    </View>
  );
}

/** Lies in the content, at the height of the header, and scrolls with it. */
export function LargeTitle({ children }: { children: string }) {
  const styles = useStyles();
  return (
    <View style={styles.largeTitle}>
      <Text variant="display" accessibilityRole="header">
        {children}
      </Text>
    </View>
  );
}

function LeaveButton({ kind }: { kind: 'back' | 'close' }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <IconButton
      icon={kind === 'back' ? ChevronLeft : X}
      label={t(kind)}
      // A screen opened from a link has nothing to go back to.
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}

/** Saved data still works without a connection, so it only says what is going on. */
function OfflineSign() {
  const { t } = useTranslation();
  const styles = useStyles();
  const isLargeText = useLargeText();
  if (useIsOnline()) return null;
  return (
    <Glass accessible accessibilityLabel={t('offline_long')} style={styles.offline}>
      <Icon of={CloudOff} size={20} />
      {!isLargeText && <Text variant="label">{t('offline')}</Text>}
    </Glass>
  );
}

function Fade({ isVisible, style, children }: { isVisible: boolean; style: StyleProp<ViewStyle>; children?: ReactNode }) {
  const opacity = useSharedValue(isVisible ? 1 : 0);
  useEffect(() => {
    opacity.set(withTiming(isVisible ? 1 : 0, ease));
  }, [isVisible, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!isVisible}
      importantForAccessibility={isVisible ? 'auto' : 'no-hide-descendants'}
      style={[style, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  headerShade: {
    position: 'absolute',
    inset: 0,
    bottom: -26,
    experimental_backgroundImage: `linear-gradient(${colors.background} 74%, ${colors.background}00)`,
  },
  headerTitle: { flex: 1, minHeight: 48, justifyContent: 'center' },
  firstInHeader: { paddingLeft: 4 },
  largeTitle: {
    minHeight: 48,
    justifyContent: 'center',
    marginTop: 5 - HEADER_HEIGHT,
    paddingBottom: 14,
    paddingLeft: GUTTER,
    paddingRight: 64,
  },
  offline: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 24,
    borderCurve: 'continuous',
  },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 8, paddingHorizontal: FLOATING_GUTTER },
  dockShade: {
    position: 'absolute',
    inset: 0,
    top: -36,
    experimental_backgroundImage: `linear-gradient(${colors.background}00, ${colors.background} 54%)`,
  },
}));
