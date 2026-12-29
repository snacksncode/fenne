import { Image } from 'expo-image';
import { Import, PencilLine, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { BigButton } from '@/components/ui/options';
import { firstPhoto, loadFirstPhoto } from '@/lib/first-recipe';
import { useLargeText } from '@/hooks/use-large-text';
import { useColors } from '@/hooks/use-styles';
import { go } from '@/lib/navigation';

/** In the place of recipes while there are none: one that is ready to be saved, and the two other ways to add one. */
export function FirstRecipe() {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const { height } = useWindowDimensions();
  const isLargeText = useLargeText();
  // The form has it at once.
  useEffect(() => void loadFirstPhoto(), []);
  return (
    <View style={s.place}>
      <Text accessibilityRole="header" variant="title2" style={{ textAlign: 'center' }}>{t('first.title')}</Text>
      <View style={[s.card, { backgroundColor: c.card, borderColor: c.cardOutline }]}>
        <Touch accessibilityLabel={t('first.name')} onPress={go.firstRecipe}>
          <Image source={firstPhoto} contentFit="cover" accessible={false} style={[s.photo, { height: Math.round(height * 0.26) }]} />
          <View style={s.words}>
            <Text variant="title2" numberOfLines={1}>{t('first.name')}</Text>
          </View>
        </Touch>
        <BigButton text={t('first.add')} Icon={Plus} onPress={go.firstRecipe} style={s.add} />
      </View>
      <View style={[{ gap: 8 }, !isLargeText && { flexDirection: 'row' }]}>
        <BigButton isQuiet text={t('own_short')} Icon={PencilLine} onPress={go.newRecipe} style={!isLargeText && { flex: 1 }} />
        <BigButton isQuiet text={t('import')} Icon={Import} onPress={go.importing} style={!isLargeText && { flex: 1 }} />
      </View>
    </View>
  );
}

const CORNER = 36;
const s = StyleSheet.create({
  place: { flexGrow: 1, justifyContent: 'center', gap: 20, paddingVertical: 16 },
  // Its corners go around the round ends of the button.
  card: { borderRadius: CORNER, borderCurve: 'continuous', borderWidth: 1 },
  photo: { borderTopLeftRadius: CORNER - 1, borderTopRightRadius: CORNER - 1, borderCurve: 'continuous' },
  words: { minHeight: 64, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  add: { marginHorizontal: 12, marginBottom: 12 },
});
