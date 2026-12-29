import { useState } from 'react';

export function useLastError(error: Error | null) {
  const [last, setLast] = useState<Error | null>(null);
  if (error && error !== last) setLast(error);
  return error ?? last;
}
