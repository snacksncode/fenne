import { useWindowDimensions } from 'react-native';
import { FLOAT } from '@/constants/design';

export function useMenuWidth() {
  const { width, fontScale } = useWindowDimensions();
  return (usual: number) => Math.min(usual * Math.max(1, Math.min(fontScale, 2)), width - 2 * FLOAT);
}
