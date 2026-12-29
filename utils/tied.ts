/** Keeps "z", "i" or "w" with the next word, so that no line ends with one letter. */
export const tied = (text: string) => text.replace(/(^|[\s ])(\p{L})\s+/gu, '$1$2 ');
