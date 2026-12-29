import type { NotesPart } from '@/lib/recipe-notes';

export type EditedPart = NotesPart & { key: string };

const linesOf = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean);
const paragraph = (key: string, text = ''): EditedPart => ({ key, text, kind: 'text' });

/** A tip needs words above it, and without them it is a paragraph. */
export const settled = (parts: EditedPart[]) =>
  parts.map((part, index): EditedPart => (part.kind === 'tip' && !hasTextAbove(parts, index) ? { ...part, kind: 'text' } : part));
const hasTextAbove = (parts: EditedPart[], index: number) => index > 0 && !['heading', 'picture'].includes(parts[index - 1]!.kind);
export const canBeTip = (parts: EditedPart[], key: string) => hasTextAbove(parts, parts.findIndex((part) => part.key === key));

/** Written in one go, so there is something to divide. */
export const hasLongText = (parts: EditedPart[]) => parts.some(({ kind, text }) => kind === 'text' && text.length > 300);

/** A paragraph with its tips, which move together. */
export type PartGroup = { key: string; parts: EditedPart[] };
export function inGroups(parts: EditedPart[]) {
  const groups: PartGroup[] = [];
  for (const part of parts) {
    if (part.kind === 'tip' && groups.length) groups.at(-1)!.parts.push(part);
    else groups.push({ key: part.key, parts: [part] });
  }
  return groups;
}

/** Enter. What is after the caret goes to a new paragraph, and at the very beginning an empty one comes before. */
export const splitPart = (parts: EditedPart[], key: string, at: number, newKey: string) =>
  parts.flatMap((part) => {
    if (part.key !== key) return part;
    const before = part.text.slice(0, at).trim();
    return before ? [{ ...part, text: before }, paragraph(newKey, part.text.slice(at).trimStart())] : [paragraph(newKey), part];
  });

/** Backspace at the beginning. The caret goes to `at` in `key`. */
export function joinPart(parts: EditedPart[], key: string): { parts: EditedPart[]; key: string; at: number } | null {
  const index = parts.findIndex((part) => part.key === key);
  const [previous, part] = [parts[index - 1], parts[index]];
  if (!previous || !part || previous.kind === 'picture') return null;
  const others = (kept: EditedPart) => [...parts.slice(0, index - 1), kept, ...parts.slice(index + 1)];
  if (!previous.text.trim()) return { parts: others(part), key, at: 0 };
  // Between two sentences there has to be a space.
  const text = part.text.trim() ? `${previous.text.trimEnd()} ` : previous.text;
  return { parts: others({ ...previous, text: text + part.text.trim() }), key: previous.key, at: text.length };
}

/** Every pasted line becomes a paragraph, or a tip. */
export function writePart(parts: EditedPart[], key: string, text: string, newKey: () => string) {
  const [first = '', ...others] = text.includes('\n') ? linesOf(text) : [text];
  return parts.flatMap((part) => (part.key === key ? [{ ...part, text: first }, ...others.map((line): EditedPart => ({ key: newKey(), text: line, kind: part.kind === 'tip' ? 'tip' : 'text' }))] : part));
}

/** Once nobody writes in it. An empty one disappears. */
export const tidyPart = (parts: EditedPart[], key: string) =>
  parts.map((part) => (part.key === key ? { ...part, text: part.text.trim() } : part)).filter((part) => part.key !== key || part.text);

/** Puts words in a text with a space where one is needed and a capital letter only where a sentence begins. The caret goes to `at`. */
export function insertWords(text: string, { start, end }: { start: number; end: number }, words: string) {
  const [before, after] = [text.slice(0, start), text.slice(end)];
  const isFirst = /(?:^|[.!?]\s*)$/.test(before);
  const written = `${before}${/\S$/.test(before) ? ' ' : ''}${isFirst ? words.charAt(0).toUpperCase() : words.charAt(0).toLowerCase()}${words.slice(1)}`;
  return { text: `${written}${/^[^\s.,;:!?)]/.test(after) ? ' ' : ''}${after}`, at: written.length };
}
