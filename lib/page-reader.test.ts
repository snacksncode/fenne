/// <reference types="jest" />
import { JSDOM } from 'jsdom';
import { isNews, nameOfPage, quietPage, readPage, siteOf, snapshotOf, withoutTracking } from './page-reader';

const message = (page: object) => JSON.stringify({ title: '', recipe: '', html: '', photo: null, ...page });

describe('in a page', () => {
  /** `look` is what the page does all the time. It speaks when nothing has changed since the last time. */
  async function open(body: string, head = '') {
    // Without the style everything here is a block, and nothing has a size.
    const { window } = new JSDOM(`<head>${head}<style>a, b, span, sub, sup { display: inline }</style></head><body>${body}</body>`, { url: 'https://blog.pl/leczo', runScripts: 'outside-only' });
    await new Promise((done) => window.addEventListener('load', done));
    const sent: string[] = [];
    let look = () => {};
    window.Element.prototype.getBoundingClientRect = function (this: HTMLElement) {
      return { width: Number(this.dataset.width ?? 361), height: Number(this.dataset.height ?? 240) } as DOMRect;
    };
    Object.assign(window, {
      ReactNativeWebView: { postMessage: (text: string) => sent.push(text) },
      setInterval: (task: () => void) => { look = task; },
    });
    window.eval(quietPage + readPage);
    look();
    look();
    return { window, sent, look, ...(sent.length ? snapshotOf(sent.at(-1)!)! : { title: '', recipe: '', html: '', photo: null, pictures: [] }) };
  }

  /** What a page says, without its elements. */
  const linesOf = (html: string) => html.replace(/<(?!img)[^>]*>/g, '').split('\n');

  it('takes everything that is shown, line by line', async () => {
    const { title, html, photo } = await open(
      `<header><a href="/">Blog</a></header>
      <nav><a href="/zupy">Zupy</a></nav>
      <main><h1>Leczo</h1><p>Proste i <b>dobre</b>.<br>Na obiad.</p>
        <h2>Składniki</h2><ul><li><p>4 <a href="/papryka">papryki</a></p></li><li><span>1</span><span>szklanka</span> wody</li><li>1<sup>1</sup>/<sub>2</sub> cebuli</li></ul>
        <p style="display:none">Ukryte</p><button>Drukuj</button><button aria-expanded="true">Na sos</button><p>Porcje<input value="4"><input value="Szukaj"></p><script>var a = 'kod';</script>
        <table><tr><td>Mąka</td><td>200 g</td></tr></table></main>
      <footer>Kontakt</footer>`,
      '<title>Leczo - Blog</title><meta property="og:image" content="/leczo.jpg">'
    );
    expect(title).toBe('Leczo - Blog');
    expect(photo).toBe('https://blog.pl/leczo.jpg');
    expect(html.split('\n')).toEqual([
      '<header><a>Blog</a></header>', '<nav><a>Zupy</a></nav>', '<main><h1>Leczo</h1>', '<p>Proste i dobre.', 'Na obiad.</p>', '<h2>Składniki</h2>',
      '<ul><li><p>4 papryki</p></li>', '<li>1 szklanka wody</li>', '<li>1 1/2 cebuli</li></ul>', '<button>Na sos</button>', '<p>Porcje 4</p>', '<table><tbody><tr>Mąka 200 g</tr></tbody></table></main>', '<footer>Kontakt</footer>',
    ]);
  });

  it('keeps what the elements say about their words', async () => {
    const { html } = await open('<div class="wrap" style="color: red"><div><div id="step1" class="step  name">Krok "1"</div><a href="/x" class="tag"><span></span>ser</a></div></div><div class="empty"><p> </p></div>');
    expect(html).toBe('<div class="wrap"><div class="step name" id="step1">Krok "1"</div>\n<a class="tag">ser</a></div>');
  });

  it('reads a row of a list as one line, and a step in a list with its paragraphs', async () => {
    const long = 'Wymieszaj mąkę z jajkami i cukrem. '.repeat(6).trim();
    const { html } = await open(`<ul><li>Ciasto<ul><li>200 g <div>mąki</div></li><li>2 jajka</li></ul></li></ul><ol><li><h3>Krok 1</h3><p>${long}</p><p>Upiecz.</p></li></ol>`);
    expect(linesOf(html)).toEqual(['Ciasto', '200 g mąki', '2 jajka', 'Krok 1', long, 'Upiecz.']);
  });

  it('knows the name of a step from its look', async () => {
    const step = (name: string) => `<div style="font-weight: 700; font-size: 20px">${name}</div><p style="font-weight: 400; font-size: 16px">Pokrój paprykę i duś ją dwadzieścia minut.</p>`;
    const { html } = await open(`${step('Krok 1: Duszenie')}${step('Gotowe!')}<p style="font-weight: 700; font-size: 16px">sól</p><p style="font-weight: 700; font-size: 16px">pieprz</p>`);
    expect(html.match(/<h4>.*?<\/h4>/g)).toEqual(['<h4>Krok 1: Duszenie</h4>']);
  });

  it('remembers where the pictures of the recipe stand', async () => {
    const size = 'width="1200" height="800"';
    const { html, pictures } = await open(
      `<img src="/leczo-300x200.jpg" ${size}><img src="/1.jpg" alt=" Pokrojona  &quot;papryka&quot;" ${size}><img src="/inne/1.jpg" ${size}>
      <ol><li><img data-lazy-src="/krok-pierwszy.jpg" src="data:image/gif;base64,AAAA" ${size}> Pokrój paprykę.</li><li>Duś.</li></ol>
      <p>Podaj.</p><picture><source data-srcset="/m.webp 400w, /d.webp 1100w, /o.webp 3000w"><img ${size}></picture>
      <img src="/krok-pierwszy-1024x683.jpg?w=5" ${size}><img src="/buzia.jpg" data-width="60">
      <a href="/bigos"><img src="/bigos-na-obiad.jpg" ${size}></a><a href="/talerz-z-leczo.png"><img src="/talerz-z-leczo.png" ${size}></a>`,
      '<meta property="og:image" content="https://blog.pl/leczo.jpg">'
    );
    expect(linesOf(html)).toEqual(['<img 1 1200x800 "Pokrojona papryka">', '<img 2 1200x800>', 'Pokrój paprykę.', '<img 3 1200x800>', 'Duś.', 'Podaj.', '<img 4 1200x800>', '<img 5 1200x800>']);
    expect(pictures.map((url) => url.replace('https://blog.pl', ''))).toEqual(['/1.jpg', '/inne/1.jpg', '/krok-pierwszy.jpg', '/d.webp', '/talerz-z-leczo.png']);
  });

  it('takes a picture that has not come yet, because nobody has scrolled to it', async () => {
    const { html, pictures } = await open('<p>Pokrój.</p><img data-src="/krok-drugi-1080x1385.jpg" data-height="0"><img data-src="/krok-trzeci.jpg" width="900" height="600" data-height="0"><img data-src="/znak-32x32.png" data-height="0">');
    expect(linesOf(html)).toEqual(['Pokrój.', '<img 1 1080x1385>', '<img 2 900x600>']);
    expect(pictures).toEqual(['https://blog.pl/krok-drugi-1080x1385.jpg', 'https://blog.pl/krok-trzeci.jpg']);
  });

  it('takes the small pictures next to the steps, also those kept for browsers without scripts', async () => {
    const { html, pictures } = await open(
      `<div><div data-width="116" data-height="87"></div><noscript><img src="//zdjecia.pl/ciasto-krok-1.jpg" width="480" height="360" alt="Krok 1"></noscript><p>Utrzyj masło.</p></div>
      <div><img src="/ciasto-krok-2.jpg" width="480" height="360" data-width="116" data-height="87"><noscript><img src="/ciasto-krok-2.jpg" width="480" height="360"></noscript><p>Dodaj jajka.</p></div>
      <img src="/autorka-zdjecie.jpg" width="96" height="96" data-width="96" data-height="96"><img src="/nieznany-rozmiar.jpg" data-width="96" data-height="96">
      <noscript><img src="https://licznik.pl/wizyta?id=1" width="1" height="1"><img src="https://licznik.pl/wizyta?id=2"></noscript><a href="/bigos"><noscript><img src="/bigos-na-obiad.jpg" width="480" height="360"></noscript></a>`
    );
    expect(linesOf(html)).toEqual(['<img 1 480x360 "Krok 1">', 'Utrzyj masło.', '<img 2 480x360>', 'Dodaj jajka.']);
    expect(pictures).toEqual(['https://zdjecia.pl/ciasto-krok-1.jpg', 'https://blog.pl/ciasto-krok-2.jpg']);
  });

  it('reads what a component shows', async () => {
    const { window, sent, look } = await open('<p>Leczo</p><x-portions><p>4 papryki</p></x-portions>');
    window.document.querySelector('x-portions')!.attachShadow({ mode: 'open' }).innerHTML = '<p>Porcje</p><p>4</p><slot></slot>';
    look();
    look();
    expect(linesOf(snapshotOf(sent.at(-1)!)!.html)).toEqual(['Leczo', 'Porcje', '4', '4 papryki']);
  });

  it('keeps the words as they are', async () => {
    const { html } = await open('<ol><li>Piecz ~20 min w 180°C [góra-dół]</li><li>*Opcjonalnie*: sól &amp; 1_2 <b>&lt;łyżki&gt;</b></li></ol><p>1. Podaj</p>');
    expect(html).toBe('<ol><li>Piecz ~20 min w 180°C [góra-dół]</li>\n<li>*Opcjonalnie*: sól & 1_2 &lt;łyżki></li></ol>\n<p>1. Podaj</p>');
  });

  it('waits for ingredients that the page describes and does not show yet', async () => {
    const described = `<script type="application/ld+json">${JSON.stringify({ '@type': 'Recipe', name: 'Leczo', recipeIngredient: ['4 papryki', '2 cebule'] })}</script>`;
    const { window, sent, look } = await open('<p>Wczytywanie</p>', described);
    expect(sent).toEqual([]);
    window.document.body.innerHTML = '<p>Leczo</p><p>4 papryki</p><p>2 cebule</p>';
    look();
    look();
    expect(linesOf(snapshotOf(sent.at(-1)!)!.html)).toEqual(['Leczo', '4 papryki', '2 cebule']);
  });

  it('takes what a page describes for search engines', async () => {
    const described = {
      '@graph': [{ '@type': 'WebPage' }, {
        '@type': ['Recipe'], name: 'Chili', recipeYield: ['4', '4 servings'], image: [{ url: 'https://example.com/chili.jpg' }],
        recipeIngredient: ['1 lb beef', '2 cups beans &amp; corn'],
        recipeInstructions: [{ '@type': 'HowToSection', name: 'Sauce', itemListElement: [{ '@type': 'HowToStep', name: 'Frying', text: '<p>Fry.</p><p>Stir.</p>' }, { '@type': 'HowToStep', name: 'Serve it…', text: 'Serve it warm.' }] }],
      }],
    };
    const { recipe, photo } = await open('<p>1 lb beef</p><p>2 cups beans</p>', `<script type="application/ld+json">${JSON.stringify(described)}</script>`);
    expect(recipe.split('\n')).toEqual([
      'Name: Chili', 'Yield: 4 servings', 'Ingredients:', '- 1 lb beef', '- 2 cups beans & corn', 'Steps:', '# Sauce', '# Frying', '- Fry.', '- Stir.', '- Serve it warm.',
    ]);
    expect(photo).toBe('https://example.com/chili.jpg');
  });

  it('says it again only when the page has changed', async () => {
    const { window, sent, look } = await open('<p>Czy jesteś robotem?</p>');
    look();
    expect(sent).toHaveLength(1);
    window.document.body.innerHTML = '<p>Leczo</p>';
    look();
    look();
    expect(sent.map((one) => linesOf(snapshotOf(one)!.html))).toEqual([['Czy jesteś robotem?'], ['Leczo']]);
  });

  it('cannot ask questions over the app', async () => {
    const { window } = await open('');
    expect(window.confirm('Powiadomienia?')).toBe(false);
    expect(window.prompt('Imię?')).toBeNull();
  });
});

