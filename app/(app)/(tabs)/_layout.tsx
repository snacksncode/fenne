import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/use-styles';

const tabs = [
  {
    name: '(menu)',
    label: 'menu',
    icon: require('@/assets/tabs/menu.png'),
    selected: require('@/assets/tabs/menu-selected.png'),
  },
  {
    name: 'groceries',
    label: 'list',
    icon: require('@/assets/tabs/list.png'),
    selected: require('@/assets/tabs/list-selected.png'),
  },
  {
    name: 'pantry',
    label: 'home',
    icon: require('@/assets/tabs/home.png'),
    selected: require('@/assets/tabs/home-selected.png'),
  },
  {
    name: 'recipes',
    label: 'recipes',
    icon: require('@/assets/tabs/recipes.png'),
    selected: require('@/assets/tabs/recipes-selected.png'),
  },
] as const;

const LABEL = { fontFamily: 'Satoshi-Bold', fontSize: 11 };
const isIos = Platform.OS === 'ios';

export default function TabsLayout() {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    // iOS adds the tabs to the bottom inset by itself. Android ends a screen above them, so nothing is left to avoid.
    <SafeAreaInsetsContext.Provider value={isIos ? insets : { ...insets, bottom: 0 }}>
      <NativeTabs
        iconColor={{ default: colors.labelMuted, selected: colors.label }}
        labelStyle={{ default: { ...LABEL, color: colors.labelMuted }, selected: { ...LABEL, color: colors.label } }}
        backgroundColor={colors.bar}
        indicatorColor={colors.track}
        rippleColor={colors.track}
        labelVisibilityMode="labeled"
      >
        {tabs.map(({ name, label, icon, selected }) => (
          <NativeTabs.Trigger
            key={name}
            name={name}
            // The Menu goes to today by itself.
            disableScrollToTop={name === '(menu)'}
          >
            <NativeTabs.Trigger.Icon src={{ default: icon, selected }} renderingMode="template" />
            <NativeTabs.Trigger.Label>{t(`tabs.${label}`)}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    </SafeAreaInsetsContext.Provider>
  );
}
