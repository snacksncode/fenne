import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { MovingView, Still } from '@/components/native/moving-view';
import { appear, vanish } from '@/constants/motion';

/** A symbol that becomes another one in the same place, when `id` changes. */
export function Swap({ id, style, children }: { id: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <Still>
      <MovingView key={id} entering={appear} exiting={vanish} style={style}>{children}</MovingView>
    </Still>
  );
}
