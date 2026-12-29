import { formatJoinCode, isWhole, writeCode } from './codes';

test('a code is shown in two halves', () => {
  expect(formatJoinCode('K7M4T9')).toBe('K7M-4T9');
  expect(formatJoinCode('NOWAK234')).toBe('NOWA-K234');
});

test.each([
  ['small letters', 'home', 'K7M', 'K7Mk', false, 'K7MK'],
  ['a dash', 'home', 'K7M', 'K7M-', false, 'K7M'],
  ['the rest pasted', 'home', 'K7M', 'K7M4T9', false, 'K7M4T9'],
  ['with the dash', 'home', '', 'k7m-4t9', false, 'K7M4T9'],
  ['another one pasted over the first', 'home', 'ABCDEF', 'ABCDEFK7M-4T9', true, 'K7M4T9'],
  ['the whole invitation', 'home', '', 'W aplikacji wybierz „Mam kod domu” i wpisz K7M-4T9', false, 'K7M4T9'],
  ['an invitation with a long code', 'home', '', 'Wybierz „Mam kod domu” i wpisz NOWA-K234', false, 'NOWAK234'],
  ['a long code sign by sign', 'home', 'NOWAK2', 'NOWAK23', false, 'NOWAK23'],
  ['nothing after a long code', 'home', 'NOWAK234', 'NOWAK2345', false, 'NOWAK234'],
  ['a sign after a wrong code', 'home', 'ABCDEF', 'ABCDEFk', true, 'K'],
  ['removing after a wrong code', 'home', 'ABCDEF', 'ABCDE', true, 'ABCDE'],
  ['only digits', 'email', '48', '48a', false, '48'],
  ['no seventh digit', 'email', '482915', '4829151', false, '482915'],
  ['the whole message', 'email', '', 'Kod: 482915. Działa 10 minut.', false, '482915'],
] as const)('writes %s', (_name, kind, before, text, isWrong, written) => {
  expect(writeCode(kind, before, text, isWrong)).toBe(written);
});

test('knows when a code is whole', () => {
  expect(['ABCDE', 'ABCDEF', 'ABCDEFG', 'ABCDEFGH'].map((code) => isWhole('home', code))).toEqual([false, true, false, true]);
  expect(isWhole('email', '482915')).toBe(true);
});
