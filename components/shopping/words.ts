import { useTranslation } from 'react-i18next';
import { useStockWords } from '@/components/home/use-stock-words';
import type { ListItemDTO } from '@/data/list';
import type { BuyItem, CheckItem } from '@/data/shopping';

/** The row as it will be on the list, so that both show and order things in the same way. */
export const asListRow = (item: BuyItem): ListItemDTO => ({
  ...item,
  id: String(item.product.id),
  label: null,
  from_menu: true,
  from_hand: false,
  added_at: '',
  added_by: null,
  checked_at: null,
  ask_pack: false,
});

/** "kupione 3 tygodnie temu", or "dodane" when it only turned up at home. */
export function useBought() {
  const { t } = useTranslation('home');
  const { age } = useStockWords();
  return (item: BuyItem | CheckItem) =>
    age({ last_bought_on: item.last_bought_on, since: 'since' in item ? item.since : null }) || t('never_bought');
}
