import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/ui/screen';

export default function CookScreen() {
  const { t } = useTranslation('recipes');
  return (
    <Screen leave="close" title={t('cook')}>
      {null}
    </Screen>
  );
}
