import type { LucideIcon } from 'lucide-react-native';
import type { Colors } from '@/constants/colors';
import { useColors } from '@/hooks/use-styles';

type Props = { of: LucideIcon; size?: number; color?: keyof Colors; strokeWidth?: number };

export function Icon({ of: Lucide, size = 24, color = 'text', strokeWidth = 2.2 }: Props) {
  return <Lucide size={size} color={useColors()[color]} strokeWidth={strokeWidth} />;
}
