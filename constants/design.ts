import { Platform } from 'react-native';

const bold = { fontFamily: 'Satoshi-Bold' };
const medium = { fontFamily: 'Satoshi-Medium' };

export const type = {
  title: { ...bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.5 },
  amount: { ...bold, fontSize: 44, lineHeight: 55, letterSpacing: -1 },
  dish: { ...bold, fontSize: 24, lineHeight: 29, letterSpacing: -0.4 },
  cardDish: { ...bold, fontSize: 18, lineHeight: 22, letterSpacing: -0.3 },
  title2: { ...bold, fontSize: 22, lineHeight: 27, letterSpacing: -0.3 },
  day: { ...bold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 },
  date: { ...bold, fontSize: 20, lineHeight: 25 },
  headline: { ...bold, fontSize: 17, lineHeight: 22 },
  body: { ...medium, fontSize: 17, lineHeight: 22 },
  section: { ...bold, fontSize: 15, lineHeight: 20 },
  subheadline: { ...medium, fontSize: 15, lineHeight: 20 },
  footnote: { ...medium, fontSize: 13, lineHeight: 17 },
};

export const inField = <T extends { lineHeight: number }>({ lineHeight: _, ...font }: T) => ({
  letterSpacing: 0,
  textAlign: 'auto' as const,
  ...font,
});

export const FIELD_LINE = 1.35;

const WIDTHS: Record<string, number> = { 0: 0.705, 1: 0.398, 2: 0.589, 3: 0.569, 4: 0.646, 5: 0.6, 6: 0.62, 7: 0.538, 8: 0.641, 9: 0.62, '.': 0.291 };
const PAIRS: Record<string, number> = { '7.': -0.104, '.1': -0.099, 67: -0.053, 77: 0.05, 41: -0.048, 61: -0.047, 47: -0.039 };
export const numberWidth = (text: string) => {
  'worklet';
  let width = 0;
  for (let i = 0; i < text.length; i++) width += (WIDTHS[text[i]!] ?? 0) + (PAIRS[text.slice(i, i + 2)] ?? 0);
  return width;
};

export const MARGIN = 20;
export const FLOAT = Platform.OS === 'ios' ? 21 : 32;

export const MARK = 28;

export const BAR_HEIGHT = 50;
export const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 61 : 58;
export const BUTTON_HEIGHT = 56;
export const BAR_GAP = 12;
export const TIMES_HEIGHT = 50;

export const BUTTON_GAP = 12;

export const CARD_RADIUS = 24;
export const LOW_RADIUS = 16;
export const SHEET_RADIUS = 36;
export const CARD_SPACE = 12;
export const GROUP_SPACE = 24;
export const TITLED_SPACE = 32;
