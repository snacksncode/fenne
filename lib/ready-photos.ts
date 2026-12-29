import { Image, type ImageRef } from 'expo-image';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { recipePhoto, type RecipeDTO } from '@/data/recipes';

type Photographed = Pick<RecipeDTO, 'id' | 'photo_id'>;

const SIDE = 800;
export const MOST_READY = 60;

const ready = new Map<string, ImageRef>();
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
AppState.addEventListener('memoryWarning', () => {
  ready.clear();
  tell();
});

export function useReadyPhoto(recipe: Photographed | null) {
  const uri = recipe ? recipePhoto(recipe, 'full')?.uri : undefined;
  return useSyncExternalStore(subscribe, () => (uri === undefined ? undefined : ready.get(uri)));
}

export async function makeReady(recipe: Photographed) {
  const source = recipePhoto(recipe, 'full');
  if (!source || ready.has(source.uri)) return;
  const photo = await Image.loadAsync(source, { maxWidth: SIDE, maxHeight: SIDE }).catch(() => null);
  if (!photo) return;
  ready.set(source.uri, photo);
  const [oldest] = ready.keys();
  if (ready.size > MOST_READY && oldest) ready.delete(oldest);
  tell();
}
