import { createElement } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';
import { Mark } from '@/components/native/mark';
import { aisleIcon } from '@/components/ui/aisle';
import { aisleColors } from '@/constants/colors';
import { MARK } from '@/constants/design';

/** The colorful mark of an aisle. */
export function AisleTile({ aisle, size = MARK }: { aisle: string; size?: number }) {
  const isDark = useColorScheme() === 'dark';
  const { fontScale } = useWindowDimensions();
  const [background, color] = (aisleColors[aisle] ?? aisleColors.inne)[isDark ? 'dark' : 'light'];
  const side = Math.round(size * Math.min(Math.max(fontScale, 1), 1.15));
  return (
    <Mark size={side} background={background}>
      {createElement(aisleIcon(aisle), { size: side * 0.62, color, strokeWidth: 2.2 })}
    </Mark>
  );
}
