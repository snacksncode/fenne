/// <reference types="jest" />
import { findTimers, linkInNotes, recipeSteps } from './recipe-steps';

const texts = (notes: string | null) => recipeSteps(notes).map(({ text }) => text);

describe('steps', () => {
  it('come from paragraphs, lists and line breaks', () => {
    const notes = '<html>\n<p>Wymieszaj <b>mąkę</b> &amp; wodę.<br>Odstaw.</p>\n<ol>\n<li>Upiecz.</li>\n<li><p>Podaj.</p></li>\n</ol>\n</html>';
    expect(texts(notes)).toEqual(['Wymieszaj mąkę & wodę.', 'Odstaw.', 'Upiecz.', 'Podaj.']);
  });

  it('come from the lines of a plain text', () => {
    expect(texts('Toast the buns.\n\nWarm the pesto.\r\n  \nServe with 1 < 2 chillies.')).toEqual([
      'Toast the buns.', 'Warm the pesto.', 'Serve with 1 < 2 chillies.',
    ]);
  });

  it('have no numbers and bullets of their own', () => {
    expect(texts('1. Pokrój.\n2) Usmaż.\n- Dopraw.\n• Podaj.\nKrok 5: Zjedz.\n1.5 kg mięsa pokrój.\n3 jajka ubij.')).toEqual([
      'Pokrój.', 'Usmaż.', 'Dopraw.', 'Podaj.', 'Zjedz.', '1.5 kg mięsa pokrój.', '3 jajka ubij.',
    ]);
  });

  it('decode what the editor and imports write as entities', () => {
    expect(texts('<p>Dodaj&nbsp;s&oacute;l &#8211; 180&deg; &lt;szybko&gt; &#x142;</p>')).toEqual(['Dodaj sól – 180° <szybko> ł']);
  });

  it('leave out links alone and empty notes', () => {
    expect(texts('<html>\n<p><a href="https://pin.it/5j">https://pin.it/5j</a></p>\n<p>Upiecz.</p></html>')).toEqual(['Upiecz.']);
    expect([recipeSteps(null), recipeSteps(''), recipeSteps('<p></p>')]).toEqual([[], [], []]);
  });

  it('know the heading above them', () => {
    const notes = '<p>Nagrzej piekarnik.</p><h2>Ciasto</h2><p>Zagnieć.</p><p>Odstaw.</p><h2>1. <b>Farsz</b></h2><ol><li>Usmaż.</li></ol>';
    expect(recipeSteps(notes).map(({ section, text }) => [section, text])).toEqual([
      [null, 'Nagrzej piekarnik.'], ['Ciasto', 'Zagnieć.'], ['Ciasto', 'Odstaw.'], ['Farsz', 'Usmaż.'],
    ]);
  });

  it('are also headings with nothing under them', () => {
    const notes = '<h1>Wymieszaj</h1><h1>Upiecz</h1><p>45 min</p><h1>Podaj</h1><h1></h1>';
    expect(recipeSteps(notes).map(({ section, text }) => [section, text])).toEqual([
      [null, 'Wymieszaj'], ['Upiecz', '45 min'], [null, 'Podaj'],
    ]);
  });

  it('carry their timers', () => {
    expect(recipeSteps('<p>Piecz 15 min.</p>')).toEqual([
      { section: null, text: 'Piecz 15 min.', timers: [{ start: 6, text: '15 min', seconds: 900, maxSeconds: null }] },
    ]);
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
  ])('%s', (text, expected) => expect(minutes(text)).toEqual(expected));

  it.each(['Dodaj 15 minitortilli', 'Piecz w 180 stopniach', 'Pokrój 2 hamburgery', 'Dodaj 200 ml wody', 'Ugotuj 3 ziemniaki', 'Zjedz za 2 dni'])(
    'finds none in "%s"', (text) => expect(minutes(text)).toEqual([])
  );

  it('point to their place in the text', () => {
    const text = 'Duś 1–2 godz. i smaż 5 min.';
    const found = findTimers(text);
    expect(found.map((timer) => timer.text)).toEqual(['1–2 godz.', '5 min']);
    found.forEach((timer) => expect(text.slice(timer.start, timer.start + timer.text.length)).toBe(timer.text));
  });
});
