import { useTranslation } from 'react-i18next';
import { showError } from '@/lib/message';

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
