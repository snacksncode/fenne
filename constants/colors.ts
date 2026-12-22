/** `sheet` is for everything inside a sheet, where the background is a little lighter in the dark mode. */
const light = {
  background: '#fef7ea',
  /** Buttons, fields and a pressed row. */
  fill: '#f6e8cf',
  text: '#493d34',
  textMuted: '#735c4b',
  /** On `text` used as a background, e.g. a selected chip. */
  onText: '#fef7ea',
  line: '#eedbb9',
  /** Empty circles and secondary icons. */
  outline: '#a08a76',
  track: '#ecd7b2',
  /** Only the main action. Its text is never white. */
  primary: '#f9954d',
  onPrimary: '#3b2a1e',
  /** Links and words that need attention. */
  accent: '#9a430a',
  /** Small marks, e.g. dots in the calendar. */
  mark: '#c65f1f',
  success: '#2f6233',
  successFill: '#e1ecd2',
  switchOn: '#3f7d43',
  danger: '#a32a2a',
  /** What stands in for glass. */
  bar: '#f6e8cf',
  sheet: '#fff9ef',
  /** Something set apart inside a sheet. */
  card: '#fffdf8',
  message: '#493d34',
  onMessage: '#fef7ea',
  messageAction: '#ffb27a',
  /** A quiet round button on any background. */
  overlay: '#493d3414',
};

export type Colors = typeof light;

const dark: Colors = {
  background: '#1e1713',
  fill: '#33281f',
  text: '#f8ecd9',
  textMuted: '#c9b39d',
  onText: '#1e1713',
  line: '#3d3027',
  outline: '#8f7a69',
  track: '#4a3a2e',
  primary: '#f9954d',
  onPrimary: '#3b2a1e',
  accent: '#ffab6e',
  mark: '#d9713a',
  success: '#b9dba7',
  successFill: '#2d3c28',
  switchOn: '#6fae66',
  danger: '#ffb0a3',
  bar: '#2e241d',
  sheet: '#2a211b',
  card: '#1e1713',
  message: '#f8ecd9',
  onMessage: '#2b1f17',
  messageAction: '#9a430a',
  overlay: '#ffffff17',
};

export const palettes = {
  light: { screen: light, sheet: { ...light, fill: '#f3e2c4', line: '#e6d2ae', track: '#e6cfa6' } },
  dark: { screen: dark, sheet: { ...dark, fill: '#40332a', line: '#463930', track: '#524134' } },
};

/** V1's colors. They disappear with the last V1 screen. */
export const colors = {
  cream: {
    50: '#fffbf4',
    100: '#FEF7EA',
  },
  brown: {
    500: '#987154',
    600: '#87654F',
    700: '#76533D',
    800: '#594B40',
    900: '#493D34',
  },
  orange: {
    100: '#F5D2BB',
    500: '#F9954D',
    600: '#EC8032',
  },
  red: {
    50: '#F7DDDD',
    500: '#CC3333',
    600: '#AA2A2A',
  },
  green: {
    500: '#61AA64',
    600: '#5B8B5D',
    700: '#3F7D43',
  },
  surface: {
    canvas: '#FEF7EA',
    headerOverlay: '#FEF7EA33',
    raised: '#FEF2DD',
    subtle: '#FEF4E2',
    skeleton: '#EEDBB9',
  },
  border: {
    subtle: '#EEDBB9',
    muted: '#D1C5B3',
    strong: '#493D34',
  },
} as const;
