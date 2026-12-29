import { Check, CloudOff, Menu, ShoppingBasket, TriangleAlert } from 'lucide-react-native';
import { useWindowDimensions } from 'react-native';
import type { Colors } from '@/constants/colors';
import { useColors } from '@/hooks/use-styles';

const icons = { check: Check, drag: Menu, list: ShoppingBasket, offline: CloudOff, warning: TriangleAlert };
export type IconName = keyof typeof icons;

type Props = {
  of: IconName;
  size: number;
  color: keyof Colors;
  strokeWidth?: number;
  /** In a circle, which does not grow with the text. */
  isFixed?: boolean;
};

/** Only a picture, as large as the text around it. */
export function SystemIcon({ of, size, color, strokeWidth = 2, isFixed }: Props) {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  const Drawn = icons[of];
  const scaled = isFixed ? size : Math.round(size * Math.min(Math.max(fontScale, 1), 1.6));
  return <Drawn size={scaled} color={colors[color]} strokeWidth={strokeWidth} />;
}
