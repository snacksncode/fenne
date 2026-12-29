import { useTranslation } from 'react-i18next';
import { sortBy } from 'remeda';
import { useFamily } from '@/data/account';
import { useCatalog } from '@/data/products';

export function useAisles(chosen?: string[]) {
  const { i18n } = useTranslation();
  const { data: catalog } = useCatalog();
  const { data: household } = useFamily();

  const own = chosen ?? household?.aisle_order ?? [];
  const order = own.length ? own : household?.learned_aisle_order ?? [];
  const aisles = catalog?.dzialy ?? [];
  return sortBy(aisles, ({ id }) => (order.includes(id) ? order.indexOf(id) : order.length)).map((aisle) => ({
    id: aisle.id,
    name: i18n.language === 'pl' ? aisle.pl : aisle.en,
  }));
}

export function useAreAislesKnown() {
  const { data, isLoading, failureCount } = useCatalog();
  return !!data || !isLoading || failureCount > 0;
}
