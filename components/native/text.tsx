import { Platform, Text as NativeText, type TextProps } from 'react-native';
import type { Colors } from '@/constants/colors';
import { type } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';

/** How each of them grows with the size of text chosen in the phone. */
const ramps = {
  title: 'title1',
  amount: 'largeTitle',
  dish: 'title1',
  cardDish: 'title3',
  title2: 'title2',
  day: 'title1',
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
  dish: 1.4,
  cardDish: 1.7,
  title2: 1.7,
  day: 1.2,
  date: 2,
  headline: 2,
  body: 2,
  section: 2,
  subheadline: 2,
  footnote: 2,
} as const;

type Props = TextProps & { variant?: keyof typeof type; color?: keyof Colors };

export function Text({ variant = 'body', color = 'onSurface', style, children, ...props }: Props) {
  const colors = useColors();
  return (
    <NativeText
      dynamicTypeRamp={ramps[variant]}
      maxFontSizeMultiplier={MOST[variant]}
      {...props}
      style={[type[variant], { color: colors[color] }, style]}
    >
      {typeof children === 'string' && children.includes('–') ? withDashes(children) : children}
    </NativeText>
  );
}

/** Satoshi draws "–" almost as wide as its "—", so in "23–28" it comes from the font of the phone. */
const withDashes = (text: string) =>
  text.split(/(–)/).map((part, index) =>
    part === '–' ? (
      <NativeText key={index} style={dash}>
        –
      </NativeText>
    ) : (
      part
    )
  );

const dash = { fontFamily: Platform.select({ ios: 'System', default: 'sans-serif' }), fontWeight: '600' } as const;
