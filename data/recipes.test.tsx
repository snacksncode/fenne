/// <reference types="jest" />
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ImageManipulator } from 'expo-image-manipulator';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { api } from '@/lib/api';
import { keys } from './keys';
import { preparePhotos, useCreateRecipe, useRecipes, useSetRecipePhoto, useSetRecipePictures } from './recipes';

jest.mock('@/lib/api', () => ({ api: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));
jest.mock('@/lib/session', () => ({}));
jest.mock('expo-file-system', () => ({ File: class {} }));
jest.mock('expo-image-manipulator', () => ({ SaveFormat: {}, ImageManipulator: { manipulate: jest.fn() } }));

let screen: { create: ReturnType<typeof useCreateRecipe>; setPhoto: ReturnType<typeof useSetRecipePhoto>; setPictures: ReturnType<typeof useSetRecipePictures> };
let client: QueryClient;
let app: ReactTestRenderer;
function Screen() {
  useRecipes();
  const current = { create: useCreateRecipe(), setPhoto: useSetRecipePhoto(), setPictures: useSetRecipePictures() };
  useEffect(() => {
    screen = current;
  });
  return null;
}
const settle = () => act(() => new Promise<void>((done) => setTimeout(done, 5)));

beforeEach(async () => {
  jest.resetAllMocks();
  jest.mocked(ImageManipulator.manipulate).mockReturnValue({ renderAsync: async () => ({ saveAsync: async () => ({ uri: 'small' }) }) } as never);
  jest.mocked(api.get).mockResolvedValue([]);
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  act(() => { app = create(<QueryClientProvider client={client}><Screen /></QueryClientProvider>); });
  await settle();
  jest.mocked(api.get).mockClear();
});
afterEach(() => {
  act(() => app.unmount());
  client.clear();
});

/** Saves a recipe and its photo as the form does, up to the answer about the photo. */
async function save() {
  let answer!: (id: number) => void;
  let photo!: { resolve: (answer: object) => void; reject: (error: Error) => void };
  jest.mocked(api.post).mockReturnValue(new Promise((done) => { answer = (id) => done({ id, photo_id: null } as never); }));
  jest.mocked(api.put).mockReturnValue(new Promise((resolve, reject) => { photo = { resolve: resolve as never, reject }; }));
  const saved = screen.create.mutateAsync({ name: 'Leczo' }).then(({ id }) => id);
  screen.setPhoto.mutateAsync({ id: saved, uri: 'large' }).catch(() => {});
  await settle();
  expect(ImageManipulator.manipulate).toHaveBeenCalledTimes(1);
  expect(api.put).not.toHaveBeenCalled();
  answer(7);
  await settle();
  expect(api.put).toHaveBeenCalledWith('/recipes/7/photo', expect.any(FormData));
  expect(api.get).not.toHaveBeenCalled();
  return photo;
}

it('makes the photo ready while the recipe is being saved, and refreshes once after both', async () => {
  const photo = await save();
  jest.mocked(api.get).mockReturnValue(new Promise(() => {}));
  photo.resolve({ photo_id: 3 });
  await settle();
  expect(client.getQueryData(keys.recipes)).toEqual([{ id: 7, photo_id: 3 }]);
  expect(api.get).toHaveBeenCalledTimes(1);
});

it('refreshes also when only the recipe was saved', async () => {
  const photo = await save();
  photo.reject(new Error('down'));
  await settle();
  expect(api.get).toHaveBeenCalledTimes(1);
});

it('sends the other pictures of the text also when one of them has failed', async () => {
  jest.mocked(api.put).mockImplementation(async (path) => {
    if (path.endsWith('/2')) throw new Error('nie ma');
    return undefined as never;
  });
  const pictures = ['1', '2', '3', '4', '5', '6'].map((key) => ({ key, uri: `https://a.pl/${key}.jpg` }));
  const failure = jest.fn();
  screen.setPictures.mutateAsync({ id: 7, pictures }).catch(failure);
  await settle();
  expect(failure).toHaveBeenCalledWith(new Error('nie ma'));
  expect(jest.mocked(api.put).mock.calls.map(([path]) => path)).toEqual(pictures.map(({ key }) => `/recipes/7/pictures/${key}`));
});

it('makes the pictures of an import smaller only once, while somebody looks through it', async () => {
  jest.mocked(ImageManipulator.manipulate).mockImplementationOnce(() => { throw new Error(); });
  await preparePhotos({ photo: 'large', pictures: ['one', '', 'two'] });
  expect(jest.mocked(ImageManipulator.manipulate).mock.calls.map(([uri]) => uri)).toEqual(['large', 'one', 'two']);
  jest.mocked(api.put).mockResolvedValue({ photo_id: 1 });
  screen.setPhoto.mutate({ id: 7, uri: 'large' });
  screen.setPictures.mutate({ id: 7, pictures: [{ key: '1', uri: 'one' }] });
  await settle();
  expect(api.put).toHaveBeenCalledTimes(2);
  // Only the one that has failed before.
  expect(jest.mocked(ImageManipulator.manipulate).mock.calls.slice(3).map(([uri]) => uri)).toEqual(['large']);
});
