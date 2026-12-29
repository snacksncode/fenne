// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/** What each folder of components may use besides itself, `native` and `ui`. Never both ways between two of them. */
const domains = {
  account: [],
  'add-item': ['list', 'products'],
  'add-meal': ['recipes'],
  cook: ['recipes'],
  guide: [],
  list: ['products'],
  menu: [],
  products: [],
  recipes: ['products'],
  shopping: ['list', 'products'],
};
const only = (files, folders, message) => ({
  files,
  ignores: ['**/*.test.ts', '**/*.test.tsx'],
  rules: {
    'no-restricted-imports': ['error', { patterns: [{ regex: `^@/components/(?!(${folders.join('|')})/)`, message }] }],
  },
});
const shared = 'What several folders need goes to components/ui, hooks or lib.';

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  only(['{lib,hooks,data,utils,constants}/**'], ['-'], 'Logic does not know the components.'),
  only(['components/native/**'], ['native'], shared),
  only(['components/ui/**'], ['native', 'ui'], shared),
  ...Object.entries(domains).map(([domain, others]) => only([`components/${domain}/**`], ['native', 'ui', domain, ...others], shared)),
]);
