import { type ReactNode, useEffect, useState } from 'react';
import { MovingView } from '@/components/native/moving-view';
import { NoGlass } from '@/components/native/glass';
import { moving, vanish } from '@/constants/motion';

/** Small glass among others, like a pill with a cross, that is touched to go away. It says so through `remove`: glass cannot fade, so first it becomes the same pill without glass. */
export function FadingPill({ children }: { children: (remove: (take: () => void) => void) => ReactNode }) {
  const [take, setTake] = useState<() => void>();
  useEffect(() => take?.(), [take]);
  return (
    <MovingView exiting={vanish} layout={moving}>
      <NoGlass value={!!take}>{children((next) => setTake(() => next))}</NoGlass>
    </MovingView>
  );
}
