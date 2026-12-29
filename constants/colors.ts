import type { MealCategory } from '@/data/recipes';

/**
 * Two palettes, each made for its own mode, with the same layers: page, card, field, floating, each a little lighter. In
 * light the steps are about half as big, because there the line around a card does more. What is filled with a color is bright in both, with dark signs on it. Only words are deep in light. A name says what the color is for, and `onX` is for words and symbols on `x`.
 * `constants/colors.test.ts` checks that every pair can be read. How to choose is in `../docs/v2/system-kolorow/index.html`.
 */
const light = {
  /** What is behind everything. */
  page: '#fef7ea',
  /** The page with nothing of it left, for the end of a gradient. */
  pageClear: '#fef7ea00',
  /** The tint of the bar at the top. Glass is lighter than its tint, and over the empty page the bar has to look like the page. */
  bar: '#fef7ea',
  /** The page over what is on it, under a menu that opens inside a sheet. */
  pageCover: '#fef7ead9',
  /** Every group of rows and every tile of content. It lies on the page, never on another card. */
  card: '#fffcf7',
  /** A row under the finger. */
  pressed: '#f9ebd6',
  /** Over a day under the finger. It lies on the number, so the number has to show through. */
  pressedOver: '#3c291d1f',
  /** A place to write. */
  field: '#fffefb',
  /** A quiet button, a stepper, a chip. */
  control: '#f8e8cf',
  onControl: '#3c291d',
  /** Bars, round buttons and menus above the content, and what is chosen on them: only a bit darker than the bar in light. */
  floating: '#fefdfb',
  floatingSelected: '#fde6cc',
  /** The rows of a menu. A bit whiter than the page, but not white, because white glows on a dimmed screen. */
  menu: '#fdfbf9',
  /** On the glass of such a row. Only in light, where glass over a dark photo looks dirty, whatever its own color covers. */
  menuCover: '#fdfbf9cc',
  /** The edge of plain glass. Only in light: in dark the glass has a bright one by itself, which cannot be seen on cream. */
  glassEdge: '#ebdac0',
  /** A quiet answer on glass. In dark it is lighter than `control`, which would be darker than the glass. */
  answer: '#f8e8cf',
  /** Between rows, and around what is not filled. */
  divider: '#f1e4d0',
  outline: '#dcc3a2',
  /** The thin line around everything that lies on the page: a card, a tile, a field. A dish has the `outline` of its time. */
  cardOutline: '#ebdac0',
  /** Around a photo of a dish. Only in dark, where its shaded end would be lost in the page. */
  photoOutline: '#e6d0b300',
  /** Around what is filled with a color: the same hue, darker. A neutral line never goes around a color. */
  primaryOutline: '#ee9048',
  pillOutline: '#f3b67c',
  tileDoneOutline: '#86cb8d',
  /** Words. The faint one is only for symbols. */
  onSurface: '#3c291d',
  onSurfaceMuted: '#795e4c',
  onSurfaceFaint: '#9b806b',
  /** The one main button of a screen, and its words, never white. Lighter than in the dark mode, because on a light page the same orange looks darker. `onPrimaryOff` is for its words when there is nothing to do yet: then it is plain glass. */
  primary: '#ffaa69',
  onPrimary: '#2a1a10',
  onPrimaryOff: '#8f735b',
  /** Orange words and symbols on a surface: they do something. */
  accent: '#b54a00',
  /** The same orange for a symbol next to other words. It may be brighter, because it is thicker than a letter. */
  accentIcon: '#f67a0b',
  /** Of the open tab on iOS, on the grey bubble of the system. The glass makes a color darker, and orange on light grey looks browner than it is, so it is brighter and more yellow, to look the same as in the dark mode. */
  openTab: '#ff8500',
  /** An orange mark: a caret, the place where something will land. */
  active: '#d96205',
  /** An amount or a time that can be changed, and whatever else is softly orange. */
  pill: '#ffd3a9',
  pillPressed: '#fcc28d',
  onPill: '#943900',
  /** The one chosen day, unit or hour, and the current step. */
  selected: '#3c291d',
  onSelected: '#fefaf1',
  /** A few chosen days or places in a row. The words on it are `onSurface`. */
  marked: '#fdf2e1',
  /** Of a switch that is off, and the knob in both. */
  switchOff: '#c0ab95',
  switchOffOutline: '#a38c76',
  knob: '#fffdf8',
  /** Behind a quiet symbol. */
  tile: '#f8e8cf',
  onTile: '#916d53',
  /** We have it, it is done: words, a symbol, and the tick on its green circle: white in light, dark on a bright one in dark. */
  good: '#147a2e',
  goodIcon: '#38b44d',
  /** A symbol that always means the same: a reminder or a term, a package, the freezer, the look and the language of the app. */
  reminderIcon: '#e6a509',
  packIcon: '#c38b53',
  frozenIcon: '#449df0',
  lookIcon: '#9287f2',
  done: '#36a04c',
  onDone: '#ffffff',
  tileDone: '#c1ebc3',
  onTileDone: '#0f7126',
  /** Errors and removing. The two fills are behind a row that is swiped. */
  danger: '#c9282f',
  dangerAction: '#d02c2e',
  neutralAction: '#806e61',
  onAction: '#ffffff',
  /** A dish without a photo. */
  photoEmpty: '#f9e4c8',
  onPhotoEmpty: '#967457',
  /** What the app says, at the top of the screen. */
  toast: '#3c291d',
  onToast: '#fefaf1',
  toastAction: '#ffb27a',
  /** Over the screen under a menu, with its transparency. As light as the one of iOS, so that the menu does not glow. */
  scrim: '#2b1a0e38',
  /** Words nobody should see. Android takes a fully transparent colour for none and writes in black. */
  unseen: '#00000001',
};

