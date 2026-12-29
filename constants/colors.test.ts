import { families, free, mixed, onPhoto, palettes, paper, photoPill, type Colors } from '@/constants/colors';
import { dishColor, TINTS } from '@/lib/dish-color';

const WORDS = 4.5;
const SYMBOLS = 3;
/** A colorful symbol always stands next to its name, so it can be bright. A yellow one is only yellow when it is light. */
const COLORFUL = 1.5;
const SURFACES = 1.1;
/** The line around a card is what separates it, so it has to be seen from both sides. */
const LINES = 1.15;

const brightness = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
/** As in WCAG 2, from 1 to 21. */
const contrast = (one: string, other: string) => {
  const [dark, light] = [brightness(one), brightness(other)].sort((a, b) => a - b);
  return (light! + 0.05) / (dark! + 0.05);
};

type Name = keyof Colors;
/** What lies on what, and how far apart they have to be. */
const pairs: [on: Name[], under: Name[], least: number][] = [
  [['onSurface', 'onSurfaceMuted'], ['page', 'card', 'floating', 'field', 'control'], WORDS],
  [['accent', 'good', 'danger'], ['page', 'card'], WORDS],
  [['onPill'], ['pill'], WORDS],
  [['onTileDone'], ['tileDone'], WORDS],
  [['onControl'], ['control'], WORDS],
  [['onSelected'], ['selected'], WORDS],
  [['onPrimary'], ['primary'], WORDS],
  [['onToast', 'toastAction'], ['toast'], WORDS],
  [['onSurfaceFaint', 'active'], ['page', 'card'], SYMBOLS],
  [['accentIcon', 'goodIcon'], ['page', 'card'], 2.4],
  [['onTile'], ['tile'], SYMBOLS],
  [['onDone'], ['done'], SYMBOLS],
  [['cardOutline'], ['page', 'card'], LINES],
  [['control'], ['card'], SURFACES],
  [['pill'], ['card'], SURFACES],
];

const themes = [
  { theme: 'light screen', colors: palettes.light.screen, ...families.light },
  { theme: 'dark screen', colors: palettes.dark.screen, ...families.dark },
  { theme: 'dark sheet', colors: palettes.dark.sheet, ...families.dark },
];

describe.each(themes)('$theme', ({ colors, aisles, meals }) => {
  const named = pairs.flatMap(([on, under, least]) =>
    under.flatMap((below) => on.map((above) => ({ pair: `${above} on ${below}`, one: colors[above], other: colors[below], least })))
  );
  const colorful = Object.entries({ ...aisles, ...meals }).flatMap(([id, { tile, onTile, name }]) => [
    { pair: `${id}: name on page`, one: name, other: colors.page, least: WORDS },
    { pair: `${id}: name on card`, one: name, other: colors.card, least: WORDS },
    { pair: `${id}: onTile on tile`, one: onTile, other: tile, least: COLORFUL },
  ]);
  /** Words on a card without a photo. */
  const cards = Object.entries(aisles).flatMap(([id, { tile }]) => [
    { pair: `${id}: onSurface on tile`, one: colors.onSurface, other: tile, least: WORDS },
    { pair: `${id}: onSurfaceMuted on tile`, one: colors.onSurfaceMuted, other: tile, least: WORDS },
    ...TINTS.map((tint) => ({ pair: `${id}: onSurfaceMuted on a dish ${tint}`, one: colors.onSurfaceMuted, other: dishColor(tile, colors.card, tint), least: WORDS })),
  ]);
  const times = Object.entries(meals).flatMap(([id, { tile, card, outline, selected, onSelected }]) => [
    { pair: `${id}: onSurface under its name`, one: colors.onSurface, other: selected, least: WORDS },
    { pair: `${id}: onSurface on a free time`, one: colors.onSurface, other: mixed(tile, colors.page, free.card), least: WORDS },
    { pair: `${id}: outline on card`, one: outline, other: card, least: LINES },
    { pair: `${id}: outline on page`, one: outline, other: colors.page, least: LINES },
    { pair: `${id}: onSurface on card`, one: colors.onSurface, other: card, least: WORDS },
    { pair: `${id}: onSelected on selected`, one: onSelected, other: selected, least: WORDS },
  ]);

  test.each([...named, ...colorful, ...cards, ...times])('$pair', ({ one, other, least }) => {
    expect(contrast(one, other)).toBeGreaterThanOrEqual(least);
  });
});

/** The code adds transparency by writing two more digits after a color. These roles already have theirs, and what is left without it. */
const clear: Partial<Record<Name, Name | undefined>> = {
  scrim: undefined,
  unseen: undefined,
  photoOutline: undefined,
  glassEdge: undefined,
  pageClear: 'page',
  pageCover: 'page',
  pressedOver: 'onSurface',
  menuCover: 'menu',
};
test('every color is #rrggbb, only a few also have their transparency', () => {
  const values = (from: object): string[] => Object.entries(from).filter(([role]) => !(role in clear)).flatMap(([, value]) => (typeof value === 'string' ? value : values(value)));
  const wrong = values({ palettes, families, paper, onPhoto, photoPill }).filter((color) => !/^#[0-9a-f]{6}$/.test(color));
  expect(wrong).toEqual([]);
});
test.each(themes)('$theme: a color with transparency is the one it is made of', ({ colors }) => {
  const made = Object.entries(clear).flatMap(([role, of]) => (of ? [[colors[role as Name].slice(0, 7), colors[of]]] : []));
  expect(made.map(([one]) => one)).toEqual(made.map(([, other]) => other));
});
