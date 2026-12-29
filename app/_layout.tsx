import '@/data/home';
import '@/data/list';
import '@/lib/start-session';
import '@/lib/appearance';
import { QueryClientProvider, useIsRestoring } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useLayoutEffect, useMemo } from 'react';
import { useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardController, KeyboardProvider } from 'react-native-keyboard-controller';
import { AccountSheets } from '@/components/account/sheets';
import { Messages } from '@/components/native/message-bar';
import { AskSheet } from '@/components/ui/ask-sheet';
import { ErrorBoundary } from '@/components/native/error-boundary';
import { UpdateScreen } from '@/components/account/update-screen';
import { useSession } from '@/hooks/use-session';
import { useEnsureTimezone } from '@/data/account';
import { fetchEverything } from '@/data/everything';
import { readyFirstPhotos } from '@/data/first-photos';
import { keys } from '@/data/keys';
import { FIRST_PAUSE, inIdleTurn } from '@/hooks/use-idle-turn';
import { useLeaveField } from '@/hooks/use-leave-field';
import { useLiveUpdates } from '@/hooks/use-live-updates';
import { useNotifications } from '@/hooks/use-notifications';
import { useSavedChanges } from '@/hooks/use-saved-changes';
import { useColors } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';
import { useLanguage } from '@/i18n';
import { createSessionPersister } from '@/lib/session';
import { useIsOutdated } from '@/lib/app-version';
import { savedCacheOptions } from '@/lib/saved-cache';
import { closeSheets } from '@/lib/sheets';
import { queryClient } from '@/query-client';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const colors = useColors();
  const isOutdated = useIsOutdated();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: colors.page, card: colors.page, text: colors.onSurface, border: colors.divider },
  };
  return (
    <ThemeProvider value={theme}>
      <ErrorBoundary>
        {isOutdated ? <UpdateScreen /> : <SessionLayout />}
      </ErrorBoundary>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

function SessionLayout() {
  const { token, cacheScope, isLoading } = useSession();
  const persister = useMemo(() => createSessionPersister(cacheScope), [cacheScope]);
  useLayoutEffect(() => () => void closeSheets(), [cacheScope]);
  if (isLoading) return null;
  return (
    <>
      <PersistQueryClientProvider
        key={cacheScope}
        client={queryClient}
        persistOptions={{ persister, ...savedCacheOptions(cacheScope) }}
        onSuccess={() => {
          if (!token) { queryClient.clear(); return; }
          void queryClient.invalidateQueries({ queryKey: keys.all, refetchType: 'none' });
        }}
      >
        <Restored>
          <GestureHandlerRootView>
            <KeyboardProvider preload={false}>
              <RootLayout />
              <AskSheet />
              <Messages />
            </KeyboardProvider>
          </GestureHandlerRootView>
        </Restored>
      </PersistQueryClientProvider>
      <QueryClientProvider client={queryClient}><AccountSheets /></QueryClientProvider>
    </>
  );
}

let hasStarted = false;

function Restored({ children }: { children: ReactNode }) {
  const { page } = useColors();
  if (!useIsRestoring()) return children;
  return hasStarted ? <View style={{ flex: 1, backgroundColor: page }} /> : null;
}

function RootLayout() {
  const { token } = useSession();
  useLiveUpdates();
  useSavedChanges();
  useLanguage();
  useEnsureTimezone();
  useNotifications();
  useLeaveField();

  const today = useToday();
  useEffect(() => {
    if (hasStarted) return;
    hasStarted = true;
    void readyFirstPhotos(queryClient, today).finally(() => SplashScreen.hide());
  }, [today]);
  useEffect(() => {
    return inIdleTurn(KeyboardController.preload, 2 * FIRST_PAUSE);
  }, []);

  useEffect(() => {
    if (!token) return;
    void queryClient.invalidateQueries({ queryKey: keys.all }, { cancelRefetch: false });
    fetchEverything(queryClient, today);
  }, [token, today]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="(auth)" options={{ animationTypeForReplace: 'pop' }} />
      </Stack.Protected>
    </Stack>
  );
}
