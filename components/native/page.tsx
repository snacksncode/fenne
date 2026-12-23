import { Stack, useIsFocused, useRouter, useScrollToTop } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewProps,
} from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar, type BarProps } from '@/components/native/bottom-bar';
import { BAR, Cover, Fade, FOOTER_FADE, FOOTER_SPACE, KeyboardBack } from '@/components/native/fade';
import { Found } from '@/components/native/found';
import { LinesContext, TitleHeightContext, useLonelyLines } from '@/components/native/lines';
import { RoundButton } from '@/components/native/round-button';
import { SystemIcon, icons, type IconName } from '@/components/native/system-icon';
import { MOST, Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { Glass } from '@/components/native/glass';
import { MessageBar, RefusedChangeBar } from '@/components/native/message-bar';
import type { Colors } from '@/constants/colors';
import { BAR_GAP, BAR_HEIGHT, FLOATING_MARGIN, MARGIN, type } from '@/constants/design';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import { useIsOnline } from '@/hooks/use-is-online';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** The options of every `Stack` whose screens are made of `Page`. */
export const pageOptions = (colors: Colors) =>
  ({
    headerShown: true,
    headerTintColor: colors.label,
    headerShadowVisible: false,
    headerTitleStyle: { fontFamily: type.headline.fontFamily, fontSize: type.headline.fontSize, color: colors.label },
    scrollEdgeEffects: { top: 'hidden', bottom: 'hidden', left: 'automatic', right: 'automatic' },
    headerBackButtonDisplayMode: 'minimal',
    ...(Platform.OS === 'ios' && { headerBackIcon: { type: 'image' as const, source: icons.back.image } }),
    contentStyle: { backgroundColor: colors.page },
    ...(Platform.OS === 'android' && { headerStyle: { backgroundColor: colors.page } }),
  }) as const;

type MenuItem = { label: string; symbol?: IconName; isOn?: boolean; onPress: () => void };
export type PageButton = {
  label: string;
  /** Without it the button shows its label. */
  symbol?: IconName;
  /** The main thing to do on the screen, at most one. */
  isMain?: boolean;
  isDisabled?: boolean;
  onPress?: () => void;
  /** Opens a menu instead. */
  items?: MenuItem[];
};

/** A `ScrollView`, a `FlashList` or a `SectionList`. */
type Scrollable = {
  getScrollResponder?: () => Scrollable | undefined;
  scrollToOffset?: (to: { offset: number; animated: boolean }) => void;
  scrollTo?: (to: { y: number; animated: boolean }) => void;
};

/** For the list of a page that scrolls by itself. The system makes room for the bars. */
export type PageScroll = Pick<
  ScrollViewProps,
  | 'contentInsetAdjustmentBehavior'
  | 'keyboardShouldPersistTaps'
  | 'keyboardDismissMode'
  | 'contentContainerStyle'
  | 'onScroll'
  | 'scrollEventThrottle'
  | 'scrollToOverflowEnabled'
  | 'accessibilityElementsHidden'
  | 'importantForAccessibility'
> & {
  /** For a second touch of the tab. */
  ref: (list: any) => void;
};

type Props = BarProps & {
  title: string;
  /** One of the tabs: a large title that shrinks while scrolling, and the way to the account. */
  isTab?: boolean;
  /**
   * Also on a screen with the way back, when it is a list of its own. A long list of its own shows `PageTitle` first.
   */
  hasLargeTitle?: boolean;
  /** Instead of a large title that is too long for the bar. */
  barTitle?: string;
  /** The content already shows the title, larger. */
  isTitleInside?: boolean;
  /** A photo goes up to the edge of the phone, under the buttons. */
  isOpenAbove?: boolean;
  /** At the top on the right, the main one last. */
  buttons?: PageButton[];
  /** Above the bar, only for a question that waits for an answer. */
  question?: ReactNode;
  /** One or two buttons at the bottom, next to each other, the main one last. */
  footer?: ReactNode;
  /** Sections, or a function with a long list. `top` is the offset of its very top. */
  children: ReactNode | ((scroll: PageScroll, top: number) => ReactNode);
};

/** Every screen. */
export function Page({
  title,
  isTab = false,
  hasLargeTitle = false,
  barTitle = title,
  isTitleInside = false,
  isOpenAbove = false,
  buttons = [],
  search,
  add,
  question,
  footer,
  children,
}: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const isOnline = useIsOnline();
  const { isKeyboardOpen } = useKeyboardOpen();
  const [isScrolled, setIsScrolled] = useState(false);
  const [floatingHeight, setFloatingHeight] = useState(0);
  const [isOpened, setIsOpened] = useState(false);
  // The field can disappear while it is open, with the last thing to look for.
  const isSearchOpen = isOpened && !!search;
  const [typed, setTyped] = useState('');
  const query = search?.query ?? typed;

  const right: PageButton[] = [
    ...(isOnline
      ? []
      : [{ label: t('offline'), symbol: 'offline' as const, onPress: () => showMessage({ text: t('offline_long') }) }]),
    ...buttons,
    ...(isTab ? [{ label: t('account'), symbol: 'account' as const, onPress: () => router.push('/settings') }] : []),
  ];
  // What was found starts at the top, and the bar of the system stays there empty, so that the list keeps its place.
  const isFinding = isSearchOpen && !!search?.results;
  // Only on a tab: elsewhere the title and the way back stay, and nothing may be seen behind them.
  const isBarEmpty = isFinding && isTab;
  const hasBar = !!search || !!add || !!footer;
  const isOnlyAdd = !search && !footer && !question;
  const isAboveTabs = insets.bottom > (initialWindowMetrics?.insets.bottom ?? 0);
  const below = isAboveTabs || Platform.OS === 'android' ? insets.bottom + BAR_GAP : Math.max(insets.bottom, 16);
  // iOS adds its own inset to a list, but it knows nothing about our tabs.
  const covered = Platform.OS === 'ios' ? insets.bottom - (initialWindowMetrics?.insets.bottom ?? 0) : insets.bottom;
  // On iOS the content starts under the bar, so its offset is negative at the top.
  const top = Platform.OS === 'ios' ? -(insets.top + SYSTEM_BAR) : 0;
  // The chosen tab pressed again. The Menu has a list of its own, which goes to today.
  const isStill = useReducedMotion();
  const { fontScale } = useWindowDimensions();
  const [list, setList] = useState<Scrollable | null>(null);
  useScrollToTop({
    current: {
      scrollToTop: () => {
        if (list?.scrollToOffset) list.scrollToOffset({ offset: top, animated: !isStill });
        else (list?.getScrollResponder?.() ?? list)?.scrollTo?.({ y: top, animated: !isStill });
      },
    },
  });
  const { lines, check } = useLonelyLines();
  // Android's bar is above the list and not over it.
  const checkLines = () => Platform.OS === 'ios' && !isOpenAbove && check(() => insets.top + BAR);
  // Rows can also move without a finger.
  useEffect(() => void checkLines());
  const scroll: PageScroll = {
    ref: setList,
    // The very top is a place before the beginning, because of the bar.
    scrollToOverflowEnabled: true,
    // What was found lies over it.
    accessibilityElementsHidden: isFinding,
    importantForAccessibility: isFinding ? 'no-hide-descendants' : 'auto',
    contentInsetAdjustmentBehavior: 'automatic',
    keyboardShouldPersistTaps: 'handled',
    keyboardDismissMode: 'on-drag',
    // The last row can always be moved above the glass and its fade.
    contentContainerStyle: {
      paddingBottom:
        (footer ? BAR_HEIGHT + FOOTER_SPACE + (Platform.OS === 'ios' ? 0 : BAR_GAP) : 32 + (hasBar ? BAR_HEIGHT + BAR_GAP : 0)) +
        Math.max(covered, 0) +
        (search && isKeyboardOpen ? KEYBOARD : 0),
    },
    onScroll: ({ nativeEvent }) => {
      if (isTab || hasLargeTitle) setIsScrolled(nativeEvent.contentOffset.y > top + (isTab ? 20 : 40));
      checkLines();
    },
    scrollEventThrottle: 16,
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: isTitleInside || isTab || (hasLargeTitle && (Platform.OS === 'ios' || !isScrolled)) ? '' : barTitle,
          headerBackVisible: true,
        }}
      />
      {isTab && !isFinding && <TabTitle title={title} isSmall={isScrolled} />}
      {hasLargeTitle && Platform.OS === 'ios' && <BarTitle title={barTitle} isShown={isScrolled} />}
      {!isFinding && <PageButtons right={right} />}
      {/* The list has to stay the first one here, so that the system finds it. */}
      <LinesContext value={lines}>
        <TitleHeightContext value={hasLargeTitle ? TITLE_SPACE + type.title.lineHeight * Math.min(fontScale, MOST.title) : 0}>
          {typeof children === 'function' ? (
            children(scroll, top)
          ) : (
            <ScrollView {...scroll}>
              {hasLargeTitle && <PageTitle>{title}</PageTitle>}
              {children}
            </ScrollView>
          )}
        </TitleHeightContext>
      </LinesContext>
      {isFinding && (
        <View style={styles.results}>
          <Found
            query={query}
            top={Platform.OS === 'ios' ? insets.top + (isBarEmpty ? 0 : BAR) : 0}
            below={below}
            height={Math.max(floatingHeight - below, BAR_HEIGHT)}
          >
            {search?.results}
          </Found>
        </View>
      )}
      {!isOpenAbove && <Cover isBarHidden={isBarEmpty} />}
      {search && <KeyboardBack />}
      <KeyboardStickyView
        enabled={!!search}
        offset={{ closed: 0, opened: below - BAR_GAP }}
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => setFloatingHeight(nativeEvent.layout.height)}
        style={[styles.floating, { paddingBottom: below }]}
      >
        {(hasBar || question || isTab) && (
          <Fade height={isOnlyAdd ? below - BAR_GAP : undefined} above={footer ? FOOTER_FADE : undefined} />
        )}
        {isFocused && <RefusedChangeBar />}
        {isFocused && <MessageBar />}
        {/* It waits until the next thing is written. */}
        {!isFinding && question}
        {footer && <View style={styles.footer}>{footer}</View>}
        {(search || add) && (
          <BottomBar
            search={
              search && {
                ...search,
                query,
                onChange: (next) => {
                  setTyped(next);
                  search.onChange(next);
                },
              }
            }
            add={add}
            isOpen={isSearchOpen}
            onOpenChange={(isOpen) => {
              if (isOpen === isSearchOpen) return;
              setIsOpened(isOpen);
              search?.onOpenChange?.(isOpen);
            }}
          />
        )}
      </KeyboardStickyView>
    </>
  );
}

