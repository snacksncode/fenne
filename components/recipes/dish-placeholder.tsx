import { CookingPot } from 'lucide-react-native';
import { View } from 'react-native';
import { createStyles, useColors } from '@/hooks/use-styles';

type Props = {
  /** Of the photo that is not there. */
  shape: { width: number; height: number; borderRadius: number };
  /** Something covers its lower left corner, so the pot moves a little away from it. */
  hasBadge?: boolean;
};

/** The place for the photo of a dish. The same for every dish, and too quiet to look like a button. */
export function DishPlaceholder({ shape, hasBadge }: Props) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={[styles.tile, shape]}>
      <View style={hasBadge && styles.aside}>
        <CookingPot size={shape.width * 0.5} color={colors.dishSymbol} strokeWidth={1.8} />
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  tile: { alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous', backgroundColor: colors.dishTile },
  aside: { transform: [{ translateX: 3 }, { translateY: -2 }] },
}));
