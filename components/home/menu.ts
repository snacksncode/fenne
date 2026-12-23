import type { HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';

export type HomeFilter = 'all' | 'frozen' | 'remind';

const FILTERS: HomeFilter[] = ['all', 'frozen', 'remind'];

/** Only what leads somewhere. Until the data is there it offers nothing, so that nothing has to disappear. */
export function homeMenu(filter: HomeFilter, home?: HomeItemDTO[], products?: ProductDTO[]) {
  const isAnythingHome = !!home?.length;
  // The filter that is on can always be turned off.
  const isFiltered = filter !== 'all';
  return {
    filters: isAnythingHome ? FILTERS : FILTERS.filter((value) => isFiltered && (value === 'all' || value === filter)),
    hasProducts: isAnythingHome || !!products?.length,
  };
}
