import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { nanoid } from 'nanoid/non-secure';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { mapValues, omit } from 'remeda';
import { keys, refresh } from '@/data/keys';
import { mealsAheadQuery, type MealDTO } from '@/data/meals';
import type { BaseUnit, ProductOption } from '@/data/products';
import { useToday } from '@/hooks/use-today';
import { api } from '@/lib/api';
import { isFinalError } from '@/lib/errors';
import { showMessage } from '@/lib/message';

type PlannedProductDTO = {
  product: ProductOption & { id: number };
  /** By the chosen meals, in the product's unit. */
  needed: number;
  last_bought_on: string | null;
  /** In how many meals it was used since then. */
  meals_since: number | null;
  meals: MealDTO[];
};

/** Something to look at in the kitchen. Fresh and frozen food of one product are two items. */
export type CheckItemDTO = PlannedProductDTO & {
  frozen: boolean;
  /** Empty means "some, unknown". */
  amount: number | null;
  since: string | null;
  /** The time of "przypomnij" has passed. */
  reminder: boolean;
};

export type BuyItemDTO = PlannedProductDTO & {
  unit: BaseUnit;
  packs: number | null;
  amount: number | null;
  pack_size: number | null;
  needed_amount: number | null;
  loose: Record<string, number>;
  at_home: number | null;
  /** It is on the list already, but not enough of it. */
  on_list: boolean;
};

export type ShoppingPreviewDTO = {
  /** Empty when nothing is planned. */
  last_planned_date: string | null;
  check: { review: CheckItemDTO[]; spices: CheckItemDTO[]; have: CheckItemDTO[] };
  buy: BuyItemDTO[];
};

/** `at` is when it was given, so that something bought later still counts. */
export type ShoppingAnswer = { product_id: number; at: string } & (
  | { answer: 'have' | 'gone'; frozen: boolean }
  | { answer: 'set'; frozen: boolean; amount: number }
  | { answer: 'enough' }
);

/** In packs, or in the product's unit. */
type BuyQuantity = { packs: number } | { amount: number };

/** Everything decided before "Dodaj na Listę". It lives only on this phone. */
type Draft = {
  /** The id of the shopping once it is saved. A repeated one saves nothing. */
  id: string;
  startedAt: number;
  until: string | null;
  answers: ShoppingAnswer[];
  /** Products left for another time. */
  skipped: number[];
  quantities: Record<number, BuyQuantity>;
  /** On its way to the server, which may have saved it even when the answer was lost. */
  sent?: Run;
};

/** What "Dodaj na Listę" sends. */
type Run = {
  until: string | null;
  answers: ShoppingAnswer[];
  items: ({ product_id: number } & Partial<{ packs: number; amount: number }>)[];
};

const SHOPPING_TIME = 12 * 60 * 60 * 1000;

const newDraft = (): Draft => ({ id: nanoid(), startedAt: Date.now(), until: null, answers: [], skipped: [], quantities: {} });

// In the cache, so it outlives closing the app but not signing out or moving to another household.
const draftQuery = queryOptions({
  queryKey: keys.shoppingDraft,
  queryFn: ({ client }) => {
    const draft = client.getQueryData<Draft>(keys.shoppingDraft);
    return draft && Date.now() - draft.startedAt < SHOPPING_TIME ? draft : newDraft();
  },
  networkMode: 'always',
});

const isAbout = (answer: ShoppingAnswer, { product, frozen }: CheckItemDTO) =>
  answer.answer !== 'enough' && answer.product_id === product.id && answer.frozen === frozen;

const isEnough = ({ answers }: Draft, productId: number) =>
  answers.some(({ answer, product_id }) => answer === 'enough' && product_id === productId);

/** A preview with the day it was counted for and with things that somebody else has taken care of in the meantime. */
type Counted = Omit<ShoppingPreviewDTO, 'buy'> & { until: string | null; buy: (BuyItemDTO & { isDone?: boolean })[] };

/** Rows on the screen stay where they are, also when the other person shops at the same time. Only their words change. */
function keepPlaces(shown: Counted | undefined, next: Counted): Counted {
  if (shown?.until !== next.until) return next;
  const before = Object.values(shown.check).flat();
  const now = Object.values(next.check).flat();
  const same = (one: CheckItemDTO) => (other: CheckItemDTO) =>
    one.product.id === other.product.id && one.frozen === other.frozen;
  return {
    ...next,
    check: mapValues(next.check, (items, group) => [
      ...shown.check[group].map((item) => now.find(same(item)) ?? item),
      ...items.filter((item) => !before.some(same(item))),
    ]),
    buy: [
      ...shown.buy.map((item) => next.buy.find(({ product }) => product.id === item.product.id) ?? { ...item, isDone: true }),
      ...next.buy.filter(({ product }) => !shown.buy.some((item) => item.product.id === product.id)),
    ],
  };
}

