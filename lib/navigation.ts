import { type Href, router } from 'expo-router';
import type { MealCategory } from '@/data/recipes';
import { askForDay, type TabId } from '@/lib/tab-signals';

const tabPaths = { menu: '/', list: '/groceries', home: '/pantry', recipes: '/recipes' } as const satisfies Record<TabId, Href>;

export const goToTab = (tab: TabId) => router.navigate(tabPaths[tab]);
/** To a tab from a screen above it, which closes with everything else that lies there. */
export const backToTab = (tab: TabId) => router.dismissTo(tabPaths[tab]);
/** To a day in the Menu, from any screen. */
export function goToDay(date: string) {
  askForDay(date);
  backToTab('menu');
}

/** Closes this many screens when their work is done. Unlike `go.back`, which answers a touch, it always happens. */
export const leave = (screens = 1) => (screens === 1 ? router.back() : router.dismiss(screens));
/** Down to the recipe when it lies under this screen, or in its place. */
export const finishAtRecipe = (id: number) => router.dismissTo(`/recipe/${id}`);

/** An address in one string, which also says whether it was just opened. */
export type Path = Href & string;

let lastBack = 0;
let last = { to: '', at: 0 };
/** Two quick touches open one screen. */
const isAgain = (to: string) => {
  if (last.to === to && Date.now() - last.at < 600) return true;
  last = { to, at: Date.now() };
  return false;
};
const open = (to: Path) => {
  if (!isAgain(to)) router.push(to);
};
/** For a `Link` around what the new screen grows out of. Everything else opens with `go`. */
export const linkTo = (to: Path, onOpen?: () => void) => ({
  href: to,
  push: true,
  onPress: (event: { preventDefault: () => void }) => {
    if (isAgain(to)) return event.preventDefault();
    onOpen?.();
  },
});
type Timer = { id: string; recipe: { id: number } };

/** Every way from one screen to another. Days are dates like 2026-12-25. */
export const go = {
  recipe: (id: number) => open(`/recipe/${id}`),
  cook: (id: number) => open(`/cook/${id}`),
  /** To the place in the text where a timer was started. */
  timer: ({ id, recipe }: Timer) => open(`/cook/${recipe.id}?timer=${id}`),
  /** The same from the cooking of another dish. */
  otherTimer: ({ id, recipe }: Timer) => router.replace(`/cook/${recipe.id}?timer=${id}`),
  /** From a notification, also when it is about what is already on the screen. */
  timerOf: (recipeId: number, id: string) => router.navigate(`/cook/${recipeId}?timer=${id}`),
  editRecipe: (id: number) => open(`/edit-recipe/${id}`),
  newRecipe: (name = '') => open(name ? `/new-recipe?name=${encodeURIComponent(name)}` : '/new-recipe'),
  /** A new recipe for a day in the Menu, or for the place of a planned dish. */
  newDish: (name: string, { date, category, replace }: { date: string; category: MealCategory; replace?: string }) =>
    open(`/new-recipe?name=${encodeURIComponent(name)}&date=${date}&category=${category}${replace ? `&replace=${replace}` : ''}`),
  /** The form with the recipe to begin with. */
  firstRecipe: () => open('/new-recipe?first=1'),
  /** The form with what has just been read, in place of the import. A recipe that somebody was writing stays under it. */
  finishImport: () => router.replace('/new-recipe?imported=1'),
  importing: () => open('/import'),
  /** What another app has shared. An import that is already open takes it. */
  importShared: () => router.navigate('/import'),
  shopping: () => open('/shopping'),
  settings: () => open('/settings'),
  account: () => open('/settings/account'),
  household: () => open('/settings/household'),
  aisles: () => open('/aisles'),
  /** With `replace`, the id of a planned dish, the chosen dish takes its place. */
  addDish: (date: string, { replace, category }: { replace?: number; category?: MealCategory } = {}) => open(`/add-meal?date=${date}${replace ? `&replace=${replace}` : ''}${category ? `&category=${category}` : ''}`),
  addItem: (where: 'list' | 'home', text = '') => open(`/add-item?where=${where}&text=${encodeURIComponent(text)}`),
  arrange: (date: string, marked?: number) => open(`/arrange?date=${date}${marked ? `&marked=${marked}` : ''}`),
  productSettings: (id: number) => open(`/product/${id}/settings`),
  productHistory: (id: number) => open(`/product/${id}/history`),
  mergeProduct: (id: number) => open(`/product/${id}/merge`),
  /** The product that stays after a merge, in place of the one that is gone. */
  keptProduct: (id: number, screen: 'settings' | 'history') => router.replace(`/product/${id}/${screen}`),
  back: () => {
    // The second of two quick touches would close one more screen.
    if (Date.now() - lastBack < 500) return;
    lastBack = Date.now();
    router.back();
  },
};
