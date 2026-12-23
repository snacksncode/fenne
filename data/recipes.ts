import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { keys, refresh, type Resource } from '@/data/keys';
import { api, getBaseUrl } from '@/lib/api';
import { getSession } from '@/lib/session';

export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'baking';
export type Effort = 'quick' | 'normal' | 'long';

export type IngredientDTO = {
  id: number;
  /** The recipe's own words for the product. */
  label: string | null;
  quantity: number | null;
  unit: string | null;
  product: { id: number; name: string; aisle: string };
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
  /** Different for every new photo. */
  photo_id: number | null;
  ingredients: IngredientDTO[];
};

/** With a name instead of `product_id`, the server finds or creates the product. */
export type IngredientInput = ({ product_id: number } | { name: string }) & {
  label?: string | null;
  quantity?: number | null;
  unit?: string | null;
};

/** `ingredients` replace the whole list, in this order. When a recipe is changed, only the given fields are. */
export type RecipeInput = Partial<Omit<RecipeDTO, 'id' | 'name' | 'photo_id' | 'ingredients'>> & {
  name: string;
  ingredients?: IngredientInput[];
};

/** A line of an imported recipe. */
export type ImportedIngredientDTO = {
  /** The line as it was written. */
  text: string;
  /** Empty when the household does not have the product yet. Saving the recipe creates it by its `name`. */
  product_id: number | null;
  name: string;
  label: string | null;
  quantity: number | null;
  unit: string | null;
  /** To be looked at by a person. */
  uncertain: boolean;
};

/** Nothing is saved yet. With a `problem` the rest is empty, apart from `source_url`. */
export type ImportedRecipeDTO = {
  name: string | null;
  /** On somebody's page. `useSetRecipePhoto` takes it like a photo from the phone. */
  photo_url: string | null;
  source_url: string | null;
  notes: string | null;
  ingredients: ImportedIngredientDTO[];
  /** `unavailable`: photos cannot be read yet. */
  problem: 'invalid_url' | 'unreachable' | 'too_large' | 'no_recipe' | 'unavailable' | null;
};

export const recipesQuery = queryOptions({
  queryKey: keys.recipes,
  queryFn: () => api.get<RecipeDTO[]>('/recipes'),
  staleTime: Infinity,
});

export const useRecipes = () => useQuery(recipesQuery);

export const useRecipe = (id: number) =>
  useQuery({ ...recipesQuery, select: (recipes) => recipes.find((recipe) => recipe.id === id) });

const useRecipeChange = <Variables, Result>(
  send: (variables: Variables) => Promise<Result>,
  ...changes: Resource[]
) => {
  const client = useQueryClient();
  return useMutation({ mutationFn: send, onSuccess: () => refresh(client, 'recipes', ...changes) });
};

/** Sent again with the same `request_id`, it stays one recipe. The draft keeps the id, also when the app is closed. */
export const useCreateRecipe = () =>
  useRecipeChange((recipe: RecipeInput & { request_id?: string }) => api.post<RecipeDTO>('/recipes', recipe), 'products');

export const useUpdateRecipe = () =>
  useRecipeChange(
    ({ id, ...changes }: Partial<RecipeInput> & { id: number }) => api.patch<RecipeDTO>(`/recipes/${id}`, changes),
    'products'
  );

export const useDeleteRecipe = () => useRecipeChange((id: number) => api.delete(`/recipes/${id}`));

export const useRestoreRecipe = () => useRecipeChange((id: number) => api.post<RecipeDTO>(`/recipes/${id}/restore`));

/** The server takes neither HEIC from an iPhone nor files over 5 MB, so every picture goes there as a smaller JPEG. */
async function photoForm(uri: string) {
  const image = await ImageManipulator.manipulate(uri, { maxWidth: 1600, maxHeight: 1600 }).renderAsync();
  const file = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  const form = new FormData();
  form.append('photo', new File(file.uri));
  return form;
}

/** `uri` is a picture on the phone or the `photo_url` of an imported recipe. */
export const useSetRecipePhoto = () =>
  useRecipeChange(async ({ id, uri }: { id: number; uri: string }) =>
    api.put<{ photo_id: number }>(`/recipes/${id}/photo`, await photoForm(uri))
  );

export const useDeleteRecipePhoto = () => useRecipeChange((id: number) => api.delete(`/recipes/${id}/photo`));

/**
 * The source for `RecipePhoto`. Photos are only for the household, so the request needs the token. A new photo has a new
 * address, so the phone never shows the old one from its cache.
 */
export const recipePhoto = ({ id, photo_id }: Pick<RecipeDTO, 'id' | 'photo_id'>, size: 'full' | 'thumbnail') =>
  photo_id === null
    ? null
    : {
        uri: `${getBaseUrl()}/api/recipes/${id}/photo${size === 'thumbnail' ? '/thumbnail' : ''}?v=${photo_id}`,
        headers: { Authorization: `Bearer ${getSession().token}` },
      };

/** Reads a recipe from a link, a pasted text or a picture on the phone. See `draftFromImport` for what to do with it. */
export const useImportRecipe = () =>
  useMutation({
    mutationFn: async (source: { url: string } | { text: string } | { photo: string }) =>
      api.post<ImportedRecipeDTO>('/recipe_drafts', 'photo' in source ? await photoForm(source.photo) : source),
  });
