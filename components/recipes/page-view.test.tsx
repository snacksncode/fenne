import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { PageSnapshot, RecipePage } from '@/lib/page-reader';
import { PageView } from './page-view';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
jest.mock('@/hooks/use-styles', () => ({ useColors: () => ({}) }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));

const LINK = 'https://example.com/leczo';
const RECIPE = { title: 'Leczo', recipe: '', html: 'Składniki\n500 g papryki\n200 g cebuli\n100 ml wody' };
const QUESTION = { title: 'Chwila', recipe: '', html: 'Czy jesteś robotem?' };

const calls = { onRead: jest.fn(), onChosen: jest.fn(), onNeedsPerson: jest.fn(), onLeave: jest.fn(), onFail: jest.fn() };
let app: ReactTestRenderer;
const view = (isShown: boolean, url = LINK) => <PageView url={url} isShown={isShown} {...calls} />;
const webView = () => app.root.findByType('WebView' as never).props;
const say = (page: RecipePage & Partial<PageSnapshot>, url = LINK) =>
  act(() => webView().onMessage({ nativeEvent: { url, data: JSON.stringify({ photo: null, pictures: [], ...page }) } }));
const wait = (time: number) => act(() => jest.advanceTimersByTime(time));
const asks = (request: object) => {
  let answer: boolean;
  act(() => { answer = webView().onShouldStartLoadWithRequest({ isTopFrame: true, navigationType: 'other', ...request }); });
  return answer!;
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  act(() => { app = create(view(false)); });
});
afterEach(() => {
  act(() => app.unmount());
  jest.useRealTimers();
});

it('gives everything that the page says, with the address it ended at', () => {
  say({ ...RECIPE, photo: 'https://example.com/a.jpg', pictures: ['https://example.com/b.jpg'] }, `${LINK}-2?utm_source=x`);
  say(QUESTION);
  expect(calls.onRead.mock.calls).toEqual([
    [{ page: RECIPE, url: `${LINK}-2`, photo: 'https://example.com/a.jpg', pictures: ['https://example.com/b.jpg'] }],
    [{ page: QUESTION, url: LINK, photo: null, pictures: [] }],
  ]);
  wait(60_000);
  expect(calls.onNeedsPerson).not.toHaveBeenCalled();
});

it('tells also what a page says that lets nobody in', () => {
  act(() => webView().onHttpError({ nativeEvent: { statusCode: 403 } }));
  say(QUESTION);
  expect(calls.onRead).toHaveBeenCalledTimes(1);
  expect(calls.onNeedsPerson).not.toHaveBeenCalled();
});

it('needs a person when the page says nothing for long', () => {
  wait(20_000);
  expect(calls.onNeedsPerson).toHaveBeenCalledTimes(1);
});

it('lets a person import what they see', () => {
  say(QUESTION);
  act(() => app.update(view(true)));
  act(() => app.root.findByType('BigButton' as never).props.onPress());
  expect(calls.onChosen).toHaveBeenCalledWith({ page: QUESTION, url: LINK, photo: null, pictures: [] });
});

it('does not let import the previous page while the next one opens', () => {
  say(QUESTION);
  act(() => app.update(view(true)));
  act(() => webView().onLoadStart());
  expect(calls.onLeave).toHaveBeenCalledTimes(1);
  expect(app.root.findByType('BigButton' as never).props.isOff).toBe(true);
});

it('fails when there is no such page, but not when the page asks for something', () => {
  act(() => webView().onHttpError({ nativeEvent: { statusCode: 403 } }));
  expect(calls.onFail).not.toHaveBeenCalled();
  act(() => webView().onHttpError({ nativeEvent: { statusCode: 404 } }));
  expect(calls.onFail).toHaveBeenCalledTimes(1);
});

it('does not let a page out', () => {
  expect(asks({ url: 'itms-apps://apple.com/app' })).toBe(false);
  expect(asks({ url: 'tel:123' })).toBe(false);
  expect(asks({ url: 'data:text/html,a' })).toBe(false);
  expect(asks({ url: 'about:blank' })).toBe(true);
  expect(asks({ url: 'blob:https://a.pl/1', isTopFrame: false })).toBe(true);
  expect(asks({ url: 'fb://profile', isTopFrame: false })).toBe(false);
  expect(asks({ url: 'https://other.com/' })).toBe(true);
  act(() => webView().onOpenWindow({ nativeEvent: { targetUrl: 'https://ads.com/' } }));
  expect(webView().source).toEqual({ uri: LINK });
});

it('opens a touched link to another site itself, because its app could take it', () => {
  expect(asks({ url: `${LINK}#skladniki`, navigationType: 'click' })).toBe(true);
  expect(asks({ url: 'http://blog.pl/leczo', navigationType: 'click' })).toBe(false);
  expect(webView().source).toEqual({ uri: 'https://blog.pl/leczo' });
  act(() => app.update(view(true)));
  act(() => webView().onOpenWindow({ nativeEvent: { targetUrl: 'https://nowe.pl/okno' } }));
  expect(webView().source).toEqual({ uri: 'https://nowe.pl/okno' });
});
