/** `sheet` is for everything inside a sheet, where the background is a little lighter in the dark mode. */
const light = {
  background: '#fef7ea',
  /** Buttons, fields and a pressed row. */
  fill: '#f6e8cf',
  text: '#4a3e36',
  textMuted: '#7a6452',
  /** On `text` used as a background, e.g. a selected chip. */
  onText: '#fef7ea',
  line: '#eedbb9',
  /** Empty circles and secondary icons. */
  outline: '#a08a76',
  track: '#ecd7b2',
  /** Only the main action. Its text is never white. */
  primary: '#f48c42',
  onPrimary: '#3b2618',
  /** The main button when there is nothing to do yet. */
  primaryOff: '#fbd2af',
  onPrimaryOff: '#6a5040',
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
  message: '#4a3e36',
  onMessage: '#fef7ea',
  messageAction: '#ffb27a',
  /** A quiet round button on any background. */
  overlay: '#493d3414',

  // Below: `components/native`. Above, what is left of the older screens, except for `primary`.
  /** Every screen. */
  page: '#fef7ea',
  /** A row. The same as the page, apart from a card in a sheet. */
  cell: '#fef7ea',
  cellPressed: '#f5e8d0',
  /** Between rows, 1.25:1 to the page on every surface. */
  separator: '#eaddc6',
  label: '#4a3e36',
  /** Values, headers of sections and other words of less weight. */
  labelMuted: '#7a6452',
  /** Arrows and empty circles. */
  labelFaint: '#a08a76',
  /** The steps around the one that is being cooked. */
  labelNear: '#806958',
  /** Words and symbols that do something. */
  tint: '#9a430a',
  /** The main button of the navigation bar. The system draws its symbol white, so it is darker than `primary`. */
  barMain: '#dd6f20',
  /** A quiet button inside a card. */
  control: '#f5e8d0',
  /** One of two answers in every row of a list, not chosen. */
  controlQuiet: '#f9efdc',
  /** Of a switch that is off. */
  knob: '#fffaf0',
  trackOn: '#7a6452',
  knobOn: '#fffaf0',
  /** Under what was typed in the search. */
  match: '#f3d9ab',
  good: '#2e6b34',
  destructive: '#a32a2a',
  /** What tints the glass above the content. */
  glass: '#fffdf9e6',
  /** The tabs that are not chosen, and what the chosen one stands on. */
  tabQuiet: '#765e4e',
  tabChosen: '#f0e2c8',
  /** Under white words, e.g. the button that removes after a swipe. */
  destructiveFill: '#d13a2e',
  neutralFill: '#8a7c70',
  /** Over a row that a person should look at. */
  uncertain: '#f9954d2e',
};

export type Colors = typeof light;

const dark: Colors = {
  background: '#2b1f17',
  fill: '#413126',
  text: '#f7ecd9',
  textMuted: '#c9b39d',
  onText: '#2b1f17',
  line: '#4a392d',
  outline: '#a08a76',
  track: '#4a392d',
  primary: '#f48c42',
  onPrimary: '#2a1a10',
  primaryOff: '#714526',
  onPrimaryOff: '#f0dcc3',
  accent: '#ffab6e',
  mark: '#d9713a',
  success: '#b9dba7',
  successFill: '#36452c',
  switchOn: '#6fae66',
  danger: '#ffb0a3',
  bar: '#3f3025',
  sheet: '#33261d',
  card: '#2b1f17',
  message: '#f8ecd9',
  onMessage: '#2b1f17',
  messageAction: '#9a430a',
  overlay: '#ffffff17',

  page: '#2b1f17',
  cell: '#2b1f17',
  cellPressed: '#3a2b21',
  separator: '#3e2f25',
  label: '#f7ecd9',
  labelMuted: '#c9b39d',
  labelFaint: '#a08a76',
  labelNear: '#b49c87',
  tint: '#ffab6e',
  barMain: '#dd6f20',
  control: '#413126',
  controlQuiet: '#38291f',
  knob: '#a08a76',
  trackOn: '#e8d5bb',
  knobOn: '#33261d',
  match: '#573d28',
  good: '#9fd496',
  destructive: '#ffb0a3',
  glass: '#3f3025e0',
  tabQuiet: '#b49c87',
  tabChosen: '#5c493b',
  destructiveFill: '#d13a2e',
  neutralFill: '#75695f',
  uncertain: '#f9954d2e',
};

/** The first three of a sheet and of a card are for V1. */
const lightRaised = { ...light, fill: '#f3e2c4', line: '#e6d2ae', track: '#e6cfa6' };
const darkRaised = { ...dark, fill: '#4d3c30', line: '#524033', track: '#524033' };

export const palettes = {
  light: {
    screen: light,
    sheet: lightRaised,
    card: {
      ...lightRaised,
      cell: '#f9eed9',
      cellPressed: '#f1e0c2',
      separator: '#e6d6ba',
      labelMuted: '#6f5a49',
      control: '#f1e0c2',
    },
  },
  dark: {
    screen: dark,
    sheet: {
      ...darkRaised,
      page: '#33261d',
      cell: '#33261d',
      cellPressed: '#3f3025',
      separator: '#45362b',
      control: '#4a3a2e',
    },
    card: {
      ...darkRaised,
      page: '#33261d',
      cell: '#46372c',
      cellPressed: '#554437',
      separator: '#564639',
      labelMuted: '#d2beaa',
      control: '#5a4738',
    },
  },
};

/** The tile with the symbol of an aisle: its background and the symbol. By the ids of the catalogue. */
export const aisleColors: Record<string, { light: [string, string]; dark: [string, string] }> = {
  'warzywa-i-owoce': { light: ['#d3e3c6', '#3d6135'], dark: ['#33452e', '#b4d8a5'] },
  pieczywo: { light: ['#f1dcb4', '#7c5522'], dark: ['#4a3a21', '#e8c88f'] },
  'nabial-i-jajka': { light: ['#f7e5b0', '#7a5a12'], dark: ['#543f1c', '#f6d37c'] },
  mieso: { light: ['#f1cfc9', '#8a3a32'], dark: ['#50302b', '#f0aea4'] },
  ryby: { light: ['#c9e2ed', '#235a74'], dark: ['#24414e', '#9dd0e8'] },
  mrozonki: { light: ['#d0e5f4', '#265f88'], dark: ['#25405a', '#a5d2f2'] },
  'suche-i-puszki': { light: ['#e6d4bf', '#69492e'], dark: ['#443527', '#dabf9f'] },
  sosy: { light: ['#e2e5bb', '#575d1f'], dark: ['#3e4122', '#d3d792'] },
  przyprawy: { light: ['#f2d5bd', '#874a22'], dark: ['#4c3323', '#efb68e'] },
  'do-pieczenia': { light: ['#ecd3df', '#763f5f'], dark: ['#472f3c', '#e3b4cd'] },
  przekaski: { light: ['#f6dcae', '#7e5613'], dark: ['#4c3a1c', '#edc983'] },
  napoje: { light: ['#c8e6e0', '#22625a'], dark: ['#21453f', '#97d6cb'] },
  chemia: { light: ['#d5daf2', '#414d86'], dark: ['#303859', '#b5c0f2'] },
  higiena: { light: ['#c9e8dc', '#246652'], dark: ['#22463a', '#98dac2'] },
  'dla-zwierzat': { light: ['#e7d8cb', '#6b4c39'], dark: ['#43352b', '#d9bba5'] },
  inne: { light: ['#e3dbd0', '#5d544c'], dark: ['#3f3731', '#cabfb3'] },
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
