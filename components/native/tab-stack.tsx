import { Stack } from 'expo-router';
import { pageOptions } from '@/components/native/page';
import { useColors } from '@/hooks/use-styles';

/** The layout of a tab, which gives it the navigation bar of the system. */
export default function TabStack() {
  return <Stack screenOptions={pageOptions(useColors())} />;
}
