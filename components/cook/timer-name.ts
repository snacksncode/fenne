import type { Timer } from '@/lib/recipe-text';

const around = (text: string, time: string, at: number, ends: RegExp) => {
  const before = text.slice(0, at).split(ends).at(-1)!;
  const after = text.slice(at + time.length).split(ends)[0]!;
  return `${before}${time}${after}`.trim();
};
export const nameOf = ({ text: time, start }: Pick<Timer, 'text' | 'start'>, text: string) => {
  const clause = around(text, time, start, /[,;]\s|[.!?](?:\s|$)|(?<=\s)(?:–|-|i|oraz|potem|and|then)\s/);
  return clause === time ? around(text, time, start, /[.!?](?:\s|$)/) : clause;
};
