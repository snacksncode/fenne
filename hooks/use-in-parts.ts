import { startTransition, useEffect, useState } from 'react';
import { inIdleTurn } from '@/hooks/use-idle-turn';

const COMING = 350;

export function useInParts(count: number, part: number) {
  const [drawn, setDrawn] = useState(part);
  useEffect(() => {
    if (drawn >= count) return;
    return inIdleTurn(() => startTransition(() => setDrawn(drawn + part)), drawn === part ? COMING : 0);
  }, [drawn, count, part]);
  return drawn;
}
