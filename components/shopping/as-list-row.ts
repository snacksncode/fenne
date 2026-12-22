import type { ListItemDTO } from '@/data/list';
import type { BuyItem } from '@/data/shopping';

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
