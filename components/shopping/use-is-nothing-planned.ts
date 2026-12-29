import { useHome } from '@/data/home';
import { useMealsAhead } from '@/data/meals';
import { useProducts } from '@/data/products';
import { useToday } from '@/hooks/use-today';

/**
 * Surely no meals and nothing that could want a look in the kitchen, so the shopping from the Menu would be empty. While
 * something is not known yet, it is not sure.
 */
export function useIsNothingPlanned() {
  const today = useToday();
  const { data: meals } = useMealsAhead(today);
  const { data: products } = useProducts();
  const { data: home } = useHome();
  if (!meals || !products || !home || meals.length) return false;

  // "Przypomnij przy zakupach" also works without meals, once its time has passed.
  return products.every(({ id, remind, always_have }) => {
    if (!remind || always_have) return true;
    const item = home.find(({ product }) => product.id === id);
    return !!item?.since && item.fresh !== 0 && !(item.expires_on && item.expires_on <= today);
  });
}
