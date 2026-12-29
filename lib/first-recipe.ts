import { Asset } from 'expo-asset';
import type { TFunction } from 'i18next';
import type { RecipeDraft } from '@/lib/recipe-draft';
import { toParagraphs } from '@/lib/recipe-notes';

export const firstPhoto = require('@/assets/images/carbonara.jpg');

let file: string | null | undefined;
export const firstPhotoFile = () => file;
export const loadFirstPhoto = async () => {
  file ??= await Asset.fromModule(firstPhoto).downloadAsync().then(({ localUri }) => localUri, () => null);
};

export const firstRecipe = (t: TFunction<'recipes'>, photo?: string): RecipeDraft => ({
  name: t('first.name'),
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
