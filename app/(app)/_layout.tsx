import { Stack } from 'expo-router';
import { Platform, View } from 'react-native';
import { Still } from '@/components/native/moving-view';
import { ProductCard } from '@/components/products/product-card';
import { ReadyPictures } from '@/components/recipes/ready-pictures';
import { SHEET_RADIUS } from '@/constants/design';
import { useReadyProductIndex } from '@/data/products';
import { useTouchedNotification } from '@/hooks/use-notifications';
import { useShared } from '@/hooks/use-shared';
import { SurfaceContext, useColors } from '@/hooks/use-styles';
import { useTimerEnds } from '@/hooks/use-timer-ends';
import { useMessageLifetime } from '@/lib/message';

/** Above everything as a new sheet, thrown down to close, in the colors of the other sheets. */
const sheets = ['add-meal', 'add-item', 'product/[id]/merge'];
/** Over the whole screen. */
const covers = ['new-recipe', 'edit-recipe/[id]', 'cook/[id]'];
/** Over the whole screen too, but it looks like the one under it, so it only takes its place. */
const changes = ['arrange'];

export default function AppLayout() {
  useMessageLifetime();
  useTouchedNotification();
  useShared();
  useTimerEnds();
  useReadyProductIndex();
  const { page } = useColors();
  const { page: sheetPage } = useColors('sheet');
  return (
    <View style={{ flex: 1, backgroundColor: page }}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: page },
          // iOS would put a blur of its own under the clock.
          scrollEdgeEffects: { top: 'hidden', bottom: 'hidden', left: 'hidden', right: 'hidden' },
        }}
        screenLayout={({ route, children }) => {
          const screen = <Still isShown>{children}</Still>;
          return [...sheets, 'import'].includes(route.name) ? <SurfaceContext value="sheet">{screen}</SurfaceContext> : screen;
        }}
      >
        {sheets.map((name) => (
          <Stack.Screen key={name} name={name} options={{ presentation: 'modal', contentStyle: { backgroundColor: sheetPage } }} />
        ))}
        <Stack.Screen
          name="import"
          options={{ presentation: 'formSheet', sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: SHEET_RADIUS, sheetElevation: 0, contentStyle: { backgroundColor: sheetPage } }}
        />
        {covers.map((name) => <Stack.Screen key={name} name={name} options={{ presentation: 'fullScreenModal' }} />)}
        {changes.map((name) => <Stack.Screen key={name} name={name} options={{ presentation: 'fullScreenModal', animation: 'fade' }} />)}
        {/* iOS grows it out of its card in the box. Android has no such thing, so there it comes up like a card taken out. */}
        {Platform.OS === 'android' && <Stack.Screen name="recipe/[id]" options={{ animation: 'fade_from_bottom' }} />}
      </Stack>
      <ReadyPictures />
      <ProductCard />
    </View>
  );
}
