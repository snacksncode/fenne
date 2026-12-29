import type { BaseUnit, CatalogDTO, ConversionDTO } from '@/data/products';

type Measured = { amount: number; unit: string };

/**
 * An amount in the unit of its product, e.g. 2 cups of flour in g. Empty when nothing converts it. The first of the
 * `conversions` that fits counts, so the household's own come before the catalogue's. The server counts it the same way.
 */
export function toBase(
  { amount, unit }: { amount: number | null; unit: string | null },
  product: { unit: BaseUnit; conversions: ConversionDTO[] },
  measures: CatalogDTO['miary']
) {
  if (amount === null || unit === null) return null;
  // Nothing is nothing in every measure.
  if (unit === product.unit || amount === 0) return amount;

  /** Spoons are always ml and kilos are g. */
  const standard = (written: Measured): Measured => {
    const { g, ml } = measures.find(({ id }) => id === written.unit) ?? {};
    if (g) return { amount: written.amount * g, unit: 'g' };
    return ml ? { amount: written.amount * ml, unit: 'ml' } : written;
  };
  const exact = product.conversions.find(({ miara }) => miara === unit);
  const known = standard(exact ? { amount: (amount * exact.na) / exact.ile, unit: exact.baza } : { amount, unit });
  if (known.unit === product.unit) return known.amount;

  for (const { ile, miara, na, baza } of product.conversions) {
    const [left, right] = [standard({ amount: ile, unit: miara }), standard({ amount: na, unit: baza })];
    for (const [from, to] of [[left, right], [right, left]]) {
      if (from.unit === known.unit && to.unit === product.unit) return (known.amount * to.amount) / from.amount;
    }
  }
  return null;
}