/** Under the buttons, in the line of the rows. The large title of the system has its own margin on every phone. */
export function PageTitle({ children }: { children: string }) {
  const styles = useStyles();
  return (
    <Text variant="title" accessibilityRole="header" style={styles.title}>
      {children}
    </Text>
  );
}

/** In the line of the buttons. It gets smaller, but stays where it is. */
function TabTitle({ title, isSmall }: { title: string; isSmall: boolean }) {
  const isStill = useReducedMotion();
  const { width } = useWindowDimensions();
  const text = (
    <Animated.View
      style={{
        // In large text the letters need more, or their ends are cut off.
        minHeight: 44,
        justifyContent: 'center',
        // On smaller phones the system's bar starts closer to the edge than the marks.
        marginLeft: width < 414 ? 4 : 0,
        transformOrigin: 'left',
        transform: [{ scale: isSmall ? SMALL_TITLE : 1 }],
        transitionProperty: 'transform',
        transitionDuration: isStill ? 0 : 200,
        transitionTimingFunction: 'ease-out',
      }}
    >
      <Text variant="title" accessibilityRole="header" numberOfLines={1} style={{ maxWidth: 230 }}>
        {title}
      </Text>
    </Animated.View>
  );
  return Platform.OS === 'ios' ? (
    <Stack.Toolbar placement="left">
      <Stack.Toolbar.View hidesSharedBackground>{text}</Stack.Toolbar.View>
    </Stack.Toolbar>
  ) : (
    <Stack.Toolbar asChild placement="left">
      {text}
    </Stack.Toolbar>
  );
}

