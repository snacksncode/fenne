import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { PhotoGlass } from '@/components/recipes/photo-button';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { CARD_RADIUS } from '@/constants/design';
import type { RecipeDTO } from '@/data/recipes';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = { recipe?: RecipeDTO; local?: string | null; isSending?: boolean; onPress: () => void };

/** The photo of the recipe that is being changed. A touch changes it too. `isSending` says what a long save waits for. */
export function PhotoField({ recipe, local, isSending, onPress }: Props) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  return (
    <Touch
      accessibilityLabel={t('photo')}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
    >
      <RecipePhoto
        recipe={{ id: recipe?.id ?? 0, photo_id: recipe?.photo_id ?? null }}
        size="full"
        local={local}
        style={styles.photo}
      />
      {isSending ? (
        <View accessibilityLiveRegion="polite" style={[styles.corner, styles.sending]}>
          <ActivityIndicator />
          <Text variant="subheadline">{t('photo_sending')}</Text>
        </View>
      ) : (
        <View style={styles.corner}>
          <PhotoGlass symbol="edit" size={40} />
        </View>
      )}
    </Touch>
  );
}

const useStyles = createStyles((colors) => ({
  photo: { height: 156, borderRadius: CARD_RADIUS },
  corner: { position: 'absolute', right: 10, bottom: 10 },
  sending: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: colors.bar,
  },
}));
