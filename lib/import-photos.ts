import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Image } from 'react-native';

export const MAX_PHOTOS = 6;

const SIDE = 2048;
const LONG = { ratio: 2.2, width: 1080, height: 8000 };

export function sizeToRead(width: number, height: number) {
  if (height <= width * LONG.ratio) return { maxWidth: SIDE, maxHeight: SIDE };
  return { maxWidth: LONG.width, maxHeight: LONG.height };
}

export async function photoToRead(uri: string) {
  const { width, height } = await Image.getSize(uri);
  const image = await ImageManipulator.manipulate(uri, sizeToRead(width, height)).renderAsync();
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 })).uri;
}
