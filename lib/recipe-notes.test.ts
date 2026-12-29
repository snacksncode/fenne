/// <reference types="jest" />
import { areSameNotes, readNotes, writeNotes } from './recipe-notes';
import { textLines } from './recipe-text';

const again = (notes: string) => writeNotes(readNotes(notes)!);

it.each([
  ['a plain text', 'Toast the buns.\n\nServe with 1 < 2 chillies & salt.'],
  ['paragraphs and lists', '<html>\n<p>Wymieszaj.<br>Odstaw.</p>\n<ol>\n<li>1. Upiecz &lt;szybko&gt;.</li>\n<li>Podaj</li></ol>\n</html>'],
  ['parts of a recipe', '<p>Nagrzej.</p><h2>Ciasto</h2><p>Zagnieć.</p><h2>Farsz</h2><ol><li>Usmaż.</li></ol>'],
  ['a heading with nothing under it', '<h1>Wymieszaj</h1><p>45 min</p><h1>Podaj</h1>'],
  ['a link', '<p><a href="https://pin.it/5j">https://pin.it/5j</a></p><p>Upiecz.</p>'],
  ['tips', '<p>Zmiksuj.</p><blockquote><p>Krótko.</p><p>2. Na zimno.</p></blockquote><p>Upiecz.</p>'],
  ['a picture', '<p>Zmiksuj.</p><img src="3" width="1200" height="800"><blockquote><p>Zimne.</p></blockquote><p>3</p><img src="4">'],
  ['a note', '<p>Upiecz.</p><h2>Notatki</h2><p>- mniej cukru</p><p></p><p>1. Od babci</p>'],
])('%s mean the same after they were edited', (_, notes) => {
  expect(textLines(again(notes))).toEqual(textLines(notes));
  expect(areSameNotes(readNotes(again(notes))!, readNotes(notes)!)).toBe(true);
});

it('gives everything that was written to edit in one text', () => {
  expect(readNotes('<p>Upiecz.</p><h2>Notatki</h2><p>1. Zimne</p>')).toEqual([{ text: 'Upiecz.', kind: 'text' }, { text: 'Notatki', kind: 'heading' }, { text: '1. Zimne', kind: 'text' }]);
});

it.each([
  '<p>Dodaj <b>dużo</b> soli.</p>',
  '<p>Jak <a href="https://example.com">tutaj</a>.</p>',
  '<p>Upiecz.</p><img src="a.jpg">',
  '<ul data-type="checkbox"><li checked>Sól</li></ul>',
])('leaves alone what plain paragraphs cannot show: %s', (notes) => expect(readNotes(notes)).toBeNull());

it('has nothing to write for a recipe without a text', () => {
  expect(readNotes(null)).toEqual([]);
  expect(writeNotes([{ text: ' ', kind: 'text' }])).toBe('');
});
