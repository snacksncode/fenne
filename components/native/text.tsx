import { Text as NativeText, type TextProps } from 'react-native';
import type { Colors } from '@/constants/colors';
import { useColors } from '@/hooks/use-styles';

const regular = { fontWeight: '400' } as const;
const semibold = { fontWeight: '600' } as const;

/** The text styles of iOS under their own names. The font is the phone's. */
const variants = {
  title: { ...semibold, fontWeight: '700', fontSize: 28, lineHeight: 34 },
  title2: { ...semibold, fontSize: 22, lineHeight: 28 },
  /** A header of a section, a button. */
  headline: { ...semibold, fontSize: 17, lineHeight: 22 },
  /** A row. */
  body: { ...regular, fontSize: 17, lineHeight: 22 },
  subheadline: { ...regular, fontSize: 15, lineHeight: 20 },
  footnote: { ...regular, fontSize: 13, lineHeight: 18 },
} as const;

/** How each of them grows with the size of text chosen in the phone. */
const ramps = {
  title: 'title1',
  title2: 'title2',
  headline: 'headline',
  body: 'body',
  subheadline: 'subheadline',
  footnote: 'footnote',
} as const;

export type NativeTextProps = TextProps & { variant?: keyof typeof variants; color?: keyof Colors };

export function Text({ variant = 'body', color = 'label', style, ...props }: NativeTextProps) {
  const colors = useColors();
  return (
    <NativeText dynamicTypeRamp={ramps[variant]} {...props} style={[variants[variant], { color: colors[color] }, style]} />
  );
}
