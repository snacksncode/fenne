import { useSyncExternalStore } from 'react';

/** What the one card of a product was opened from. It decides which amount is the large one and what can be done with it. */
export type OpenedProduct =
  | { from: 'list'; rowId: string }
  | { from: 'home'; productId: number; isFrozen?: boolean }
  | { from: 'recipe'; productId: number; recipeId: number; ingredientId: number };

let opened: OpenedProduct | undefined;
const listeners = new Set<() => void>();
const set = (next?: OpenedProduct) => {
  opened = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const useOpenedProduct = () => useSyncExternalStore(subscribe, () => opened);
/** The one card of a product, above whatever is on the screen. */
export const openProduct = (product: OpenedProduct) => set(product);
export const closeProduct = () => set();
