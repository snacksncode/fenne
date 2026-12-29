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

const READY_FOR = 5 * 60_000;

export function usePrepareShopping(isFocused: boolean) {
  const client = useQueryClient();
  useEffect(() => {
    if (!isFocused) return;
    return inIdleTurn(() => {
      void client.fetchQuery(draftQuery).then(({ until }) => client.prefetchQuery({ ...previewQuery(until), staleTime: READY_FOR }));
    }, FIRST_PAUSE);
  }, [client, isFocused]);
}

const COUNT_AFTER = 300;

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
    setCounted({ from: data, shown: counted.isNow ? keepPlaces(counted.shown, data) : data, isNow: isFetchedAfterMount });
  }

  const isCounted = !!counted.shown && counted.shown.until === until;
  const isFirstTry = fetchStatus === 'fetching' && errorUpdatedAt <= dataUpdatedAt;
  const shown = isCounted || isFirstTry ? counted.shown : undefined;

  const { data: meals } = useMealsAhead(useToday());
  const known = counted.shown ?? data;
  const lastPlanned = known ? known.last_planned_date : meals && (meals.at(-1)?.date ?? null);
  return {
    until: until ?? lastPlanned,
    planned: shown && plannedIn(shown, meals),
    items: draft && shown?.items.map((item) => decide(draft, shown, item, findOpenRow(rows, item.product))),
    hasAnswers: !!answers?.length,
    canSave: isCounted && (isFetchedAfterMount || fetchStatus !== 'fetching'),
    isUnfinished: !!draft?.sent,
    query: { error, fetchStatus, refetch },
  };
}

export function useShoppingChanges() {
  const { t } = useTranslation('shopping');
  const client = useQueryClient();
  const change = (next: (draft: Draft) => Partial<Draft>) => {
    if (client.getQueryData<Draft>(keys.shoppingDraft)?.sent) return showMessage({ text: t('finish_first') });
    client.setQueryData<Draft>(keys.shoppingDraft, (draft) => draft && { ...draft, ...next(draft) });
  };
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
    toggle: ({ isChosen, isNeeded, atHome, row, ...item }: ShoppingLine) => {
      const { id } = item.product;
      const draft = client.getQueryData<Draft>(keys.shoppingDraft)!;
      const before = draft.before?.[id];
      const quantity = draft.quantities[id];
      const answers = about(draft.answers, id);
      if (before) return settle(id, { ...before, isWanted: false });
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

export const useSaveShopping = () => {
  const client = useQueryClient();
  const draftNow = () => client.getQueryData<Draft>(keys.shoppingDraft)!;
  return useMutation({
    mutationFn: async () => {
      const { id, until, sent } = draftNow();
      let run = sent;
      if (!run) {
        let counted = client.getQueryData<Counted>(keys.shoppingPreview(until))!;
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
