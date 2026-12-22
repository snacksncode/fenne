// These define changes that wait for a connection, so they have to load before saved changes are read.
import { useNotifications } from '@/hooks/use-notifications';
import '@/data/home';
import '@/data/list';
// Sets the chosen appearance before anything is drawn.
import '@/lib/appearance';
import { focusManager, useIsRestoring } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { AppState, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { useSession } from '@/contexts/session';
import { useEnsureTimezone } from '@/data/account';
import { keys } from '@/data/keys';
import { useLiveUpdates } from '@/hooks/use-live-updates';
import { useSavedChanges } from '@/hooks/use-saved-changes';
import { useColors } from '@/hooks/use-styles';
import { useLanguage } from '@/i18n';
import { createSessionPersister } from '@/lib/session';
import { SheetHost } from '@/lib/sheet-context';
import { queryClient, shouldPersistMutation, WEEK_IN_MS } from '@/query-client';
import { Sheets } from '@/sheets';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const colors = useColors();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: colors.background, card: colors.background, text: colors.text, border: colors.line },
  };
  return (
    <ThemeProvider value={theme}>
      <ErrorBoundary>
        <SessionLayout />
      </ErrorBoundary>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

function SessionLayout() {
  const { token, cacheScope, isLoading } = useSession();
  const persister = useMemo(() => createSessionPersister(cacheScope), [cacheScope]);
  // Secure credentials determine which persisted cache may be restored.
  if (isLoading) return null;
  return (
    <PersistQueryClientProvider
      key={cacheScope}
      client={queryClient}
      persistOptions={{
        persister,
        buster: cacheScope,
        maxAge: WEEK_IN_MS,
        dehydrateOptions: { shouldDehydrateMutation: shouldPersistMutation },
      }}
      onSuccess={() => {
        if (!token) { queryClient.clear(); return; }
        // Offline replay can wait for connectivity; it must not hold the splash screen open.
        void queryClient.resumePausedMutations().then(() => queryClient.invalidateQueries({ queryKey: keys.all }));
      }}
    >
      <GestureHandlerRootView>
        <KeyboardProvider>
          <SheetHost>
            <Sheets />
            <RootLayout />
          </SheetHost>
        </KeyboardProvider>
      </GestureHandlerRootView>
    </PersistQueryClientProvider>
  );
}

function RootLayout() {
  const { token } = useSession();
  const isRestoring = useIsRestoring();
  useLiveUpdates();
  useSavedChanges();
  useLanguage();
  useEnsureTimezone();
  useNotifications();

  useEffect(() => {
    if (!isRestoring) SplashScreen.hide();
  }, [isRestoring]);

  useEffect(() => {
    focusManager.setFocused(AppState.currentState === 'active');
    const subscription = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
      if (state === 'active' && token) void queryClient.invalidateQueries({ queryKey: keys.all });
    });
    return () => subscription.remove();
  }, [token]);

  return (
    <Stack screenOptions={{ headerShown: false, animation: isRestoring ? 'none' : 'default' }}>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="(auth)" options={{ animationTypeForReplace: 'pop' }} />
      </Stack.Protected>
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen name="components" />
      </Stack.Protected>
    </Stack>
  );
}
