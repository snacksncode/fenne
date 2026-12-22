import { useTranslation } from 'react-i18next';
import { useAmounts } from '@/components/products/amounts';
import type { HomeItemDTO } from '@/data/home';
import { formatRelativeDay } from '@/date-tools';
import { useToday } from '@/hooks/use-today';

/** The frozen part has its own amount and its own row. */
export type StockPart = 'fresh' | 'frozen';

/** Short sentences about what is at home, the same in every list. */
export function useStockWords() {
  const { t: tCommon } = useTranslation();
  const { describe } = useAmounts();
  const today = useToday();
  /** "za 3 dni"; the number stays in one line with its word. */
  const relative = (day: string) => formatRelativeDay(day, today, tCommon).replace(/(\d) /g, '$1\u00a0');

  /** "pół paczki"; empty when nobody knows how much there is. */
  const amount = (item: HomeItemDTO, part: StockPart) => {
    const value = item[part];
    return value === null ? '' : describe(value, item.product);
  };

  return { relative, amount };
}
