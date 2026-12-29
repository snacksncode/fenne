/// <reference types="jest" />
import { canBeTip, type EditedPart, inGroups, insertWords, joinPart, settled, splitPart, tidyPart, writePart } from './recipe-writing';

const part = (key: string, text: string, kind: EditedPart['kind'] = 'text') => ({ key, text, kind });
const texts = (parts: { text: string }[]) => parts.map(({ text }) => text);
let made = 0;
const newKey = () => `new${++made}`;

describe('Enter', () => {
  const parts = [part('a', 'Zagnieć. Odstaw.'), part('b', 'Upiecz.')];

  it('takes what is after the caret to a new paragraph', () => {
    expect(splitPart(parts, 'a', 8, 'c')).toEqual([part('a', 'Zagnieć.'), part('c', 'Odstaw.'), part('b', 'Upiecz.')]);
    expect(splitPart(parts, 'b', 7, 'c').at(-1)).toEqual(part('c', ''));
  });

  it('at the very beginning makes room for one before', () => {
    expect(splitPart(parts, 'b', 0, 'c')).toEqual([parts[0], part('c', ''), parts[1]]);
  });

  it('after a heading starts a paragraph', () => {
    expect(splitPart([part('a', 'Ciasto', 'heading')], 'a', 6, 'c')).toEqual([part('a', 'Ciasto', 'heading'), part('c', '')]);
  });
});

describe('Backspace at the beginning', () => {
  it('joins the paragraph with the one before and leaves the caret between them', () => {
    expect(joinPart([part('a', 'Zagnieć.'), part('b', 'Odstaw.')], 'b')).toEqual({ parts: [part('a', 'Zagnieć. Odstaw.')], key: 'a', at: 9 });
  });

  it('takes away an empty one, also when it is the one before', () => {
    expect(joinPart([part('a', 'Zagnieć.'), part('b', '')], 'b')).toEqual({ parts: [part('a', 'Zagnieć.')], key: 'a', at: 8 });
    expect(joinPart([part('a', ''), part('b', 'Sos', 'heading')], 'b')).toEqual({ parts: [part('b', 'Sos', 'heading')], key: 'b', at: 0 });
  });

  it('leaves a picture alone', () => expect(joinPart([part('a', '3', 'picture'), part('b', 'Odstaw.')], 'b')).toBeNull());

  it('does nothing in the first one', () => expect(joinPart([part('a', 'Zagnieć.')], 'a')).toBeNull());
});

it('makes a paragraph out of every pasted line', () => {
  const parts = writePart([part('a', ''), part('b', 'Podaj.')], 'a', '1. Pokrój.\n\n2. Usmaż.\r\n- Dopraw.\n', newKey);
  expect(texts(parts)).toEqual(['1. Pokrój.', '2. Usmaż.', '- Dopraw.', 'Podaj.']);
  expect(new Set(parts.map(({ key }) => key)).size).toBe(4);
});

it('drops an empty paragraph once somebody writes elsewhere', () => {
  expect(texts(tidyPart([part('a', ' Pokrój. '), part('b', '')], 'a'))).toEqual(['Pokrój.', '']);
  expect(tidyPart([part('a', ' ')], 'a')).toEqual([]);
});

it.each([
  ['Piecz', 5, 'Piecz 10 minut', 14],
  ['Piecz , potem ostudź', 6, 'Piecz 10 minut, potem ostudź', 14],
  ['Piecz powoli', 6, 'Piecz 10 minut powoli', 14],
  ['', 0, '10 minut', 8],
])('puts a time in "%s"', (text, at, expected, caret) => {
  expect(insertWords(text, { start: at, end: at }, '10 minut')).toEqual({ text: expected, at: caret });
});

describe('a tip', () => {
  const parts = [part('a', 'Ciasto', 'heading'), part('b', 'Zagnieć.'), part('c', 'Krótko.', 'tip'), part('d', 'Upiecz.')];

  it('belongs to the paragraph above it and is one when there is none', () => {
    expect(inGroups(parts).map((group) => group.parts.map(({ key }) => key))).toEqual([['a'], ['b', 'c'], ['d']]);
    expect(['a', 'b', 'd'].map((key) => canBeTip(parts, key))).toEqual([false, false, true]);
    expect(settled(parts)).toEqual(parts);
    expect(settled([part('a', '3', 'picture'), part('b', 'Krótko.', 'tip')])[1]!.kind).toBe('text');
    expect(settled([parts[0]!, parts[2]!, part('e', 'Zimnymi rękami.', 'tip')])).toEqual([parts[0], part('c', 'Krótko.'), part('e', 'Zimnymi rękami.', 'tip')]);
  });

  it('is followed by a paragraph after Enter, and a pasted list makes more tips', () => {
    expect(splitPart(parts, 'c', 7, 'e')[3]).toEqual(part('e', ''));
    expect(writePart(parts, 'c', 'Krótko.\nZimno.', newKey).map(({ kind }) => kind)).toEqual(['heading', 'text', 'tip', 'tip', 'text']);
  });
});

it('writes an ingredient with a capital letter only at the beginning of a sentence', () => {
  const written = (text: string) => insertWords(text, { start: text.length, end: text.length }, 'Masło').text;
  expect(['', 'Dodaj', 'Wymieszaj. '].map(written)).toEqual(['Masło', 'Dodaj masło', 'Wymieszaj. Masło']);
});
