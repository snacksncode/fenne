import { Stack, useIsFocused } from 'expo-router';
import { Platform } from 'react-native';
import { initialWindowMetrics, SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Still } from '@/components/native/moving-view';
import { TabBarBase } from '@/components/ui/tab-bar-base';
import { FIRST_PAUSE, useIdleTurn } from '@/hooks/use-idle-turn';
import { useColors } from '@/hooks/use-styles';

export function TabStack() {
  const { page } = useColors();
  const insets = useSafeAreaInsets();
  const top = Platform.OS === 'ios' ? (initialWindowMetrics?.insets.top ?? insets.top) : insets.top;
  const isFocused = useIsFocused();
  if (!useIdleTurn(isFocused, FIRST_PAUSE)) return null;
  return (
    <SafeAreaInsetsContext value={{ ...insets, top }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: page } }} screenLayout={({ children }) => <Still isShown={isFocused}>{children}</Still>} />
      <TabBarBase />
    </SafeAreaInsetsContext>
  );
}
