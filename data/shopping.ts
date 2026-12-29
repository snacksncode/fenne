import { type QueryClient, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { nanoid } from 'nanoid/non-secure';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isDeepEqual, omit } from 'remeda';
import { keys, refreshFirst } from '@/data/keys';
import { useList } from '@/data/list';
import { findOpenRow } from '@/data/list-rows';
import { useMealsAhead } from '@/data/meals';
import {
  about, chosenIn, decide, itemsOf, isZero, keepPlaces, plannedIn, type Counted, type Draft, type ShoppingLine, type ShoppingPreviewDTO,
} from '@/data/shopping-lines';
import { answersFor, countMissing, extraOf, type BuyQuantity, type ShoppingAnswer } from '@/data/shopping-math';
import { FIRST_PAUSE, inIdleTurn } from '@/hooks/use-idle-turn';
import { useToday } from '@/hooks/use-today';
import { api } from '@/lib/api';
import { isFinalError } from '@/lib/errors';
import { showMessage } from '@/lib/message';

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

async function count(client: QueryClient, until: string | null, signal?: AbortSignal): Promise<Counted> {
  const { answers } = client.getQueryData<Draft>(keys.shoppingDraft)!;
  const preview = await api.post<ShoppingPreviewDTO>('/shopping/preview', { until, answers }, signal);
  return { until, answers, last_planned_date: preview.last_planned_date, items: itemsOf(preview) };
}

const previewQuery = (until: string | null) =>
  queryOptions({ queryKey: keys.shoppingPreview(until), queryFn: ({ client, signal }) => count(client, until, signal) });

/** Counted this long ago it is still good to begin with. A change of the Menu, the List or the home makes it old at once. */
const READY_FOR = 5 * 60_000;

/** Counts the shopping while the List, which leads to it, is looked at. */
export function usePrepareShopping(isFocused: boolean) {
  const client = useQueryClient();
  useEffect(() => {
    if (!isFocused) return;
    return inIdleTurn(() => {
      void client.fetchQuery(draftQuery).then(({ until }) => client.prefetchQuery({ ...previewQuery(until), staleTime: READY_FOR }));
    }, FIRST_PAUSE);
  }, [client, isFocused]);
}

/** An amount is often changed by a few touches in a row. */
const COUNT_AFTER = 300;

/**
 * The shopping from the Menu, together with what was decided on this phone. A screen that opens with it shows the last
 * count at once and asks the server to count again. A correction is counted on the phone at once, and then by the server.
 */
export function useShopping() {
  const { data: draft, isFetchedAfterMount: isDraftReady } = useQuery(draftQuery);
  const until = draft?.until ?? null;
  const { data, error, dataUpdatedAt, errorUpdatedAt, fetchStatus, isSuccess, isFetchedAfterMount, refetch } = useQuery({ ...previewQuery(until), enabled: isDraftReady });
  const { data: rows = [] } = useList();

  const isAnswered = !draft || !data || isDeepEqual(data.answers, draft.answers);
  const answers = draft?.answers;
  useEffect(() => {
    if (isAnswered) return;
    const timer = setTimeout(() => void refetch(), COUNT_AFTER);
    return () => clearTimeout(timer);
  }, [isAnswered, answers, refetch]);

  const [counted, setCounted] = useState<{ from?: Counted; shown?: Counted; isNow?: boolean }>({});
  if (data && data !== counted.from && isSuccess) {
    // Rows keep their places only from what was counted since the screen is open.
    setCounted({ from: data, shown: counted.isNow ? keepPlaces(counted.shown, data) : data, isNow: isFetchedAfterMount });
  }

  // While another day is being counted, the previous one stays on the screen. Once that has failed, trying again does
  // not bring it back.
  const isCounted = !!counted.shown && counted.shown.until === until;
  const isFirstTry = fetchStatus === 'fetching' && errorUpdatedAt <= dataUpdatedAt;
  const shown = isCounted || isFirstTry ? counted.shown : undefined;

  const { data: meals } = useMealsAhead(useToday());
  // Known also when the shopping itself is not: from an older answer or from the Menu.
  const known = counted.shown ?? data;
  const lastPlanned = known ? known.last_planned_date : meals && (meals.at(-1)?.date ?? null);
  return {
    /** The last day to shop for: the chosen one or the last planned one. Null when nothing is planned, undefined when unknown. */
    until: until ?? lastPlanned,
    /** Are there meals in the days on the screen: yes, only on later days or none at all. */
    planned: shown && plannedIn(shown, meals),
    items: draft && shown?.items.map((item) => decide(draft, shown, item, findOpenRow(rows, item.product))),
    /** Something at home was corrected, which is worth saving also when nothing is bought. */
    hasAnswers: !!answers?.length,
    /** Everything on the screen is counted for the chosen day, and not only from the last time. */
    canSave: isCounted && (isFetchedAfterMount || fetchStatus !== 'fetching'),
    /** "Dodaj na Listę" was sent without an answer, so it has to be sent again. */
    isUnfinished: !!draft?.sent,
    /** For `Pending`, when there is nothing to show. */
    query: { error, fetchStatus, refetch },
  };
}

