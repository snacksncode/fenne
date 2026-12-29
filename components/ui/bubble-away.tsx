import { type ReactNode, useEffect, useState } from 'react';
import { MovingView } from '@/components/native/moving-view';
import { NoGlass } from '@/components/native/glass';
import { bubblesAway, bubblesUp, moving } from '@/constants/motion';

/** Small glass among others that comes and goes, like a pill with a cross. When it is touched to go away, it has to say so through `remove`: iOS draws glass that has just been touched and gets smaller in a much stronger color, so first it becomes the same pill without glass. */
export function BubbleAway({ children }: { children: (remove: (take: () => void) => void) => ReactNode }) {
  const [take, setTake] = useState<() => void>();
  useEffect(() => take?.(), [take]);
  return (
    <MovingView entering={bubblesUp} exiting={bubblesAway} layout={moving}>
      <NoGlass value={!!take}>{children((next) => setTake(() => next))}</NoGlass>
    </MovingView>
  );
}
