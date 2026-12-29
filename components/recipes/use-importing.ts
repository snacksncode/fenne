import * as Clipboard from 'expo-clipboard';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Keyboard } from 'react-native';
import type { ReadPage } from '@/components/recipes/page-view';
import { type PhotoProblem, pickPhotos } from '@/components/recipes/pick-photos';
import type { PhotoSource } from '@/components/ui/photo-source-sheet';
import { type ImportedRecipeDTO, type ImportProgress, preparePhotos, useImportRecipe } from '@/data/recipes';
import { errorMessage } from '@/i18n/error-messages';
import { againWhenBack } from '@/lib/again-when-back';
import { haptics } from '@/lib/haptics';
import { MAX_PHOTOS, photoToRead } from '@/lib/import-photos';
import { MAX_IMPORT, takeLink } from '@/lib/import-source';
import { go } from '@/lib/navigation';
import { isNews } from '@/lib/page-reader';
import { draftByHand, draftFromImport, newPictures, passImported, type RecipeDraft } from '@/lib/recipe-draft';
import { forgetShared, type Shared, useSharedThing } from '@/lib/shared';

type Written = { text: string; link?: string };
/** The page of the link. It opens as soon as there is one, out of sight, so that it is ready before anybody wants to import it. `asks`: it lets nobody in without a person. */
export type Page = { url: string; state: 'opening' | 'asks' | 'failed'; read?: undefined } | { url: string; state: 'read'; read: ReadPage };
/** How many times one address is read by itself, because what it says has changed. After that somebody has to want it. */
const MAX_TRIES = 3;
/** What somebody waits for: the page, what they have to click on it, or the recipe. */
type Stage = 'opening' | 'page' | 'reading';
/** `nothing` was put in, or there is no recipe: the request has failed, the page has not opened, or what was sent has none. */
type Problem = { nothing: PhotoProblem | 'import_nothing' } | { error: unknown } | { refusal: NonNullable<ImportedRecipeDTO['problem']> | 'unreachable' };

const pageOf = (link?: string): Page | null => (link ? { url: link, state: 'opening' } : null);
/** Enough for a recipe without the page: photos, or more than a few words of one's own. */
const canDoWithout = ({ text }: Written, photos: string[]) => photos.length > 0 || text.trim().split('\n').filter((line) => line.trim()).length > 2;

