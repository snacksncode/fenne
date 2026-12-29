import { mixed } from '@/constants/colors';

export const TINTS = [0.28, 0.37, 0.46];

const seedOf = (name: string) => [...name.trim()].reduce((seed, letter) => Math.imul(seed ^ letter.codePointAt(0)!, 16777619), 2166136261) >>> 0;
export const tintOf = (name: string) => TINTS[seedOf(name) % TINTS.length]!;

export const dishOutline = (sign: string, paper: string) => mixed(sign, paper, 0.24);

export const dishColor = (ingredient: string, card: string, tint: number) => mixed(ingredient, card, tint);
