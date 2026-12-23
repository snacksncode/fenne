import { bottleSpray, bottleToothbrushComb, pepperChilli } from '@lucide/lab';
import {
  Apple,
  Bone,
  BottleWine,
  CakeSlice,
  Cookie,
  createLucideIcon,
  Croissant,
  CupSoda,
  Egg,
  Fish,
  Ghost,
  Ham,
  Snowflake,
  Wheat,
  type LucideIcon,
} from 'lucide-react-native';
import { createElement } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';
import { Mark } from '@/components/native/mark';
import { aisleColors } from '@/constants/colors';
import { MARK } from '@/constants/design';

/** By the ids of the catalogue. */
const icons: Record<string, LucideIcon> = {
  'warzywa-i-owoce': Apple,
  pieczywo: Croissant,
  'nabial-i-jajka': Egg,
  mieso: Ham,
  ryby: Fish,
  mrozonki: Snowflake,
  'suche-i-puszki': Wheat,
  sosy: BottleWine,
  przyprawy: createLucideIcon('pepper-chilli', pepperChilli),
  'do-pieczenia': CakeSlice,
  przekaski: Cookie,
  napoje: CupSoda,
  chemia: createLucideIcon('bottle-spray', bottleSpray),
  higiena: createLucideIcon('bottle-toothbrush-comb', bottleToothbrushComb),
  'dla-zwierzat': Bone,
};

/** The colorful mark of an aisle. */
export function AisleTile({ aisle, size = MARK }: { aisle: string; size?: number }) {
  const isDark = useColorScheme() === 'dark';
  const { fontScale } = useWindowDimensions();
  const [background, color] = (aisleColors[aisle] ?? aisleColors.inne)[isDark ? 'dark' : 'light'];
  const side = Math.round(size * Math.min(Math.max(fontScale, 1), 1.15));
  return (
    <Mark size={side} background={background}>
      {createElement(icons[aisle] ?? Ghost, { size: side * 0.62, color, strokeWidth: 2.2 })}
    </Mark>
  );
}