export type CheckItem = ReturnType<typeof decideCheck>[number];
export type BuyItem = ReturnType<typeof decideBuy>[number];

function decideCheck({ answers }: Draft, { check, buy }: Counted, items: CheckItemDTO[]) {
  const answered = Object.values(check).flat().map((item) => {
    const answer = answers.find((given) => isAbout(given, item)) ?? null;
    return { ...item, answer, amount: answer?.answer === 'set' ? answer.amount : item.amount };
  });
  return items.map((item) => {
    const parts = answered.filter(({ product }) => product.id === item.product.id);
    const isShort = parts.every(({ amount }) => amount !== null) && parts.reduce((sum, { amount }) => sum + amount!, 0) < item.needed;
    const isBought = buy.some(({ product, isDone }) => product.id === item.product.id && !isDone);
    return {
      ...parts.find(({ frozen }) => frozen === item.frozen)!,
      /** Who provides what the meals still need: this shopping or the list. */
      missing: !isShort ? null : isBought ? ('to_buy' as const) : ('on_list' as const),
    };
  });
}

const decideBuy = (draft: Draft, { buy }: Counted) =>
  buy.map(({ isDone = false, ...item }) => {
    const { id } = item.product;
    const quantity = draft.quantities[id];
    const enough = isEnough(draft, id);
    return {
      ...item,
      ...(quantity && { packs: null, amount: null, ...quantity }),
      isChosen: !isDone && !enough && !draft.skipped.includes(id),
      /** "Mamy w domu" */
      isEnough: enough,
      /** Somebody has bought it, written it on the list or changed the Menu. */
      isDone,
    };
  });

function plannedIn({ until, last_planned_date: last, check, buy }: Counted, meals: MealDTO[] = []) {
  if (!last) return 'none';
  const hasMeals =
    !until ||
    until >= last ||
    [...Object.values(check).flat(), ...buy].some((item) => item.meals.length > 0) ||
    // A meal can also need nothing that is ever bought.
    meals.some(({ date }) => date <= until);
  return hasMeals ? 'here' : 'later';
}

/**
 * Both steps of the shopping from the Menu, together with what was decided on this phone. Every screen that opens with it
 * asks the server to count again and shows nothing older. A sheet above such a screen only reads.
 */
export function useShopping({ isSheet = false } = {}) {
  const { data: draft, isFetchedAfterMount: isDraftReady } = useQuery(draftQuery);
  const until = draft?.until ?? null;
  const { data, error, dataUpdatedAt, errorUpdatedAt, fetchStatus, isSuccess, isFetchedAfterMount, refetch } = useQuery({
    queryKey: keys.shoppingPreview(until),
    queryFn: async ({ client }): Promise<Counted> => {
      // "Mamy w domu" only matters when it is saved. Until then the row has to stay, so that it can be taken back.
      const answers = client.getQueryData<Draft>(keys.shoppingDraft)!.answers.filter(({ answer }) => answer !== 'enough');
      return { ...(await api.post<ShoppingPreviewDTO>('/shopping/preview', { until, answers })), until };
    },
    enabled: isDraftReady,
    refetchOnMount: !isSheet,
  });

  const [counted, setCounted] = useState<{ from?: Counted; shown?: Counted }>({});
  if (data && data !== counted.from && isSuccess && (isFetchedAfterMount || isSheet)) {
    setCounted({ from: data, shown: keepPlaces(counted.shown, data) });
  }

  // While another day is being counted, the previous one stays on the screen. Once that has failed, trying again does
  // not bring it back.
  const isCounted = !!counted.shown && counted.shown.until === until;
  const isFirstTry = fetchStatus === 'fetching' && errorUpdatedAt <= dataUpdatedAt;
  const shown = isCounted || isFirstTry ? counted.shown : undefined;

  const { data: meals } = useQuery(mealsAheadQuery(useToday()));
  // Known also when the shopping itself is not: from an older answer or from the Menu.
  const known = counted.shown ?? data;
  const lastPlanned = known ? known.last_planned_date : meals && (meals.at(-1)?.date ?? null);
  return {
    /** The last day to shop for: the chosen one or the last planned one. Null when nothing is planned, undefined when unknown. */
    until: until ?? lastPlanned,
    /** Are there meals in the days on the screen: yes, only on later days or none at all. */
    planned: shown && plannedIn(shown, meals),
    check: draft && shown && mapValues(shown.check, (items) => decideCheck(draft, shown, items)),
    buy: draft && shown && decideBuy(draft, shown),
    /** Everything on the screen is counted for the chosen day. */
    canSave: isCounted,
    /** "Dodaj na Listę" was sent without an answer, so it has to be sent again. */
    isUnfinished: !!draft?.sent,
    /** For `Pending`, when there is nothing to show. */
    query: { error, fetchStatus, refetch },
    /** Call it after the first step, so that the second one takes the answers into account. */
    count: refetch,
  };
}

