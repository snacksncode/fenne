import { nameKey } from '@/utils/name-key';

/** The ways a measure is written, e.g. "łyżki", and its id. */
export type WrittenMeasures = [written: string, id: string][];

type Read = {
  /** What is left to look for. */
  name: string;
  quantity: number | null;
  unit: string | null;
  /** "2 łyżki masła" says the name in another form than the product has. */
  isAmountFirst: boolean;
};

const NUMBER = String.raw`(\d+/\d+|\d+(?:[.,]\d+)?)`;
const FIRST = new RegExp(String.raw`^${NUMBER}\s*(.+)$`);
const LAST = new RegExp(String.raw`^(.+?)\s+${NUMBER}\s*(\S*)$`);

function toNumber(text: string) {
  const [top, bottom] = text.replace(',', '.').split('/').map(Number);
  return bottom ? top / bottom : top;
}

/** Splits "masło 200 g" or "2 łyżki masła". Without a measure, `unit` stays empty. */
export function readIngredient(text: string, measures: WrittenMeasures): Read {
  const written = text.trim();
  const plain = { name: written, quantity: null, unit: null, isAmountFirst: false };
  const measure = (word: string, fits: (measured: string, key: string) => boolean) => {
    const key = nameKey(word).replace(/\.$/, '');
    return measures.find(([name]) => fits(nameKey(name).replace(/\.$/, ''), key))?.[1] ?? null;
  };

  const last = written.match(LAST);
  if (last) {
    const [, name, number, word] = last;
    // It may be still being written: "masło 2 ły".
    const unit = word ? (measure(word, (one, key) => one === key) ?? measure(word, (one, key) => one.startsWith(key))) : null;
    if (!word || unit) return { name, quantity: toNumber(number) || null, unit, isAmountFirst: false };
  }
  const first = written.match(FIRST);
  if (first) {
    const [word, ...rest] = first[2].split(/\s+/);
    const unit = rest.length ? measure(word, (one, key) => one === key) : null;
    return { name: unit ? rest.join(' ') : first[2], quantity: toNumber(first[1]) || null, unit, isAmountFirst: true };
  }
  return plain;
}
