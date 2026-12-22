import { getBaseUrl } from './client';

jest.mock('@/lib/session', () => ({ getSession: jest.fn(), hydrateSession: jest.fn(), signOut: jest.fn() }));

const original = process.env.EXPO_PUBLIC_API_URL;
afterEach(() => {
  if (original === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = original;
});

it.each([undefined, '', '  '])('keeps the local development server when the address is %p', (value) => {
  if (value === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = value;
  expect(getBaseUrl()).toBe('http://127.0.0.1:4000');
});

it('uses the configured server without a trailing slash', () => {
  process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.20:4000/';
  expect(getBaseUrl()).toBe('http://192.168.1.20:4000');
});
