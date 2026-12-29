import { useTranslation } from 'react-i18next';
import { showError } from '@/lib/message';

/** For changes that need a connection: makes one and, when it fails, says why. `what` says first what has failed. */
export function useAttempt() {
  const { t } = useTranslation();
  return async (change: () => Promise<unknown>, what?: string) => {
    try {
      await change();
    } catch (error) {
      showError(error, t, { what });
    }
  };
}
