import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/ui/screen';

export default function RecipeScreen() {
  const { t } = useTranslation('recipes');
  return (
    <Screen leave="back" title={t('recipe')}>
      {null}
    </Screen>
  );
}
