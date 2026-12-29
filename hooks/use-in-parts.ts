import { startTransition, useEffect, useState } from 'react';
import { inIdleTurn } from '@/hooks/use-idle-turn';

/** Until the screen has come in. */
const COMING = 350;

/** How many of `count` things to draw now. The first ones come with the screen and the rest in small parts after it, so a long page opens as fast as a short one. */
export function useInParts(count: number, part: number) {
  const [drawn, setDrawn] = useState(part);
  useEffect(() => {
    if (drawn >= count) return;
    return inIdleTurn(() => startTransition(() => setDrawn(drawn + part)), drawn === part ? COMING : 0);
  }, [drawn, count, part]);
  return drawn;
}
