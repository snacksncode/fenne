import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/ui/screen';

export default function NewRecipeScreen() {
  const { t } = useTranslation('recipes');
  return (
    <Screen leave="close" title={t('new')}>
      {null}
    </Screen>
  );
}