/** Right after the way back, as Android has it by itself. The system would put it in the middle or next to a button. */
function BarTitle({ title, isShown }: { title: string; isShown: boolean }) {
  const isStill = useReducedMotion();
  return (
    <Stack.Toolbar placement="left">
      <Stack.Toolbar.View hidesSharedBackground>
        {/* The same title is read from the content. */}
        <Animated.View
          accessibilityElementsHidden
          pointerEvents="none"
          style={{
            height: 44,
            justifyContent: 'center',
            opacity: isShown ? 1 : 0,
            transitionProperty: 'opacity',
            transitionDuration: isStill ? 0 : 200,
          }}
        >
          <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ maxWidth: 230 }}>
            {title}
          </Text>
        </Animated.View>
      </Stack.Toolbar.View>
    </Stack.Toolbar>
  );
}

/** Buttons in the navigation bar. */
export function PageButtons({ left = [], right = [] }: { left?: PageButton[]; right?: PageButton[] }) {
  const sides = [
    { placement: 'left', buttons: left },
    { placement: 'right', buttons: right },
  ] as const;
  const colors = useColors();
  return sides.map(({ placement, buttons }) =>
    buttons.length === 0 ? null : Platform.OS === 'ios' ? (
      <Stack.Toolbar key={placement} placement={placement}>
        {buttons.map((button) => systemButton(button, colors))}
      </Stack.Toolbar>
    ) : (
      <Stack.Toolbar key={placement} asChild placement={placement}>
        <DrawnButtons buttons={buttons} />
      </Stack.Toolbar>
    )
  );
}