export type Colors = typeof light;

const dark: Colors = {
  page: '#1b140d',
  pageClear: '#1b140d00',
  bar: '#0e0702',
  pageCover: '#1b140dd9',
  card: '#2a2018',
  pressed: '#3a2e24',
  pressedOver: '#f7ecd91f',
  field: '#372b21',
  control: '#43372c',
  onControl: '#f7ecd9',
  floating: '#54463b',
  floatingSelected: '#6c5b4d',
  menu: '#54463b',
  menuCover: '#54463b00',
  glassEdge: '#47392d00',
  answer: '#6c5b4d',
  divider: '#372b21',
  outline: '#55473b',
  cardOutline: '#47392d',
  photoOutline: '#47392d',
  primaryOutline: '#f7ab75',
  pillOutline: '#7d4a25',
  tileDoneOutline: '#46634a',
  onSurface: '#f7ecd9',
  onSurfaceMuted: '#d2beaa',
  onSurfaceFaint: '#b8a28e',
  primary: '#f09350',
  onPrimary: '#2a1a10',
  onPrimaryOff: '#a08b78',
  accent: '#ffb27a',
  accentIcon: '#ffb27a',
  openTab: '#ffb27a',
  active: '#f48c42',
  pill: '#552f14',
  pillPressed: '#63391b',
  onPill: '#ffd0a3',
  selected: '#f7ecd9',
  onSelected: '#2b1f17',
  marked: '#3a2f26',
  switchOff: '#5f5044',
  switchOffOutline: '#5f5044',
  knob: '#f7ecd9',
  tile: '#372b21',
  onTile: '#c9b39d',
  good: '#90d995',
  goodIcon: '#90d995',
  reminderIcon: '#e1cf78',
  packIcon: '#e2c9ac',
  frozenIcon: '#aad2ff',
  lookIcon: '#c9c7fe',
  done: '#90d995',
  onDone: '#10301a',
  tileDone: '#2a3a2b',
  onTileDone: '#90d995',
  danger: '#fd8e87',
  dangerAction: '#d13a2e',
  neutralAction: '#75695f',
  onAction: '#ffffff',
  photoEmpty: '#372b21',
  onPhotoEmpty: '#ab9581',
  toast: '#f8ecd9',
  onToast: '#2b1f17',
  toastAction: '#9a430a',
  scrim: '#120b07a6',
  unseen: '#00000001',
};

/** In the dark mode a sheet lies above the page, so everything in it is one step lighter. */
const darkSheet: Colors = {
  ...dark,
  page: '#261c14',
  pageClear: '#261c1400',
  bar: '#1e130c',
  pageCover: '#261c14d9',
  card: '#362a20',
  field: '#43362b',
  control: '#4d4034',
  pressed: '#46392d',
  divider: '#43362b',
  outline: '#625347',
  cardOutline: '#504135',
  tile: '#43362b',
  pill: '#613618',
  pillPressed: '#6f4120',
  onPill: '#ffd6ae',
  marked: '#44382d',
  switchOff: '#6b5b4e',
  switchOffOutline: '#6b5b4e',
  photoEmpty: '#43362b',
};

export const palettes = { light: { screen: light, sheet: light }, dark: { screen: dark, sheet: darkSheet } };

/** `onTile` is for the symbol on the tile and `name` for words on a card or on the page. */
type AisleColors = { tile: string; onTile: string; name: string };
/**
 * `card` with `outline` is for a whole card, with `onSurface` on it, and `pattern` is how much of `onTile` its pattern has: more
 * on a light card, where the same color is seen less. `selected` with `selectedOutline` is for the time itself, chosen or only
 * named, the same on every screen.
 */
