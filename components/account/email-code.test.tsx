import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import pl from '@/i18n/pl';
import { ApiError } from '@/lib/errors';
import { EmailCode } from './email-code';

const mockAsk = jest.fn();
const mockShowMessage = jest.fn();

// The real words, because they are what this is about.
jest.mock('react-i18next', () => {
  const texts = jest.requireActual('@/i18n/pl').default;
  const find = (path: string): string | undefined =>
    path.split('.').reduce((from: any, key: string) => from?.[key], texts);
  return {
    useTranslation: (namespaces: string | string[] = 'common') => ({
      t: (key: string | string[]) =>
        [key].flat().map((one) => find(one.includes(':') ? one.replace(':', '.') : `${[namespaces].flat()[0]}.${one}`)).find(Boolean),
    }),
  };
});
jest.mock('@/data/account', () => ({
  useRequestEmailCode: () => jest.requireActual('@tanstack/react-query').useMutation({ mutationFn: mockAsk, networkMode: 'always' }),
}));
jest.mock('@/data/products', () => ({}));
jest.mock('@/lib/sheet-context', () => ({}));
jest.mock('@/lib/message', () => ({ showMessage: (message: object) => mockShowMessage(message), showError: jest.fn() }));
jest.mock('@/lib/haptics', () => ({ haptics: { refuse: jest.fn(), tap: jest.fn() } }));
jest.mock('@/components/native/field', () => ({ Field: 'Field' }));
jest.mock('@/components/native/error-line', () => ({ ErrorLine: 'ErrorLine' }));
jest.mock('@/components/native/section', () => ({ Section: 'Section', INSET: 0 }));
jest.mock('@/components/native/row', () => ({ Row: 'Row' }));
jest.mock('@/components/native/button', () => ({ Button: 'Button' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));

const verify = jest.fn();
const logIn = jest.fn();
const wrongCode = new ApiError(422, { code: ['invalid'] });
const noNetwork = new TypeError('Network request failed');
const client = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } });
let screen: ReactTestRenderer;

const all = (type: string) => screen.root.findAllByType(type as never).map(({ props }) => props);
const field = (label = pl.account.code) => all('Field').find(({ accessibilityLabel }) => accessibilityLabel === label)!;
const row = (name: string) => all('Row').find((props) => props.name === name)!;
const settle = () => act(async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); await jest.advanceTimersByTimeAsync(1); });
const write = async (text: string, label?: string) => { act(() => field(label).onChangeText(text)); await settle(); };
const press = async () => { act(() => all('Button')[0].onPress()); await settle(); };
const formError = () => all('ErrorLine')[0]?.children;
const goToCode = async () => {
  await write('ola@example.com', pl.account.email);
  await press();
};

beforeEach(() => {
  jest.useFakeTimers();
  [mockAsk, verify, logIn].forEach((mock) => mock.mockReset().mockResolvedValue(null));
  mockShowMessage.mockReset();
  act(() => {
    screen = create(<QueryClientProvider client={client}><EmailCode verify={verify} logIn={logIn} /></QueryClientProvider>);
  });
});
afterEach(() => {
  act(() => screen.unmount());
  act(() => onlineManager.setOnline(true));
  jest.useRealTimers();
});

test('a wrong address is named after leaving the field, not while writing, and the words go away with the next letter', async () => {
  act(() => field(pl.account.email).onBlur());
  expect(field(pl.account.email).error).toBeUndefined();
  await write('ola', pl.account.email);
  expect(field(pl.account.email).error).toBeUndefined();
  act(() => field(pl.account.email).onBlur());
  expect(field(pl.account.email).error).toBe(pl.errors.fields.email.invalid);
  await write('ola@example.com', pl.account.email);
  expect(field(pl.account.email).error).toBeUndefined();
  expect(mockAsk).not.toHaveBeenCalled();
});

