export type CodeKind = 'email' | 'home';

export const CODE = 6;
export const LONG_CODE = 8;

export const formatJoinCode = (code: string) => `${code.slice(0, code.length / 2)}-${code.slice(code.length / 2)}`;

export const isWhole = (kind: CodeKind, code: string) => code.length === CODE || (kind === 'home' && code.length === LONG_CODE);

const signsOf = (kind: CodeKind, text: string) => text.toUpperCase().replace(kind === 'email' ? /\D/g : /[^A-Z0-9]/g, '');

export function writeCode(kind: CodeKind, before: string, text: string, isWrong: boolean) {
  const signs = signsOf(kind, text);
  if (signs.length <= CODE) return signs;
  if (signs.length - before.length > 1) return findCode(kind, text.startsWith(before) ? text.slice(before.length) : text);
  return isWrong ? signs.slice(before.length) : signs.slice(0, kind === 'home' ? LONG_CODE : CODE);
}

function findCode(kind: CodeKind, pasted: string) {
  const code = kind === 'email' ? /\d{6}/.exec(pasted)?.[0] : /(?:^|[^A-Z0-9])([A-Z0-9]{4}-?[A-Z0-9]{4})[^A-Z0-9]*$/.exec(pasted.toUpperCase())?.[1];
  return code ? signsOf(kind, code) : signsOf(kind, pasted).slice(-CODE);
}
