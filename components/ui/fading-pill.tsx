import { type ReactNode, useEffect, useState } from 'react';
import { MovingView } from '@/components/native/moving-view';
import { NoGlass } from '@/components/native/glass';
import { moving, vanish } from '@/constants/motion';

export function FadingPill({ children }: { children: (remove: (take: () => void) => void) => ReactNode }) {
  const [take, setTake] = useState<() => void>();
  useEffect(() => take?.(), [take]);
  return (
    <MovingView exiting={vanish} layout={moving}>
      <NoGlass value={!!take}>{children((next) => setTake(() => next))}</NoGlass>
    </MovingView>
  );
}
