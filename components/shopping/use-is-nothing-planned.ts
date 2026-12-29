import { useHome } from '@/data/home';
import { useMealsAhead } from '@/data/meals';
import { useProducts } from '@/data/products';
import { useToday } from '@/hooks/use-today';

export function useIsNothingPlanned() {
  const today = useToday();
  const { data: meals } = useMealsAhead(today);
  const { data: products } = useProducts();
  const { data: home } = useHome();
  if (!meals || !products || !home || meals.length) return false;

  return products.every(({ id, remind, always_have }) => {
    if (!remind || always_have) return true;
    const item = home.find(({ product }) => product.id === id);
    return !!item?.since && item.fresh !== 0 && !(item.expires_on && item.expires_on <= today);
  });
}
