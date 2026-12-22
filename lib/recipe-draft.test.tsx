/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { ImportedRecipeDTO } from '@/data/recipes';
import { draftFromImport, recipeInput, useRecipeDraft, type RecipeDraft } from './recipe-draft';

const mockPerson = { me: 1, household: 10 };
jest.mock('@/data/account', () => ({
  useMe: () => ({ data: { id: mockPerson.me } }),
  useFamily: () => ({ data: { id: mockPerson.household } }),
}));

const draft: RecipeDraft = {
  name: 'Leczo',
  ingredients: Array.from({ length: 5 }, (_, i) => ({ product_id: null, name: `Składnik ${i}`, label: null, quantity: 1, unit: 'garść' })),
};

let screen: ReturnType<typeof useRecipeDraft>;
let app: ReactTestRenderer | undefined;
function Screen({ id }: { id?: number }) {
  const current = useRecipeDraft(id);
  useEffect(() => {
    screen = current;
  });
  return null;
}
/** Leaves the screen and opens it again. */
async function reopen(person = mockPerson, id?: number) {
  Object.assign(mockPerson, person);
  act(() => app?.unmount());
  await act(async () => { app = create(<Screen id={id} />); });
}

beforeEach(async () => {
  await AsyncStorage.clear();
  await reopen({ me: 1, household: 10 });
});

it('waits for the person who left it, in the same household', async () => {
  expect(screen.saved).toBeNull();
  screen.save({ name: 'Le', ingredients: [] });
  screen.save(draft);
  await reopen();
  expect(screen.saved).toEqual(draft);

  await reopen({ me: 2, household: 10 });
  expect(screen.saved).toBeNull();
  await reopen({ me: 1, household: 20 });
  expect(screen.saved).toBeNull();
  await reopen({ me: 1, household: 10 });
  expect(screen.saved).toEqual(draft);
});

it('is separate for a new recipe and for every edited one', async () => {
  screen.save(draft);
  await reopen(mockPerson, 7);
  expect(screen.saved).toBeNull();
});

it('is gone after saving the recipe', async () => {
  screen.save(draft);
  screen.discard();
  await reopen();
  expect(screen.saved).toBeNull();
});

it('becomes what the server takes, also when it was imported', () => {
  const imported: ImportedRecipeDTO = {
    name: null, photo_url: 'https://przepisy.example/placki.jpg', source_url: 'https://przepisy.example', notes: '<p>Usmaż.</p>', problem: null,
    ingredients: [
      { text: '1 duża cukinia', product_id: null, name: 'Cukinia', label: 'duża cukinia', quantity: 1, unit: 'szt.', uncertain: true },
      { text: '2 jajka', product_id: 5, name: 'Jajka', label: null, quantity: 2, unit: 'szt.', uncertain: false },
    ],
  };
  const fromImport = draftFromImport(imported);
  expect(fromImport).toMatchObject({ name: '', photo: imported.photo_url, ingredients: imported.ingredients });
  expect(recipeInput({ ...fromImport, name: 'Placki' })).toEqual({
    name: 'Placki', source_url: 'https://przepisy.example', notes: '<p>Usmaż.</p>',
    ingredients: [
      { name: 'Cukinia', label: 'duża cukinia', quantity: 1, unit: 'szt.' },
      { product_id: 5, label: null, quantity: 2, unit: 'szt.' },
    ],
  });
});
