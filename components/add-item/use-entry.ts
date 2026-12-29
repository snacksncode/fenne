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

/** How long the card says "Dodane". Writing the next thing ends it earlier. */
const SAID = 800;

type Search = ReturnType<typeof useProductIndex>['search'];
type Read = ReturnType<typeof readProduct>;
/** The only place with the name and the amount. The field, the token and the card all read it. */
type Entry = {
  text: string;
  /** The text as it was read when it was typed. Counts only for the same `search`. */
  typed?: { read: Read; search: Search };
  /** What the text stands for, when a row or the stepper has put it there. */
  said?: { name: string; amount?: Amount };
  /** A touched row, with what was found then, so that the other rows stay the same. */
  picked?: { option: ProductOption; read: Read };
  isFrozen?: boolean;
  /** Of a new product. */
  aisle?: string;
};

export type EntryProps = {
  where: Where;
  /** What was already written elsewhere. */
  start: string;
  adding: Adding;
  /** Recently bought things that are not worth suggesting. */
  isUseless?: (option: ProductOption) => boolean;
};

/** What is being written, what it means and what else it could mean. */
export function useEntry({ where, start, adding: { added, put, takeBack }, isUseless }: EntryProps) {
  const { t } = useTranslation(['home', 'list']);
  const { write } = useAmountWords();
  const products = useProducts();
  const { search } = useProductIndex();
  const field = useRef<TextInputInstance>(null);

  const [entry, setEntry] = useState<Entry>({ text: start });
  /** Just added, for a moment. */
  const [done, setDone] = useState<{ option: ProductOption; amount: Amount; isFrozen: boolean; isNew: boolean }>();
  // They do not move while things are being added.
  const [recent, setRecent] = useState<ProductOption[]>();
  if (!recent && products.data) setRecent(search('').options.filter((option) => !isUseless?.(option)));

  // Without the products everything would look new. The List can do without them, because a name is enough for it.
  const isReady = !!products.data || (where === 'list' && !!products.error);
  const { text, said, picked } = entry;
  const typed = entry.typed?.search === search ? entry.typed.read : readProduct(text, search);
  const name = said ? said.name : typed.name;
  const read = picked?.read ?? typed;
  const isWritten = !!text.trim();
  const { meant, options: found, foundBy } = read.found;
  const taken = !isWritten || !isReady ? undefined : (picked?.option ?? (read.created ? (meant ?? found[0] ?? read.created) : read.taken) ?? undefined);
  /** Nobody knows such a thing yet, so its aisle is asked. */
  const isNew = !!taken && !!read.created && isSameProduct(taken, read.created);
  const best = isNew && entry.aisle ? { ...taken, aisle: entry.aisle } : taken;

  const addedOf = (option: ProductOption) => added.find((one) => isSameProduct(one.option, option));
  const isBest = (option: ProductOption) => !!best && isSameProduct(option, best);
  // What was added here and is not among the recent ones can also be taken back.
  const others = added.map(({ option }) => option).filter((option) => !recent?.some((one) => isSameProduct(one, option)));
  const created = read.created;
  const fitting = [...(created ? [created] : []), ...found].filter((option) => !isBest(option));

  /** What was written, or chosen with the stepper. Empty for the name alone. */
  const saidAmount = (option: ProductOption) => {
    if (said && (!said.amount || isBest(option))) return said.amount;
    return writtenAmount(option, typed, where);
  };
  const amountOf = (option: ProductOption) => saidAmount(option) ?? addedOf(option)?.amount ?? usualAmount(option);
  const placeOf = (option: ProductOption) => addedOf(option)?.isFrozen ?? (where === 'home' && option.aisle === FREEZER);
  const isFrozen = entry.isFrozen ?? (best ? placeOf(best) : false);

  /** The place that somebody has chosen stays as long as the name does. */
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

  /** False when nothing has happened. */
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
        // What was written depends on the product, but what was chosen with the stepper does not.
        amountFor: (product) => (said ? saidAmount(option) : writtenAmount(product, typed, where)) ?? earlier?.amount ?? usualAmount(product),
        isWritten: isMoved || !!saidAmount(option),
        isFrozen: toFreezer,
      },
      // What was written comes back, unless the next thing is already being written.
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
  /** The button of the card. The next name can be written right after it, also when it was the number that had the keyboard. */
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
    /** What the names are looked for by. */
    query: isWritten ? read.name : '',
    /** For the rows: what else the text could mean, or what was added here and then the recent ones. */
    options: !isReady ? [] : isWritten ? fitting : [...others, ...(recent ?? [])],
    /** So many of `options` come before the recent ones. */
    addedCount: others.length,
    /** The name exactly as it was written, when nobody has bought such a thing yet. */
    created,
    /** What the card is about, also a moment after it was added. */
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
