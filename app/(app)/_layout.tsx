import { Stack } from 'expo-router';
import { pageOptions } from '@/components/native/page';
import { useTouchedNotification } from '@/hooks/use-notifications';
import { useColors } from '@/hooks/use-styles';
import { useMessageLifetime } from '@/lib/message';

export default function AppLayout() {
  useMessageLifetime();
  useTouchedNotification();
  const colors = useColors();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {['product/[id]/index', 'product/[id]/settings', 'product/[id]/history', 'product/[id]/conversions', 'items', 'recipe/[id]', 'cook/[id]', 'shopping/index', 'shopping/buy', 'settings/index', 'settings/account', 'settings/household', 'aisles'].map((name) => (
        <Stack.Screen key={name} name={name} options={pageOptions(colors)} />
      ))}
      {['add-meal', 'add-to-home', 'product/[id]/merge', 'new-recipe', 'import', 'edit-recipe/[id]', 'add-ingredients'].map((name) => (
        <Stack.Screen key={name} name={name} options={{ ...pageOptions(colors), headerShown: false, presentation: 'modal' }} />
      ))}
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen name="elements" options={pageOptions(colors)} />
      </Stack.Protected>
    </Stack>
  );
}
