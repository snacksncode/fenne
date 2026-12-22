import { Text as NativeText, type TextProps } from 'react-native';
import type { Colors } from '@/constants/colors';
import { type } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';

/** How each of them grows with the size of text chosen in the phone. */
const ramps = {
  title: 'title1',
  amount: 'largeTitle',
  title2: 'title2',
  date: 'title3',
  headline: 'headline',
  body: 'body',
  section: 'subheadline',
  subheadline: 'subheadline',
  footnote: 'footnote',
} as const;

export type NativeTextProps = TextProps & { variant?: keyof typeof type; color?: keyof Colors };

export function Text({ variant = 'body', color = 'label', style, ...props }: NativeTextProps) {
  const colors = useColors();
  return (
    <NativeText dynamicTypeRamp={ramps[variant]} {...props} style={[type[variant], { color: colors[color] }, style]} />
  );
}
