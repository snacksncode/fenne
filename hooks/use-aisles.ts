import { useTranslation } from 'react-i18next';
import { sortBy } from 'remeda';
import { useFamily } from '@/data/account';
import { useCatalog } from '@/data/products';

/**
 * Aisles in the order of the household's shop, with names in the person's language: the order it has chosen, or else the
 * learned one. `chosen` is an order that is still being saved.
 */
export function useAisles(chosen?: string[]) {
  const { i18n } = useTranslation();
  const { data: catalog } = useCatalog();
  const { data: household } = useFamily();

  const own = chosen ?? household?.aisle_order ?? [];
  // Missing in data that an older version of the app has saved on the phone.
  const order = own.length ? own : household?.learned_aisle_order ?? [];
  const aisles = catalog?.dzialy ?? [];
  return sortBy(aisles, ({ id }) => (order.includes(id) ? order.indexOf(id) : order.length)).map((aisle) => ({
    id: aisle.id,
    name: i18n.language === 'pl' ? aisle.pl : aisle.en,
  }));
}

/** The names of the aisles come with the catalogue. When it fails, things are shown without them. */
export function useAreAislesKnown() {
  const { data, isLoading, failureCount } = useCatalog();
  return !!data || !isLoading || failureCount > 0;
}
