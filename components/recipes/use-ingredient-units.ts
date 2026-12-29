import { useState } from 'react';
import { uniqueBy } from 'remeda';
import { useMeasureName } from '@/components/products/amounts';
import { TO_TASTE } from '@/components/recipes/ingredient-amount';
import { OTHER, SPICES } from '@/constants/aisles';
import { useCatalog, useConversions, useProducts } from '@/data/products';
import type { DraftIngredient } from '@/lib/recipe-draft';
import { toBase } from '@/utils/to-base';

const KITCHEN = ['łyżka', 'łyżeczka', 'szklanka', 'garść', 'szczypta', TO_TASTE];

type Named = Pick<DraftIngredient, 'product_id' | 'name'>;

function useKnown({ product_id, name }: Named) {
  const products = useProducts();
  const catalog = useCatalog();
  const product = products.data?.find(({ id }) => id === product_id);
  const entry = catalog.data?.produkty.find(({ pl, en }) => [pl, en].includes(name));
  return { products, catalog, product, entry, aisle: product?.aisle ?? entry?.dzial ?? OTHER };
}
export const useAisleOf = (ingredient: Named) => useKnown(ingredient).aisle;

export function useIngredientUnits({ unit, ...ingredient }: Named & Pick<DraftIngredient, 'unit'>) {
  const { products, catalog, product, entry, aisle } = useKnown(ingredient);
  const measureName = useMeasureName();
  const conversions = useConversions({
    conversions: product?.conversions ?? [],
    catalog_id: product?.catalog_id ?? entry?.id ?? null,
  });
  const base = product?.unit ?? entry?.baza ?? 'szt.';
  const miary = catalog.data?.miary ?? [];
  const convert = (quantity: number, from: string, to: string) => {
    const all = toBase({ amount: quantity, unit: from }, { unit: base, conversions }, miary);
    const one = toBase({ amount: 1, unit: to }, { unit: base, conversions }, miary);
    return (all && one && Math.round((all / one) * 100) / 100) || null;
  };

  const [units, setUnits] = useState<string[]>();
  const isKnown = [products, catalog].every(({ isPending, isPaused }) => !isPending || isPaused);
  if (!units && isKnown) {
    const offered = [
      ...(aisle === SPICES ? [...KITCHEN].reverse() : []),
      base,
      ...conversions.flatMap(({ miara, baza }) => [miara, baza]),
      ...KITCHEN,
      ...miary.map(({ id }) => id),
    ];
    const known = uniqueBy([...(unit ? [unit] : []), ...offered], measureName);
    setUnits(known);
    return { units: known, isKnown, convert };
  }
  return { units: units ?? (unit ? [unit] : []), isKnown: !!units, convert };
}
