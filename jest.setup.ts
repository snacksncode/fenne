/// <reference types="jest" />
// Native modules without a working Jest implementation. Suites that import the query client need both.
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-network', () => ({
  addNetworkStateListener: () => ({ remove: jest.fn() }),
  getNetworkStateAsync: async () => ({ isConnected: true, isInternetReachable: true }),
}));
jest.mock('expo-notifications', () => ({}));
// Nothing moves in tests.
jest.mock('react-native-reanimated', () => jest.requireActual('@/test/reanimated'));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: (call: (...args: unknown[]) => void, ...args: unknown[]) => call(...args) }));
// The keyboard is never open in tests.
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardStickyView: 'View',
  KeyboardAwareScrollView: 'ScrollView',
  useReanimatedKeyboardAnimation: () => ({ height: { get: () => 0 }, progress: { get: () => 0 } }),
}));
// Published only as an ES module, which Jest cannot load.
jest.mock('nanoid/non-secure', () => ({ nanoid: () => Math.random().toString(36).slice(2) }));
// Hermes does not have it, so tests have to use the same replacement as the phone.
Reflect.deleteProperty(Intl, 'PluralRules');
// Jest never has nothing to do.
globalThis.requestIdleCallback ??= () => 0;
globalThis.cancelIdleCallback ??= () => {};

// The native part of the field that changes what is written before it is drawn.
jest.mock('react-native-transformer-text-input', () => ({
  Transformer: function (this: { worklet: unknown }, worklet: unknown) { this.worklet = worklet; },
  TransformerTextInput: 'TransformerTextInput',
}));
