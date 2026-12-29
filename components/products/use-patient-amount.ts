import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { type Amount, inBase } from '@/lib/amount';

const PATIENCE = 700;

const isSame = (one?: Amount, other?: Amount) => {
  if (!one || !other) return one === other;
  const [a, b] = [inBase(one), inBase(other)];
  return Math.abs(a.count - b.count) < 0.001 && (a.unit === b.unit || a.count === 0);
};

/**
 * Every saved change of an amount stays in the history, so a few quick steps become one. `draft` is what was chosen, in the
 * unit in which it was written, until `saved` says something else.
 */
export function usePatientAmount(saved: Amount | undefined, save: (amount: Amount) => void) {
  const [draft, setDraft] = useState<{ amount: Amount; from?: Amount; isWaiting: boolean }>();
  if (draft && !draft.isWaiting && !isSame(saved, draft.from)) {
    // It has arrived. From now on any other amount comes from somebody else or from a refusal.
    setDraft(isSame(saved, draft.amount) ? { ...draft, from: saved } : undefined);
  }

  const latest = useRef({ saved, save });
  useEffect(() => {
    latest.current = { saved, save };
  });
  const waiting = useRef<{ timer: ReturnType<typeof setTimeout>; amount: Amount }>(undefined);
  const stop = () => {
    clearTimeout(waiting.current?.timer);
    waiting.current = undefined;
  };
  /** Saves at once what waits. */
  const settle = () => {
    const amount = waiting.current?.amount;
    stop();
    if (!amount) return;
    setDraft({ amount, from: latest.current.saved, isWaiting: false });
    latest.current.save(amount);
  };
  const onLeave = useEffectEvent(settle);
  useEffect(() => () => onLeave(), []);

  return {
    draft: draft?.amount,
    isWaiting: !!draft?.isWaiting,
    settle,
    /** What waits does not count any more. */
    cancel: () => {
      stop();
      setDraft(undefined);
    },
    change: (amount: Amount) => {
      stop();
      waiting.current = { amount, timer: setTimeout(settle, PATIENCE) };
      setDraft({ amount, isWaiting: true });
    },
    /** For one touch that says everything. */
    changeNow: (amount: Amount) => {
      stop();
      setDraft({ amount, from: saved, isWaiting: false });
      save(amount);
    },
  };
}
