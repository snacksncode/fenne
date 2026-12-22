import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAttempt } from '@/components/products/use-changes';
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
export async function savedPhoto(recipe: Photographed) {
  const source = recipePhoto(recipe, 'full');
  if (!source) return null;
  await Image.prefetch(source.uri, { headers: source.headers, cachePolicy: 'disk' });
  const path = await Image.getCachePathAsync(source.uri);
  return path && `file://${path}`;
}

/** Sends a picture, or deletes the photo when there is none. */
export function useSavePhoto() {
  const { mutateAsync: send } = useSetRecipePhoto();
  const { mutateAsync: remove } = useDeleteRecipePhoto();
  return (id: number, uri: string | null) => (uri ? send({ id, uri }) : remove(id));
}

/** For a saved recipe. `local` is the new picture, seen at once and also after it is sent, so that nothing blinks. */
export function useChangePhoto() {
  const { t } = useTranslation('recipes');
  const choose = useChoosePhoto();
  const savePhoto = useSavePhoto();
  const attempt = useAttempt();
  const [local, setLocal] = useState<string | null>(null);

  const save = async (id: number, uri: string | null) => {
    setLocal(uri);
    try {
      await savePhoto(id, uri);
    } catch (error) {
      setLocal(null);
      throw error;
    }
  };
  const change = async (recipe: Photographed) => {
    const picture = await choose(recipe.photo_id !== null);
    if (picture === undefined) return;
    await attempt(async () => {
      const previous = await savedPhoto(recipe);
      await save(recipe.id, picture);
      showMessage({ text: t(picture ? 'photo_changed' : 'photo_deleted'), undo: () => save(recipe.id, previous) });
    });
  };
  return { local, change };
}
