/** Everything that decides how Fenne looks, apart from the colors (`colors.ts`) and the motion (`motion.ts`). */

const bold = { fontFamily: 'Satoshi-Bold', fontVariant: ['tabular-nums' as const] };
const medium = { fontFamily: 'Satoshi-Medium', fontVariant: ['tabular-nums' as const] };

export const type = {
  /** The name of a screen, of a dish or of a product. */
  title: { ...bold, fontSize: 30, lineHeight: 34, letterSpacing: -0.5 },
  /** The one number that a screen or a sheet is about. */
  amount: { ...bold, fontSize: 44, lineHeight: 48, letterSpacing: -1 },
  /** The name of a sheet. */
  title2: { ...bold, fontSize: 22, lineHeight: 26, letterSpacing: -0.3 },
  /** The number of a day in the Menu. */
  day: { ...bold, fontSize: 28, lineHeight: 30, letterSpacing: -0.5 },
  /** The number of a step. */
  date: { ...bold, fontSize: 20, lineHeight: 22 },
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

/** From the edge of the screen to the marks. */
export const MARGIN = 20;
/** From the edge of the screen to the texts, next to marks. */
export const axis = { list: 60, date: 72 };
export const rowHeight = { list: 52, home: 48, meal: 68, recipe: 56, empty: 56 };

/** The tile of an aisle, a letter, the number of a step, a check. */
export const MARK = 28;
/** The mark of a step in "how it works". */
export const DATE_MARK = 42;
/** A day in the left column. Its number begins where the title of the screen does. */
export const DAY_WIDTH = 34;
/** The picture of a dish in a row: its photo or what stands in for it. */
export const PHOTO = { width: 44, height: 44, borderRadius: 11 };

/** The same for a planned dish, with the time of the day in its corner. */
export const MEAL_PHOTO = { width: 52, height: 52, borderRadius: 14 };

/** Glass above the content. */
export const FLOATING_MARGIN = 20;
export const BAR_HEIGHT = 50;
export const TAB_BAR_HEIGHT = 58;
/** From a bar to the tabs, to the keyboard and between bars. */
export const BAR_GAP = 8;

export const CARD_RADIUS = 18;
/** Between groups there is no line, only this space. */
export const GROUP_SPACE = 24;
