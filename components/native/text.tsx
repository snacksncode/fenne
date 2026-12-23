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

/** Twice as large at most, and titles less, so that in the largest text everything still differs as it should. */
export const MOST = {
  title: 1.4,
  amount: 1.4,
  title2: 1.7,
  date: 2,
  headline: 2,
  body: 2,
  section: 2,
  subheadline: 2,
  footnote: 2,
} as const;

export type NativeTextProps = TextProps & { variant?: keyof typeof type; color?: keyof Colors };

export function Text({ variant = 'body', color = 'label', style, ...props }: NativeTextProps) {
  const colors = useColors();
  return (
    <NativeText
      dynamicTypeRamp={ramps[variant]}
      maxFontSizeMultiplier={MOST[variant]}
      {...props}
      style={[type[variant], { color: colors[color] }, style]}
    />
  );
}
