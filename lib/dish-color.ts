import { mixed } from '@/constants/colors';

/** How much of the color of its main ingredient a card has. The rest is the color of every card of the app, so that they all belong together. */
export const TINTS = [0.28, 0.37, 0.46];

/** FNV-1a. Always the same for a name, and very different for similar ones. */
const seedOf = (name: string) => [...name.trim()].reduce((seed, letter) => Math.imul(seed ^ letter.codePointAt(0)!, 16777619), 2166136261) >>> 0;
/** One of `TINTS`. The name decides which one, so that a few dishes with chicken are not all the same, and it is always the same one. */
export const tintOf = (name: string) => TINTS[seedOf(name) % TINTS.length]!;

/** The thin line around it: a darker shade of the same color, and a lighter one in the dark. `sign` is the color of what is drawn on it. */
export const dishOutline = (sign: string, paper: string) => mixed(sign, paper, 0.24);

/** Of the card of a dish without a photo. */
export const dishColor = (ingredient: string, card: string, tint: number) => mixed(ingredient, card, tint);
