import { useTranslation } from 'react-i18next';
import { isTooMuch, MOST, unitOf } from '@/components/home/amounts';
import { useAmounts } from '@/components/products/amounts';
import type { HomeItemDTO, StockUnit } from '@/data/home';
import { formatRelativeDay } from '@/date-tools';
import { useToday } from '@/hooks/use-today';

/** The frozen part has its own amount and its own row. */
export type StockPart = 'fresh' | 'frozen';

/** Short sentences about what is at home, the same in every list. */
export function useStockWords() {
  const { t: tCommon } = useTranslation();
  const { t } = useTranslation('home');
  const { describe, format } = useAmounts();
  const today = useToday();
  /** "za 3 dni"; the number stays in one line with its word. */
  const relative = (day: string) => formatRelativeDay(day, today, tCommon).replace(/(\d) /g, '$1\u00a0');

  /** "pół paczki"; empty when nobody knows how much there is. */
  const amount = (item: HomeItemDTO, part: StockPart) => {
    const value = item[part];
    if (value === null) return '';
    return written({ amount: value, unit: item.product.unit }, () => describe(value, item.product));
  };

  /** "100 kg", the most there can be. */
  const most = (unit: StockUnit) => {
    const base = unitOf({ amount: 0, unit });
    return format(MOST[base], base);
  };

  /** "4 sztuki"; saved before there was a limit, or just being typed, it can also be "ponad 100 kg". */
  const written = (one: { amount: number; unit: StockUnit }, say = () => format(one.amount, one.unit)) =>
    isTooMuch(one) ? t('over', { amount: most(one.unit) }) : say();

  return { relative, amount, most, written };
}
