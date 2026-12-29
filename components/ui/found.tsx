import { Fragment } from 'react';
import { Text } from 'react-native';
import { useColors } from '@/hooks/use-styles';
import { nameKey } from '@/utils/name-key';
import { startsAlmostWith } from '@/utils/product-search';

type Fits = (word: string, token: string) => boolean;
const startsWith: Fits = (word, token) => word.startsWith(token);
const tokensOf = (query: string) => nameKey(query).split(' ').filter(Boolean);
const wordsOf = (name: string) => name.split(/([\s ,()/-]+)/);
const isIn = (name: string, tokens: string[], fits: Fits) => tokens.every((token) => wordsOf(name).some((word) => fits(nameKey(word), token)));

/** Every written word begins some word of the name, in any order. One wrong letter is allowed only when nothing fits without it. */
export function findByName<T extends { name: string }>(all: T[], query: string): T[] {
  const tokens = tokensOf(query);
  const exact = all.filter(({ name }) => isIn(name, tokens, startsWith));
  return exact.length > 0 ? exact : all.filter(({ name }) => isIn(name, tokens, startsAlmostWith));
}

/** Shows why a name was found: the written letters stay in the full color, or the whole word when one of them was wrong. The rest is quieter. */
export function FoundName({ children, query = '', color, quiet }: { children: string; query?: string; /** Both are for a name that is not on paper. */ color?: string; quiet?: string }) {
  const c = useColors();
  const tokens = tokensOf(query);
  if (tokens.length === 0) return children;
  const found = wordsOf(children).map((word, index) => {
    const key = nameKey(word);
    if (!key) return <Fragment key={index}>{word}</Fragment>;
    const written = Math.max(0, ...tokens.filter((token) => key.startsWith(token)).map((token) => token.length));
    const length = written || (tokens.some((token) => startsAlmostWith(key, token)) ? word.length : 0);
    if (!length) return <Fragment key={index}>{word}</Fragment>;
    return <Fragment key={index}><Text style={{ color: color ?? c.onSurface }}>{word.slice(0, length)}</Text>{word.slice(length)}</Fragment>;
  });
  return <Text style={{ color: quiet ?? c.onSurfaceMuted }}>{found}</Text>;
}
