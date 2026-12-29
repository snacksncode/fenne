import type { DishRow } from '@/components/recipes/recipe-groups';
import { CARD_SPACE, TITLED_SPACE, type } from '@/constants/design';

const SIDES = 32;
const UNDER = 14;
const PHOTOS = [118, 160, 136, 180, 126, 150];
const PATTERN = 76;
const SHORT = 72;
const LINE = 4 + type.subheadline.lineHeight;
const HEADING = type.title2.lineHeight + 12;

const widthOf = (letter: string) => (/[mwMW@%]/.test(letter) ? 0.9 : /[A-Z&?+]/.test(letter) ? 0.68 : /[iljI.,:;'!|]/.test(letter) ? 0.27 : /[frt() -]/.test(letter) ? 0.36 : 0.56);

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
  const { fontSize, lineHeight } = type.cardDish;
  const words = linesOf(item.recipe.name, width - SIDES, fontSize * scale) * lineHeight * scale;
  const room = isShort ? SHORT : item.recipe.photo_id !== null ? PHOTOS[item.recipe.id % PHOTOS.length]! : PATTERN;
  return room + words + (item.ingredients.length > 0 ? LINE * scale : 0) + UNDER;
}

const AROUND = 23;
const PHOTO_ROOM = 88;
export const PICTURE = 132;
const BESIDE = 18 + PICTURE - 12;

export function inRows(rows: DishRow[], width: number, scale: number): { placed: Placed[]; height: number } {
  let end = 0;
  const placed = rows.map((row, index): Placed => {
    if ('heading' in row) {
      const y = end + (index > 0 ? TITLED_SPACE - CARD_SPACE : 0);
      end = y + HEADING * scale;
      return { row, x: 0, y, width, height: HEADING * scale };
    }
    const { item } = row;
    const { fontSize, lineHeight } = type.cardDish;
    const words = linesOf(item.recipe.name, width - BESIDE, fontSize * scale) * lineHeight * scale + (item.ingredients.length > 0 ? LINE * scale : 0);
    const height = Math.round(Math.max(item.recipe.photo_id !== null ? PHOTO_ROOM : 0, words + 2 * AROUND));
    const y = end;
    end = y + height + CARD_SPACE;
    return { row, x: 0, y, width, height };
  });
  return { placed, height: end };
}

export function inColumns(rows: DishRow[], width: number, scale: number): { placed: Placed[]; height: number } {
  const half = (width - CARD_SPACE) / 2;
  const short = Math.max(0, ...rows.map((row) => ('item' in row && row.isShort ? heightOf(row, half, scale) : 0)));
  const ends = [0, 0];
  const placed = rows.map((row, index): Placed => {
    const isHeading = 'heading' in row;
    const own = isHeading ? width : half;
    const height = Math.round('item' in row && row.isShort ? short : heightOf(row, own, scale));
    const column = !isHeading && ends[1]! < ends[0]! ? 1 : 0;
    const above = isHeading ? Math.max(...ends) : ends[column]!;
    const y = above + (isHeading && index > 0 ? TITLED_SPACE - CARD_SPACE : 0);
    const end = y + height + (isHeading ? 0 : CARD_SPACE);
    if (isHeading) ends.fill(end);
    else ends[column] = end;
    return { row, x: column * (half + CARD_SPACE), y, width: own, height };
  });
  return { placed, height: Math.max(0, ...ends) };
}
