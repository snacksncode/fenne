import { type QueryClient, queryOptions, useIsMutating, useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { keepAnswer, keys, refresh, refreshFirst } from '@/data/keys';
import { api, request } from '@/lib/api';
import { ApiError } from '@/lib/errors';
import { sortByName } from '@/utils/in-language';
import { createProductSearch } from '@/utils/product-search';
import { rememberLast } from '@/utils/remember-last';

export type BaseUnit = 'g' | 'ml' | 'szt.';

export type ProductOption = {
  id: number | null;
  name: string;
  aisle: string;
  unit: BaseUnit;
  pack_size: number | null;
};

export type ConversionDTO = { ile: number; miara: string; na: number; baza: BaseUnit };

export type ProductDTO = {
  id: number;
  name: string;
  names: string[];
  aisle: string;
  unit: BaseUnit;
  pack_size: number | null;
  ask_pack: boolean;
  always_have: boolean;
  shows_at_home: boolean;
  keep_days: number | null;
  shelf_days: number | null;
  remind: boolean;
  conversions: ConversionDTO[];
  catalog_id: string | null;
  picks_count: number;
  last_bought_at: string | null;
};

export type ProductChanges = Partial<
  Pick<
    ProductDTO,
    'name' | 'catalog_id' | 'aisle' | 'unit' | 'pack_size' | 'ask_pack' | 'always_have' | 'shows_at_home' | 'keep_days' | 'remind' | 'conversions'
  >
>;

export type CatalogDTO = {
  wersja: number;
  dzialy: { id: string; pl: string; en: string }[];
  miary: { id: string; en: string; g?: number; ml?: number; nie_liczy_sie?: boolean }[];
  produkty: {
    id: string;
    pl: string;
    en: string;
    dzial: string;
    baza?: BaseUnit;
    grupa?: string;
    synonimy_pl: string[];
    synonimy_en: string[];
    zawsze_jest?: boolean;
    przeliczniki?: { ile: number; miara: string; na: number; zrodlo: string }[];
  }[];
};

export const productsQuery = queryOptions({
  queryKey: keys.products,
  queryFn: ({ signal }) => api.get<ProductDTO[]>('/products', signal),
  staleTime: Infinity,
});

export const catalogQuery = queryOptions({
  queryKey: keys.catalog,
  queryFn: async ({ client }): Promise<CatalogDTO & { etag: string | null }> => {
    const saved = client.getQueryData<CatalogDTO & { etag: string | null }>(keys.catalog);
    const answer = await request<CatalogDTO>('GET', '/catalog', { headers: saved?.etag ? { 'If-None-Match': saved.etag } : {} });
    return saved && answer.status === 304 ? saved : { ...answer.data, etag: answer.etag };
  },
  staleTime: Infinity,
});

export const useProducts = () => useQuery(productsQuery);
export const useCatalog = () => useQuery(catalogQuery);

const productIndex = rememberLast((products: ProductDTO[] | undefined, catalog: CatalogDTO | undefined, language: string) =>
  createProductSearch({ products: products ?? [], catalog, language })
);
const ownIndex = rememberLast((products: ProductDTO[] | undefined, catalog: CatalogDTO | undefined, language: string) =>
  createProductSearch({ products: products ?? [], catalog, language, isOwnOnly: true })
);
const inOrder = rememberLast((products: ProductDTO[], language: string) => sortByName(products, language, ({ name }) => name));

export function useProductIndex() {
  const { i18n } = useTranslation();
  const { data: products } = useProducts();
  const { data: catalog } = useCatalog();
  return productIndex(products, catalog, i18n.language);
}

export function useReadyProductIndex() {
  const { i18n } = useTranslation();
  const { data: products } = useProducts();
  const { data: catalog } = useCatalog();
  useEffect(() => {
    if (!products || !catalog) return;
    const waiting = requestIdleCallback(() => productIndex(products, catalog, i18n.language));
    return () => cancelIdleCallback(waiting);
  }, [products, catalog, i18n.language]);
}

export const useProductSearch = (query: string) => useProductIndex().search(query);

type OwnFound = { product: ProductDTO; foundBy?: string };

export function useOwnProducts(): (query: string) => OwnFound[] {
  const { i18n } = useTranslation();
  const { data: products } = useProducts();
  const { data: catalog } = useCatalog();
  return (query) => {
    if (!query.trim()) return inOrder(products ?? [], i18n.language).map((product) => ({ product }));
    const { options, foundBy } = ownIndex(products, catalog, i18n.language).search(query);
    return options.flatMap((option) => {
      const product = products?.find(({ id }) => id === option.id);
      return product ? { product, foundBy: foundBy.get(option) } : [];
    });
  };
}

export const useProduct = (id: number) =>
  useQuery({ ...productsQuery, select: (products) => products.find((product) => product.id === id) ?? null });

const keptFor = async (id: number) => {
  try {
    const product = await api.get<ProductDTO>(`/products/${id}`);
    return product.id === id ? null : product;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
};

export const useKeptProduct = (id: number) =>
  useQuery({
    queryKey: [...keys.products, id, 'kept'],
    gcTime: 0,
    queryFn: () => keptFor(id),
  });

export function useConversions({ conversions, catalog_id }: Pick<ProductDTO, 'conversions' | 'catalog_id'>) {
  const { data: catalog } = useCatalog();
  const entry = catalog?.produkty.find(({ id }) => id === catalog_id);
  const units = ({ miara, baza }: Pick<ConversionDTO, 'miara' | 'baza'>) => [miara, baza].sort().join();
  const corrected = conversions.map(units);
  const fromCatalog = (entry?.przeliczniki ?? []).map(({ zrodlo, ...conversion }) => ({
    ...conversion, baza: entry?.baza ?? ('szt.' as const), isOwn: false, isEstimated: zrodlo === 'szacunek',
  }));
  return [
    ...conversions.map((conversion) => ({ ...conversion, isOwn: true, isEstimated: false })),
    ...fromCatalog.filter((conversion) => !corrected.includes(units(conversion))),
  ];
}

const CHANGE = ['product'];
const UPDATE = [...CHANGE, 'update'];

export const useIsProductChanging = () => useIsMutating({ mutationKey: CHANGE }) > 0;

export const usePendingChanges = (productId: number): ProductChanges =>
  Object.assign(
    {},
    ...useMutationState({
      filters: { mutationKey: UPDATE, status: 'pending' },
      select: ({ state }) => state.variables as ProductChanges & { id: number },
    }).filter(({ id }) => id === productId)
  );

const useProductChange = <Variables, Result>(send: (variables: Variables) => Promise<Result>) => {
  const client = useQueryClient();
  return useMutation({ mutationKey: CHANGE, mutationFn: send, onSuccess: () => refreshFirst(client, 'products') });
};

export async function createProduct(client: QueryClient, { name, aisle }: Pick<ProductOption, 'name' | 'aisle'>) {
  const { data, meta } = await request<ProductDTO, { similar_id: number | null }>('POST', '/products', { body: { name, aisle } });
  keepAnswer(client, keys.products, data);
  return { product: data, similarId: meta.similar_id };
}

export async function updateProduct(client: QueryClient, { id, ...changes }: ProductChanges & { id: number }) {
  const product = await api.patch<ProductDTO>(`/products/${id}`, changes);
  keepAnswer(client, keys.products, product);
  return product;
}

export const useUpdateProduct = () => {
  const client = useQueryClient();
  return useMutation({
    mutationKey: UPDATE,
    scope: { id: 'product' },
    mutationFn: (changes: ProductChanges & { id: number }) => updateProduct(client, changes),
    onSuccess: () => void refresh(client, 'products'),
  });
};

export const useDeleteProduct = () => {
  const client = useQueryClient();
  return useMutation({
    mutationKey: CHANGE,
    mutationFn: (id: number) => api.delete(`/products/${id}`),
    onSuccess: (_answer, id) => {
      client.setQueryData<ProductDTO[]>(keys.products, (all) => all?.filter((product) => product.id !== id));
      void refresh(client, 'products');
    },
  });
};

export const useRestoreProduct = () =>
  useProductChange((id: number) => api.post<ProductDTO>(`/products/${id}/restore`));

export const useMergeProducts = () =>
  useProductChange(({ id, otherId }: { id: number; otherId: number }) =>
    api.post<ProductDTO>(`/products/${id}/merge`, { product_id: otherId })
  );

export const useSplitProduct = () =>
  useProductChange(({ id, name }: { id: number; name: string }) =>
    api.post<[ProductDTO, ProductDTO]>(`/products/${id}/split`, { name })
  );
