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
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen name="elements" options={pageOptions(colors)} />
      </Stack.Protected>
    </Stack>
  );
}
