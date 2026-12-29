import * as ImagePicker from 'expo-image-picker';
import type { PhotoSource } from '@/components/ui/photo-source-sheet';

export type PhotoProblem = 'no_camera' | 'photo_unreadable';

const ONE: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 1, allowsEditing: true };
const WHOLE: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 1 };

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
