import { useRouter } from 'expo-router';
import { House, ShoppingBasket } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useAmounts } from '@/components/products/amounts';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import type { IngredientDTO } from '@/data/recipes';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  ingredient: IngredientDTO;
  /** Where it is now. Shown with the same pictures as in the tabs. */
  place: 'home' | 'list' | null;
};

/** What and how much. Touching it opens the product. */
export function IngredientRow({ ingredient, place }: Props) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const router = useRouter();
  const { format } = useAmounts();
  const { label, product, quantity, unit } = ingredient;
  return (
    <ListRow
      name={label ?? product.name}
      amount={format(quantity, unit)}
      trailing={
        <View
          accessible={!!place}
          accessibilityLabel={place ? t(place === 'home' ? 'at_home' : 'on_list') : undefined}
          style={styles.place}
        >
          {place && <Icon of={place === 'home' ? House : ShoppingBasket} size={20} color="textMuted" />}
        </View>
      }
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
    />
  );
}

const useStyles = createStyles(() => ({ place: { width: 20 } }));
