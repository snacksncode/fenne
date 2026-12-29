import { Image, type ImageRef } from 'expo-image';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { recipePhoto, type RecipeDTO } from '@/data/recipes';

type Photographed = Pick<RecipeDTO, 'id' | 'photo_id'>;

/** The longer side in pixels: sharp on a card in two columns, and four times less memory than the whole photo. */
const SIDE = 800;
/** Each takes about 2 MB. */
export const MOST_READY = 60;

/** Decoded, by their address. `expo-image` draws such a picture in the same frame as its card, while an address always comes later, also from its cache. */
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

/** Undefined until it is ready. `null` asks for none. */
export function useReadyPhoto(recipe: Photographed | null) {
  const uri = recipe ? recipePhoto(recipe, 'full')?.uri : undefined;
  return useSyncExternalStore(subscribe, () => (uri === undefined ? undefined : ready.get(uri)));
}

/** Nothing happens when it does not load: then the card does it by itself. */
export async function makeReady(recipe: Photographed) {
  const source = recipePhoto(recipe, 'full');
  if (!source || ready.has(source.uri)) return;
  const photo = await Image.loadAsync(source, { maxWidth: SIDE, maxHeight: SIDE }).catch(() => null);
  if (!photo) return;
  ready.set(source.uri, photo);
  // Only forgotten and never released, because a card may still show it.
  const [oldest] = ready.keys();
  if (ready.size > MOST_READY && oldest) ready.delete(oldest);
  tell();
}
