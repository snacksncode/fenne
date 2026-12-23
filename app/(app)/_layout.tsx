import { Stack } from 'expo-router';
import { pageOptions } from '@/components/native/page';
import { useTouchedNotification } from '@/hooks/use-notifications';
import { useShared } from '@/hooks/use-shared';
import { SurfaceContext, useColors } from '@/hooks/use-styles';
import { useMessageLifetime } from '@/lib/message';

/** Sheets as high as the phone, in the colors of the other sheets. */
const modals = ['add-meal', 'swap-meal', 'add-to-home', 'product/[id]/merge', 'new-recipe', 'import', 'edit-recipe/[id]', 'add-ingredients'];

export default function AppLayout() {
  useMessageLifetime();
  useTouchedNotification();
  useShared();
  const colors = useColors();
  const sheetColors = useColors('sheet');
  return (
    <Stack
      screenOptions={{ headerShown: false }}
      screenLayout={({ route, children }) =>
        modals.includes(route.name) ? <SurfaceContext value="sheet">{children}</SurfaceContext> : children
      }
    >
      {['product/[id]/index', 'product/[id]/settings', 'product/[id]/history', 'product/[id]/conversions', 'items', 'recipe/[id]', 'cook/[id]', 'shopping/index', 'shopping/buy', 'settings/index', 'settings/account', 'settings/household', 'aisles', 'how-it-works'].map((name) => (
        <Stack.Screen key={name} name={name} options={pageOptions(colors)} />
      ))}
      {modals.map((name) => (
        <Stack.Screen key={name} name={name} options={{ ...pageOptions(sheetColors), headerShown: false, presentation: 'modal' }} />
      ))}
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen name="elements" options={pageOptions(colors)} />
      </Stack.Protected>
    </Stack>
  );
}
