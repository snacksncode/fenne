import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBar } from '@/components/native/tab-bar';
import { TAB_BAR_HEIGHT } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';

const tabs = [
  {
    name: '(menu)',
    label: 'menu',
    light: { quiet: require('@/assets/tabs/menu-quiet.png'), full: require('@/assets/tabs/menu-full.png') },
    dark: {
      quiet: require('@/assets/tabs/menu-quiet-dark.png'),
      full: require('@/assets/tabs/menu-full-dark.png'),
    },
  },
  {
    name: 'groceries',
    label: 'list',
    light: { quiet: require('@/assets/tabs/list-quiet.png'), full: require('@/assets/tabs/list-full.png') },
    dark: {
      quiet: require('@/assets/tabs/list-quiet-dark.png'),
      full: require('@/assets/tabs/list-full-dark.png'),
    },
  },
  {
    name: 'pantry',
    label: 'home',
    light: { quiet: require('@/assets/tabs/home-quiet.png'), full: require('@/assets/tabs/home-full.png') },
    dark: {
      quiet: require('@/assets/tabs/home-quiet-dark.png'),
      full: require('@/assets/tabs/home-full-dark.png'),
    },
  },
  {
    name: 'recipes',
    label: 'recipes',
    light: { quiet: require('@/assets/tabs/recipes-quiet.png'), full: require('@/assets/tabs/recipes-full.png') },
    dark: {
      quiet: require('@/assets/tabs/recipes-quiet-dark.png'),
      full: require('@/assets/tabs/recipes-full-dark.png'),
    },
  },
] as const;

export default function TabsLayout() {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  // On a phone with a line at the bottom the bar goes a little into its place, as the bars of the system do.
  const bottom = Math.max(insets.bottom - 13, 12);
  return (
    // Everything on the tabs ends above the bar.
    <SafeAreaInsetsContext.Provider value={{ ...insets, bottom: bottom + TAB_BAR_HEIGHT }}>
      <Tabs
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.page } }}
        tabBar={({ state, emitter, navigateToTab }) => (
          <TabBar
            state={state}
            emitter={emitter}
            navigateToTab={navigateToTab}
            tabs={tabs.map((tab) => ({ ...tab, label: t(`tabs.${tab.label}`) }))}
            bottom={bottom}
          />
        )}
      >
        {tabs.map(({ name }) => (
          <Tabs.Screen key={name} name={name} />
        ))}
      </Tabs>
    </SafeAreaInsetsContext.Provider>
  );
}
