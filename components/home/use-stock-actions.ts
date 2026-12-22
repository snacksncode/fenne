import { useTranslation } from 'react-i18next';
import type { StockPart } from '@/components/home/use-stock-words';
import type { RowAction } from '@/components/native/row';
import { useAttempt } from '@/components/products/use-changes';
import { useMoveStock, useSetStock, type HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';
import { useSheets } from '@/lib/sheet-context';

/** What can be done with something at home, both in its menu and on the product's screen. */
export function useStockActions(product: Pick<ProductDTO, 'id' | 'name' | 'unit' | 'pack_size'>, item: HomeItemDTO | undefined, part: StockPart) {
  const { t } = useTranslation('home');
  const { present } = useSheets();
  const setStock = useSetStock();
  const move = useMoveStock();
  const attempt = useAttempt();
  const isFresh = part === 'fresh';

  const actions = {
    correct: () => void present('stock-amount', { data: { product, item, purpose: part } }),
    remove: () => void setStock(product.id, { amount: 0, unit: product.unit, frozen: !isFresh }),
    /** Everything at once. Only some of it can go to the freezer, so then it asks how much. */
    move: () => {
      if (isFresh && item?.fresh) void present('stock-amount', { data: { product, item, purpose: 'freeze' } });
      else void attempt(() => move.mutateAsync({ product_id: product.id, frozen: isFresh }));
    },
  };
  const menu: RowAction[] = [
    { label: t('amount'), symbol: 'edit', isInSwipe: true, onPress: actions.correct },
    { label: isFresh ? t('freeze') : t('unfreeze'), symbol: isFresh ? 'freeze' : 'unfreeze', onPress: actions.move },
    { label: t('not_have'), symbol: 'gone', isInSwipe: true, isDestructive: true, onPress: actions.remove },
  ];
  return { ...actions, menu };
}
