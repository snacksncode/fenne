/// <reference types="jest" />
import { findTimers, linkInNotes, recipeText, textLines } from './recipe-text';

const texts = (notes: string | null) => textLines(notes).map(({ text }) => text);
const kinds = (notes: string) => textLines(notes).map(({ kind, text }) => [kind, text]);

describe('the text of a recipe', () => {
  it('comes from paragraphs, lists and line breaks, and a list keeps its signs', () => {
    const notes = '<html>\n<p>Wymieszaj <b>mąkę</b> &amp; wodę.<br>Odstaw.</p>\n<ol>\n<li>Upiecz.</li>\n<li><p>Podaj.</p></li>\n</ol>\n<ul><li>Zimne</li></ul></html>';
    expect(texts(notes)).toEqual(['Wymieszaj mąkę & wodę.', 'Odstaw.', '1. Upiecz.', '2. Podaj.', '• Zimne']);
    expect(texts('<ol><li>1. Upiecz.</li></ol><ul><li>- Zimne</li></ul>')).toEqual(['1. Upiecz.', '- Zimne']);
  });

  it('comes from the lines of a plain text, as it was written', () => {
    expect(texts('1. Toast the buns.\n\n- Warm the pesto.\r\n  \nServe with 1 < 2 chillies.')).toEqual(['1. Toast the buns.', '- Warm the pesto.', 'Serve with 1 < 2 chillies.']);
    expect([texts(null), texts(''), texts('<p></p>')]).toEqual([[], [], []]);
  });

  it('decodes what the editor and imports write as entities', () => {
    expect(texts('<p>Dodaj&nbsp;s&oacute;l &#8211; 180&deg; &lt;szybko&gt; &#x142;</p>')).toEqual(['Dodaj sól – 180° <szybko> ł']);
  });

  it('has headings, also over the notes, and tips under their paragraphs', () => {
    expect(kinds('<blockquote>Najpierw.</blockquote><p>Zmiksuj.</p>\n<blockquote>\nKrótko.\n<p>Zimno.</p>\n</blockquote>\n<h2><b>Notatki</b></h2><blockquote>Na 4 porcje.</blockquote>')).toEqual([
      ['text', 'Najpierw.'], ['text', 'Zmiksuj.'], ['tip', 'Krótko.'], ['tip', 'Zimno.'], ['heading', 'Notatki'], ['text', 'Na 4 porcje.'],
    ]);
  });

  it('is read without the link that is shown apart', () => {
    const notes = '<p><a href="https://pin.it/5j">https://pin.it/5j</a></p><p>Upiecz.</p>';
    expect(recipeText(notes, 'https://pin.it/5j').map(({ kind }) => kind)).toEqual(['text']);
    expect(recipeText(notes).map(({ kind }) => kind)).toEqual(['link', 'text']);
  });

  it('has a key for every paragraph also when two are the same, and knows what they are a part of', () => {
    expect(recipeText('Wymieszaj.\nUpiecz.\nWymieszaj.').map(({ key }) => key)).toEqual(['Wymieszaj.', 'Upiecz.', 'Wymieszaj.\n1']);
    expect(recipeText('<h2>Sos</h2><p>Duś 15 min.</p>').at(-1)).toEqual({
      key: 'Duś 15 min.', kind: 'text', section: 'Sos', text: 'Duś 15 min.', timers: [{ start: 4, text: '15 min', seconds: 900, maxSeconds: null }],
    });
  });
});

it('finds the link to what is not written down', () => {
  expect(linkInNotes('<p>Pyszne</p><p><a href="https://pin.it/5j">https://pin.it/5j</a></p>')).toBe('https://pin.it/5j');
  expect([linkInNotes('<p>Upiecz.</p>'), linkInNotes(null)]).toEqual([null, null]);
});

describe('timers', () => {
  const minutes = (text: string) =>
    findTimers(text).map(({ seconds, maxSeconds }) => (maxSeconds ? [seconds / 60, maxSeconds / 60] : seconds / 60));

  it.each([
    ['Gotuj 15 min', [15]],
    ['Duś 1–2 godz. na małym ogniu', [[60, 120]]],
    ['Smaż 10-12 minut', [[10, 12]]],
    ['Piecz 20 do 25 minut', [[20, 25]]],
    ['Bake for 1 to 2 hours', [[60, 120]]],
    ['Piecz 1,5 godziny', [90]],
    ['Bake for 1 ½ hours', [90]],
    ['Bake for 1 1/2 hours', [90]],
    ['Piecz 1 godz. 30 min', [90]],
    ['Bake 1 hour and 15 minutes', [75]],
    ['Bake 1h30', [90]],
    ['Podgrzej 30 sekund', [0.5]],
    ['Odstaw na pół godziny', [30]],
    ['Gotuj półtorej godziny', [90]],
    ['Odstaw na godzinę', [60]],
    ['Rest for half an hour', [30]],
    ['Rest for an hour', [60]],
    ['Smaż 3 minuty, potem duś 1 h.', [3, 60]],
    ['Smaż po 2 min z każdej strony', [2]],
    ['Wyjmij po 45 - 50 minutach', [[45, 50]]],
    ['Zamieszaj po 30 sekundach', [0.5]],
    ['Między 10 a 15 minutami', [15]],
    ['Zajrzyj po 2 godzinach', [120]],
    ['Zdejmij po 1,5 godzinie', [90]],
    ['Wyjmij po godzinie', [60]],
    ['Wyjmij po półgodzinie', [30]],
    ['Zdejmij po półtorej godzinie', [90]],
    ['Odstaw na kwadrans', [15]],
    ['Po kwadransie zamieszaj', [15]],
    ['Piecz 3 kwadranse', [45]],
    ['Smaż przez pięć minut', [5]],
    ['Po dziesięciu minutach dodaj czosnek', [10]],
    ['Duś dwadzieścia pięć minut', [25]],
    ['Smaż dwie-trzy minuty', [[2, 3]]],
    ['Duś kolejne dwie godziny', [120]],
    ['Simmer for forty-five minutes', [45]],
  ])('%s', (text, expected) => expect(minutes(text)).toEqual(expected));

  it.each(['Dodaj 15 minitortilli', 'Piecz w 180 stopniach', 'Pokrój 2 hamburgery', 'Dodaj 200 ml wody', 'Ugotuj 3 ziemniaki', 'Zjedz za 2 dni', 'Kilka godzin wcześniej', 'Podaj o godzinie obiadu', 'Smaż kilka minut', 'Dodaj dwie minimarchewki'])(
    'finds none in "%s"', (text) => expect(minutes(text)).toEqual([])
  );

  it('point to their place in the text', () => {
    const text = 'Duś 1–2 godz. i smaż 5 min.';
    const found = findTimers(text);
    expect(found.map((timer) => timer.text)).toEqual(['1–2 godz.', '5 min']);
    found.forEach((timer) => expect(text.slice(timer.start, timer.start + timer.text.length)).toBe(timer.text));
  });
});
