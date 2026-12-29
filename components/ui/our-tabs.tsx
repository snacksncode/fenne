import { Tabs } from 'expo-router/js-tabs';
import { BookMarked, House, type LucideIcon, ShoppingBasket, Utensils } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Bubble } from '@/components/ui/bubble';
import { Glass } from '@/components/native/glass';
import { Text } from '@/components/native/text';
import { useTabsBottom } from '@/components/ui/bars';
import { type TabNavigatorProps, tabRoutes } from '@/components/ui/tab-routes';
import { FLOAT, TAB_BAR_HEIGHT } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { type TabId, touchAgain } from '@/lib/tab-signals';

/** A floating bar of our own, in the full color, for Android and older iOS. */
export function OurTabs({ onFocus }: TabNavigatorProps) {
  const { page } = useColors();
  return (
    <Tabs
      screenOptions={{ headerShown: false, lazy: false, sceneStyle: { backgroundColor: page } }}
      screenListeners={({ route }) => ({ focus: () => onFocus(tabRoutes[route.name]!) })}
      tabBar={({ state, emitter, navigateToTab }) => {
        const active = tabRoutes[state.routes[state.index]!.name]!;
        return (
          <Bar
            active={active}
            onChange={(next) => {
              const route = state.routes.find(({ name }) => tabRoutes[name] === next)!;
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (next === active) touchAgain(next);
              else if (!event.defaultPrevented) navigateToTab(route.key);
            }}
          />
        );
      }}
    >
      {Object.keys(tabRoutes).map((name) => <Tabs.Screen key={name} name={name} />)}
    </Tabs>
  );
}

const tabs: [TabId, LucideIcon][] = [['menu', Utensils], ['list', ShoppingBasket], ['home', House], ['recipes', BookMarked]];

function Bar({ active, onChange }: { active: TabId; onChange: (tab: TabId) => void }) {
  const { t } = useTranslation();
  const c = useColors();
  const bottom = useTabsBottom();
  const { progress } = useReanimatedKeyboardAnimation();
  const away = useAnimatedStyle(() => ({ transform: [{ translateY: progress.get() * (TAB_BAR_HEIGHT + bottom + 20) }] }));
  const index = tabs.findIndex(([id]) => id === active);
  return (
    <Animated.View pointerEvents="box-none" style={[s.tabsPlace, { bottom }, away]}>
      <Glass style={s.tabs}>
        <View accessibilityRole="tablist" style={s.tabsRow}>
          <Bubble from={index / tabs.length} to={(index + 1) / tabs.length} color={c.floatingSelected} style={s.chosen} />
          {tabs.map(([id, Icon]) => {
            const name = t(`tabs.${id}`);
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityLabel={name}
                accessibilityState={{ selected: id === active }}
                accessibilityShowsLargeContentViewer
                accessibilityLargeContentTitle={name}
                onPress={() => onChange(id)}
                style={({ pressed }) => [s.tab, pressed && id !== active && { opacity: 0.6 }]}
              >
                <Icon size={22} color={id === active ? c.onSurface : c.onSurfaceMuted} strokeWidth={id === active ? 2.3 : 2} />
                <Text variant="footnote" color={id === active ? 'onSurface' : 'onSurfaceMuted'} numberOfLines={1} maxFontSizeMultiplier={1.2} style={s.tabName}>{name}</Text>
              </Pressable>
            );
          })}
        </View>
      </Glass>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  tabsPlace: { position: 'absolute', left: FLOAT, right: FLOAT },
  tabs: { height: TAB_BAR_HEIGHT, borderRadius: TAB_BAR_HEIGHT / 2, padding: 4 },
  tabsRow: { flex: 1, flexDirection: 'row' },
  chosen: { borderRadius: TAB_BAR_HEIGHT / 2 - 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabName: { fontSize: 11, lineHeight: 13 },
});
