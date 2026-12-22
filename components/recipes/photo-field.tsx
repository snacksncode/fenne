import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SystemIcon } from '@/components/native/system-icon';
import { Touch } from '@/components/native/touch';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { Glass } from '@/components/ui/glass';
import { CARD_RADIUS } from '@/constants/design';
import type { RecipeDTO } from '@/data/recipes';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = { recipe?: RecipeDTO; local?: string | null; onPress: () => void };

/** The photo of the recipe that is being changed. A touch changes it too. */
export function PhotoField({ recipe, local, onPress }: Props) {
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
      <View style={styles.corner}>
        <Glass style={styles.button}>
          <SystemIcon of="edit" size={21} />
        </Glass>
      </View>
    </Touch>
  );
}

const useStyles = createStyles(() => ({
  photo: { height: 200, borderRadius: CARD_RADIUS },
  corner: { position: 'absolute', right: 10, bottom: 10 },
  button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
}));
