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
export type Page = { url: string; state: 'opening' | 'asks' | 'failed'; read?: undefined } | { url: string; state: 'read'; read: ReadPage };
const MAX_TRIES = 3;
type Stage = 'opening' | 'page' | 'reading';
type Problem = { nothing: PhotoProblem | 'import_nothing' } | { error: unknown } | { refusal: NonNullable<ImportedRecipeDTO['problem']> | 'unreachable' };

const pageOf = (link?: string): Page | null => (link ? { url: link, state: 'opening' } : null);
const canDoWithout = ({ text }: Written, photos: string[]) => photos.length > 0 || text.trim().split('\n').filter((line) => line.trim()).length > 2;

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
  const turn = useRef(0);
  const latest = useRef<ReadPage>(undefined);
  const sent = useRef<ReadPage>(undefined);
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
  const open = (draft: RecipeDraft, from?: string) => {
    passImported({ ...draft, ...(from && { source_url: draft.source_url ?? from }) });
    void preparePhotos({ photo: draft.photo, pictures: newPictures(draft).map(({ uri }) => uri) });
    go.finishImport();
  };

  const hasChanged = () => !!latest.current && (!sent.current || isNews(latest.current.page, sent.current.page));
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
    if (tries.current < MAX_TRIES && hasChanged()) return arrange(what, pictures, latest.current, { isQuiet });
    if (!recipe.problem) part.current = recipe;
    setHasPart(!recipe.problem);
    setStage('page');
  };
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
    if (stage === 'opening' || (stage === 'page' && (!next.read || page?.state === 'asks'))) return proceed(written, photos, next);
    if (stage === 'page' && !reading.current && tries.current < MAX_TRIES && hasChanged()) void arrange(written, photos, next.read, { isQuiet: true });
  };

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
    problem: problem && whyNot(problem),
    isRefused,
    canRetry: isRefused && !('refusal' in problem && problem.refusal === 'no_recipe'),
    canImport: !!link || !!text.trim() || photos.length > 0,
    canAddPhotos: photos.length < MAX_PHOTOS,

    write: (next: string) => put({ text: next, link }),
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
    writeByHand: () => open(draftByHand(text.trim() ? { text: text.trim() } : link ? { url: link } : null), link),

    onRead: (read: ReadPage) => {
      if (latest.current?.url !== read.url) tries.current = 0;
      latest.current = read;
      if (page) turnPage({ url: page.url, state: 'read', read });
    },
    onChosen: (read: ReadPage) => {
      if (part.current && !hasChanged()) return open(draftFromImport(part.current, read), link);
      turn.current++;
      void arrange(written, photos, read, { isChosen: true });
    },
    onLeave: () => {
      if (reading.current !== 'quiet') return;
      turn.current++;
      reading.current = sent.current = undefined;
    },
    onNeedsPerson: () => page && turnPage({ url: page.url, state: 'asks' }),
    onUnreachable: () => page && (stage === 'page' || !page.read) && turnPage({ url: page.url, state: 'failed' }),
  };
}