describe('what a page says', () => {
  it('is new when somebody was let in or the rest has come, and not when a clock ticks', () => {
    const page = { title: 'Leczo', recipe: '', html: '<p>Minęło 10 sekund</p>' };
    expect(isNews({ ...page, html: '<p class="another-look-of-the-clock">Minęło 11 sekund</p>' }, page)).toBe(false);
    expect(isNews({ ...page, title: 'Zaloguj' }, page)).toBe(true);
    expect(isNews({ ...page, recipe: 'Name: Leczo' }, page)).toBe(true);
    expect(isNews({ ...page, html: `${page.html}\n4 papryki, 2 cebule` }, page)).toBe(true);
  });

  it('has an end', () => expect(snapshotOf(message({ html: 'a'.repeat(250_000) }))!.html).toHaveLength(200_000));

  it('is not trusted', () => {
    expect(snapshotOf('cześć')).toBeNull();
    expect(snapshotOf('{"title":1}')).toBeNull();
    expect(snapshotOf('null')).toBeNull();
    expect(snapshotOf(message({ photo: 'file:///etc/passwd' }))!.photo).toBeNull();
    expect(snapshotOf(message({ pictures: ['file:///etc/passwd', 'https://a.pl/1.jpg'] }))!.pictures).toEqual(['', 'https://a.pl/1.jpg']);
  });
});

it.each([
  ['https://a.pl/leczo?utm_source=x&id=4&fbclid=abc#top', 'https://a.pl/leczo?id=4#top'],
  ['https://a.pl/leczo?igsh=abc', 'https://a.pl/leczo'],
  ['https://a.pl/leczo', 'https://a.pl/leczo'],
])('forgets who shared %s', (url, clean) => expect(withoutTracking(url)).toBe(clean));

it('names a page by its recipe, or by its title without the name of the site', () => {
  expect(nameOfPage({ title: 'Leczo | Blog', recipe: 'Name: Leczo z papryki\nYield: 4', html: '' })).toBe('Leczo z papryki');
  expect(nameOfPage({ title: 'Barszcz biało-czerwony - Blog', recipe: '', html: '' })).toBe('Barszcz biało-czerwony');
  expect(siteOf('https://www.kwestiasmaku.com/przepis/leczo?x=1')).toBe('kwestiasmaku.com');
});
