import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useFamily, useMe } from '@/data/account';
import { openChanges } from '@/lib/changes';

export function useSavedChanges() {
  const client = useQueryClient();
  const me = useMe().data?.id;
  const household = useFamily().data?.id;

  useEffect(() => {
    if (me && household) void openChanges(client, `${me}-${household}`);
  }, [client, me, household]);
}
