import { useState } from 'react';

/** A query forgets its error as soon as it tries again, but until that ends the person still sees what has failed. */
export function useLastError(error: Error | null) {
  const [last, setLast] = useState<Error | null>(null);
  if (error && error !== last) setLast(error);
  return error ?? last;
}
