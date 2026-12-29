import { nanoid } from 'nanoid/non-secure';
import { useState } from 'react';
import { Keyboard, type TextInputInstance } from 'react-native';
import { canBeTip, type EditedPart, insertWords, joinPart, settled, splitPart, tidyPart, writePart } from '@/lib/recipe-writing';

type Change = (change: (parts: EditedPart[]) => EditedPart[]) => void;
export type TextWriting = ReturnType<typeof useTextWriting>;

type Selection = { start: number; end: number };

function createFields() {
  const inputs = new Map<string, TextInputInstance | null>();
  const selections = new Map<string, Selection>();
  let moving: string | undefined;
  return {
    attach: (key: string, input: TextInputInstance | null) => void inputs.set(key, input),
    focus: (key: string) => inputs.get(key)?.focus(),
    select: (key: string, selection: Selection) => void selections.set(key, selection),
    selectionIn: ({ key, text }: EditedPart) => selections.get(key) ?? { start: text.length, end: text.length },
    isMoving: () => !!moving,
    move: (key: string) => void (moving = key),
    arrive: (key: string) => {
      if (moving && moving !== key) return false;
      moving = undefined;
      return true;
    },
  };
}

export function useTextWriting(parts: EditedPart[], onChange: Change) {
  const [focused, setFocused] = useState<string>();
  const [caret, setCaret] = useState<{ key: string; at: number }>();
  const [fields] = useState(createFields);

  const change = (next: (parts: EditedPart[]) => EditedPart[]) => onChange((now) => settled(next(now)));
  const place = (key: string, at: number) => {
    fields.select(key, { start: at, end: at });
    fields.focus(key);
    setFocused(key);
    setCaret({ key, at });
  };
  const find = (key?: string) => parts.find((part) => part.key === key);
  const part = find(focused);

  const turnInto = (kind: 'heading' | 'tip') => {
    if (!part) return;
    const index = parts.indexOf(part);
    const next: EditedPart[] = parts.map((one) => (one === part ? { ...one, kind: one.kind === kind ? 'text' : kind } : one));
    change(() => next);
    if (part.kind !== 'tip' && kind !== 'tip') return;
    fields.move(part.key);
    fields.focus(parts[index - 1]!.key);
    setCaret({ key: part.key, at: fields.selectionIn(part).start });
  };

  return {
    caret,
    part,
    begin: (key: string) => {
      if (fields.arrive(key)) setFocused(key);
    },
    end: (key: string) => {
      if (fields.isMoving()) return;
      setFocused((now) => (now === key ? undefined : now));
      change((now) => tidyPart(now, key));
    },
    attach: fields.attach,
    select: fields.select,

    write: (key: string, text: string) => {
      if (!text.includes('\n')) return change((now) => writePart(now, key, text, nanoid));
      const next = writePart(parts, key, text, nanoid);
      const last = next[next.length - parts.length + parts.findIndex((part) => part.key === key)]!;
      change(() => next);
      place(last.key, last.text.length);
    },
    add: () => {
      const key = nanoid();
      change((now) => [...now, { key, text: '', kind: 'text' }]);
      place(key, 0);
    },
    enter: (key: string) => {
      const from = find(key);
      if (!from?.text.trim()) return Keyboard.dismiss();
      const newKey = nanoid();
      change((now) => splitPart(now, key, fields.selectionIn(from).start, newKey));
      place(newKey, 0);
    },
    backspace: (key: string) => {
      const from = find(key);
      if (!from || fields.selectionIn(from).end > 0) return;
      const next = joinPart(parts, key);
      if (!next) return;
      change(() => next.parts);
      place(next.key, next.at);
    },
    arrange: (next: EditedPart[]) => change(() => next),

    toggleHeading: () => turnInto('heading'),
    toggleTip: () => turnInto('tip'),
    canBeTip: !!part && canBeTip(parts, part.key),
    insert: (words: string) => {
      if (!part) return;
      const next = insertWords(part.text, fields.selectionIn(part), words);
      change((now) => now.map((one) => (one.key === part.key ? { ...one, text: next.text } : one)));
      place(part.key, next.at);
    },
  };
}
