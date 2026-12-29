import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { GlassTouch } from '@/components/native/glass-touch';
import { comesGlass, goes, moving } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';

/** Small pictures, each with a cross. */
export function PhotoRow({ photos, onRemove }: { photos: string[]; onRemove: (uri: string) => void }) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  return (
    <MovingView layout={moving} style={s.row}>
      {photos.map((uri, index) => (
        <MovingView key={uri} layout={moving} entering={comesGlass} exiting={goes}>
          <Image source={{ uri }} contentFit="cover" accessible={false} style={[s.photo, { backgroundColor: c.pressed }]} />
          <GlassTouch accessibilityLabel={t('import_photo_remove', { number: index + 1 })} onPress={() => onRemove(uri)} containerStyle={s.corner} style={s.remove}>
            <X size={15} color={c.onSurface} strokeWidth={2.6} />
          </GlassTouch>
        </MovingView>
      ))}
    </MovingView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photo: { width: 76, height: 76, borderRadius: 16, borderCurve: 'continuous' },
  corner: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'flex-end', padding: 6 },
  remove: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
