import type { OpenedProduct } from '@/lib/opened-product';

export type Screens = { index?: number; type?: string; routes: { key?: string; state?: Screens }[] };

export function pathOf(state?: Screens): string[] {
  const route = state?.routes[state.index ?? state.routes.length - 1];
  return route ? [route.key ?? '', ...pathOf(route.state)] : [];
}

function isUnder(state: Screens | undefined, [key, ...rest]: string[]): boolean {
  if (!state) return false;
  const at = state.routes.findIndex((route) => route.key === key);
  const now = state.index ?? state.routes.length - 1;
  if (at < 0 || at > now) return false;
  return at < now ? state.type === 'stack' : isUnder(state.routes[at]!.state, rest);
}

type Left = { path: string[]; product: OpenedProduct; productId: number | null };
let left: Left[] = [];
let here: string[] = [];

export const leaveCard = (product: OpenedProduct, productId: number | null) => void left.push({ path: here, product, productId });

export function takeLeftCard(state: Screens): OpenedProduct | undefined {
  here = pathOf(state);
  const card = left.findLast(({ path }) => path.join('/') === here.join('/'));
  left = left.filter((one) => one !== card && isUnder(state, one.path));
  return card?.product;
}

export function forgetProduct(id: number, kept?: number) {
  left = left.flatMap((card) => {
    if (card.productId !== id) return card;
    if (kept === undefined) return [];
    return { ...card, productId: kept, product: card.product.from === 'list' ? card.product : { ...card.product, productId: kept } };
  });
}
