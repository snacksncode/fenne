import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/use-styles';

const tabs = [
  { name: 'index', label: 'menu', sf: { default: 'fork.knife', selected: 'fork.knife' }, md: 'restaurant', isOld: true },
  { name: 'groceries', label: 'list', sf: { default: 'checklist', selected: 'checklist' }, md: 'checklist', isOld: false },
  { name: 'pantry', label: 'home', sf: { default: 'house', selected: 'house.fill' }, md: 'home', isOld: false },
  { name: 'recipes', label: 'recipes', sf: { default: 'book', selected: 'book.fill' }, md: 'menu_book', isOld: false },
] as const;

const isIos = Platform.OS === 'ios';

export default function TabsLayout() {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    // iOS adds the tabs to the bottom inset by itself. Android ends a screen above them, so nothing is left to avoid.
    <SafeAreaInsetsContext.Provider value={isIos ? insets : { ...insets, bottom: 0 }}>
      <NativeTabs
        iconColor={{ default: colors.textMuted, selected: colors.text }}
        labelStyle={{ default: { color: colors.textMuted }, selected: { color: colors.text } }}
        backgroundColor={colors.bar}
        indicatorColor={colors.track}
        rippleColor={colors.track}
        labelVisibilityMode="labeled"
      >
        {tabs.map(({ name, label, sf, md, isOld }) => (
          <NativeTabs.Trigger key={name} name={name} disableAutomaticContentInsets={isIos && isOld}>
            {/* `isOld`: a screen made of `Screen`, which counts the insets by itself. */}
            <NativeTabs.Trigger.Icon sf={sf} md={md} />
            <NativeTabs.Trigger.Label>{t(`tabs.${label}`)}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    </SafeAreaInsetsContext.Provider>
  );
}