/**
 * What a person can decide in both steps. It shows at once and nothing is saved. After a lost answer nothing changes until
 * the same shopping is sent again: the server would skip other content with the same id.
 */
export function useShoppingChanges() {
  const { t } = useTranslation('shopping');
  const client = useQueryClient();
  const change = (next: (draft: Draft) => Partial<Draft>) => {
    if (client.getQueryData<Draft>(keys.shoppingDraft)?.sent) return showMessage({ text: t('finish_first') });
    client.setQueryData<Draft>(keys.shoppingDraft, (draft) => draft && { ...draft, ...next(draft) });
  };
  const clearAnswer = (item: CheckItemDTO) =>
    change(({ answers, quantities }) => ({
      answers: answers.filter((answer) => !isAbout(answer, item)),
      // It was written for another amount at home.
      quantities: omit(quantities, [item.product.id]),
    }));
  const withoutEnough = ({ answers }: Draft, productId: number) =>
    answers.filter(({ answer, product_id }) => answer !== 'enough' || product_id !== productId);
  /** The last answer wins, also over an earlier "Mamy w domu". */
  const addAnswer = (item: CheckItemDTO, answer: { answer: 'have' | 'gone' } | { answer: 'set'; amount: number }) => {
    clearAnswer(item);
    const at = new Date().toISOString();
    const { id } = item.product;
    change((draft) => ({ answers: [...withoutEnough(draft, id), { product_id: id, frozen: item.frozen, at, ...answer }] }));
  };

  return {
    setUntil: (until: string) => change(() => ({ until, quantities: {} })),
    /** "Mamy" or "Nie ma". */
    answer: (item: CheckItemDTO, answer: 'have' | 'gone') => addAnswer(item, { answer }),
    /** How much there really is, in the product's unit. */
    setAmount: (item: CheckItemDTO, amount: number) => {
      addAnswer(item, { answer: 'set', amount });
      void client.invalidateQueries({ queryKey: keys.shopping });
    },
    clearAnswer,
    /** Not chosen means "nie teraz": the next shopping asks about it again. */
    setChosen: (productId: number, isChosen: boolean) =>
      change((draft) => ({
        skipped: [...draft.skipped.filter((id) => id !== productId), ...(isChosen ? [] : [productId])],
        answers: withoutEnough(draft, productId),
      })),
    /** "Mamy w domu" for something to buy. */
    setEnough: (productId: number, value: boolean) => {
      const at = new Date().toISOString();
      change((draft) => ({
        answers: [...withoutEnough(draft, productId), ...(value ? [{ answer: 'enough', product_id: productId, at } as const] : [])],
      }));
    },
    setBuyQuantity: (productId: number, quantity: BuyQuantity) =>
      change(({ quantities }) => ({ quantities: { ...quantities, [productId]: quantity } })),
  };
}

const chosenIn = (draft: Draft, { buy }: ShoppingPreviewDTO): Run => ({
  until: draft.until,
  answers: draft.answers,
  items: buy
    .filter(({ product }) => !draft.skipped.includes(product.id) && !isEnough(draft, product.id))
    .map(({ product }) => ({ product_id: product.id, ...draft.quantities[product.id] })),
});

type RunDTO = { id: string; undone: boolean };

/** "Dodaj na Listę". */
export const useSaveShopping = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const draft = client.getQueryData<Draft>(keys.shoppingDraft)!;
      const sent = draft.sent ?? chosenIn(draft, client.getQueryData<ShoppingPreviewDTO>(keys.shoppingPreview(draft.until))!);
      client.setQueryData<Draft>(keys.shoppingDraft, { ...draft, sent });
      return api.put<RunDTO>(`/shopping/runs/${draft.id}`, sent);
    },
    onError: (error) => {
      if (isFinalError(error)) client.setQueryData<Draft>(keys.shoppingDraft, (draft) => draft && { ...draft, sent: undefined });
    },
    onSuccess: () => {
      client.setQueryData(keys.shoppingDraft, newDraft());
      return refresh(client, 'list', 'home');
    },
  });
};
