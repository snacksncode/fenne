const preset = require('jest-expo/jest-preset');

const scripts = '\\.[jt]sx?$';
const [babelJest, options] = preset.transform[scripts];

/** The tests run the code that the phone runs, so they need the React Compiler from app.json too. */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.ts'],
  transform: { [scripts]: [babelJest, { ...options, caller: { ...options.caller, supportsReactCompiler: true } }] },
};
