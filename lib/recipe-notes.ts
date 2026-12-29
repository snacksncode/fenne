import { textLines, type TextLine } from '@/lib/recipe-text';

/** One line while it is written: a paragraph, the name of a part of the recipe, e.g. "Ciasto", a tip for the paragraph above, or a picture. */
export type NotesPart = Omit<TextLine, 'kind'> & { kind: Exclude<TextLine['kind'], 'link'> };

/** They only divide the text into lines. */
const PLAIN_TAGS = ['html', 'body', 'p', 'div', 'span', 'br', 'ol', 'ul', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'blockquote'];

/** A bold word, a named link or somebody else's picture would be lost in plain paragraphs. */
function isPlain(notes: string) {
  const tags = [...notes.matchAll(/<\/?([a-z][a-z0-9-]*)\b([^>]*)>/gi)];
  if (!tags.every(([, name, rest]) => (PLAIN_TAGS.includes(name!.toLowerCase()) || (/^img$/i.test(name!) && /\ssrc="\w+"/.test(rest!))) && !/data-|checked/i.test(rest!))) return false;
  const links = [...notes.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/gi)];
  return links.length === tags.filter(([tag]) => /^<a\b/i.test(tag)).length && links.every(([, href, text]) => href!.trim() === text!.trim());
}

/** The notes of a recipe as lines to edit one by one. Null when they have something that plain paragraphs do not. */
export const readNotes = (notes: string | null): NotesPart[] | null =>
  isPlain(notes ?? '') ? textLines(notes).map(({ kind, ...line }) => ({ ...line, kind: kind === 'link' ? 'text' : kind })) : null;

const linesOf = (text: string) => text.split(/\s*\n\s*/).map((line) => line.trim()).filter(Boolean);
const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
/** Every line as a paragraph. */
export const toParagraphs = (text: string) => linesOf(text).map((line) => `<p>${escaped(line)}</p>`).join('');

/** The way back, in the form in which an imported recipe comes. */
export const writeNotes = (parts: NotesPart[]) =>
  parts
    .map(({ text, kind, size }) => {
      if (kind === 'picture') return `<img src="${text}" width="${size?.width}" height="${size?.height}">`;
      if (kind === 'text' || !text.trim()) return toParagraphs(text);
      return kind === 'heading' ? `<h2>${escaped(text.trim())}</h2>` : `<blockquote>${toParagraphs(text)}</blockquote>`;
    })
    .join('');

const tidied = (parts: NotesPart[]) => JSON.stringify(parts.flatMap(({ text, kind }) => (text.trim() ? [text.trim(), kind] : [])));
export const areSameNotes = (one: NotesPart[], other: NotesPart[]) => tidied(one) === tidied(other);
