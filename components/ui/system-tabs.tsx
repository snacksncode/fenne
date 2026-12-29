import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';
import { type TabNavigatorProps, tabRoutes } from '@/components/ui/tab-routes';
import { useColors } from '@/hooks/use-styles';
import { touchAgain } from '@/lib/tab-signals';

const icons = {
  menu: require('@/assets/images/tabs/menu.png'),
  list: require('@/assets/images/tabs/list.png'),
  home: require('@/assets/images/tabs/home.png'),
  recipes: require('@/assets/images/tabs/recipes.png'),
};
const label = { fontFamily: 'Satoshi-Bold', fontSize: 11 };

export function SystemTabs({ onFocus }: TabNavigatorProps) {
  const { t } = useTranslation();
  const c = useColors();
  return (
    <NativeTabs
      labelStyle={{ default: { ...label, color: c.onSurfaceMuted }, selected: { ...label, color: c.openTab } }}
      iconColor={{ default: c.onSurfaceMuted, selected: c.openTab }}
      tintColor={c.openTab}
      screenListeners={({ navigation, route }) => ({
        focus: () => onFocus(tabRoutes[route.name]!),
        tabPress: () => {
          if (navigation.isFocused()) touchAgain(tabRoutes[route.name]!);
        },
      })}
    >
      {Object.entries(tabRoutes).map(([route, tab]) => (
        <NativeTabs.Trigger key={route} name={route} disableAutomaticContentInsets disablePopToTop disableScrollToTop contentStyle={{ backgroundColor: c.page }}>
          <NativeTabs.Trigger.Icon src={icons[tab]} renderingMode="template" />
          <NativeTabs.Trigger.Label>{t(`tabs.${tab}`)}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
