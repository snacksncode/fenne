import { Stack, useIsFocused, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, ScrollView, View, type ScrollViewProps } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { INSET } from '@/components/native/section';
import { SystemIcon, icons, type IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { MessageBar, RefusedChangeBar } from '@/components/ui/message-bar';
import type { Colors } from '@/constants/colors';
import { useIsOnline } from '@/hooks/use-is-online';
import { createStyles, useColors } from '@/hooks/use-styles';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** The options of every `Stack` whose screens are made of `Page`. */
export const pageOptions = (colors: Colors) =>
  ({
    headerShown: true,
    headerTintColor: colors.label,
    headerShadowVisible: false,
    scrollEdgeEffects: { top: 'soft', bottom: 'automatic', left: 'automatic', right: 'automatic' },
    headerBackButtonDisplayMode: 'minimal',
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

/** For the list of a page that scrolls by itself. The system makes room for the bars. */
export type PageScroll = Pick<
  ScrollViewProps,
  'contentInsetAdjustmentBehavior' | 'keyboardShouldPersistTaps' | 'keyboardDismissMode' | 'contentContainerStyle'
>;

type Props = {
  title: string;
  /** One of the tabs: a large title and the way to the account. Other screens have a small title and the way back. */
  isTab?: boolean;
  /** Also on a screen with the way back, when it is a list of its own. */
  hasLargeTitle?: boolean;
  /** The content already shows the title, larger. */
  isTitleInside?: boolean;
  /** On the right of the navigation bar, the main one last. */
  buttons?: PageButton[];
  /** `isPinned` keeps the field in sight. Otherwise it shows up after pulling the list down. */
  search?: { placeholder: string; isPinned?: boolean; onChange: (query: string) => void };
  /** Floats above the tabs, only for a question that waits for an answer. */
  question?: ReactNode;
  /** Sections, or a function with a long list. */
  children: ReactNode | ((scroll: PageScroll) => ReactNode);
};

/** Every screen, with the navigation bar of the system. */
export function Page({ title, isTab = false, hasLargeTitle = isTab, isTitleInside = false, buttons = [], search, question, children }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const isOnline = useIsOnline();

  const left: PageButton[] = [
    ...(isTab ? [{ label: t('account'), symbol: 'account' as const, onPress: () => router.push('/settings') }] : []),
    ...(isOnline ? [] : [{ label: t('offline'), symbol: 'offline' as const, onPress: () => showMessage({ text: t('offline_long') }) }]),
  ];
  const scroll: PageScroll = {
    contentInsetAdjustmentBehavior: 'automatic',
    keyboardShouldPersistTaps: 'handled',
    keyboardDismissMode: 'on-drag',
    contentContainerStyle: { paddingBottom: 32 },
  };
  // On iOS the tabs are a part of the inset.
  const isAboveTabs = insets.bottom > (initialWindowMetrics?.insets.bottom ?? 0);

  return (
    <>
      <Stack.Screen options={{ title: isTitleInside ? '' : title, headerLargeTitleEnabled: hasLargeTitle, headerBackVisible: true }} />
      <PageButtons left={left} right={buttons} />
      {search && (
        <Stack.SearchBar
          placeholder={search.placeholder}
          autoCapitalize="none"
          obscureBackground={false}
          hideWhenScrolling={!search.isPinned}
          onChangeText={({ nativeEvent }) => search.onChange(nativeEvent.text)}
          onCancelButtonPress={() => search.onChange('')}
          onClose={() => search.onChange('')}
        />
      )}
      {/* The list has to stay the first one here, so that the system finds it and folds the large title. */}
      {typeof children === 'function' ? children(scroll) : <ScrollView {...scroll}>{children}</ScrollView>}
      <View
        pointerEvents="box-none"
        style={[styles.floating, { paddingBottom: Math.max(insets.bottom + (isAboveTabs ? 8 : 0), 16) }]}
      >
        {isFocused && <RefusedChangeBar />}
        {isFocused && <MessageBar />}
        {question}
      </View>
    </>
  );
}

/** Buttons in the navigation bar. */
export function PageButtons({ left = [], right = [] }: { left?: PageButton[]; right?: PageButton[] }) {
  const sides = [{ placement: 'left', buttons: left }, { placement: 'right', buttons: right }] as const;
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
  const icon = symbol && icons[symbol].ios;
  if (items) {
    return (
      <Stack.Toolbar.Menu key={label} icon={icon} accessibilityLabel={label}>
        {items.map((item) => (
          <Stack.Toolbar.MenuAction key={item.label} icon={item.symbol && icons[item.symbol].ios} isOn={item.isOn} onPress={item.onPress}>
            {item.label}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
    );
  }
  return (
    <Stack.Toolbar.Button
      key={label}
      icon={icon}
      accessibilityLabel={label}
      variant={isMain ? 'prominent' : 'plain'}
      tintColor={isMain ? colors.barMain : colors.label}
      disabled={isDisabled}
      onPress={onPress}
    >
      {symbol ? undefined : label}
    </Stack.Toolbar.Button>
  );
}

/** Android's bar takes ordinary elements. */
function DrawnButtons({ buttons }: { buttons: PageButton[] }) {
  const styles = useStyles();
  const colors = useColors();
  const { present } = useSheets();
  const choose = async (label: string, items: MenuItem[]) => {
    const options = items.map((item) => ({ value: item.label, label: item.label }));
    const chosen = await present('choice', { data: { title: label, options, value: items.find(({ isOn }) => isOn)?.label } });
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

const useStyles = createStyles(() => ({
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 8, paddingHorizontal: INSET },
  drawn: { flexDirection: 'row', alignItems: 'center' },
  off: { opacity: 0.4 },
  drawnButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
}));
