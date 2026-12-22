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
// TanStack Form looks for its devtools on an interval that keeps Jest alive after the last test.
jest.mock('@tanstack/devtools-event-client', () => ({
  EventClient: class {
    on() { return () => {}; }
    emit() {}
  },
}));
// Published only as an ES module, which Jest cannot load.
jest.mock('nanoid/non-secure', () => ({ nanoid: () => Math.random().toString(36).slice(2) }));
// Hermes does not have it, so tests have to use the same replacement as the phone.
Reflect.deleteProperty(Intl, 'PluralRules');
