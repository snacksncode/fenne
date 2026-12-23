import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';
import { Platform, useColorScheme } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/use-styles';

// The glass bar of iOS would draw the ones that are not selected in full black, so they have their colors inside.
const tabs = [
  {
    name: '(menu)',
    label: 'menu',
    light: { default: require('@/assets/tabs/menu-quiet.png'), selected: require('@/assets/tabs/menu-full.png') },
    dark: {
      default: require('@/assets/tabs/menu-quiet-dark.png'),
      selected: require('@/assets/tabs/menu-full-dark.png'),
    },
  },
  {
    name: 'groceries',
    label: 'list',
    light: { default: require('@/assets/tabs/list-quiet.png'), selected: require('@/assets/tabs/list-full.png') },
    dark: {
      default: require('@/assets/tabs/list-quiet-dark.png'),
      selected: require('@/assets/tabs/list-full-dark.png'),
    },
  },
  {
    name: 'pantry',
    label: 'home',
    light: { default: require('@/assets/tabs/home-quiet.png'), selected: require('@/assets/tabs/home-full.png') },
    dark: {
      default: require('@/assets/tabs/home-quiet-dark.png'),
      selected: require('@/assets/tabs/home-full-dark.png'),
    },
  },
  {
    name: 'recipes',
    label: 'recipes',
    light: { default: require('@/assets/tabs/recipes-quiet.png'), selected: require('@/assets/tabs/recipes-full.png') },
    dark: {
      default: require('@/assets/tabs/recipes-quiet-dark.png'),
      selected: require('@/assets/tabs/recipes-full-dark.png'),
    },
  },
] as const;

const isIos = Platform.OS === 'ios';

export default function TabsLayout() {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  return (
    // iOS adds the tabs to the bottom inset by itself. Android ends a screen above them, so nothing is left to avoid.
    <SafeAreaInsetsContext.Provider value={isIos ? insets : { ...insets, bottom: 0 }}>
      <NativeTabs
        iconColor={{ default: colors.labelMuted, selected: colors.label }}
        labelStyle={{
          default: { fontFamily: 'Satoshi-Medium', fontSize: 11, color: colors.labelMuted },
          selected: { fontFamily: 'Satoshi-Bold', fontSize: 11, color: colors.label },
        }}
        backgroundColor={colors.bar}
        indicatorColor={colors.track}
        rippleColor={colors.track}
        labelVisibilityMode="labeled"
      >
        {tabs.map(({ name, label, light, dark }) => (
          <NativeTabs.Trigger
            key={name}
            name={name}
            // The Menu goes to today by itself.
            disableScrollToTop={name === '(menu)'}
          >
            <NativeTabs.Trigger.Icon src={isDark ? dark : light} renderingMode="original" />
            <NativeTabs.Trigger.Label>{t(`tabs.${label}`)}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    </SafeAreaInsetsContext.Provider>
  );
}
