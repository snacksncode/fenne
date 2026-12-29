// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const fenne = require('./lint/rules');

const tests = ['**/*.test.{ts,tsx}', 'test/**', 'jest.*'];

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
    ignores: ['dist/*', '.expo/*', 'expo-env.d.ts'],
  },
  {
    plugins: { fenne },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: { 'fenne/comment-needs-link': 'error', 'react-hooks/todo': 'error' },
  },
  {
    files: ['**/*.{ts,tsx}'],
    ignores: tests,
    rules: { 'fenne/one-door': 'error', 'fenne/moving-view': 'error', 'fenne/motion-in-constants': 'error', 'fenne/colors-in-constants': 'error' },
  },
  { files: ['constants/motion.ts'], rules: { 'fenne/motion-in-constants': 'off' } },
  { files: ['constants/colors.ts'], rules: { 'fenne/colors-in-constants': 'off' } },
  { files: ['components/native/moving-view.tsx'], rules: { 'fenne/moving-view': 'off' } },
  only(['{lib,hooks,data,utils,constants}/**'], ['-'], 'Logic does not know the components.'),
  only(['components/native/**'], ['native'], shared),
  only(['components/ui/**'], ['native', 'ui'], shared),
  ...Object.entries(domains).map(([domain, others]) => only([`components/${domain}/**`], ['native', 'ui', domain, ...others], shared)),
]);
