import * as ImagePicker from 'expo-image-picker';
import type { PhotoSource } from '@/components/ui/photo-source-sheet';

/** Why there is no picture. Its key in the texts of recipes. */
export type PhotoProblem = 'no_camera' | 'photo_unreadable';

/** One picture. The square of the list is chosen here, by moving and enlarging it. */
const ONE: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 1, allowsEditing: true };
/** Pictures to be read, whole, because a recipe can go to the very edge. */
const WHOLE: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 1 };

/** Gives the addresses of the pictures, none when somebody has changed their mind. Without `most` it is one, cut to a square. */
export async function pickPhotos(from: PhotoSource, most?: number): Promise<string[] | PhotoProblem> {
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return 'no_camera';
  const options = most === undefined ? ONE : WHOLE;
  const several = most !== undefined && { allowsMultipleSelection: true, orderedSelection: true, selectionLimit: most };
  try {
    const picked = await (from === 'camera' ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync({ ...options, ...several }));
    return (picked.assets ?? []).map(({ uri }) => uri);
  } catch {
    return from === 'camera' ? 'no_camera' : 'photo_unreadable';
  }
}
