import { forgetProduct } from '@/components/products/left-cards';
import { go, leave } from '@/lib/navigation';

export function useGoToKept() {
  return (id: number, keptId: number, screen: 'settings' | 'history', above = 0) => {
    forgetProduct(id, keptId);
    if (above) leave(above);
    go.keptProduct(keptId, screen);
  };
}
