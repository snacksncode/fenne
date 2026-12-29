import { Asset } from 'expo-asset';
import type { TFunction } from 'i18next';
import type { RecipeDraft } from '@/lib/recipe-draft';
import { toParagraphs } from '@/lib/recipe-notes';

/** CC0, from wordpress.org/photos/photo/480677d127 */
export const firstPhoto = require('@/assets/images/carbonara.jpg');

let file: string | null | undefined;
/** The photo as a file, to be sent like any other. Null when there is none, undefined until `loadFirstPhoto` ends. */
export const firstPhotoFile = () => file;
export const loadFirstPhoto = async () => {
  file ??= await Asset.fromModule(firstPhoto).downloadAsync().then(({ localUri }) => localUri, () => null);
};

/** The recipe that somebody new begins with. It is an ordinary one from the moment it is saved. */
export const firstRecipe = (t: TFunction<'recipes'>, photo?: string): RecipeDraft => ({
  name: t('first.name'),
  // One time, so that it is in the box only once.
  meal_types: ['lunch'],
  effort: 'quick',
  suggest: true,
  notes: toParagraphs(t('first.steps')),
  photo,
  ingredients: [
    { product_id: null, name: t('first.spaghetti'), label: null, quantity: 250, unit: 'g' },
    { product_id: null, name: t('first.bacon'), label: null, quantity: 100, unit: 'g' },
    { product_id: null, name: t('first.eggs'), label: t('first.yolks'), quantity: 3, unit: 'szt.' },
    { product_id: null, name: t('first.parmesan'), label: null, quantity: 50, unit: 'g' },
    { product_id: null, name: t('first.pepper'), label: null, quantity: 1, unit: 'łyżeczka' },
  ],
});
