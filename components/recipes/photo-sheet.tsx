import { Camera, Images, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Sheet } from '@/components/ui/sheet';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** The camera and the gallery open over it only once it is gone, so it just says what was chosen. */
export function PhotoSheet({ data: { canDelete } }: SheetProps<'recipe-photo'>) {
  const { t } = useTranslation('recipes');
  const { dismiss } = useSheets();
  return (
    <Sheet title={t('photo')}>
      <ListRow
        isInSheet
        name={t('photo_take')}
        leading={<Icon of={Camera} />}
        onPress={() => void dismiss('recipe-photo', 'camera')}
      />
      <ListRow
        isInSheet
        name={t('photo_choose')}
        leading={<Icon of={Images} />}
        onPress={() => void dismiss('recipe-photo', 'gallery')}
      />
      {canDelete && (
        <ListRow
          isInSheet
          name={t('photo_delete')}
          leading={<Icon of={Trash2} />}
          onPress={() => void dismiss('recipe-photo', 'delete')}
        />
      )}
    </Sheet>
  );
}
