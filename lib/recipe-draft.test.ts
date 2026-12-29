/// <reference types="jest" />
import type { ImportedRecipeDTO } from '@/data/recipes';
import { changedFields, draftByHand, draftFromImport, newPicture, recipeInput, type RecipeDraft } from './recipe-draft';

it('becomes what the server takes, also when it was imported', () => {
  const imported: ImportedRecipeDTO = {
    name: null, meal_types: [], effort: 'quick', notes: '<p>Usmaż.</p>', is_partial: false, problem: null,
    ingredients: [
      { text: '1 duża cukinia', product_id: null, name: 'Cukinia', label: 'duża cukinia', quantity: 1, unit: 'szt.', uncertain: true },
      { text: '2 jajka', product_id: 5, name: 'Jajka', label: null, quantity: 2, unit: 'szt.', uncertain: false },
    ],
  };
  const page = { url: 'https://przepisy.example', photo: 'https://przepisy.example/placki.jpg', pictures: ['https://przepisy.example/1.jpg'] };
  const fromImport = draftFromImport(imported, page);
  expect(fromImport).toMatchObject({ name: '', photo: page.photo, ingredients: imported.ingredients });
  expect(['1', '2'].map((key) => newPicture(fromImport, key))).toEqual([page.pictures[0], undefined]);
  expect(recipeInput({ ...fromImport, name: 'Placki' })).toEqual({
    name: 'Placki', effort: 'quick', source_url: 'https://przepisy.example', notes: '<p>Usmaż.</p>',
    ingredients: [
      { name: 'Cukinia', label: 'duża cukinia', quantity: 1, unit: 'szt.' },
      { product_id: 5, label: null, quantity: 2, unit: 'szt.' },
    ],
  });
});

describe('changes of a saved recipe', () => {
  const base: RecipeDraft = {
    name: 'Leczo', effort: 'normal', notes: '<p>Podsmaż.</p>', reminder_text: null, meal_types: ['dinner'],
    ingredients: [{ product_id: 5, name: 'Papryka', label: null, quantity: 4, unit: 'szt.' }],
  };

  it('are only the fields that are different', () => {
    const same = { ...base, name: ' Leczo ', reminder_text: ' ', ingredients: [{ ...base.ingredients[0], name: 'papryka' }] };
    expect(changedFields(recipeInput(base), recipeInput(same))).toEqual({});
    expect(changedFields(recipeInput(base), recipeInput({ ...base, notes: '<p></p>' }))).toEqual({ notes: null });
  });
});

it('keeps a pasted text or a link for writing by hand', () => {
  expect(draftByHand({ url: 'https://example.com/leczo' }, 'Leczo')).toEqual({ name: 'Leczo', ingredients: [], source_url: 'https://example.com/leczo' });
  expect(draftByHand({ text: 'Leczo\n\n4 papryki <duże>' })).toEqual({ name: '', ingredients: [], notes: '<p>Leczo</p><p>4 papryki &lt;duże&gt;</p>' });
});
