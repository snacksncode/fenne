import { Stack } from 'expo-router';
import { useTouchedNotification } from '@/hooks/use-notifications';
import { useMessageLifetime } from '@/lib/message';

export default function AppLayout() {
  useMessageLifetime();
  useTouchedNotification();
  return <Stack screenOptions={{ headerShown: false }} />;
}
