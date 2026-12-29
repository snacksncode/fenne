import { useIsFocused } from 'expo-router';
import { User } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { Extrapolation, interpolate, type SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Still } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { BAR_GAP, BUTTON_HEIGHT, FLOAT, GROUP_SPACE, MARGIN } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { BackButton, TopButton, useDockDrop, useDockHeight, useTabsBottom } from '@/components/ui/bars';
import { KeyboardScroll, type ScrollRef } from '@/components/ui/keyboard-scroll';
import { go } from '@/lib/navigation';
import type { TabId } from '@/lib/tab-signals';
import { PortalHost } from '@/components/ui/portal';
import { TAB_ICONS } from '@/components/ui/tab-icons';
import { usePull } from '@/components/ui/pull';
import { Timers, useTimersHeight } from '@/components/ui/timers';
import { TopBand, TopStop } from '@/components/ui/veil';

const HEADER = 44;
/** From the top of the screen to the first row of the content. */
export const usePageTop = () => useSafeAreaInsets().top + 4 + HEADER + GROUP_SPACE;
/** Pulling a tab down fetches everything again. `below` is how high what the header has under its title is. */
export function usePagePull(scrolled: SharedValue<number>, below = 0) {
  const to = usePageTop() + below;
  return usePull({ scrolled, from: to - GROUP_SPACE, to });
}

/** The scroll of a page, followed without the JS thread. Give `onScroll` to an animated list. `from` is where the page opens. */
export function usePageScroll(from = 0) {
  const scrolled = useSharedValue(from);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.set(event.contentOffset.y);
  });
  return { scrolled, onScroll };
}

type HeaderProps = { title: string; /** Before the large title, for one of the four tabs. The small one goes without it. */ tab?: TabId; /** The small one, when the large one alone does not say what the page is about. */ smallTitle?: string; /** Of a large title that is on the page itself, in a few lines. The small one comes when all of it is gone. */ largeHeight?: number; scrolled: SharedValue<number>; /** Before the title. */ left?: ReactNode; /** After the title. */ right?: ReactNode; /** Under the title in the same bar, from edge to edge: something to choose from, and its height. */ below?: { height: number; content: ReactNode }; /** A smaller title also without `left`, and one that hardly grows, next to a wide `right`. */ isCompact?: boolean };

/** The only header: a title, smaller next to a button on its left, that goes up with the content, then a small one in the middle of the `TopBand`. Put it after the list. */
export function PageHeader({ title, tab, smallTitle = title, largeHeight = 0, scrolled, left, right, below, isCompact }: HeaderProps) {
  const { top } = useSafeAreaInsets();
  const c = useColors();
  const Icon = tab && TAB_ICONS[tab];
  const height = top + 4 + HEADER + (below?.height ?? 0);
  /** A date or two buttons there are wider than one round button, and the small title stays clear of them. */
  const [rightWidth, setRightWidth] = useState(0);
  const beside = Math.max(56, rightWidth + 8);
  const large = useAnimatedStyle(() => ({
    opacity: interpolate(scrolled.get(), [8, 30], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: -Math.min(Math.max(scrolled.get(), 0), 40) * 0.6 }],
  }));
  /** The scroll at which nothing is left of the large title. */
  const gone = Math.max(24, largeHeight - 16);
  const small = useAnimatedStyle(() => ({
    opacity: interpolate(scrolled.get(), [gone, gone + 20], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrolled.get(), [gone, gone + 24], [10, 0], Extrapolation.CLAMP) }],
  }));
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: top + 4, paddingHorizontal: MARGIN }}>
      <TopBand height={height + 8} scrolled={scrolled} />
      <TopStop height={height} scrolled={scrolled} />
      <View pointerEvents="box-none" style={{ minHeight: HEADER, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {left}
        <Animated.View pointerEvents="none" style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }, large]}>
          {Icon && <Icon size={28} color={c.active} strokeWidth={2.3} />}
          <Text accessibilityRole="header" variant={left || isCompact ? 'title2' : 'title'} maxFontSizeMultiplier={isCompact ? 1.15 : undefined} numberOfLines={1} style={{ flexShrink: 1 }}>{title}</Text>
        </Animated.View>
        <View onLayout={(event) => setRightWidth(event.nativeEvent.layout.width)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>{right}</View>
        <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: 'absolute', left: isCompact ? 56 : beside, right: beside, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }, small]}>
          <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={1.3}>{smallTitle}</Text>
        </Animated.View>
      </View>
      {below && <View style={{ marginHorizontal: -MARGIN }}>{below.content}</View>}
    </View>
  );
}

export function ProfileButton() {
  const { t } = useTranslation();
  return <TopButton label={t('settings')} Icon={User} onPress={go.settings} />;
}

/** The place right above the bars for a question that waits for an answer, under the thumb. What the app only says is at the top, from `showMessage`. */
export function Notices({ bottom, onHeight, children }: { /** From the bottom of the screen. */ bottom: number; /** So that the last rows can be moved above them. */ onHeight?: (height: number) => void; children?: ReactNode }) {
  const isFocused = useIsFocused();
  if (!isFocused) return null;
  return (
    <View pointerEvents="box-none" onLayout={onHeight && ((event) => onHeight(event.nativeEvent.layout.height))} style={{ position: 'absolute', left: FLOAT, right: FLOAT, bottom, gap: BAR_GAP }}>
      <Still>{children}</Still>
    </View>
  );
}

type PageProps = Pick<HeaderProps, 'title' | 'smallTitle'> & {
  /** One of the four tabs: the profile at the top and the tabs at the bottom. */
  tab?: TabId;
  /** There is a row of glass above the tabs or a main button at the bottom. */
  hasDock?: boolean;
  scrollRef?: ScrollRef;
  contentStyle?: StyleProp<ViewStyle>;
  /** What floats: a `Dock`, a menu. */
  floating?: ReactNode;
  children: ReactNode;
};
/** A screen that scrolls: its header, the soft ends and the free space under the bars. For a long list build the same with `usePageScroll` and `PageHeader`. */
export function Page({ title, smallTitle, tab, hasDock, scrollRef, contentStyle, floating, children }: PageProps) {
  const c = useColors();
  const isTab = !!tab;
  const pageTop = usePageTop();
  const dock = useDockHeight({ hasDock, hasTabs: isTab }) + useTimersHeight();
  const drop = useDockDrop({ hasTabs: isTab });
  const bottom = useTabsBottom() + (hasDock ? BUTTON_HEIGHT : 0);
  const { scrolled, onScroll } = usePageScroll();
  const { pot, refreshControl } = usePagePull(scrolled);
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      {isTab && pot}
      <KeyboardScroll
        ref={scrollRef}
        onScroll={onScroll}
        covered={drop}
        refreshControl={isTab ? refreshControl : undefined}
        contentContainerStyle={[{ flexGrow: 1, paddingTop: pageTop, paddingBottom: dock, paddingHorizontal: MARGIN }, contentStyle]}
      >
        {children}
      </KeyboardScroll>
      <PageHeader tab={tab} title={title} smallTitle={smallTitle} scrolled={scrolled} left={isTab ? undefined : <BackButton />} right={isTab && <ProfileButton />} />
      {floating}
      {/* The tabs have their own, above their bar. */}
      {!isTab && <Timers bottom={bottom} />}
      {!isTab && <PortalHost />}
    </View>
  );
}
