import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { type Amount, numberText, PACK } from '@/lib/amount';

/** The things whose halves are said in words: "pół pęczka" and "półtorej sztuki", but "0.5 łyżki". */
const HALVED = ['szt.', 'pęczek'];

/** Up to a whole number, but not because of a rounding error. */
export const enough = (amount: number) => Math.ceil(amount - 0.01);

/** Amounts in words. The functions belong to one language, so they come from a hook. */
export function createAmounts(t: TFunction<any, any>, language: string) {
  const say = t as unknown as (key: string, values?: object) => string;

  const nameOf = (unit: string | null) => `products:measures.${unit === 'szt.' ? 'sztuka' : unit}`;

  /** The words after a number: "łyżki", "pęczka", "g". */
  const measure = (quantity: number, unit: string) => say(nameOf(unit), { count: quantity, number: '', defaultValue: unit }).trim();

  /** "1.5 kg", "6 sztuk", "2 łyżki", "pół pęczka", "do smaku"; `unit` is a measure from the catalogue. */
  function format(quantity: number | null, unit: string | null): string {
    if (unit === 'do smaku') return say('products:measures.to_taste');
    if (quantity === null) return '';
    if (HALVED.includes(unit ?? '') && quantity === 0.5) return say(`${nameOf(unit)}_half`);
    if (HALVED.includes(unit ?? '') && quantity === 1.5) return say(`${nameOf(unit)}_and_half`);
    if (unit === 'g' && quantity >= 1000) return format(quantity / 1000, 'kg');
    if (unit === 'ml' && quantity >= 1000) return format(quantity / 1000, 'l');
    const plain = [numberText(quantity), unit].filter(Boolean).join(' ');
    return say(nameOf(unit), { count: quantity, number: numberText(quantity), defaultValue: plain });
  }

  /** What the meals need, without fractions that nobody uses and never too little: 28.8 g are 29 g, and 1.7 of a carrot are 2 carrots. */
  function formatWhole(amount: number, unit: string | null): string {
    const whole = enough(amount);
    if (unit !== 'szt.') return format(whole, unit);
    if (amount === 1.5) return format(amount, unit);
    if (amount > 0 && amount < 0.4) return say('products:piece_bit');
    return format(amount > 0 && amount < 0.75 ? 0.5 : whole, unit);
  }

  /** "2 tygodnie"; empty and 0 mean "aż się zużyje". */
  function shelfTime(days: number | null) {
    if (!days) return say('products:shelf_never');
    if (days % 30 === 0) return say('products:for_months', { count: days / 30 });
    if (days % 7 === 0) return say('products:for_weeks', { count: days / 7 });
    return say('common:days', { count: days });
  }

  return { format, formatWhole, measure, shelfTime };
}

export function useAmounts() {
  const { t, i18n } = useTranslation();
  return createAmounts(t, i18n.language);
}

/** Amounts in the short words of pills and steppers: "2 szt.", "4 × 250 g", "2 łyżki". `parts` gives the number and its unit apart. */
export function useAmountWords() {
  const { t, i18n } = useTranslation('products');
  return createAmountWords(t, i18n.language);
}

function createAmountWords(t: TFunction<'products'>, language: string) {
  const { measure } = createAmounts(t, language);
  const unitOf = (count: number, unit: string) => (unit === 'szt.' ? t('piece_short', { count }) : unit === PACK ? t('pack_short', { count }) : measure(count, unit));
  const parts = ({ count, unit, pack }: Amount) => ({
    count: numberText(count),
    unit: pack ? `× ${numberText(pack.count)} ${unitOf(pack.count, pack.unit)}` : unitOf(count, unit),
  });
  function write(amount: Amount): string;
  function write(amount?: Amount): string | undefined;
  function write(amount?: Amount): string | undefined {
    if (!amount) return undefined;
    if (amount.pack && amount.count === 1) return write(amount.pack);
    const { count, unit } = parts(amount);
    // Without it a number could end up on a different line than its unit.
    return `${count} ${unit}`.replaceAll(' ', '\u00a0');
  }
  return { write, parts };
}

/** "łyżka", "g" or "sztuka", without a number. */
export function useMeasureName() {
  const { measure } = useAmounts();
  return (unit: string) => measure(1, unit);
}
