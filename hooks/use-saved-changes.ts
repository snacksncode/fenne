import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useFamily, useMe } from '@/data/account';
import { openChanges } from '@/lib/changes';

/** Opens the queue as soon as it is known whose it is. */
export function useSavedChanges() {
  const client = useQueryClient();
  const me = useMe().data?.id;
  const household = useFamily().data?.id;

  useEffect(() => {
    if (me && household) void openChanges(client, `${me}-${household}`);
  }, [client, me, household]);
}
