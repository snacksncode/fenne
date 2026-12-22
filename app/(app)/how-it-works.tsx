import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/ui/screen';

export default function HowItWorksScreen() {
  const { t } = useTranslation();
  return (
    <Screen leave="back" title={t('how_it_works')}>
      {null}
    </Screen>
  );
}
