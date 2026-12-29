import { sortBy, uniqueBy } from 'remeda';
import type { RecipeDTO } from '@/data/recipes';
import { nameKey } from '@/utils/name-key';
import { stemEnglish, stemPolish } from '@/utils/word-stem';

/** What a dish is about, before what it lies on, before the rest. What binds or seasons many dishes says the least about one. */
const MAIN = 1, BASE = 2, REST = 4, LAST = 9;
/** What stands for an ingredient on a card, by the `ikona` of the product in the server's catalogue: the aisle whose color it has, often not its own (a tomato is red), and how much it says about a dish. */
const signs = {
  drumstick: ['mieso', MAIN], bacon: ['mieso', MAIN], sausage: ['mieso', MAIN], ham: ['mieso', MAIN], beef: ['mieso', MAIN],
  fish: ['ryby', MAIN], shrimp: ['ryby', MAIN],
  pasta: ['suche-i-puszki', BASE], rice: ['suche-i-puszki', BASE], potato: ['suche-i-puszki', BASE], dumpling: ['mrozonki', BASE], pizza: ['do-pieczenia', BASE],
  baguette: ['pieczywo', BASE], toast: ['pieczywo', BASE], taco: ['pieczywo', BASE], croissant: ['pieczywo', BASE],
  egg: ['nabial-i-jajka', REST], cheese: ['nabial-i-jajka', REST], bean: ['suche-i-puszki', REST], wheat: ['suche-i-puszki', REST], nut: ['suche-i-puszki', REST],
  jar: ['sosy', REST], flower: ['do-pieczenia', REST],
  avocado: ['warzywa-i-owoce', REST], broccoli: ['warzywa-i-owoce', REST], carrot: ['pieczywo', REST], corn: ['nabial-i-jajka', REST], cucumber: ['warzywa-i-owoce', REST],
  'leafy-green': ['warzywa-i-owoce', REST], mushroom: ['suche-i-puszki', REST], pepper: ['mieso', REST], tomato: ['mieso', REST],
  apple: ['mieso', REST], banana: ['nabial-i-jajka', REST], cherry: ['mieso', REST], grape: ['chemia', REST],
  milk: ['nabial-i-jajka', LAST], dough: ['do-pieczenia', LAST], leaf: ['warzywa-i-owoce', LAST], citrus: ['nabial-i-jajka', LAST], chili: ['przyprawy', LAST],
} as const satisfies Record<string, readonly [aisle: string, says: number]>;

export type Sign = keyof typeof signs;
export const colorAisleOf = (sign: Sign) => signs[sign][0];

const isSign = (icon: string | null | undefined): icon is Sign => !!icon && icon in signs;
const stems = (text: string) => nameKey(text).split(/[^\p{L}]+/u).filter((word) => word.length > 2).flatMap((word) => [stemPolish(word), stemEnglish(word)]);

const MOST = 3;

type Dish = Pick<RecipeDTO, 'name' | 'ingredients'>;
/** Every card of a recipe asks for them each time it is drawn. */
const known = new WeakMap<Dish, Sign[]>();

/** Up to three ingredients that say what the dish is, the most telling first: those in its name, then the meat or fish, then the pasta or rice. Nothing when no ingredient has a sign. */
export function signsOf(dish: Dish): Sign[] {
  const signs = known.get(dish) ?? findSigns(dish);
  known.set(dish, signs);
  return signs;
}

function findSigns({ name, ingredients }: Dish): Sign[] {
  const words = new Set(stems(name));
  const all = ingredients.flatMap(({ label, product }) => {
    if (!isSign(product.icon)) return [];
    const says = signs[product.icon][1];
    const isNamed = stems(`${product.name} ${label ?? ''}`).some((word) => words.has(word));
    return [{ sign: product.icon, rank: !isNamed ? says : says === LAST ? 3 : 0 }];
  });
  // Nobody buys a pizza to make one.
  const pizza = [...words].some((word) => word.startsWith('pizz')) ? [{ sign: 'pizza' as const, rank: 0 }] : [];
  return uniqueBy(sortBy([...pizza, ...all], ({ rank }) => rank), ({ sign }) => sign).slice(0, MOST).map(({ sign }) => sign);
}
