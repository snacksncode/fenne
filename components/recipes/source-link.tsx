import { openBrowserAsync } from 'expo-web-browser';
import { ExternalLink } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/native/text';
import { MARGIN } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';

/** The page that a recipe comes from. */
export function SourceLink({ url }: { url: string }) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  return (
    <Pressable accessibilityRole="link" onPress={() => void openBrowserAsync(url)} style={({ pressed }) => [s.link, pressed && { backgroundColor: c.pressed }]}>
      <ExternalLink size={22} color={c.onSurface} strokeWidth={2.2} />
      <Text variant="headline" style={{ flex: 1 }}>{t('source')}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  // What is pressed goes to the edges of the screen.
  link: { minHeight: 52, marginTop: 24, marginHorizontal: -MARGIN, paddingHorizontal: MARGIN, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
