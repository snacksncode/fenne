import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { chunk } from 'remeda';
import { type QueryClient, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { keepAnswer, keys, refresh, type Resource } from '@/data/keys';
import { api, getBaseUrl, request } from '@/lib/api';
import type { RecipePage } from '@/lib/page-reader';
import { getSession } from '@/lib/session';

export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'baking';
type Effort = 'quick' | 'normal' | 'long';

export type IngredientDTO = {
  id: number;
  label: string | null;
  part?: string | null;
  quantity: number | null;
  unit: string | null;
  product: { id: number; name: string; aisle: string; icon?: string | null };
};

export type RecipeDTO = {
  id: number;
  name: string;
  meal_types: MealCategory[];
  effort: Effort;
  notes: string | null;
  source_url: string | null;
  reminder_text: string | null;
  suggest: boolean;
  photo_id: number | null;
  ingredients: IngredientDTO[];
};

export type IngredientInput = ({ product_id: number } | { name: string }) & {
  label?: string | null;
  part?: string | null;
  quantity?: number | null;
  unit?: string | null;
};

export type RecipeInput = Partial<Omit<RecipeDTO, 'id' | 'name' | 'photo_id' | 'ingredients'>> & {
  name: string;
  ingredients?: IngredientInput[];
};

export type ProductAmount = {
  product_id: number | null;
  name: string;
  label: string | null;
  quantity: number | null;
  unit: string | null;
};

export type ImportedIngredientDTO = ProductAmount & {
  text: string;
  part?: string | null;
  alternatives?: ProductAmount[];
  uncertain: boolean;
};

export type ImportedRecipeDTO = {
  name: string | null;
  meal_types: MealCategory[];
  effort: Effort | null;
  notes: string | null;
  ingredients: ImportedIngredientDTO[];
  is_partial: boolean;
  problem: 'no_recipe' | 'unreadable' | 'unavailable' | null;
};

export type ImportProgress = {
  name?: string;
  ingredients?: { name: string; quantity: number | null; unit: string | null }[];
  text?: boolean;
  checking?: boolean;
};

export const recipesQuery = queryOptions({
  queryKey: keys.recipes,
  queryFn: ({ signal }) => api.get<RecipeDTO[]>('/recipes', signal),
  staleTime: Infinity,
});

export const useRecipes = () => useQuery(recipesQuery);

export const useRecipe = (id: number) =>
  useQuery({ ...recipesQuery, select: (recipes) => recipes.find((recipe) => recipe.id === id) });

const CHANGE = ['recipe'];
const touched = new Set<Resource>();

const useRecipeChange = <Variables, Result>(
  send: (variables: Variables) => Promise<Result>,
  keep: (client: QueryClient, answer: Result, variables: Variables) => unknown,
  ...changes: Resource[]
) => {
  const client = useQueryClient();
  return useMutation({
    mutationKey: CHANGE,
    mutationFn: send,
    onSuccess: (answer, variables) => {
      keep(client, answer, variables);
      (['recipes', ...changes] as const).forEach((resource) => touched.add(resource));
    },
    onSettled: () => {
      if (!touched.size || client.isMutating({ mutationKey: CHANGE }) > 1) return;
      void refresh(client, ...touched);
      touched.clear();
    },
  });
};
const keepRecipe = (client: QueryClient, recipe: RecipeDTO) => keepAnswer(client, keys.recipes, recipe);
const keepPhoto = (client: QueryClient, id: number, photo_id: number | null) =>
  client.setQueryData<RecipeDTO[]>(keys.recipes, (recipes) => recipes?.map((recipe) => (recipe.id === id ? { ...recipe, photo_id } : recipe)));

export const useCreateRecipe = () =>
  useRecipeChange((recipe: RecipeInput & { request_id?: string }) => api.post<RecipeDTO>('/recipes', recipe), keepRecipe, 'products');

export const useUpdateRecipe = () =>
  useRecipeChange(
    ({ id, ...changes }: Partial<RecipeInput> & { id: number }) => api.patch<RecipeDTO>(`/recipes/${id}`, changes),
    keepRecipe,
    'products'
  );

export const useDeleteRecipe = () =>
  useRecipeChange(
    (id: number) => api.delete(`/recipes/${id}`),
    (client, _answer, id) => client.setQueryData<RecipeDTO[]>(keys.recipes, (recipes) => recipes?.filter((recipe) => recipe.id !== id))
  );

export const useRestoreRecipe = () => useRecipeChange((id: number) => api.post<RecipeDTO>(`/recipes/${id}/restore`), keepRecipe);

const SIDES = { photo: 1600, picture: 1200 };
const TOGETHER = 4;
const smaller = new Map<string, Promise<string>>();

async function shrink(uri: string, side: number) {
  const image = await ImageManipulator.manipulate(uri, { maxWidth: side, maxHeight: side }).renderAsync();
  return (await image.saveAsync({ format: SaveFormat.WEBP, compress: 0.75 })).uri;
}
function makeSmaller(uri: string, kind: keyof typeof SIDES) {
  const file = smaller.get(uri) ?? shrink(uri, SIDES[kind]);
  smaller.set(uri, file);
  file.catch(() => smaller.delete(uri));
  return file;
}
async function photoForm(uri: string, kind: keyof typeof SIDES) {
  const form = new FormData();
  form.append('photo', new File(await makeSmaller(uri, kind)));
  smaller.delete(uri);
  return form;
}

export async function preparePhotos({ photo, pictures = [] }: { photo?: string | null; pictures?: string[] }) {
  smaller.clear();
  if (photo) await makeSmaller(photo, 'photo').catch(() => {});
  for (const some of chunk(pictures.filter(Boolean), TOGETHER)) await Promise.allSettled(some.map((uri) => makeSmaller(uri, 'picture')));
}

export const useSetRecipePhoto = () =>
  useRecipeChange(
    async ({ id: saved, uri }: { id: number | Promise<number>; uri: string }) => {
      const [id, form] = await Promise.all([saved, photoForm(uri, 'photo')]);
      return { id, ...(await api.put<{ photo_id: number }>(`/recipes/${id}/photo`, form)) };
    },
    (client, { id, photo_id }) => keepPhoto(client, id, photo_id)
  );

export const useDeleteRecipePhoto = () =>
  useRecipeChange((id: number) => api.delete(`/recipes/${id}/photo`), (client, _answer, id) => keepPhoto(client, id, null));

export const useSetRecipePictures = () =>
  useMutation({
    mutationFn: async ({ id: saved, pictures }: { id: number | Promise<number>; pictures: { key: string; uri: string }[] }) => {
      const send = async ({ key, uri }: { key: string; uri: string }) => {
        const [id, form] = await Promise.all([saved, photoForm(uri, 'picture')]);
        await api.put(`/recipes/${id}/pictures/${key}`, form);
      };
      const results: PromiseSettledResult<void>[] = [];
      for (const some of chunk(pictures, TOGETHER)) results.push(...(await Promise.allSettled(some.map(send))));
      const failed = results.find((result) => result.status === 'rejected');
      if (failed) throw failed.reason;
    },
  });

const authorization = () => ({ Authorization: `Bearer ${getSession().token}` });
export const recipePicture = (id: number, key: string) => ({ uri: `${getBaseUrl()}/api/recipes/${id}/pictures/${key}`, headers: authorization() });

export const recipePhoto = ({ id, photo_id }: Pick<RecipeDTO, 'id' | 'photo_id'>, size: 'full' | 'thumbnail') =>
  photo_id === null
    ? null
    : {
        uri: `${getBaseUrl()}/api/recipes/${id}/photo${size === 'thumbnail' ? '/thumbnail' : ''}?v=${photo_id}`,
        headers: authorization(),
      };

type ImportSource = { page?: RecipePage; text?: string; photos?: string[] };

export const useImportRecipe = () =>
  useMutation({
    mutationFn: async ({ page, text, photos = [], onProgress }: ImportSource & { onProgress?: (progress: ImportProgress) => void }) => {
      const form = new FormData();
      for (const [name, value] of Object.entries(page ?? {})) if (value) form.append(`page[${name}]`, value);
      if (text) form.append('text', text);
      for (const uri of photos) form.append('photos[]', new File(uri));
      return (await request<ImportedRecipeDTO>('POST', '/recipe_drafts', { body: form, onProgress })).data;
    },
  });
