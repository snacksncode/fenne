import { useTranslation } from 'react-i18next';
import { sortBy } from 'remeda';
import { useFamily } from '@/data/account';
import { useCatalog } from '@/data/products';

/** Aisles in the order of the household's shop, with names in the person's language. */
export function useAisles() {
  const { i18n } = useTranslation();
  const { data: catalog } = useCatalog();
  const { data: household } = useFamily();

  const order = household?.aisle_order ?? [];
  const aisles = catalog?.dzialy ?? [];
  return sortBy(aisles, ({ id }) => (order.includes(id) ? order.indexOf(id) : order.length)).map((aisle) => ({
    id: aisle.id,
    name: i18n.language === 'pl' ? aisle.pl : aisle.en,
  }));
}
