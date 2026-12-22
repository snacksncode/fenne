import { ShoppingBasket } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';
import { EffortFact, Fact } from '@/components/recipes/fact';
import { isSpice } from '@/components/recipes/kitchen';
import { RecipeLink } from '@/components/recipes/recipe-link';
import { RecipePhoto } from '@/components/recipes/recipe-photo';
import { Text } from '@/components/ui/text';
import type { RecipeDTO } from '@/data/recipes';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  recipe: RecipeDTO;
  /** How many ingredients are not at home. */
  missing?: number;
};

/** Every tile has the same size and its name in the same line. Without a photo, the main ingredients take its place. */
export function RecipeTile({ recipe, missing }: Props) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const isLargeText = useLargeText();
  const { fontScale } = useWindowDimensions();
  const shape = isLargeText ? styles.wide : styles.square;
  const main = recipe.ingredients.filter((ingredient) => !isSpice(ingredient)).slice(0, 4);
  return (
    <RecipeLink recipe={recipe}>
      {recipe.photo_id ? (
        <RecipePhoto recipe={recipe} style={[styles.photo, shape]} />
      ) : (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.ingredients, shape]}>
          {main.map(({ id, label, product }) => (
            <Text key={id} color="textMuted" numberOfLines={1}>
              {label ?? product.name}
            </Text>
          ))}
        </View>
      )}
      {/* Room for a name in two lines, also when it needs only one. */}
      <View style={[styles.caption, { minHeight: 70 * fontScale }]}>
        <Text variant="name" numberOfLines={2}>
          {recipe.name}
        </Text>
        <View style={styles.facts}>
          <EffortFact effort={recipe.effort} />
          {!!missing && (
            <Fact icon={ShoppingBasket} label={t('missing', { count: missing })}>
              {String(missing)}
            </Fact>
          )}
        </View>
      </View>
    </RecipeLink>
  );
}

const useStyles = createStyles((colors) => ({
  square: { aspectRatio: 1, borderRadius: 24 },
  wide: { aspectRatio: 1.6, borderRadius: 24 },
  photo: { width: '100%' },
  ingredients: { gap: 4, overflow: 'hidden', padding: 14, borderCurve: 'continuous', backgroundColor: colors.fill },
  caption: { gap: 4, paddingTop: 8, paddingHorizontal: 4 },
  facts: { flexDirection: 'row', gap: 12 },
}));
