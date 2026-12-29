import { isPart, measureBeginning, measureOf, needsNumber } from '@/lib/measure-words';
import { nameKey } from '@/utils/name-key';

type Read = {
  name: string;
  quantity: number | null;
  unit: string | null;
  isAmountFirst: boolean;
  isOneMeant: boolean;
  measuredName: string | null;
};

const NUMBER_WORDS: Record<string, string> = {
  pol: '1/2', polowa: '1/2', polowe: '1/2', half: '1/2', cwierc: '1/4', quarter: '1/4', poltora: '1 1/2', poltorej: '1 1/2',
  jeden: '1', jedna: '1', jedno: '1', jednej: '1', one: '1', a: '1', an: '1', dwa: '2', dwie: '2', dwoch: '2', two: '2',
  trzy: '3', three: '3', cztery: '4', four: '4', 'pięć': '5', five: '5', szesc: '6', six: '6', siedem: '7', seven: '7',
  osiem: '8', eight: '8', dziewiec: '9', nine: '9', dziesiec: '10', ten: '10',
};
const NUMBER = String.raw`(?:\d+\s+(?:(?:i|and|&)\s+)?\d+/[1-9]\d*|\d+/[1-9]\d*|\d+(?:[.,]\d+)?)`;
const RANGE = String.raw`${NUMBER}(?:\s*(?:[-–—]|\s(?:do|to|lub|or)\s)\s*${NUMBER})?`;
const FIRST = new RegExp(String.raw`^(${RANGE})\s*(.+)$`, 'i');
const LAST = new RegExp(String.raw`^(.+?)\s*[,:–—-]?\s+((?:${NUMBER}[-–])?${NUMBER})\s*(\S*)$`, 'i');
const TO_TASTE = /(?:^|[\s,–-]+)(?:do smaku|to taste|(?:według|wedle|wg) uznania)(?=[\s,:]|$):?/i;
const HOW_BIG = /^(?:duż|mał|średni|płask|czubat|pełn|large|small|medium|big|heap|level|scant|generous)\S*\s+/i;
const MEASURED = /^(\S+)\s+(?!(?:do|na|for)\s)(.+)$/i;

function toNumber(text: string) {
  const numbers = text.match(new RegExp(NUMBER, 'gi')) ?? [];
  const values = numbers.map((number) =>
    (number.replace(',', '.').match(/\d+\/\d+|\d+(?:\.\d+)?/g) ?? []).reduce((sum, part) => {
      const [top, bottom = 1] = part.split('/').map(Number);
      return sum + top / bottom;
    }, 0)
  );
  return Math.round(Math.max(...values) * 1000) / 1000 || null;
}

function withDigits(text: string) {
  const [, a = '', word = '', rest = ''] = text.match(/^(a\s+(?=quarter\s))?(\S+)\s+(.+)$/i) ?? [];
  const number = NUMBER_WORDS[word.toLowerCase()] ?? NUMBER_WORDS[nameKey(word)];
  if (!number) return text.slice(a.length);
  const isPartOf = /^(?:half|quarter)$/i.test(word);
  return `${number} ${isPartOf ? rest.replace(/^(?:an?|of)\s+/i, '') : rest}`;
}

const tidy = (text: string) =>
  withDigits(
    text
      .replace(/(\d?)([¼-¾⅐-⅞])/g, (_, whole, part) => `${whole} ${part.normalize('NFKD')}`)
      .replace(/⁄/g, '/')
      .replace(/\b(?:fl\.? ?oz\b\.?|fluid ounces?\b)/i, 'floz')
      .trim()
  ).replace(/^(\d+)\s+(?:i\s+pół|and\s+a\s+half)(?=\s)/i, '$1 1/2');

const withoutOf = (name: string) => name.replace(/^(?:of|z|ze)\s+/i, '');

function readMeasure(text: string, hasNumber: boolean) {
  const [, word, name] = text.replace(HOW_BIG, '').match(MEASURED) ?? [];
  const measure = word && measureOf(word);
  if (!measure || (!hasNumber && needsNumber(measure))) return null;
  return { unit: toUnit(measure), name: withoutOf(name), measuredName: `${word} ${name}` };
}

const toUnit = (measure: string) => (measure === 'opakowanie' ? 'szt.' : measure);

export function readIngredient(text: string): Read {
  const isToTaste = TO_TASTE.test(text);
  const written = text.replace(TO_TASTE, ' ').trim();
  const plain: Read = {
    name: written || text.trim(),
    quantity: null,
    unit: isToTaste && written ? 'do smaku' : null,
    isAmountFirst: false,
    isOneMeant: false,
    measuredName: null,
  };
  const tidied = tidy(written);

  const last = tidied.match(LAST);
  if (last) {
    const [, name, number, word] = last;
    const measure = word && (measureOf(word) ?? measureBeginning(word));
    if (!word || measure) return { ...plain, name, quantity: toNumber(number), unit: measure ? toUnit(measure) : null };
  }
  const first = tidied.match(FIRST);
  if (first) {
    const [, number, rest] = first;
    const read = { ...plain, quantity: toNumber(number), unit: 'szt.', isAmountFirst: true };
    const measured = readMeasure(rest, true);
    if (measured) return { ...read, ...measured };
    const name = withoutOf(rest);
    if (HOW_BIG.test(name)) return { ...read, name: name.replace(HOW_BIG, ''), measuredName: name };
    const [, start, end] = name.match(/^(.+)\s+(\S+)$/) ?? [];
    const part = end && measureOf(end);
    return part && isPart(part) ? { ...read, name: start, unit: part, measuredName: name } : { ...read, name };
  }
  const measured = readMeasure(tidied, false);
  return measured ? { ...plain, ...measured, quantity: 1, isAmountFirst: true, isOneMeant: true } : plain;
}