function systemButton({ label, symbol, isMain, isDisabled, onPress, items }: PageButton, colors: Colors) {
  const icon = symbol && icons[symbol].image;
  if (items) {
    return (
      <Stack.Toolbar.Menu
        key={label}
        separateBackground
        tintColor={colors.label}
        icon={icon}
        accessibilityLabel={label}
      >
        {items.map((item) => (
          <Stack.Toolbar.MenuAction
            key={item.label}
            icon={item.symbol && icons[item.symbol].image}
            isOn={item.isOn}
            onPress={item.onPress}
          >
            {item.label}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
    );
  }
  if (isMain && symbol && onPress) {
    return (
      // The system would draw the symbol white.
      <Stack.Toolbar.View key={label} hidesSharedBackground>
        <RoundButton symbol={symbol} label={label} isMain isDisabled={isDisabled} onPress={onPress} />
      </Stack.Toolbar.View>
    );
  }
  if (!symbol) {
    return (
      // The system would draw the words in its own font and color.
      <Stack.Toolbar.View key={label} hidesSharedBackground>
        <LabelButton label={label} onPress={onPress} />
      </Stack.Toolbar.View>
    );
  }
  return (
    <Stack.Toolbar.Button
      key={label}
      // Each is a glass circle of its own.
      separateBackground
      icon={icon}
      accessibilityLabel={label}
      variant={isMain ? 'prominent' : 'plain'}
      tintColor={isMain ? colors.barMain : colors.label}
      disabled={isDisabled}
      onPress={onPress}
    />
  );
}

/** A button of the bar that is a word or the dates of the shopping. */
function LabelButton({ label, onPress }: Pick<PageButton, 'label' | 'onPress'>) {
  const styles = useStyles();
  return (
    <Touch
      accessibilityLabel={label}
      onPress={() => {
        haptics.tap();
        onPress?.();
      }}
    >
      <Glass style={styles.label}>
        <Text variant="section" numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
      </Glass>
    </Touch>
  );
}

/** Android's bar takes ordinary elements. */
function DrawnButtons({ buttons }: { buttons: PageButton[] }) {
  const styles = useStyles();
  const colors = useColors();
  const { present } = useSheets();
  const choose = async (label: string, items: MenuItem[]) => {
    const options = items.map((item) => ({ value: item.label, label: item.label }));
    const chosen = await present('choice', {
      data: { title: label, options, value: items.find(({ isOn }) => isOn)?.label },
    });
    items.find((item) => item.label === chosen)?.onPress();
  };
  return (
    <View style={styles.drawn}>
      {buttons.map(({ label, symbol, isDisabled, onPress, items }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled: isDisabled }}
          disabled={isDisabled}
          android_ripple={{ color: colors.cellPressed, borderless: true }}
          onPress={() => (items ? void choose(label, items) : onPress?.())}
          style={[styles.drawnButton, isDisabled && styles.off]}
        >
          {symbol ? <SystemIcon of={symbol} size={24} /> : <Text variant="headline">{label}</Text>}
        </Pressable>
      ))}
    </View>
  );
}

/** The navigation bar of iOS, which is higher since the glass. */
const SYSTEM_BAR = Number.parseInt(String(Platform.Version), 10) >= 26 ? 54 : 44;
/** More than any of them. Only so that the last row can be moved above it. */
const KEYBOARD = 300;
const TITLE_SPACE = 6;
const SMALL_TITLE = type.headline.fontSize / type.title.fontSize;
const useStyles = createStyles((colors) => ({
  results: { ...StyleSheet.absoluteFill, backgroundColor: colors.page },
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: BAR_GAP, paddingHorizontal: FLOATING_MARGIN },
  title: { paddingTop: TITLE_SPACE, paddingHorizontal: MARGIN },
  label: { height: 44, borderRadius: 22, justifyContent: 'center', paddingHorizontal: 16 },
  footer: { flexDirection: 'row', gap: BAR_GAP },
  drawn: { flexDirection: 'row', alignItems: 'center' },
  off: { opacity: 0.4 },
  drawnButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
}));