type MealColors = AisleColors & { card: string; pattern: number; selected: string; onSelected: string; selectedOutline: string; outline: string };

/** Aisles by the ids of the catalogue, and the times of the day. All are equally strong, only the hue changes. In light a dark yellow looks like mud, so the symbols (`onTile`) are as bright and strong as they can be, yellow is moved towards gold, and only words (`name`) are deep. */
export const families: Record<'light' | 'dark', { aisles: Record<string, AisleColors>; meals: Record<MealCategory, MealColors> }> = {
  light: {
    aisles: {
      'warzywa-i-owoce': { tile: '#dff0d9', onTile: '#58b52e', name: '#3b7523' },
      pieczywo: { tile: '#fee2c8', onTile: '#f19024', name: '#9c5301' },
      'nabial-i-jajka': { tile: '#fdf0ae', onTile: '#e6a509', name: '#935a03' },
      mieso: { tile: '#ffe1e0', onTile: '#f35863', name: '#ab4348' },
      ryby: { tile: '#d8eef4', onTile: '#04aac5', name: '#007385' },
      mrozonki: { tile: '#dcebfd', onTile: '#449df0', name: '#326aa5' },
      'suche-i-puszki': { tile: '#f1dec9', onTile: '#c38b53', name: '#7f613c' },
      sosy: { tile: '#eff8db', onTile: '#94bc12', name: '#4b7013' },
      przyprawy: { tile: '#ffe3d8', onTile: '#f86927', name: '#ad491b' },
      'do-pieczenia': { tile: '#fde1ed', onTile: '#eb64a7', name: '#a14876' },
      przekaski: { tile: '#ffe8c1', onTile: '#f0a213', name: '#965802' },
      napoje: { tile: '#d8efec', onTile: '#00b3a6', name: '#00756c' },
      chemia: { tile: '#e7e7fd', onTile: '#9287f2', name: '#645ea5' },
      higiena: { tile: '#daefe5', onTile: '#1eb67f', name: '#1c7655' },
      'dla-zwierzat': { tile: '#f2e4f6', onTile: '#c17bd7', name: '#835691' },
      inne: { tile: '#eae3dc', onTile: '#a08f7b', name: '#716558' },
    },
    meals: {
      breakfast: { tile: '#ffeebb', onTile: '#e6a509', name: '#935a03', card: '#fef0d0', pattern: 0.2, selected: '#ffedbf', onSelected: '#2e2605', selectedOutline: '#ecd18c', outline: '#ecd9b0' },
      lunch: { tile: '#ffe2dc', onTile: '#fa6349', name: '#af4532', card: '#fff4f1', pattern: 0.2, selected: '#ffdfd8', onSelected: '#3b1c17', selectedOutline: '#f3b9ac', outline: '#f5ccc3' },
      dinner: { tile: '#e6e8ff', onTile: '#8785f7', name: '#605faf', card: '#f5f6ff', pattern: 0.2, selected: '#e3e5ff', onSelected: '#23233e', selectedOutline: '#bfc1f1', outline: '#d2d5f4' },
      snack: { tile: '#ddf0db', onTile: '#46b744', name: '#2f772d', card: '#f0faef', pattern: 0.2, selected: '#d8efd5', onSelected: '#172d16', selectedOutline: '#a9d3a6', outline: '#c6dfc4' },
      baking: { tile: '#fce1ea', onTile: '#ed6ba2', name: '#9d4a6c', card: '#fff3f6', pattern: 0.2, selected: '#fddfe8', onSelected: '#391b27', selectedOutline: '#ebb4c8', outline: '#f0cdd8' },
    },
  },
  dark: {
    aisles: {
      'warzywa-i-owoce': { tile: '#2d362b', onTile: '#afdda0', name: '#afdda0' },
      pieczywo: { tile: '#3a3128', onTile: '#f5c392', name: '#f5c392' },
      'nabial-i-jajka': { tile: '#393224', onTile: '#e1cf78', name: '#e1cf78' },
      mieso: { tile: '#3e2e2e', onTile: '#ffb9b8', name: '#ffb9b8' },
      ryby: { tile: '#2a3538', onTile: '#99dae9', name: '#99dae9' },
      mrozonki: { tile: '#2c343c', onTile: '#aad2ff', name: '#aad2ff' },
      'suche-i-puszki': { tile: '#36322d', onTile: '#e2c9ac', name: '#e2c9ac' },
      sosy: { tile: '#31342a', onTile: '#c5d79c', name: '#c5d79c' },
      przyprawy: { tile: '#3e2f29', onTile: '#ffbca2', name: '#ffbca2' },
      'do-pieczenia': { tile: '#3c2e34', onTile: '#feb4d6', name: '#feb4d6' },
      przekaski: { tile: '#393224', onTile: '#f1c778', name: '#f1c778' },
      napoje: { tile: '#2a3634', onTile: '#9addd4', name: '#9addd4' },
      chemia: { tile: '#32323c', onTile: '#c9c7fe', name: '#c9c7fe' },
      higiena: { tile: '#2b3631', onTile: '#a3ddc1', name: '#a3ddc1' },
      'dla-zwierzat': { tile: '#373039', onTile: '#e3bfee', name: '#e3bfee' },
      inne: { tile: '#343230', onTile: '#d6ccc1', name: '#d6ccc1' },
    },
    meals: {
      breakfast: { tile: '#3a3124', onTile: '#e6cd73', name: '#e6cd73', card: '#2b2316', pattern: 0.13, selected: '#5a4319', onSelected: '#fff8ec', selectedOutline: '#7d6227', outline: '#473b27' },
      lunch: { tile: '#3e2e2b', onTile: '#ffbaac', name: '#ffbaac', card: '#2f201d', pattern: 0.13, selected: '#643b33', onSelected: '#fff8ec', selectedOutline: '#87574d', outline: '#4d3732' },
      dinner: { tile: '#31323d', onTile: '#c5c8ff', name: '#c5c8ff', card: '#23232e', pattern: 0.13, selected: '#434463', onSelected: '#fff8ec', selectedOutline: '#61638a', outline: '#3a3b4c' },
      snack: { tile: '#2c362c', onTile: '#a9dea5', name: '#a9dea5', card: '#1f271e', pattern: 0.13, selected: '#364f34', onSelected: '#fff8ec', selectedOutline: '#54724f', outline: '#344133' },
      baking: { tile: '#3b2f33', onTile: '#fcb7cf', name: '#fcb7cf', card: '#2c2125', pattern: 0.13, selected: '#5d3c48', onSelected: '#fff8ec', selectedOutline: '#815867', outline: '#49373d' },
    },
  },
};