/** From a link, a text or photos to a new recipe open in its form. */
export function useImporting() {
  const { t } = useTranslation(['recipes', 'errors']);
  const { mutateAsync: importRecipe } = useImportRecipe();
  const shared = useSharedThing();
  const [written, setWritten] = useState<Written>(() => takeLink(shared?.text ?? ''));
  const [photos, setPhotos] = useState<string[]>([]);
  const [page, setPage] = useState<Page | null>(() => pageOf(written.link));
  const [stage, setStage] = useState<Stage | null>(null);
  const [progress, setProgress] = useState<ImportProgress>({});
  const [problem, setProblem] = useState<Problem | null>(null);
  /** Goes up when it is closed or something else is shared, so that nobody gets an answer they no longer wait for. */
  const turn = useRef(0);
  /** What the page says now, and what it said when it was read the last time. */
  const latest = useRef<ReadPage>(undefined);
  const sent = useRef<ReadPage>(undefined);
  /** What it gave, when that was only a part of a recipe. */
  const part = useRef<ImportedRecipeDTO>(undefined);
  const [hasPart, setHasPart] = useState(false);
  const tries = useRef(0);
  const reading = useRef<'quiet' | 'awaited'>(undefined);
  useEffect(() => () => void turn.current++, []);

  const { text, link } = written;
  const isRefused = !!problem && !('nothing' in problem);

  const put = (next: Written) => {
    setWritten(next);
    if (next.link !== link) {
      setPage(pageOf(next.link));
      latest.current = sent.current = part.current = undefined;
    }
    setProblem(null);
  };
  const paste = async () => {
    const pasted = (await Clipboard.getStringAsync()).trim();
    if (!pasted) return setProblem({ nothing: 'import_nothing' });
    const all = (text.trim() ? `${text.trim()}\n${pasted}` : pasted).slice(0, MAX_IMPORT);
    put(link ? { text: all, link } : takeLink(all));
  };
  /** Gives all the pictures there are now, or null when one of the new ones cannot be opened or nobody waits for them. */
  const add = async (uris: string[], others: string[]) => {
    setProblem(null);
    const mine = turn.current;
    const smaller = await Promise.all(uris.map(photoToRead)).catch(() => null);
    if (mine !== turn.current) return null;
    if (!smaller) {
      setProblem({ nothing: 'photo_unreadable' });
      return null;
    }
    const all = [...others, ...smaller].slice(0, MAX_PHOTOS);
    setPhotos(all);
    return all;
  };
  const pick = async (from: PhotoSource) => {
    const picked = await pickPhotos(from, MAX_PHOTOS - photos.length);
    if (Array.isArray(picked)) await add(picked, photos);
    else setProblem({ nothing: picked });
  };

  const whyNot = (why: Problem) => ('nothing' in why ? t(why.nothing) : 'error' in why ? errorMessage(why.error, t) : t(`import_problem.${why.refusal}`));
  const refuse = (next: Problem) => {
    haptics.refuse();
    AccessibilityInfo.announceForAccessibility(whyNot(next));
    setStage(null);
    setProblem(next);
  };
  /** `from` is the link that was put in. The page itself may know a better one. */
  const open = (draft: RecipeDraft, from?: string) => {
    passImported({ ...draft, ...(from && { source_url: draft.source_url ?? from }) });
    void preparePhotos({ photo: draft.photo, pictures: newPictures(draft).map(({ uri }) => uri) });
    go.finishImport();
  };

  const hasChanged = () => !!latest.current && (!sent.current || isNews(latest.current.page, sent.current.page));
  /**
   * Only the model knows whether the whole recipe is there. When it is not, somebody gets the page: to log in, to show the
   * rest, or to go from a list to a recipe. `isChosen`: they have said that this is all there is. `isQuiet`: they still look
   * at the page, and it goes away only when there is a recipe.
   */
  const arrange = async (what: Written, pictures: string[], read?: ReadPage, { isChosen = false, isQuiet = false } = {}) => {
    if (!isQuiet) setStage('reading');
    setProgress({});
    const mine = turn.current;
    const isMine = () => mine === turn.current;
    const onProgress = (next: ImportProgress) => {
      if (isMine()) setProgress((last) => ({ ...last, ...next }));
    };
    const own = what.text.trim();
    reading.current = isQuiet ? 'quiet' : 'awaited';
    sent.current = read;
    part.current = undefined;
    tries.current++;
    const { recipe, error } = await againWhenBack(() => importRecipe({ ...(read && { page: read.page }), ...(own && { text: own }), photos: pictures, onProgress })).then(
      (recipe) => ({ recipe, error: undefined }),
      (error: unknown) => ({ recipe: undefined, error }),
    );
    if (!isMine()) return;
    reading.current = undefined;
    if (!recipe) return isQuiet ? undefined : refuse({ error });

    const isAll = !recipe.problem && !recipe.is_partial;
    if (isAll || (!recipe.problem && (!read || isChosen))) return open(draftFromImport(recipe, read), what.link);
    if (recipe.problem && (recipe.problem !== 'no_recipe' || !read || isChosen)) return refuse({ refusal: recipe.problem });
    // The rest may have come only now.
    if (tries.current < MAX_TRIES && hasChanged()) return arrange(what, pictures, latest.current, { isQuiet });
    if (!recipe.problem) part.current = recipe;
    setHasPart(!recipe.problem);
    setStage('page');
  };
  /** Goes on as far as the page lets it. It is called again when the page has changed. */
  const proceed = (what: Written, pictures: string[], from: Page | null) => {
    if (!from || from.read) return void arrange(what, pictures, from?.read);
    if (from.state === 'opening') return setStage('opening');
    if (canDoWithout(what, pictures)) return void arrange(what, pictures);
    if (from.state === 'asks') return setStage('page');
    refuse({ refusal: 'unreachable' });
  };
  const start = () => {
    if (stage || !(written.text.trim() || link || photos.length)) return;
    Keyboard.dismiss();
    setProblem(null);
    tries.current = 0;
    const again = page?.state === 'failed' ? pageOf(link) : page;
    setPage(again);
    proceed(written, photos, again);
  };
  const turnPage = (next: Page) => {
    setPage(next);
    // A page that was only slow has something to say now, and whether a person is needed is for the model to tell.
    if (stage === 'opening' || (stage === 'page' && (!next.read || page?.state === 'asks'))) return proceed(written, photos, next);
    if (stage === 'page' && !reading.current && tries.current < MAX_TRIES && hasChanged()) void arrange(written, photos, next.read, { isQuiet: true });
  };

  // Shared before this screen was opened, or while it is open, also in the middle of another import.
  const readShared = useEffectEvent(async (next: Shared) => {
    forgetShared();
    turn.current++;
    tries.current = 0;
    reading.current = undefined;
    const fresh = takeLink(next.text);
    setStage(null);
    setPhotos([]);
    put(fresh);
    const pictures = await add(next.photos, []);
    if (pictures && (fresh.text || fresh.link || pictures.length)) proceed(fresh, pictures, pageOf(fresh.link));
  });
  useEffect(() => {
    if (!shared) return;
    const timer = setTimeout(() => void readShared(shared));
    return () => clearTimeout(timer);
  }, [shared]);

  return {
    text, link, photos, page, stage, progress, hasPart,
    /** In words, why it did not work. */
    problem: problem && whyNot(problem),
    isRefused,
    canRetry: isRefused && !('refusal' in problem && problem.refusal === 'no_recipe'),
    canImport: !!link || !!text.trim() || photos.length > 0,
    canAddPhotos: photos.length < MAX_PHOTOS,

    write: (next: string) => put({ text: next, link }),
    /** What was put in the place for a link. Whatever is not one goes to the text. */
    addLink: (next: string) => {
      const { text: around, link: found } = takeLink(next.trim());
      put({ text: [text.trim(), around].filter(Boolean).join('\n'), link: found ?? link });
    },
    removeLink: () => put({ text }),
    removePhoto: (uri: string) => {
      setPhotos(photos.filter((one) => one !== uri));
      setProblem(null);
    },
    paste,
    pick,
    start,
    /** Whatever was put in goes along. */
    writeByHand: () => open(draftByHand(text.trim() ? { text: text.trim() } : link ? { url: link } : null), link),

    /** What the page says about itself. */
    onRead: (read: ReadPage) => {
      if (latest.current?.url !== read.url) tries.current = 0;
      latest.current = read;
      if (page) turnPage({ url: page.url, state: 'read', read });
    },
    onChosen: (read: ReadPage) => {
      if (part.current && !hasChanged()) return open(draftFromImport(part.current, read), link);
      // Nobody waits for what was being read out of sight.
      turn.current++;
      void arrange(written, photos, read, { isChosen: true });
    },
    onLeave: () => {
      if (reading.current !== 'quiet') return;
      // Somebody has gone further, so the recipe of the previous page must not open over the next one.
      turn.current++;
      reading.current = sent.current = undefined;
    },
    onNeedsPerson: () => page && turnPage({ url: page.url, state: 'asks' }),
    /** What was read before is enough, unless somebody is going from page to page. */
    onUnreachable: () => page && (stage === 'page' || !page.read) && turnPage({ url: page.url, state: 'failed' }),
  };
}
