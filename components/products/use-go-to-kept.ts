import { forgetProduct } from '@/components/products/left-cards';
import { go, leave } from '@/lib/navigation';

/** After a merge the product of this screen can be gone, and nothing may lead back to it. */
export function useGoToKept() {
  /** `above` is how many screens lie on the one that changes its product. */
  return (id: number, keptId: number, screen: 'settings' | 'history', above = 0) => {
    forgetProduct(id, keptId);
    if (above) leave(above);
    go.keptProduct(keptId, screen);
  };
}