test.each([
  ['the phone is offline', false, noNetwork, pl.errors.no_internet],
  ['the server cannot be reached', true, noNetwork, pl.errors.unreachable],
  ['the server is broken', true, new ApiError(500, {}), pl.errors.server],
])('when %s it says so and the address stays', async (_name, isOnline, error, words) => {
  onlineManager.setOnline(isOnline);
  mockAsk.mockRejectedValueOnce(error);
  await goToCode();
  expect(formError()).toBe(words);
  expect(field(pl.account.email).value).toBe('ola@example.com');
  await press();
  expect(field().value).toBe('');
});

test('too many codes are explained under the address', async () => {
  mockAsk.mockRejectedValueOnce(new ApiError(429, { email: ['too_many_requests'] }));
  await goToCode();
  expect(field(pl.account.email)).toMatchObject({ value: 'ola@example.com', error: pl.errors.fields.email.too_many_requests });
});

test('a wrong password leaves everything written', async () => {
  await write('ola@example.com', pl.account.email);
  act(() => all('Touch')[0].onPress());
  await write('tajne-haslo', pl.account.password);
  logIn.mockRejectedValueOnce(new ApiError(422, { base: ['invalid_credentials'] }));
  await press();
  expect(formError()).toBe(pl.errors.invalid_credentials);
  expect(field(pl.account.password).value).toBe('tajne-haslo');
  expect(field(pl.account.email).value).toBe('ola@example.com');
});

test('a wrong code stays, and its last digit sends it once', async () => {
  await goToCode();
  verify.mockRejectedValueOnce(wrongCode);
  act(() => { field().onChangeText('123456'); all('Button')[0].onPress(); });
  await settle();
  expect(verify).toHaveBeenCalledTimes(1);
  expect(verify).toHaveBeenCalledWith({ email: 'ola@example.com', code: '123456' });
  expect(field()).toMatchObject({ value: '123456', error: pl.errors.fields.code.invalid });
  await write('12345');
  expect(field().error).toBeUndefined();
  await press();
  expect(field().error).toBe(pl.account.code_length);
  expect(verify).toHaveBeenCalledTimes(1);
});

test('a code after its time says to send a new one', async () => {
  await goToCode();
  act(() => jest.advanceTimersByTime(10 * 60 * 1000));
  verify.mockRejectedValueOnce(wrongCode);
  await write('123456');
  expect(field()).toMatchObject({ value: '123456', error: pl.account.code_expired });
});

test('a code whose first answer was lost is not called wrong', async () => {
  await goToCode();
  verify.mockRejectedValueOnce(noNetwork).mockRejectedValueOnce(wrongCode);
  await write('123456');
  expect(formError()).toBe(pl.errors.unreachable);
  expect(field().value).toBe('123456');
  await press();
  expect(formError()).toBeUndefined();
  expect(field().error).toBe(pl.account.code_expired);
});

test('sending the code again: once for a double touch, with an empty field, and later possible again', async () => {
  await goToCode();
  verify.mockRejectedValueOnce(wrongCode);
  await write('123456');
  let answer!: (value: null) => void;
  mockAsk.mockReset().mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  const { onPress } = row(pl.account.send_again);
  act(() => { onPress(); onPress(); });
  await settle();
  expect(mockAsk).toHaveBeenCalledTimes(1);
  expect(row(pl.account.send_again).onPress).toBeUndefined();
  answer(null);
  await settle();
  expect(row(pl.account.code_sent_again)).toBeDefined();
  expect(field()).toMatchObject({ value: '', error: undefined });
  act(() => jest.advanceTimersByTime(30_000));
  expect(row(pl.account.send_again).onPress).toBeDefined();
});

test('when the code cannot be sent again, the written one stays and it is said', async () => {
  await goToCode();
  await write('123');
  mockAsk.mockRejectedValueOnce(new ApiError(503, {}));
  act(() => row(pl.account.send_again).onPress());
  await settle();
  expect(mockShowMessage).toHaveBeenCalledWith(expect.objectContaining({ text: `${pl.account.code_not_sent} ${pl.errors.server}` }));
  expect(field().value).toBe('123');
});
