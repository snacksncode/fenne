/**
 * Cuts the ending of a word, so that "mąki pszennej" and "mąka pszenna" compare as equal. It is rough: the result only
 * has to be the same for the forms of one word. The server's RecipeImport::WordStem does it the same way.
 */
const PLAIN: Record<string, string> = { ó: 'o', ś: 's', ć: 'c', ń: 'n', ź: 'z' };
const POLISH_ENDING = /(?<=\p{L}{3})(?:ego|emu|ych|ich|ymi|imi|ami|ach|ow|om|em|ej|ie|ii|ia|iu|[aąeęiouy])$/u;

export const stemPolish = (word: string) =>
  word
    .replace(/[óśćńź]/g, (letter) => PLAIN[letter])
    .replace(POLISH_ENDING, '')
    .replace(/i$/, '')
    .replace(/(?<=\p{L}{2})i?e(?=[ckmłlnrtw]$)/u, '');

export const stemEnglish = (word: string) =>
  word
    .replace(/^leaves$/, 'leaf')
    .replace(/ies$/, 'y')
    .replace(/(?<=ch|sh|ss|x|o)es$/, '')
    .replace(/(?<=\p{L}{2}[^su])s$/u, '');

/** The same for a whole name, whatever the order of its words. */
export const stemKey = (name: string, stem: (word: string) => string) =>
  (name.toLowerCase().match(/\d+(?:[.,]\d+)?%?|\p{L}+/gu) ?? []).map(stem).sort().join(' ');
