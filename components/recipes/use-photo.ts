import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { recipePhoto, useDeleteRecipePhoto, useSetRecipePhoto, type RecipeDTO } from '@/data/recipes';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

type Photographed = Pick<RecipeDTO, 'id' | 'photo_id'>;

// The square of the list is chosen here, by moving and enlarging the picture.
const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', allowsEditing: true, quality: 1 };

/** Asks for a picture. Gives its address, null when the photo is to be deleted and undefined when nothing was chosen. */
export function useChoosePhoto() {
  const { t } = useTranslation('recipes');
  const { present } = useSheets();
  return async (canDelete: boolean) => {
    const choice = await present('recipe-photo', { data: { canDelete } });
    if (choice === 'delete') return null;
    if (!choice) return undefined;
    if (choice === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      return showMessage({ text: t('no_camera') });
    }
    try {
      const open = choice === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      return (await open(OPTIONS)).assets?.[0].uri;
    } catch {
      return showMessage({ text: t(choice === 'camera' ? 'no_camera' : 'photo_unreadable') });
    }
  };
}

/** The current photo as a file on the phone, so that it can come back. */
async function savedPhoto(recipe: Photographed) {
  const source = recipePhoto(recipe, 'full');
  if (!source) return null;
  await Image.prefetch(source.uri, { headers: source.headers, cachePolicy: 'disk' });
  const path = await Image.getCachePathAsync(source.uri);
  return path && `file://${path}`;
}

/** Sends a new picture for a recipe or, without one, deletes its photo. Only a deleted photo can come back. */
export function useSavePhoto() {
  const { t } = useTranslation('recipes');
  const { mutateAsync: send } = useSetRecipePhoto();
  const { mutateAsync: remove } = useDeleteRecipePhoto();
  return async (recipe: Photographed, uri: string | null, path: string) => {
    if (uri) return void (await send({ id: recipe.id, uri }));
    const previous = await savedPhoto(recipe).catch(() => null);
    await remove(recipe.id);
    showMessage({ text: t('photo_deleted'), undo: previous ? () => send({ id: recipe.id, uri: previous }) : undefined, path });
  };
}