/** In the place of a dish that is not there yet: how much of the color of its time the card, its pattern and its line have. Much less than a dish, which is what counts. */
export const free = { card: 0.28, pattern: 0.17, line: 0.36 };
/** So much of one color on another. */
export const mixed = (one: string, other: string, share: number) =>
  `#${[1, 3, 5].map((at) => Math.round(parseInt(one.slice(at, at + 2), 16) * share + parseInt(other.slice(at, at + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;

/** How much of its color a sign in the pattern of a dish has. */
export const signPattern = 0.42;
/** Under the name of a dish without a photo, as `photoShade` under one with it: slowly, over most of the pattern, and never quite to the plain color. `toward` the words. */
export const PATTERN_SHADE = 84;
export const patternShade = (tile: string, toward: 'bottom' | 'left' = 'bottom') => `linear-gradient(to ${toward}, ${tile}00 0px, ${tile}1f 20px, ${tile}59 40px, ${tile}99 60px, ${tile}c7 ${PATTERN_SHADE}px, ${tile}e0 100%)`;

/** The same in both modes, because a photo or paper is under it. */
export const onPhoto = '#fff8ec';
export const onPhotoQuiet = '#fff8ecd9';
/** The color of the time of the day on `photoPill`. */
export const mealOnPhoto = { breakfast: '#e6cd73', lunch: '#ffbaac', dinner: '#c5c8ff', snack: '#a9dea5', baking: '#fcb7cf' };
export const photoPill = '#21170f';
export const paper = { page: '#fdf5e6', outline: '#dcc6a6', onPaper: '#4a3e36', onPaperMuted: '#6f5a49', accent: '#a84300' };
/** Under the clock. */
export const photoTopShade = 'linear-gradient(to bottom, #120b07a6 0%, #120b0773 50%, #120b0700 100%)';
/** Under the name of a dish. It begins this far above the name and is full where the first line does, however many lines there are. */
export const PHOTO_SHADE = 64;
export const photoShade = `linear-gradient(to bottom, #1e140d00 0px, #1e140d59 ${PHOTO_SHADE / 2}px, #1e140da6 ${PHOTO_SHADE}px, #1e140dd1 100%)`;
/**
 * How much of its color glass has, in hex. The rest is what is behind it. These are all of them, the same in both modes, and
 * no screen has its own. `bar` is the one at the top. `plain` is every bar, field and quiet button. `colored` is what has a color of its own: a time, a
 * timer, a dark pill on a photo, a row of a menu. `main` is the orange buttons, whose symbol always has to be readable.
 */
export const covers = { bar: 'b0', plain: 'd9', colored: 'e6', main: 'fa' };
