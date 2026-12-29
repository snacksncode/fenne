import { Camera, ImagePlus, Trash2 } from 'lucide-react-native';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { OptionRows } from '@/components/ui/options';
import { BottomSheet } from '@/components/ui/sheet';
import { MARGIN } from '@/constants/design';

export type PhotoSource = 'camera' | 'gallery';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  /** Once the sheet is gone. */
  onChoose: (from: PhotoSource) => void;
  /** Only when there is a photo to delete. */
  onDelete?: () => void;
};

/** Where a photo comes from. The phone shows its camera and its gallery only when no sheet is just closing, so the choice waits for that. */
export function PhotoSourceSheet({ isOpen, onClose, onChoose, onDelete }: Props) {
  const { t } = useTranslation('recipes');
  const chosen = useRef<PhotoSource>(undefined);
  const choose = (from: PhotoSource) => {
    chosen.current = from;
    onClose();
  };
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={() => {
        onClose();
        const from = chosen.current;
        chosen.current = undefined;
        if (from) onChoose(from);
      }}
    >
      <OptionRows
        style={{ marginTop: 32, marginHorizontal: MARGIN }}
        options={[
          { name: t('photo_take'), Icon: Camera, onPress: () => choose('camera') },
          { name: t('photo_choose'), Icon: ImagePlus, onPress: () => choose('gallery') },
          ...(onDelete ? [{ name: t('photo_delete'), Icon: Trash2, isDestructive: true, onPress: onDelete }] : []),
        ]}
      />
    </BottomSheet>
  );
}
