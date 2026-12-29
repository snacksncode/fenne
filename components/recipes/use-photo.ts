import { useTranslation } from 'react-i18next';
import { pickPhotos } from '@/components/recipes/pick-photos';
import type { PhotoSource } from '@/components/ui/photo-source-sheet';
import { showMessage } from '@/lib/message';

export function usePickPhoto() {
  const { t } = useTranslation('recipes');
  return async (from: PhotoSource) => {
    const picked = await pickPhotos(from);
    if (Array.isArray(picked)) return picked[0];
    showMessage({ text: t(picked) });
  };
}
