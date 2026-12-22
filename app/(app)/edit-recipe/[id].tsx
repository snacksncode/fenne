import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/ui/screen';

export default function EditRecipeScreen() {
  const { t } = useTranslation('recipes');
  return (
    <Screen leave="close" title={t('edit')}>
      {null}
    </Screen>
  );
}
