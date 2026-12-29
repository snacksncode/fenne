const preset = require('jest-expo/jest-preset');

const scripts = '\\.[jt]sx?$';
const [babelJest, options] = preset.transform[scripts];

module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.ts'],
  transform: { [scripts]: [babelJest, { ...options, caller: { ...options.caller, supportsReactCompiler: true } }] },
};
