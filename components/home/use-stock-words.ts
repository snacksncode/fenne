import { useTranslation } from 'react-i18next';
import { useAmounts } from '@/components/products/amounts';
import type { HomeItemDTO } from '@/data/home';
import { formatRelativeDay } from '@/date-tools';
import { useToday } from '@/hooks/use-today';

/** The frozen part has its own amount and its own row. */
export type StockPart = 'fresh' | 'frozen';

/** Short sentences about what is at home, the same in every list. */
export function useStockWords() {
  const { t } = useTranslation(['home', 'common']);
  const { t: tCommon } = useTranslation();
  const { describe, estimate } = useAmounts();
  const today = useToday();
  /** "za 3 dni"; the number stays in one line with its word. */
  const relative = (day: string) => formatRelativeDay(day, today, tCommon).replace(/(\d) /g, '$1\u00a0');

  /** "kupione 3 tygodnie temu". A date corrected by hand can be earlier than the purchase on the list. */
  function age({ since, last_bought_on }: Pick<HomeItemDTO, 'since' | 'last_bought_on'>) {
    if (!last_bought_on) return since ? t('added', { when: relative(since) }) : '';
    return t('bought', { when: relative(since && since < last_bought_on ? since : last_bought_on) });
  }

  /** "pół paczki"; empty when nobody knows how much there is, and then its age says more. */
  const amount = (item: HomeItemDTO, part: StockPart) => {
    const value = item[part];
    return value === null ? '' : describe(value, item.product);
  };

  /** "wolne 180 g"; empty when no meal needs it, because then everything is free. */
  function free({ free: left, needed, product }: HomeItemDTO) {
    if (!needed || left === null) return '';
    return left > 0 ? t('free', { amount: estimate(left, product) }) : t('all_taken');
  }

  return { relative, age, amount, free };
}
