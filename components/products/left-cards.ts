import type { OpenedProduct } from '@/lib/opened-product';

/** The state of the navigation, with the navigators inside it. */
export type Screens = { index?: number; type?: string; routes: { key?: string; state?: Screens }[] };

/** From the outermost navigator to the screen that is seen now. */
export function pathOf(state?: Screens): string[] {
  const route = state?.routes[state.index ?? state.routes.length - 1];
  return route ? [route.key ?? '', ...pathOf(route.state)] : [];
}

/** Whether going back leads to the screen. Another tab does not. */
function isUnder(state: Screens | undefined, [key, ...rest]: string[]): boolean {
  if (!state) return false;
  const at = state.routes.findIndex((route) => route.key === key);
  const now = state.index ?? state.routes.length - 1;
  if (at < 0 || at > now) return false;
  return at < now ? state.type === 'stack' : isUnder(state.routes[at]!.state, rest);
}

/** The system's sheet stands above all screens, so a card closes for a new screen and comes back with the old one. */
type Left = { path: string[]; product: OpenedProduct; productId: number | null };
let left: Left[] = [];
/** The screen seen now. */
let here: string[] = [];

export const leaveCard = (product: OpenedProduct, productId: number | null) => void left.push({ path: here, product, productId });

/** Called with every new screen. The card that stood above the one seen now. Those that nothing leads back to are forgotten. */
export function takeLeftCard(state: Screens): OpenedProduct | undefined {
  here = pathOf(state);
  const card = left.findLast(({ path }) => path.join('/') === here.join('/'));
  left = left.filter((one) => one !== card && isUnder(state, one.path));
  return card?.product;
}

/** After a product was deleted, or merged into the `kept` one. */
export function forgetProduct(id: number, kept?: number) {
  left = left.flatMap((card) => {
    if (card.productId !== id) return card;
    if (kept === undefined) return [];
    return { ...card, productId: kept, product: card.product.from === 'list' ? card.product : { ...card.product, productId: kept } };
  });
}
