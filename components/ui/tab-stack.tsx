import { Stack, useIsFocused } from 'expo-router';
import { Platform } from 'react-native';
import { initialWindowMetrics, SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Still } from '@/components/native/moving-view';
import { TabBarBase } from '@/components/ui/tab-bar-base';
import { FIRST_PAUSE, useIdleTurn } from '@/hooks/use-idle-turn';
import { useColors } from '@/hooks/use-styles';

/** The layout of a tab. Its screens draw their own header. */
export function TabStack() {
  const { page } = useColors();
  const insets = useSafeAreaInsets();
  // iOS measures a tab before it is shown and says that nothing is above it, so the first time it would open too high and then slide down.
  const top = Platform.OS === 'ios' ? (initialWindowMetrics?.insets.top ?? insets.top) : insets.top;
  const isFocused = useIsFocused();
  if (!useIdleTurn(isFocused, FIRST_PAUSE)) return null;
  return (
    <SafeAreaInsetsContext value={{ ...insets, top }}>
      {/* It is drawn before anybody opens it, and measured once more when that happens. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: page } }} screenLayout={({ children }) => <Still isShown={isFocused}>{children}</Still>} />
      <TabBarBase />
    </SafeAreaInsetsContext>
  );
}
