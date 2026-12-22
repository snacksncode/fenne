import { Text as NativeText, type TextProps } from 'react-native';
import type { Colors } from '@/constants/colors';
import { useColors } from '@/hooks/use-styles';

const black = { fontFamily: 'Satoshi-Black', includeFontPadding: false };
const bold = { fontFamily: 'Satoshi-Bold', includeFontPadding: false };
const medium = { fontFamily: 'Satoshi-Medium', includeFontPadding: false };

const variants = {
  /** The name of a screen. */
  display: { ...black, fontSize: 38, lineHeight: 40, letterSpacing: -1.2 },
  /** The name of a sheet and of a screen that has been scrolled. */
  title: { ...black, fontSize: 26, lineHeight: 29, letterSpacing: -0.6 },
  /** A part of a screen, e.g. "Przygotowanie". */
  section: { ...black, fontSize: 24, lineHeight: 29, letterSpacing: -0.5 },
  /** A part of a sheet and the main button. */
  heading: { ...black, fontSize: 19, lineHeight: 24, letterSpacing: -0.2 },
  /** What a row is about. */
  name: { ...bold, fontSize: 19, lineHeight: 23, letterSpacing: -0.15 },
  body: { ...medium, fontSize: 17, lineHeight: 22 },
  strong: { ...bold, fontSize: 17, lineHeight: 22 },
  /** Under a name. */
  detail: { ...medium, fontSize: 15, lineHeight: 20 },
  /** Above a group. */
  label: { ...bold, fontSize: 15, lineHeight: 20 },
  small: { ...medium, fontSize: 14, lineHeight: 18 },
};

const LARGE: (keyof typeof variants)[] = ['display', 'title', 'section'];

type Props = TextProps & { variant?: keyof typeof variants; color?: keyof Colors };

export function Text({ variant = 'body', color = 'text', style, ...props }: Props) {
  const colors = useColors();
  return (
    <NativeText
      // Large titles are readable already, so they grow less than the rest, as in the system.
      maxFontSizeMultiplier={LARGE.includes(variant) ? 1.5 : undefined}
      {...props}
      style={[variants[variant], { color: colors[color] }, style]}
    />
  );
}
