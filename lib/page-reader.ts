export type RecipePage = { title: string; recipe: string; html: string };
export type PageSnapshot = RecipePage & { photo: string | null; pictures: string[] };

const MAX_HTML = 200_000;
const MAX_RECIPE = 16_000;
const MAX_TITLE = 300;

const isAddress = (value: unknown) => typeof value === 'string' && /^https?:\/\//i.test(value);

export function snapshotOf(message: string): PageSnapshot | null {
  try {
    const { title, recipe, html, photo, pictures } = JSON.parse(message);
    if (![title, recipe, html].every((value) => typeof value === 'string')) return null;
    return {
      title: title.slice(0, MAX_TITLE),
      recipe: recipe.slice(0, MAX_RECIPE),
      html: html.slice(0, MAX_HTML),
      photo: isAddress(photo) ? photo : null,
      pictures: Array.isArray(pictures) ? pictures.map((one) => (isAddress(one) ? one : '')) : [],
    };
  } catch {
    return null;
  }
}

const wordsOf = (html: string) => html.replace(/<[^>]*>/g, '');
export const isNews = (now: RecipePage, before: RecipePage) =>
  now.title !== before.title || now.recipe !== before.recipe || Math.abs(wordsOf(now.html).length - wordsOf(before.html).length) > wordsOf(before.html).length * 0.2;

