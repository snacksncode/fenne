/** `email` is the one from the message, six digits. `home` lets into a household. */
export type CodeKind = 'email' | 'home';

export const CODE = 6;
/** Older households may still have such a code. */
export const LONG_CODE = 8;

/** In two parts, so that it is easy to read aloud: "K7M-4T9". The server ignores the dash. */
export const formatJoinCode = (code: string) => `${code.slice(0, code.length / 2)}-${code.slice(code.length / 2)}`;

export const isWhole = (kind: CodeKind, code: string) => code.length === CODE || (kind === 'home' && code.length === LONG_CODE);

const signsOf = (kind: CodeKind, text: string) => text.toUpperCase().replace(kind === 'email' ? /\D/g : /[^A-Z0-9]/g, '');

/** What is written after the field has changed from `before` to `text`. After a wrong code the next sign begins a new one. */
export function writeCode(kind: CodeKind, before: string, text: string, isWrong: boolean) {
  const signs = signsOf(kind, text);
  if (signs.length <= CODE) return signs;
  if (signs.length - before.length > 1) return findCode(kind, text.startsWith(before) ? text.slice(before.length) : text);
  return isWrong ? signs.slice(before.length) : signs.slice(0, kind === 'home' ? LONG_CODE : CODE);
}

/** In what was pasted, which may be the whole message. An invitation ends with its code. */
function findCode(kind: CodeKind, pasted: string) {
  const code = kind === 'email' ? /\d{6}/.exec(pasted)?.[0] : /(?:^|[^A-Z0-9])([A-Z0-9]{4}-?[A-Z0-9]{4})[^A-Z0-9]*$/.exec(pasted.toUpperCase())?.[1];
  return code ? signsOf(kind, code) : signsOf(kind, pasted).slice(-CODE);
}
