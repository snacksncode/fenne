import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TextInput } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import pl from '@/i18n/pl';
import { ApiError } from '@/lib/errors';
import { EmailSteps } from './email-steps';

const mockAsk = jest.fn();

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
jest.mock('@/lib/sheets', () => ({ closeSheets: jest.fn() }));
jest.mock('@/lib/haptics', () => ({ haptics: { refuse: jest.fn(), tap: jest.fn() } }));
jest.mock('@/components/ui/sheet', () => ({}));
jest.mock('@/components/ui/bars', () => ({ CloseButton: 'CloseButton' }));
jest.mock('@/components/ui/options', () => ({ BigButton: 'BigButton' }));
jest.mock('@/components/native/touch', () => ({ Touch: 'Touch' }));
jest.mock('@/components/native/text', () => ({ Text: 'Text' }));

const verify = jest.fn();
const logIn = jest.fn();
const wrongCode = new ApiError(422, { code: ['invalid'] });
const noNetwork = new TypeError('Network request failed');
const client = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } });
let screen: ReactTestRenderer;

const all = (type: string) => screen.root.findAllByType(type as never).map(({ props }) => props);
const field = () => screen.root.findByType(TextInput).props;
const button = () => all('BigButton')[0]!;
/** The one with these words on it, or with a spinner when there are none. */
const link = (words?: string) =>
  screen.root.findAllByType('Touch' as never).find((touch) => {
    const text = touch.findAllByType('Text' as never)[0]?.props.children;
    return words ? text === words : touch.props.accessibilityState?.busy;
  })?.props;
const says = (words: string) => all('Text').some(({ children }) => children === words);
const settle = (ms = 1) => act(async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); await jest.advanceTimersByTimeAsync(ms); });
/** Also until the next step is there. */
const TURN = 350;
/** The last digit is sent after a moment. */
const LOOK = 450;
const write = async (text: string) => { act(() => field().onChangeText(text)); await settle(LOOK); };
const press = async () => { act(() => button().onPress()); await settle(TURN); };
const goToCode = async () => {
  await write('ola@example.com');
  await press();
};

beforeEach(() => {
  jest.useFakeTimers();
  [mockAsk, verify, logIn].forEach((mock) => mock.mockReset().mockResolvedValue(null));
  act(() => {
    screen = create(<QueryClientProvider client={client}><EmailSteps action={pl.account.log_in} verify={verify} logIn={logIn} /></QueryClientProvider>);
  });
});
afterEach(() => {
  act(() => screen.unmount());
  act(() => onlineManager.setOnline(true));
  jest.useRealTimers();
});

test('a wrong address is not sent, and the words about it go away with the next letter', async () => {
  await write('ola');
  expect(button().isOff).toBe(true);
  act(() => field().onSubmitEditing());
  expect(says(pl.errors.fields.email.invalid)).toBe(true);
  await write('ola@example.com');
  expect(says(pl.errors.fields.email.invalid)).toBe(false);
  expect(button().isOff).toBe(false);
  expect(mockAsk).not.toHaveBeenCalled();
});

test.each([
  ['the phone is offline', false, noNetwork, pl.errors.no_internet],
  ['the server cannot be reached', true, noNetwork, pl.errors.unreachable],
  ['the server is broken', true, new ApiError(500, {}), pl.errors.server],
  ['there were too many codes', true, new ApiError(429, { email: ['too_many_requests'] }), pl.errors.fields.email.too_many_requests],
])('when %s it says so and the address stays', async (_name, isOnline, error, words) => {
  onlineManager.setOnline(isOnline);
  mockAsk.mockRejectedValueOnce(error);
  await goToCode();
  expect(says(words)).toBe(true);
  expect(field()).toMatchObject({ value: 'ola@example.com', accessibilityLabel: pl.account.your_email });
  await press();
  expect(field()).toMatchObject({ value: '', accessibilityLabel: pl.account.code });
  expect(says('ola@example.com')).toBe(true);
});

test('a wrong password stays, and a code can be asked for instead', async () => {
  await write('ola@example.com');
  act(() => link(pl.account.use_password)!.onPress());
  await settle(TURN);
  await write('tajne-haslo');
  logIn.mockRejectedValueOnce(new ApiError(422, { base: ['invalid_credentials'] }));
  await press();
  expect(logIn).toHaveBeenCalledWith({ email: 'ola@example.com', password: 'tajne-haslo' });
  expect(says(pl.errors.invalid_credentials)).toBe(true);
  expect(field().value).toBe('tajne-haslo');
  act(() => link(pl.account.use_code)!.onPress());
  await settle(TURN);
  expect(mockAsk.mock.calls[0]![0]).toBe('ola@example.com');
  expect(field()).toMatchObject({ value: '', accessibilityLabel: pl.account.code });
});

test('a wrong code stays, its last digit sends it once, and the next one begins a new code', async () => {
  await goToCode();
  verify.mockRejectedValueOnce(wrongCode);
  act(() => field().onChangeText('123456'));
  act(() => { button().onPress(); button().onPress(); });
  await settle(LOOK);
  expect(verify).toHaveBeenCalledTimes(1);
  expect(verify).toHaveBeenCalledWith({ email: 'ola@example.com', code: '123456' });
  expect(field().value).toBe('123456');
  expect(says(pl.errors.fields.code.invalid)).toBe(true);
  await write('1234567');
  expect(field().value).toBe('7');
  expect(says(pl.errors.fields.code.invalid)).toBe(false);
  await write('765432');
  expect(verify).toHaveBeenCalledTimes(2);
});

test('a code after its time says to send a new one', async () => {
  await goToCode();
  act(() => jest.advanceTimersByTime(10 * 60 * 1000));
  verify.mockRejectedValueOnce(wrongCode);
  await write('123456');
  expect(field().value).toBe('123456');
  expect(says(pl.account.code_expired)).toBe(true);
});

test('a code whose first answer was lost is not called wrong', async () => {
  await goToCode();
  verify.mockRejectedValueOnce(noNetwork).mockRejectedValueOnce(wrongCode);
  await write('123456');
  expect(says(pl.errors.unreachable)).toBe(true);
  expect(field().value).toBe('123456');
  await press();
  expect(says(pl.errors.unreachable)).toBe(false);
  expect(says(pl.account.code_expired)).toBe(true);
});

test('sending the code again: once for a double touch, with an empty field, and later possible again', async () => {
  await goToCode();
  verify.mockRejectedValueOnce(wrongCode);
  await write('123456');
  let answer!: (value: null) => void;
  mockAsk.mockReset().mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  const { onPress } = link(pl.account.send_again)!;
  act(() => { onPress(); onPress(); });
  await settle();
  expect(mockAsk).toHaveBeenCalledTimes(1);
  expect(link()!.disabled).toBe(true);
  answer(null);
  await settle(TURN);
  expect(link(pl.account.code_sent_again)!.disabled).toBe(true);
  expect(field().value).toBe('');
  expect(says(pl.errors.fields.code.invalid)).toBe(false);
  act(() => jest.advanceTimersByTime(30_000));
  expect(link(pl.account.send_again)!.disabled).toBe(false);
});

test('when the code cannot be sent again, the written one stays and it is said', async () => {
  await goToCode();
  await write('123');
  mockAsk.mockRejectedValueOnce(new ApiError(503, {}));
  act(() => link(pl.account.send_again)!.onPress());
  await settle();
  expect(says(`${pl.account.code_not_sent} ${pl.errors.server}`)).toBe(true);
  expect(field().value).toBe('123');
});