export const siteOf = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/[/?#].*$/, '');
export const nameOfPage = ({ title, recipe }: RecipePage) => (recipe.match(/^Name: (.+)$/m)?.[1] ?? title.split(/\s+[|–—•-]\s+/)[0]!).trim();

const TRACKING = /^(?:utm_\w+|fbclid|gclid|igshid|igsh|mc_eid|mc_cid|srsltid)(?:=|$)/i;
export function withoutTracking(url: string) {
  const [, address = url, query, hash = ''] = url.match(/^([^?#]*)\?([^#]*)(#.*)?$/) ?? [];
  if (query === undefined) return url;
  const kept = query.split('&').filter((part) => !TRACKING.test(part)).join('&');
  return `${address}${kept && `?${kept}`}${hash}`;
}

export const quietPage = `
  window.alert = window.print = function () {};
  window.confirm = function () { return false; };
  window.prompt = function () { return null; };
  true;
`;

export const readPage = String.raw`(function () {
  var SKIPPED = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|IFRAME|OBJECT|SVG|CANVAS|VIDEO|AUDIO|SELECT|TEXTAREA)$/i;
  var KEPT = ['class', 'id', 'itemprop', 'role', 'aria-label', 'data-testid'];
  var LONGEST_NAME = 100;
  var ROW = 200;
  var PICTURE = { width: 160, height: 100 };
  var SHOWN = { width: 80, height: 60 };
  var NAME = { size: 1.15, weight: 600, length: 90 };

  function isLeftOut(element) {
    return SKIPPED.test(element.tagName) || (element.tagName === 'BUTTON' && !element.hasAttribute('aria-expanded'));
  }
  function tagOf(element) {
    var name = element.tagName.toLowerCase();
    var said = KEPT.map(function (kept) {
      var value = (element.getAttribute(kept) || '').replace(/["<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, LONGEST_NAME);
      return value ? ' ' + kept + '="' + value + '"' : '';
    }).join('');
    return !said && /^(div|span|font|center)$/.test(name) ? null : { open: '<' + name + said + '>', close: '</' + name + '>' };
  }
  function inside(element) {
    if (element.shadowRoot) return element.shadowRoot.childNodes;
    var given = element.tagName === 'SLOT' ? element.assignedNodes({ flatten: true }) : [];
    return given.length ? given : element.childNodes;
  }

  var opening = {};

  function markNames(lines) {
    var letters = {};
    var common = { size: 0, weight: 0 };
    lines.forEach(function (line) {
      var key = line.look.size + '|' + line.look.weight;
      letters[key] = (letters[key] || 0) + line.text.length;
      if (letters[key] > (letters[common.size + '|' + common.weight] || 0)) common = line.look;
    });
    var isSame = function (one, other) { return !!one && one.look.size === other.look.size && one.look.weight === other.look.weight; };
    lines.forEach(function (line, at) {
      var look = line.look;
      var isStrong = (look.weight >= NAME.weight && common.weight < NAME.weight && look.size >= common.size) || (look.size >= common.size * NAME.size && look.weight >= common.weight);
      if (isStrong && !line.isMarked && lines[at + 1] && !isSame(lines[at + 1], line) && !isSame(lines[at - 1], line) && line.text.length <= NAME.length && !/[.!?…,;]$/.test(line.text)) line.around = [{ open: '<h4>', close: '</h4>' }];
    });
  }
  function write(parts) {
    var open = [];
    var html = '';
    parts.forEach(function (part) {
      if (part.tag) return open.push(part);
      if (part.isEnd) {
        var closed = open.pop();
        if (closed.isWritten) html = html.slice(0, -1) + closed.tag.close + '\n';
        return;
      }
      open.forEach(function (one) {
        if (!one.isWritten) html += one.tag.open;
        one.isWritten = true;
      });
      var around = part.around || [];
      html += around.map(function (tag) { return tag.open; }).join('') + part.text + around.slice().reverse().map(function (tag) { return tag.close; }).join('') + '\n';
    });
    return html.trim();
  }

  function read(photo) {
    var parts = [];
    var pictures = [];
    var places = [];
    var names = photo ? [nameOf(photo)] : [];
    var hasWords = false;
    var line = '';
    var isMarked = false;
    var look = null;
    var around = null;

    function add(text, style, tags) {
      if (tags && text.trim()) around = around ? around.filter(function (tag) { return tags.indexOf(tag) >= 0; }) : tags;
      if (style && /\p{L}/u.test(text)) {
        var size = parseFloat(style.fontSize) || 0;
        var weight = parseFloat(style.fontWeight) || 400;
        look = look ? { size: Math.min(size, look.size), weight: Math.min(weight, look.weight) } : { size: size, weight: weight };
      }
      if ((/\d$/.test(line) && /^\p{L}/u.test(text)) || (/\p{L}$/u.test(line) && /^\d/.test(text))) line += ' ';
      line += text;
    }
    function end() {
      var text = line.replace(/[▢☐□]/g, ' ').replace(/\s+/g, ' ').trim();
      if (text) parts.push({ text: text.replace(/</g, '&lt;'), look: look || { size: 0, weight: 0 }, isMarked: isMarked, around: around });
      if (text) hasWords = true;
      parts = parts.concat(places);
      places = [];
      line = '';
      look = around = null;
    }
    function place(image, holder) {
      var picture = pictureOf(image, holder);
      if (!picture || names.indexOf(nameOf(picture.url)) >= 0) return;
      names.push(nameOf(picture.url));
      pictures.push(picture.url);
      var said = (image.getAttribute('alt') || '').replace(/["<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, LONGEST_NAME);
      places.push({ text: '<img ' + pictures.length + ' ' + picture.width + 'x' + picture.height + (said ? ' "' + said + '"' : '') + '>' });
    }
    function walk(element, isInRow, style, tags) {
      var children = inside(element);
      for (var i = 0; i < children.length; i++) {
        var child = children[i];
        if (child.nodeName === 'NOSCRIPT') spareOnes(child).forEach(function (image) { place(image, child); });
        if (child.nodeType === 3) add(child.data, style, tags);
        if (child.nodeType !== 1 || isLeftOut(child)) continue;
        var own = getComputedStyle(child);
        if (own.display === 'none' || own.visibility === 'hidden') continue;
        var tag = child.tagName;
        if (tag === 'IMG') { place(child); continue; }
        if (tag === 'INPUT') { if (/^(number|text)$/.test(child.type) && /^\d/.test(child.value)) add(' ' + child.value + ' ', null, tags); continue; }
        if (tag === 'BR') { if (isInRow) add(' '); else end(); continue; }
        if (tag === 'SUP' && /\d$/.test(line)) add(' ');
        var shown = tagOf(child);
        var isHeading = /^H[1-6]$/.test(tag);
        var isLine = isHeading || (tag === 'LI' && child.textContent.trim().length <= ROW);
        if (isHeading || /^(LI|UL|OL)$/.test(tag) || (!isInRow && !/^(inline|contents|ruby|table-cell)/.test(own.display))) {
          var outer = isMarked;
          end();
          if (shown) parts.push({ tag: shown });
          isMarked = isLine || isInRow;
          walk(child, isLine || isInRow, own, []);
          end();
          if (shown) parts.push({ isEnd: true });
          isMarked = outer;
          continue;
        }
        var isApart = !/^(inline|contents|ruby)/.test(own.display);
        if (isApart) add(' ');
        walk(child, isInRow, own, shown ? tags.concat(shown) : tags);
        if (isApart) add(' ');
      }
    }
    walk(document.body, false, getComputedStyle(document.body), []);
    end();
    markNames(parts.filter(function (part) { return part.look; }));
    return { html: write(parts), pictures: pictures, hasWords: hasWords };
  }

  function nameOf(url) {
    var files = url.replace(/%2F/gi, '/').match(/.*?[^/?&=]+\.(?:jpe?g|png|webp|avif|gif)/gi);
    if (!files) return url;
    var path = files.join('').replace(/(?:[-_]\d+x\d+|-scaled|@\dx)*\.\w+$/, '');
    var name = path.replace(/.*[/?&=]/, '');
    return name.length < 8 ? path : name;
  }
  function addressOf(value) {
    try {
      var url = new URL(value, document.baseURI).href;
      return /^https?:/.test(url) && !/\.svg(\?|$)/.test(url) ? url : '';
    } catch (error) { return ''; }
  }
  function chosenFrom(set) {
    var all = set.split(/,\s+/).map(function (one) {
      var parts = one.trim().split(/\s+/);
      return { url: addressOf(parts[0]), width: parseFloat(parts[1]) * (/x$/.test(parts[1]) ? 400 : 1) || 0 };
    }).filter(function (one) { return one.url; }).sort(function (a, b) { return a.width - b.width; });
    var chosen = all.filter(function (one) { return one.width >= 1000; })[0] || all[all.length - 1];
    return chosen ? chosen.url : '';
  }
  function waitingIn(image) {
    var sources = image.parentElement && image.parentElement.tagName === 'PICTURE' ? [].slice.call(image.parentElement.querySelectorAll('source')) : [];
    var single = '';
    var all = [image].concat(sources);
    for (var i = 0; i < all.length; i++) {
      for (var k = 0; k < all[i].attributes.length; k++) {
        var name = all[i].attributes[k].name;
        var value = all[i].attributes[k].value.trim();
        if (/srcset/i.test(name) && !/^data:/.test(value) && chosenFrom(value)) return chosenFrom(value);
        if (name !== 'src' && /^(https?:\/\/|\/)\S+$|^\S+\.(jpe?g|png|webp|avif)$/i.test(value) && /src|\.(jpe?g|png|webp|avif)/i.test(name + value)) single = single || addressOf(value);
      }
    }
    return single || addressOf(image.getAttribute('src'));
  }
  function sizeOf(image, url) {
    var written = [image.getAttribute('width'), image.getAttribute('height')].map(function (side) { return parseInt(side, 10); });
    if (written[0] > 0 && written[1] > 0) return written;
    var named = url.match(/(\d{2,4})x(\d{2,4})(?!.*\d{2,4}x\d{2,4})/);
    if (named) return [Number(named[1]), Number(named[2])];
    if (!opening[url]) {
      opening[url] = new Image();
      opening[url].src = url;
    }
    return [opening[url].naturalWidth, opening[url].naturalHeight];
  }
  function spareOnes(element) {
    return [].slice.call(new DOMParser().parseFromString(element.innerHTML, 'text/html').images);
  }
  function pictureOf(image, holder) {
    var box = image.getBoundingClientRect();
    var isLoaded = image.naturalWidth > 1;
    var isThere = image.naturalWidth >= PICTURE.width;
    var isWaiting = !isLoaded && box.height < SHOWN.height;
    if (!isWaiting && (box.width < SHOWN.width || (isThere && box.height < SHOWN.height))) return null;
    var link = (holder || image).closest('a[href]');
    if (link && !/\.(jpe?g|png|webp|avif|gif)([?#]|$)/i.test(link.href) && link.href.split('#')[0] !== location.href.split('#')[0]) return null;
    var url = (isThere && addressOf(image.currentSrc)) || waitingIn(image);
    if (!url) return null;
    var size = isThere ? [image.naturalWidth, image.naturalHeight] : sizeOf(image, url);
    if (size[0] > 0 && size[1] > 0) return size[0] < PICTURE.width || size[1] < PICTURE.height ? null : { url: url, width: size[0], height: size[1] };
    if (holder || (!isWaiting && box.width < PICTURE.width)) return null;
    var width = Math.max(Math.round(box.width), PICTURE.width);
    return { url: url, width: width, height: Math.round(box.height >= PICTURE.height ? box.height : width * 2 / 3) };
  }

  function plain(text) {
    var page = new DOMParser().parseFromString(String(text).replace(/<(br|\/p|\/li|\/div)\b[^>]*>/gi, '\n'), 'text/html');
    return page.body.textContent.split('\n').map(function (part) { return part.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  }
  function linesOf(value) {
    if (Array.isArray(value)) return [].concat.apply([], value.map(linesOf));
    if (value && typeof value === 'object') {
      var words = value.itemListElement || value.item || value.text;
      if (!words) return linesOf(value.name);
      var names = plain(value.name || '').filter(function (name) { return typeof words !== 'string' || words.indexOf(name.replace(/[.…]+$/, '')) < 0; });
      return names.map(function (name) { return '# ' + name; }).concat(linesOf(words));
    }
    return typeof value === 'string' || typeof value === 'number' ? plain(value).map(function (line) { return '- ' + line; }) : [];
  }
  function recipesIn(value) {
    if (Array.isArray(value)) return [].concat.apply([], value.map(recipesIn));
    if (!value || typeof value !== 'object') return [];
    var isRecipe = [].concat(value['@type']).some(function (type) { return /(^|[/:])Recipe$/.test(String(type)); });
    return (isRecipe ? [value] : []).concat(recipesIn(Object.keys(value).map(function (key) { return value[key]; })));
  }
  function described() {
    var found = [];
    document.querySelectorAll('script[type*="ld+json" i]').forEach(function (script) {
      try { found = found.concat(recipesIn(JSON.parse(script.textContent.replace(/[\u0000-\u001f]/g, ' ')))); } catch (error) {}
    });
    return found.filter(function (one) { return linesOf(one.recipeIngredient || one.ingredients).length > 0; })[0];
  }
  function linesFrom(recipe) {
    if (!recipe) return '';
    var facts = [['Name', 'name'], ['Yield', 'recipeYield'], ['Category', 'recipeCategory'], ['Time', 'totalTime']].map(function (fact) {
      var said = linesOf(recipe[fact[1]]).map(function (line) { return line.replace(/^[-#] /, ''); });
      said = said.filter(function (one) { return !said.some(function (other) { return other !== one && (' ' + other + ' ').indexOf(' ' + one + ' ') >= 0; }); });
      return said.length ? fact[0] + ': ' + said.join(', ') : '';
    }).filter(Boolean);
    return facts.concat('Ingredients:', linesOf(recipe.recipeIngredient || recipe.ingredients), 'Steps:', linesOf(recipe.recipeInstructions)).join('\n');
  }

  function property(name) {
    var meta = document.querySelector('meta[property="' + name + '"], meta[name="' + name + '"]');
    return meta ? meta.content.trim() : '';
  }
  function photo(recipe) {
    var image = recipe && recipe.image;
    while (Array.isArray(image) || (image && typeof image === 'object')) image = Array.isArray(image) ? image[0] : image.url || image.contentUrl;
    try { return new URL(image || property('og:image'), location.href).href; } catch (error) { return null; }
  }

  var before = '';
  var sent = '';
  var opened = Date.now();
  function isComing(recipe, text) {
    var lines = recipe ? linesOf(recipe.recipeIngredient || recipe.ingredients) : [];
    var there = lines.filter(function (line) {
      var longest = (line.match(/\p{L}+/gu) || ['']).sort(function (a, b) { return b.length - a.length; })[0];
      return text.indexOf(longest) >= 0;
    });
    return there.length < lines.length / 2;
  }
  function look() {
    var time = Date.now() - opened;
    if (!document.body || (document.readyState !== 'complete' && time < (document.readyState === 'loading' ? 8000 : 2500))) return;
    var recipe = described();
    var main = recipe || property('og:image') ? photo(recipe) : null;
    var page = read(main);
    if ((!page.hasWords && !recipe) || (!sent && time < 8000 && isComing(recipe, page.html))) return;
    var said = { title: property('og:title') || document.title, recipe: linesFrom(recipe), html: page.html };
    var now = JSON.stringify([said.title, said.recipe, said.html.replace(/<[^>]*>\n?/g, '')]);
    if ((now === before || (!sent && time > 6000)) && now !== sent) {
      sent = now;
      said.photo = main;
      said.pictures = page.pictures;
      window.ReactNativeWebView.postMessage(JSON.stringify(said));
    }
    before = now;
  }
  if (window.__isRead) return;
  window.__isRead = true;
  setInterval(look, 700);
})();
true;
`;
