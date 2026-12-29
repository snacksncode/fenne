import { useJoinFamily } from '@/data/account';
import { showMessage } from '@/lib/message';

/** "Cofnij" goes back with the code of the household that was left. */
export function useSayMoved() {
  const { mutateAsync: join } = useJoinFamily();
  return (text: string, oldCode: string) => showMessage({ text, undo: () => join(oldCode), path: '/settings/household', stays: true });
}
