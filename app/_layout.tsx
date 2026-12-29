// These define changes that wait for a connection, so they have to load before saved changes are read.
import '@/data/home';
import '@/data/list';
// Reads who is signed in and the saved data while the rest of the app is still loading.
import '@/lib/start-session';
// Sets the chosen appearance before anything is drawn.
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
  // Another person or household starts all screens anew, and a sheet whose screen is gone would stay and take every touch.
  useLayoutEffect(() => () => void closeSheets(), [cacheScope]);
  // Secure credentials determine which persisted cache may be restored.
  if (isLoading) return null;
  return (
    <>
      <PersistQueryClientProvider
        key={cacheScope}
        client={queryClient}
        persistOptions={{ persister, ...savedCacheOptions(cacheScope) }}
        onSuccess={() => {
          if (!token) { queryClient.clear(); return; }
          // Saved data is only old. Every screen fetches its own once, when it appears a moment later.
          void queryClient.invalidateQueries({ queryKey: keys.all, refetchType: 'none' });
        }}
      >
        <Restored>
          <GestureHandlerRootView>
            {/* Its own preparing of the keyboard would hold back the first screen. */}
            <KeyboardProvider preload={false}>
              <RootLayout />
              <AskSheet />
              <Messages />
            </KeyboardProvider>
          </GestureHandlerRootView>
        </Restored>
      </PersistQueryClientProvider>
      {/* Not with the screens, so that after logging in the sheet slides out with what is on it. */}
      <QueryClientProvider client={queryClient}><AccountSheets /></QueryClientProvider>
    </>
  );
}

/** The splash screen is gone, so it cannot wait for the saved data. */
let hasStarted = false;

/**
 * The first thing on the screen already has the saved data. Nothing at all is drawn before that, not even an empty view,
 * because the splash screen gives way to it. Later, after logging in or out, there is a page instead of a white screen.
 */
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

  // Also when the app is open at midnight: what was bought leaves the List and the learned order of aisles may change.
  const today = useToday();
  useEffect(() => {
    if (hasStarted) return;
    hasStarted = true;
    void readyFirstPhotos(queryClient, today).finally(() => SplashScreen.hide());
  }, [today]);
  useEffect(() => {
    // So that the first field opens it at once. Later than the tabs.
    return inIdleTurn(KeyboardController.preload, 2 * FIRST_PAUSE);
  }, []);

  useEffect(() => {
    if (!token) return;
    // The screens at the start and coming back in the morning have already sent the same requests.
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
