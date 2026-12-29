import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, type TextInputInstance } from 'react-native';
import type { Adding } from '@/components/add-item/adding';
import { amountInText, asBought, usualAmount, type Where, writtenAmount } from '@/components/add-item/amounts';
import { useAmountWords } from '@/components/products/amounts';
import { mostOf } from '@/components/products/amount-limits';
import { readProduct } from '@/components/products/written-product';
import { FREEZER } from '@/constants/aisles';
import { isSameProduct } from '@/data/list-rows';
import { type ProductOption, useProductIndex, useProducts } from '@/data/products';
import type { Amount } from '@/lib/amount';
import { haptics } from '@/lib/haptics';
import { showMessage } from '@/lib/message';

const SAID = 800;

type Search = ReturnType<typeof useProductIndex>['search'];
type Read = ReturnType<typeof readProduct>;
type Entry = {
  text: string;
  typed?: { read: Read; search: Search };
  said?: { name: string; amount?: Amount };
  picked?: { option: ProductOption; read: Read };
  isFrozen?: boolean;
  aisle?: string;
};

export type EntryProps = {
  where: Where;
  start: string;
  adding: Adding;
  isUseless?: (option: ProductOption) => boolean;
};

export function useEntry({ where, start, adding: { added, put, takeBack }, isUseless }: EntryProps) {
  const { t } = useTranslation(['home', 'list']);
  const { write } = useAmountWords();
  const products = useProducts();
  const { search } = useProductIndex();
  const field = useRef<TextInputInstance>(null);

  const [entry, setEntry] = useState<Entry>({ text: start });
  const [done, setDone] = useState<{ option: ProductOption; amount: Amount; isFrozen: boolean; isNew: boolean }>();
  const [recent, setRecent] = useState<ProductOption[]>();
  if (!recent && products.data) setRecent(search('').options.filter((option) => !isUseless?.(option)));

  const isReady = !!products.data || (where === 'list' && !!products.error);
  const { text, said, picked } = entry;
  const typed = entry.typed?.search === search ? entry.typed.read : readProduct(text, search);
  const name = said ? said.name : typed.name;
  const read = picked?.read ?? typed;
  const isWritten = !!text.trim();
  const { meant, options: found, foundBy } = read.found;
  const taken = !isWritten || !isReady ? undefined : (picked?.option ?? (read.created ? (meant ?? found[0] ?? read.created) : read.taken) ?? undefined);
  const isNew = !!taken && !!read.created && isSameProduct(taken, read.created);
  const best = isNew && entry.aisle ? { ...taken, aisle: entry.aisle } : taken;

  const addedOf = (option: ProductOption) => added.find((one) => isSameProduct(one.option, option));
  const isBest = (option: ProductOption) => !!best && isSameProduct(option, best);
  const others = added.map(({ option }) => option).filter((option) => !recent?.some((one) => isSameProduct(one, option)));
  const created = read.created;
  const fitting = [...(created ? [created] : []), ...found].filter((option) => !isBest(option));

  const saidAmount = (option: ProductOption) => {
    if (said && (!said.amount || isBest(option))) return said.amount;
    return writtenAmount(option, typed, where);
  };
  const amountOf = (option: ProductOption) => saidAmount(option) ?? addedOf(option)?.amount ?? usualAmount(option);
  const placeOf = (option: ProductOption) => addedOf(option)?.isFrozen ?? (where === 'home' && option.aisle === FREEZER);
  const isFrozen = entry.isFrozen ?? (best ? placeOf(best) : false);

  const edit = (next: string) => {
    setDone(undefined);
    const nextTyped = { read: readProduct(next, search), search };
    const isSame = !!next.trim() && nextTyped.read.name === name;
    setEntry({ ...(isSame && entry), text: next, typed: nextTyped, said: undefined });
  };
  const textOf = (what: string, amount?: Amount) => [what, amount && amountInText(amount, write)].filter(Boolean).join(' ');
  const pick = (option: ProductOption) => {
    setDone(undefined);
    const amount = isWritten ? saidAmount(option) : undefined;
    const what = option.name.trim();
    setEntry({ text: textOf(what, amount), said: { name: what, amount }, picked: { option, read } });
  };
  const step = (next: Amount) => {
    if (!best) return;
    const amount = where === 'list' ? asBought(next) : next;
    setDone(undefined);
    setEntry({ ...entry, text: textOf(name, amount), typed: undefined, said: { name, amount }, picked: picked ?? { option: best, read } });
  };

  const add = (option: ProductOption, toFreezer: boolean) => {
    const amount = amountOf(option);
    if (amount.count <= 0) return false;
    const most = mostOf(amount);
    if (amount.count > most) {
      haptics.refuse();
      showMessage({ text: t('home:at_most', { amount: write({ ...amount, count: most }) }) });
      return false;
    }
    const earlier = addedOf(option);
    const isMoved = !!earlier && earlier.isFrozen !== toFreezer;
    const isPut = put(
      option,
      {
        amountFor: (product) => (said ? saidAmount(option) : writtenAmount(product, typed, where)) ?? earlier?.amount ?? usualAmount(product),
        isWritten: isMoved || !!saidAmount(option),
        isFrozen: toFreezer,
      },
      () => setEntry((now) => (now.text ? now : entry)),
    );
    if (isPut) haptics.done();
    return isPut;
  };
  const addBest = () => {
    if (!best) return Keyboard.dismiss();
    if (!add(best, isFrozen)) return;
    setDone({ option: best, amount: amountOf(best), isFrozen, isNew });
    setEntry({ text: '' });
  };
  const press = () => {
    addBest();
    if (!field.current?.isFocused()) field.current?.focus();
  };
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(undefined), SAID);
    return () => clearTimeout(timer);
  }, [done]);

  return {
    field, products, isReady, text, isWritten, foundBy,
    query: isWritten ? read.name : '',
    options: !isReady ? [] : isWritten ? fitting : [...others, ...(recent ?? [])],
    addedCount: others.length,
    created,
    card: best ? { option: best, amount: amountOf(best), isFrozen, isNew } : done,
    isDone: !best,
    token: best && saidAmount(best),
    addedOf, amountOf, edit, pick, step, addBest, press,
    toggle: (option: ProductOption) => {
      if (!addedOf(option)) return void add(option, placeOf(option));
      haptics.check();
      takeBack(option);
    },
    choosePlace: (next: boolean) => setEntry({ ...entry, isFrozen: next }),
    chooseAisle: (aisle: string) => setEntry({ ...entry, aisle }),
  };
}
