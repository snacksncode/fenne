import { type Href, router } from 'expo-router';
import type { MealCategory } from '@/data/recipes';
import { askForDay, type TabId } from '@/lib/tab-signals';

const tabPaths = { menu: '/', list: '/groceries', home: '/pantry', recipes: '/recipes' } as const satisfies Record<TabId, Href>;

export const goToTab = (tab: TabId) => router.navigate(tabPaths[tab]);
export const backToTab = (tab: TabId) => router.dismissTo(tabPaths[tab]);
export function goToDay(date: string) {
  askForDay(date);
  backToTab('menu');
}

export const leave = (screens = 1) => (screens === 1 ? router.back() : router.dismiss(screens));
export const finishAtRecipe = (id: number) => router.dismissTo(`/recipe/${id}`);

export type Path = Href & string;

let lastBack = 0;
let last = { to: '', at: 0 };
const isAgain = (to: string) => {
  if (last.to === to && Date.now() - last.at < 600) return true;
  last = { to, at: Date.now() };
  return false;
};
const open = (to: Path) => {
  if (!isAgain(to)) router.push(to);
};
export const linkTo = (to: Path, onOpen?: () => void) => ({
  href: to,
  push: true,
  onPress: (event: { preventDefault: () => void }) => {
    if (isAgain(to)) return event.preventDefault();
    onOpen?.();
  },
});
type Timer = { id: string; recipe: { id: number } };

export const go = {
  recipe: (id: number) => open(`/recipe/${id}`),
  cook: (id: number) => open(`/cook/${id}`),
  timer: ({ id, recipe }: Timer) => open(`/cook/${recipe.id}?timer=${id}`),
  otherTimer: ({ id, recipe }: Timer) => router.replace(`/cook/${recipe.id}?timer=${id}`),
  timerOf: (recipeId: number, id: string) => router.navigate(`/cook/${recipeId}?timer=${id}`),
  editRecipe: (id: number) => open(`/edit-recipe/${id}`),
  newRecipe: (name = '') => open(name ? `/new-recipe?name=${encodeURIComponent(name)}` : '/new-recipe'),
  newDish: (name: string, { date, category, replace }: { date: string; category: MealCategory; replace?: string }) =>
    open(`/new-recipe?name=${encodeURIComponent(name)}&date=${date}&category=${category}${replace ? `&replace=${replace}` : ''}`),
  firstRecipe: () => open('/new-recipe?first=1'),
  finishImport: () => router.replace('/new-recipe?imported=1'),
  importing: () => open('/import'),
  importShared: () => router.navigate('/import'),
  shopping: () => open('/shopping'),
  settings: () => open('/settings'),
  account: () => open('/settings/account'),
  household: () => open('/settings/household'),
  aisles: () => open('/aisles'),
  addDish: (date: string, { replace, category }: { replace?: number; category?: MealCategory } = {}) => open(`/add-meal?date=${date}${replace ? `&replace=${replace}` : ''}${category ? `&category=${category}` : ''}`),
  addItem: (where: 'list' | 'home', text = '') => open(`/add-item?where=${where}&text=${encodeURIComponent(text)}`),
  arrange: (date: string, marked?: number) => open(`/arrange?date=${date}${marked ? `&marked=${marked}` : ''}`),
  productSettings: (id: number) => open(`/product/${id}/settings`),
  productHistory: (id: number) => open(`/product/${id}/history`),
  mergeProduct: (id: number) => open(`/product/${id}/merge`),
  keptProduct: (id: number, screen: 'settings' | 'history') => router.replace(`/product/${id}/${screen}`),
  back: () => {
    if (Date.now() - lastBack < 500) return;
    lastBack = Date.now();
    router.back();
  },
};
