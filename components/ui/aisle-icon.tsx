import { Apple, Beef, BottleWine, Bubbles, CakeSlice, Coffee, Cookie, Croissant, Fish, Milk, Package, PawPrint, ShoppingBasket, Snowflake, Soup, SprayCan, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { useAisleColors } from '@/hooks/use-styles';

const icons: Record<string, LucideIcon> = {
  'warzywa-i-owoce': Apple,
  pieczywo: Croissant,
  'nabial-i-jajka': Milk,
  mieso: Beef,
  ryby: Fish,
  mrozonki: Snowflake,
  'suche-i-puszki': Package,
  sosy: BottleWine,
  przyprawy: Soup,
  'do-pieczenia': CakeSlice,
  przekaski: Cookie,
  napoje: Coffee,
  chemia: SprayCan,
  higiena: Bubbles,
  'dla-zwierzat': PawPrint,
  inne: ShoppingBasket,
};

export const AISLE = 32;
export function AisleIcon({ aisle, isLarge }: { aisle: string; isLarge?: boolean }) {
  const size = isLarge ? 48 : AISLE;
  const { tile, onTile } = useAisleColors(aisle);
  const Icon = icons[aisle] ?? icons.inne!;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: isLarge ? 14 : 10, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: tile }}
    >
      <Icon size={isLarge ? 28 : 20} color={onTile} strokeWidth={2.1} />
    </View>
  );
}