/**
 * What a person can decide. It shows at once and nothing is saved. After a lost answer nothing changes until the same
 * shopping is sent again: the server would skip other content with the same id.
 */
export function useShoppingChanges() {
  const { t } = useTranslation('shopping');
  const client = useQueryClient();
  const change = (next: (draft: Draft) => Partial<Draft>) => {
    if (client.getQueryData<Draft>(keys.shoppingDraft)?.sent) return showMessage({ text: t('finish_first') });
    client.setQueryData<Draft>(keys.shoppingDraft, (draft) => draft && { ...draft, ...next(draft) });
  };
  /** The last word about a product. What was decided about it earlier is gone. */
  const settle = (id: number, given: { answers: ShoppingAnswer[]; isSkipped?: boolean; isWanted?: boolean; quantity?: BuyQuantity; before?: NonNullable<Draft['before']>[number] }) =>
    change(({ answers, skipped, wanted = [], quantities, before }) => ({
      answers: [...answers.filter(({ product_id }) => product_id !== id), ...given.answers],
      skipped: [...skipped.filter((other) => other !== id), ...(given.isSkipped ? [id] : [])],
      ...(given.isWanted !== undefined && { wanted: [...wanted.filter((other) => other !== id), ...(given.isWanted ? [id] : [])] }),
      quantities: { ...omit(quantities, [id]), ...(given.quantity && { [id]: given.quantity }) },
      before: { ...omit(before ?? {}, [id]), ...(given.before && { [id]: given.before }) },
    }));

  return {
    setUntil: (until: string) => change(() => ({ until, quantities: {}, before: {} })),
    /** The whole row was touched. What was thought to be at home is then missing, and comes back with another touch. */
    toggle: ({ isChosen, isNeeded, atHome, row, ...item }: ShoppingLine) => {
      const { id } = item.product;
      const draft = client.getQueryData<Draft>(keys.shoppingDraft)!;
      const before = draft.before?.[id];
      const quantity = draft.quantities[id];
      const answers = about(draft.answers, id);
      if (before) return settle(id, { ...before, isWanted: false });
      // Not chosen means "nie teraz": the next shopping asks about it again.
      if (isChosen) return settle(id, { answers, isWanted: false, ...(!quantity?.extra && { isSkipped: true, quantity }) });
      if (isNeeded) return settle(id, { answers, isWanted: true, quantity: quantity && !isZero(quantity) ? quantity : undefined });
      const nothing = { fresh: 0, frozen: 0 };
      const gone = atHome === 0 ? answers : item.parts.map(({ frozen }): ShoppingAnswer => ({ product_id: id, at: new Date().toISOString(), frozen, answer: 'gone' }));
      settle(id, {
        answers: gone,
        isWanted: true,
        before: { answers, isSkipped: false },
        quantity: countMissing(item, nothing, row, false) ? undefined : extraOf(item),
      });
    },
    /** How much there really is, in the product's unit. Empty is "some". */
    setHome: (item: ShoppingLine, total: number | null) =>
      settle(item.product.id, { answers: answersFor(item, item.home, total, new Date().toISOString()) }),
    setBuy: ({ product: { id }, isNeeded }: ShoppingLine, quantity: BuyQuantity) =>
      change(({ quantities, skipped, wanted = [] }) => ({
        quantities: { ...quantities, [id]: isNeeded ? quantity : { ...quantity, extra: true } },
        skipped: [...skipped.filter((other) => other !== id), ...(isZero(quantity) ? [id] : [])],
        wanted: [...wanted.filter((other) => other !== id), id],
      })),
  };
}

/** "Dodaj na Listę". */
export const useSaveShopping = () => {
  const client = useQueryClient();
  const draftNow = () => client.getQueryData<Draft>(keys.shoppingDraft)!;
  return useMutation({
    mutationFn: async () => {
      const { id, until, sent } = draftNow();
      let run = sent;
      if (!run) {
        let counted = client.getQueryData<Counted>(keys.shoppingPreview(until))!;
        // The last correction can still wait to be counted.
        if (!isDeepEqual(counted.answers, draftNow().answers)) counted = await count(client, until);
        run = chosenIn(draftNow(), counted);
        client.setQueryData<Draft>(keys.shoppingDraft, { ...draftNow(), sent: run });
      }
      return api.put(`/shopping/runs/${id}`, run);
    },
    onError: (error) => {
      if (isFinalError(error)) client.setQueryData<Draft>(keys.shoppingDraft, (draft) => draft && { ...draft, sent: undefined });
    },
    onSuccess: () => {
      client.setQueryData(keys.shoppingDraft, newDraft());
      return refreshFirst(client, 'list', 'home');
    },
  });
};
