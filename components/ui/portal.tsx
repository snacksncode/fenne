import { Fragment, type ReactNode, useEffect, useId, useLayoutEffect, useSyncExternalStore } from 'react';

type Shown = { id: string; host?: string; children: ReactNode };

let shown: Shown[] = [];
let hosts: string[] = [];
const listeners = new Set<() => void>();
const set = (next: Shown[]) => {
  shown = next;
  listeners.forEach((listener) => listener());
};
const listen = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function Portal({ children }: { children: ReactNode }) {
  const id = useId();
  useEffect(() => {
    const before = shown.find((one) => one.id === id);
    if (children) {
      const next = { id, host: before?.host ?? hosts.at(-1), children };
      set(before ? shown.map((one) => (one === before ? next : one)) : [...shown, next]);
    } else if (before) set(shown.filter((one) => one !== before));
  }, [id, children]);
  useEffect(() => () => set(shown.filter((one) => one.id !== id)), [id]);
  return null;
}

export function PortalHost() {
  const id = useId();
  useLayoutEffect(() => {
    hosts = [...hosts, id];
    return () => {
      hosts = hosts.filter((one) => one !== id);
    };
  }, [id]);
  const all = useSyncExternalStore(listen, () => shown);
  return all.filter(({ host }) => host === id).map((one) => <Fragment key={one.id}>{one.children}</Fragment>);
}
