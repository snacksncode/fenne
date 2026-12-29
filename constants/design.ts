import { Platform } from 'react-native';

/** Everything that decides how Fenne looks, apart from the colors (`colors.ts`) and the motion (`motion.ts`). */

// Digits keep their own widths: with one width the 1 looks like a letter of another font. Only what counts down sets it.
const bold = { fontFamily: 'Satoshi-Bold' };
const medium = { fontFamily: 'Satoshi-Medium' };

export const type = {
  /** The name of a screen, of a dish or of a product. */
  title: { ...bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.5 },
  /** The one number that a screen or a sheet is about. */
  amount: { ...bold, fontSize: 44, lineHeight: 55, letterSpacing: -1 },
  /** The name of a dish on its card in the Menu. */
  dish: { ...bold, fontSize: 24, lineHeight: 29, letterSpacing: -0.4 },
  /** The same among the recipes, where two cards are side by side. */
  cardDish: { ...bold, fontSize: 18, lineHeight: 22, letterSpacing: -0.3 },
  /** The name of a sheet. */
  title2: { ...bold, fontSize: 22, lineHeight: 27, letterSpacing: -0.3 },
  /** The number of a day in the Menu. */
  day: { ...bold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 },
  /** The number of a day where many are side by side, and the name of a part of a dish over its ingredients. */
  date: { ...bold, fontSize: 20, lineHeight: 25 },
  /** A name in a row, a button. */
  headline: { ...bold, fontSize: 17, lineHeight: 22 },
  /** Ordinary reading, e.g. a step of a recipe. */
  body: { ...medium, fontSize: 17, lineHeight: 22 },
  /** The name of a group. */
  section: { ...bold, fontSize: 15, lineHeight: 20 },
  /** A value. */
  subheadline: { ...medium, fontSize: 15, lineHeight: 20 },
  /** A small line under a name. */
  footnote: { ...medium, fontSize: 13, lineHeight: 17 },
};

/**
 * The same letters in a field. A line height would move them. iOS uses the fields of closed screens again, and there what
 * a placeholder does not set stays from the previous one, also the line height.
 */
export const inField = <T extends { lineHeight: number }>({ lineHeight: _, ...font }: T) => ({
  letterSpacing: 0,
  textAlign: 'auto' as const,
  ...font,
});

/** How high iOS draws a line of Satoshi in a field, with the line gap of the font, which React Native does not count. The name of a recipe has it also where it is only read, so that nothing moves when it is changed. */
export const FIELD_LINE = 1.35;

/** From the edge of the screen to what lies on the page. */
export const MARGIN = 20;
/** From the edge of the screen to what floats. On iOS as far as the system's own tabs, so that bars above them have the same ends. */
export const FLOAT = Platform.OS === 'ios' ? 21 : 32;

/** The number of a step, a check. */
export const MARK = 28;

/** Glass above the content: a search, a round button. */
export const BAR_HEIGHT = 50;
/** From `useTabsBottom` to the top of the tabs. On iOS they are the system's own, whose top is 83 above the bottom of the screen. */
export const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 61 : 58;
/** The main button of a screen. */
export const BUTTON_HEIGHT = 56;
/** From a bar to the tabs, to the keyboard and between bars. */
export const BAR_GAP = 12;
/** The names of the times in the bar at the top, with the space over them. */
export const TIMES_HEIGHT = 50;

/** Between buttons side by side. Liquid Glass gets about 8 to 10 wider on each side under the finger, which cannot be set, and must not touch the next one. */
export const BUTTON_GAP = 12;

/** Of whatever lies on the page as a card, and of the ends of a menu. */
export const CARD_RADIUS = 24;
/** Of every sheet, at the top. */
export const SHEET_RADIUS = 36;
/** Between cards of one group. */
export const CARD_SPACE = 12;
/** Between cards that are about something else and have no heading. */
export const GROUP_SPACE = 24;
/** Before a group with a heading. */
export const TITLED_SPACE = 32;
