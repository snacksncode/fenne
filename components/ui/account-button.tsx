import { useRouter } from 'expo-router';
import { UserRound } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';

/** In the header of every tab. */
export function AccountButton() {
  const { t } = useTranslation();
  const router = useRouter();
  return <IconButton icon={UserRound} label={t('account')} onPress={() => router.push('/settings')} />;
}
