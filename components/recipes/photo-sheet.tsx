import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** The camera and the gallery open over it only once it is gone, so it just says what was chosen. */
export function PhotoSheet({ data: { canDelete } }: SheetProps<'recipe-photo'>) {
  const { t } = useTranslation('recipes');
  const { dismiss } = useSheets();
  return (
    <Sheet title={t('photo')}>
      <Section>
        <Row name={t('photo_take')} onPress={() => void dismiss('recipe-photo', 'camera')} />
        <Row name={t('photo_choose')} onPress={() => void dismiss('recipe-photo', 'gallery')} />
      </Section>
      {canDelete && (
        <Section>
          <Row name={t('photo_delete')} tone="destructive" onPress={() => void dismiss('recipe-photo', 'delete')} />
        </Section>
      )}
    </Sheet>
  );
}
