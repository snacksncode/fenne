import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useCatalog, type BaseUnit } from '@/data/products';

/** The things whose halves are said in words: "pół pęczka" and "półtorej sztuki", but "0,5 łyżki". */
const HALVED = ['szt.', 'pęczek'];

type Counted = { unit: BaseUnit; pack_size: number | null };

/** Amounts in words. The functions belong to one language, so they come from a hook. */
export function createAmounts(t: TFunction<any, any>, language: string) {
  const say = t as unknown as (key: string, values?: object) => string;
  const number = (value: number) => new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(value);

  const nameOf = (unit: string | null) => `products:measures.${unit === 'szt.' ? 'sztuka' : unit}`;

  /** The words after a number: "łyżki", "pęczka", "g". */
  const measure = (quantity: number, unit: string) => say(nameOf(unit), { count: quantity, number: '', defaultValue: unit }).trim();

  /** "1,5 kg", "6 sztuk", "2 łyżki", "pół pęczka", "do smaku"; `unit` is a measure from the catalogue. */
  function format(quantity: number | null, unit: string | null): string {
    if (unit === 'do smaku') return say('products:measures.to_taste');
    if (quantity === null) return '';
    if (HALVED.includes(unit ?? '') && quantity === 0.5) return say(`${nameOf(unit)}_half`);
    if (HALVED.includes(unit ?? '') && quantity === 1.5) return say(`${nameOf(unit)}_and_half`);
    if (unit === 'g' && quantity >= 1000) return format(quantity / 1000, 'kg');
    if (unit === 'ml' && quantity >= 1000) return format(quantity / 1000, 'l');
    const plain = [number(quantity), unit].filter(Boolean).join(' ');
    return say(nameOf(unit), { count: quantity, number: number(quantity), defaultValue: plain });
  }

  /**
   * An amount that was counted, without fractions nobody uses at home: two spoons of butter are 28,8 g, and 200 g of
   * carrots are 1,7 of a piece.
   */
  function formatWhole(amount: number, unit: string | null): string {
    if (unit !== 'szt.') return format(amount < 10 ? amount : Math.round(amount), unit);
    if (amount === 1.5) return format(amount, unit);
    const pieces = Math.round(amount);
    if (amount === 0 || (pieces > 0 && Math.abs(amount - pieces) < 0.01)) return format(pieces, unit);
    if (amount < 0.4) return say('products:piece_bit');
    if (amount < 0.75) return format(0.5, unit);
    return say('products:about', { amount: format(pieces, unit) });
  }

  /** "340 g" of packs that are all full, otherwise "ok. 340 g", because meals are only an estimate. */
  function estimate(amount: number, { unit, pack_size }: Counted) {
    if (unit === 'szt.') return formatWhole(amount, unit);
    if (pack_size !== null && amount % pack_size === 0) return format(amount, unit);
    return say('products:about', { amount: formatWhole(amount < 100 ? amount : Math.round(amount / 10) * 10, unit) });
  }

  /** "pół paczki", "2 paczki", "6 sztuk" or, when nobody knows the pack, "ok. 340 g". */
  function describe(amount: number, product: Counted) {
    const { unit, pack_size } = product;
    if (unit === 'szt.' || !pack_size) return estimate(amount, product);

    const packs = (count: number) => say('products:packs', { count });
    const whole = Math.floor(amount / pack_size + 0.02);
    const open = amount / pack_size - whole;
    if (whole === 0) {
      if (open < 0.2) return say('products:packs_bit');
      if (open < 0.375) return say('products:packs_quarter');
      if (open < 0.625) return say('products:packs_half');
      return say(open < 0.85 ? 'products:packs_over_half' : 'products:packs_almost_one');
    }
    if (open < 0.1) return packs(whole);
    if (open < 0.3) return whole === 1 ? say('products:packs_over_one') : say('products:packs_over', { packs: packs(whole) });
    if (open < 0.7) return whole === 1 ? say('products:packs_one_and_half') : say('products:packs_and_half', { count: whole });
    return say('products:packs_almost', { packs: packs(whole + 1) });
  }

  /** "po 2 tygodniach"; empty and 0 mean "gdy się zużyje". */
  function shelfTime(days: number | null) {
    if (!days) return say('products:shelf_never');
    if (days % 30 === 0) return say('products:after_months', { count: days / 30 });
    if (days % 7 === 0) return say('products:after_weeks', { count: days / 7 });
    return say('products:after_days', { count: days });
  }

  return { format, formatWhole, measure, estimate, describe, shelfTime };
}

export function useAmounts() {
  const { t, i18n } = useTranslation();
  return createAmounts(t, i18n.language);
}

/** "łyżka", "g" or "sztuka", without a number. */
export function useMeasureName() {
  const { measure } = useAmounts();
  return (unit: string) => measure(1, unit);
}

/** Words that people write, but the app never shows. */
const OTHER_WORDS: [string, string][] = [
  ['tablespoon', 'łyżka'], ['tablespoons', 'łyżka'], ['teaspoon', 'łyżeczka'], ['teaspoons', 'łyżeczka'], ['dash', 'szczypta'],
  ['garstka', 'garść'],
];

/** The ways every measure is written in the current language, e.g. "łyżka", "łyżki" and "łyżek", with its id. */
export function useWrittenMeasures() {
  const { measure } = useAmounts();
  const { data: catalog } = useCatalog();
  const ids = catalog?.miary.map(({ id }) => id).filter((id) => id !== 'do smaku') ?? [];
  const written = ids.flatMap((id) => [
    [id, id] as [string, string],
    ...[1, 2, 5, 1.5].map((count): [string, string] => [measure(count, id), id]),
  ]);
  return [...written, ...OTHER_WORDS];
}

/** What was typed, with a comma or a dot. Empty when it is not a number from 0 up. */
export function parseAmount(text: string) {
  const value = text.trim().replace(',', '.');
  return /^\d*\.?\d+$|^\d+\.$/.test(value) ? Number(value) : null;
}

export const amountText = (amount: number | null, language: string) =>
  amount === null ? '' : String(Math.round(amount * 100) / 100).replace('.', language === 'pl' ? ',' : '.');
