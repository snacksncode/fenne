import type { DishRow } from '@/components/recipes/recipe-groups';
import { CARD_SPACE, TITLED_SPACE, type } from '@/constants/design';

/** Around the words of a card, as in `DishPaper`. */
const SIDES = 32;
const UNDER = 14;
/** What is seen of a picture over the words. The photos have different heights, so that the two columns do not make rows. */
const PHOTOS = [118, 160, 136, 180, 126, 150];
const PATTERN = 76;
const SHORT = 72;
/** Under a name: what it was found by. */
const LINE = 4 + type.subheadline.lineHeight;
/** Only a name, with a plus. */
const NAME_ROOM = 22;
const HEADING = type.title2.lineHeight + 12;

/** How wide a letter of Satoshi Bold is, in parts of its size. */
const widthOf = (letter: string) => (/[mwMW@%]/.test(letter) ? 0.9 : /[A-Z&?+]/.test(letter) ? 0.68 : /[iljI.,:;'!|]/.test(letter) ? 0.27 : /[frt() -]/.test(letter) ? 0.36 : 0.56);

/** In how many lines a name fits. Almost always right; a card has so much room over the words that one more line does no harm. */
export function linesOf(name: string, width: number, size: number) {
  let lines = 1;
  let used = 0;
  for (const word of name.trim().split(/\s+/)) {
    const length = Array.from(word).reduce((sum, letter) => sum + widthOf(letter) * size, 0);
    if (used > 0 && used + 0.3 * size + length > width) {
      lines++;
      used = 0;
    }
    used += (used > 0 ? 0.3 * size : 0) + length;
    lines += Math.ceil(used / width) - 1;
    used = used > width ? used % width : used;
  }
  return lines;
}

export type Placed = { row: DishRow; x: number; y: number; width: number; height: number };

function heightOf(row: DishRow, width: number, scale: number) {
  if ('heading' in row) return HEADING * scale;
  const { item, isShort } = row;
  const isRecipe = 'recipe' in item;
  const name = isRecipe ? item.recipe.name : item.name;
  const { fontSize, lineHeight } = type.cardDish;
  const words = linesOf(name, width - SIDES - (isRecipe ? 0 : 60), fontSize * scale) * lineHeight * scale;
  if (!isRecipe) return Math.max(words, 32) + 2 * NAME_ROOM;
  const room = isShort ? SHORT : item.recipe.photo_id !== null ? PHOTOS[item.recipe.id % PHOTOS.length]! : PATTERN;
  return room + words + (item.ingredients.length > 0 ? LINE * scale : 0) + UNDER;
}

/** Over and under the words of a card in one column. With so much its edges cut the signs of the pattern through the middle, and never leave only a line of one. */
const AROUND = 23;
/** In one line of words a photo would be a thin strip. */
const PHOTO_ROOM = 88;
export const PICTURE = 132;
const BESIDE = 18 + PICTURE - 12;

/** One card under another, each as high as its name needs. */
export function inRows(rows: DishRow[], width: number, scale: number): { placed: Placed[]; height: number } {
  let end = 0;
  const placed = rows.map((row, index): Placed => {
    if ('heading' in row) {
      const y = end + (index > 0 ? TITLED_SPACE - CARD_SPACE : 0);
      end = y + HEADING * scale;
      return { row, x: 0, y, width, height: HEADING * scale };
    }
    const { item } = row;
    const isRecipe = 'recipe' in item;
    const { fontSize, lineHeight } = type.cardDish;
    const words = linesOf(isRecipe ? item.recipe.name : item.name, width - BESIDE, fontSize * scale) * lineHeight * scale + (isRecipe && item.ingredients.length > 0 ? LINE * scale : 0);
    const height = Math.round(Math.max(isRecipe && item.recipe.photo_id !== null ? PHOTO_ROOM : 0, words + 2 * AROUND));
    const y = end;
    end = y + height + CARD_SPACE;
    return { row, x: 0, y, width, height };
  });
  return { placed, height: end };
}

/** Two columns: each card goes under the one that ends higher, and what is wide goes under both. `scale` is of the text. */
export function inColumns(rows: DishRow[], width: number, scale: number): { placed: Placed[]; height: number } {
  const half = (width - CARD_SPACE) / 2;
  const short = Math.max(0, ...rows.map((row) => ('item' in row && row.isShort ? heightOf(row, half, scale) : 0)));
  const ends = [0, 0];
  const placed = rows.map((row, index): Placed => {
    const own = row.isWide ? width : half;
    const height = Math.round('item' in row && row.isShort ? short : heightOf(row, own, scale));
    const column = !row.isWide && ends[1]! < ends[0]! ? 1 : 0;
    const above = row.isWide ? Math.max(...ends) : ends[column]!;
    // The space under the group before is already there.
    const y = above + ('heading' in row && index > 0 ? TITLED_SPACE - CARD_SPACE : 0);
    const end = y + height + ('heading' in row ? 0 : CARD_SPACE);
    if (row.isWide) ends.fill(end);
    else ends[column] = end;
    return { row, x: column * (half + CARD_SPACE), y, width: own, height };
  });
  return { placed, height: Math.max(0, ...ends) };
}
