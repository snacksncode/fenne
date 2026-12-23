import { queryOptions, useIsMutating, useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { keys, refresh } from '@/data/keys';
import { api, request } from '@/lib/api';
import { ApiError } from '@/lib/errors';
import { createProductSearch } from '@/utils/product-search';

export type BaseUnit = 'g' | 'ml' | 'szt.';

/** A product to choose. Without an id the household does not have it yet, and saving the choice creates it. */
export type ProductOption = {
  id: number | null;
  name: string;
  aisle: string;
  unit: BaseUnit;
  pack_size: number | null;
};

/** The household's correction: `ile` × `miara` = `na` × `baza`, e.g. 1 łyżka = 15 g. */
export type ConversionDTO = { ile: number; miara: string; na: number; baza: BaseUnit };

export type ProductDTO = {
  id: number;
  /** In the person's language when the catalogue knows it. The server chooses it. */
  name: string;
  /** All names of the product, `name` included. */
  names: string[];
  aisle: string;
  unit: BaseUnit;
  pack_size: number | null;
  ask_pack: boolean;
  always_have: boolean;
  /** Empty means "as its aisle" and 0 means "never". */
  keep_days: number | null;
  /** The days that really count, from `keep_days` or the aisle. Empty when the product stays until used up. */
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
    'name' | 'catalog_id' | 'aisle' | 'unit' | 'pack_size' | 'ask_pack' | 'always_have' | 'keep_days' | 'remind' | 'conversions'
  >
>;

/** The names of fields are those of db/catalog.json on the server. */
export type CatalogDTO = {
  wersja: number;
  dzialy: { id: string; pl: string; en: string }[];
  miary: { id: string; en: string; g?: number; ml?: number; nie_liczy_sie?: boolean }[];
  produkty: {
    id: string;
    pl: string;
    en: string;
    dzial: string;
    /** Missing means `szt.` */
    baza?: BaseUnit;
    /** Meals with products of the same group count as repeated. */
    grupa?: string;
    synonimy_pl: string[];
    synonimy_en: string[];
    zawsze_jest?: boolean;
    przeliczniki?: { ile: number; miara: string; na: number; zrodlo: string }[];
  }[];
};

export const productsQuery = queryOptions({
  queryKey: keys.products,
  queryFn: () => api.get<ProductDTO[]>('/products'),
  staleTime: Infinity,
});

export const catalogQuery = queryOptions({
  queryKey: keys.catalog,
  // The file is large and rarely changes, so the phone only asks whether it has the current one.
  queryFn: async ({ client }): Promise<CatalogDTO & { etag: string | null }> => {
    const saved = client.getQueryData<CatalogDTO & { etag: string | null }>(keys.catalog);
    const answer = await request<CatalogDTO>('GET', '/catalog', undefined, saved?.etag ? { 'If-None-Match': saved.etag } : undefined);
    return saved && answer.status === 304 ? saved : { ...answer.data, etag: answer.etag };
  },
  staleTime: Infinity,
});

export const useProducts = () => useQuery(productsQuery);
export const useCatalog = () => useQuery(catalogQuery);

/**
 * Finds products as they are being written, also without a connection. Without a query it gives what was bought recently.
 * Its options go to `useAddToList` and into recipes.
 */
export function useProductIndex() {
  const { i18n } = useTranslation();
  const { data: products } = useProducts();
  const { data: catalog } = useCatalog();
  // Making the index takes much longer than searching in it.
  return useMemo(
    () => createProductSearch({ products: products ?? [], catalog, language: i18n.language }),
    [products, catalog, i18n.language]
  );
}

export const useProductSearch = (query: string) => useProductIndex().search(query);

/** One that is not shown, but it is why the product was found. */
type OwnFound = { product: ProductDTO; foundBy?: string };

/** The household's own products by any of their names, also from the catalogue. Without a query, all by name. */
export function useOwnProducts(query: string): OwnFound[] {
  const { i18n } = useTranslation();
  const { data: products } = useProducts();
  const { data: catalog } = useCatalog();
  const index = useMemo(() => {
    const known = new Set(products?.map(({ catalog_id }) => catalog_id));
    const names = catalog && { ...catalog, produkty: catalog.produkty.filter(({ id }) => known.has(id)) };
    return createProductSearch({ products: products ?? [], catalog: names, language: i18n.language });
  }, [products, catalog, i18n.language]);
  if (!query.trim()) {
    return [...(products ?? [])]
      .sort((one, other) => one.name.localeCompare(other.name, i18n.language))
      .map((product) => ({ product }));
  }
  const { options, foundBy } = index.search(query);
  return options.flatMap((option) => {
    const product = products?.find(({ id }) => id === option.id);
    return product ? { product, foundBy: foundBy.get(option) } : [];
  });
}

/** Missing also when the product was deleted. */
export const useProduct = (id: number) =>
  useQuery({ ...productsQuery, select: (products) => products.find((product) => product.id === id) ?? null });

/** For a product that is gone: the one it was merged into, or null when it was deleted. */
export const useKeptProduct = (id: number) =>
  useQuery({
    queryKey: [...keys.products, id, 'kept'],
    // Splitting or bringing back changes the answer, so an old one is never shown.
    gcTime: 0,
    queryFn: async () => {
      try {
        const product = await api.get<ProductDTO>(`/products/${id}`);
        return product.id === id ? null : product;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
  });

/** Corrections of the household and the catalogue's conversions that they do not replace. */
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

/** True until everything that a change of a product touches has been read again. */
export const useIsProductChanging = () => useIsMutating({ mutationKey: CHANGE }) > 0;

/** What is being saved about the product, the latest value of each field. */
export const usePendingChanges = (productId: number): ProductChanges =>
  Object.assign(
    {},
    ...useMutationState({
      filters: { mutationKey: UPDATE, status: 'pending' },
      select: ({ state }) => state.variables as ProductChanges & { id: number },
    }).filter(({ id }) => id === productId)
  );

const useProductChange = <Variables, Result>(send: (variables: Variables) => Promise<Result>, mutationKey = CHANGE) => {
  const client = useQueryClient();
  return useMutation({ mutationKey, mutationFn: send, onSuccess: () => refresh(client, 'products') });
};

/**
 * A known name gives the existing product. `similarId` is a product with almost the same name, to ask whether it is
 * the same thing.
 */
export const useCreateProduct = () =>
  useProductChange(async (name: string) => {
    const { data, meta } = await request<ProductDTO, { similar_id: number | null }>('POST', '/products', { name });
    return { product: data, similarId: meta.similar_id };
  });

export const useUpdateProduct = () =>
  useProductChange(({ id, ...changes }: ProductChanges & { id: number }) =>
    api.patch<ProductDTO>(`/products/${id}`, changes),
    UPDATE
  );

export const useDeleteProduct = () => useProductChange((id: number) => api.delete(`/products/${id}`));

export const useRestoreProduct = () =>
  useProductChange((id: number) => api.post<ProductDTO>(`/products/${id}/restore`));

/** Gives the one that stays and takes over everything from the other. It can be either of them, so `id` may be gone. */
export const useMergeProducts = () =>
  useProductChange(({ id, otherId }: { id: number; otherId: number }) =>
    api.post<ProductDTO>(`/products/${id}/merge`, { product_id: otherId })
  );

/** Makes `name` a separate product again. Gives the product and the one separated from it. */
export const useSplitProduct = () =>
  useProductChange(({ id, name }: { id: number; name: string }) =>
    api.post<[ProductDTO, ProductDTO]>(`/products/${id}/split`, { name })
  );
