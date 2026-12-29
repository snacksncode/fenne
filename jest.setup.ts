/// <reference types="jest" />
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-network', () => ({
  addNetworkStateListener: () => ({ remove: jest.fn() }),
  getNetworkStateAsync: async () => ({ isConnected: true, isInternetReachable: true }),
}));
jest.mock('expo-notifications', () => ({}));
jest.mock('react-native-reanimated', () => jest.requireActual('@/test/reanimated'));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: (call: (...args: unknown[]) => void, ...args: unknown[]) => call(...args) }));
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardStickyView: 'View',
  KeyboardAwareScrollView: 'ScrollView',
  useReanimatedKeyboardAnimation: () => ({ height: { get: () => 0 }, progress: { get: () => 0 } }),
}));
jest.mock('nanoid/non-secure', () => ({ nanoid: () => Math.random().toString(36).slice(2) }));
Reflect.deleteProperty(Intl, 'PluralRules');
globalThis.requestIdleCallback ??= () => 0;
globalThis.cancelIdleCallback ??= () => {};

jest.mock('react-native-transformer-text-input', () => ({
  Transformer: function (this: { worklet: unknown }, worklet: unknown) { this.worklet = worklet; },
  TransformerTextInput: 'TransformerTextInput',
}));
