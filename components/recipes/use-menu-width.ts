import { useWindowDimensions } from 'react-native';
import { FLOAT } from '@/constants/design';

/** How wide a menu is with the size of the text in the phone. `usual` is without any enlarging. */
export function useMenuWidth() {
  const { width, fontScale } = useWindowDimensions();
  return (usual: number) => Math.min(usual * Math.max(1, Math.min(fontScale, 2)), width - 2 * FLOAT);
}
