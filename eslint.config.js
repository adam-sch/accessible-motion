import { fixupPluginRules } from '@eslint/compat';
import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import storybook from 'eslint-plugin-storybook';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    'dist',
    'storybook-static',
    'fixtures/dist',
    'demo/.next',
    'demo/out',
    'demo/next-env.d.ts',
    'playwright-report',
    'test-results',
    'coverage',
  ]),

  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: { ...globals.browser },
    },
    rules: {
      // Template literals with numbers are common in animation code ("top 85%").
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: [
      'scripts/**',
      'demo/scripts/**',
      '*.config.ts',
      'fixtures/vite.config.ts',
      'demo/next.config.ts',
    ],
    languageOptions: { globals: { ...globals.node } },
  },

  reactHooks.configs.flat.recommended,
  {
    ...jsxA11y.flatConfigs.recommended,
    // jsx-a11y hasn't declared ESLint 10 support yet; the compat wrapper
    // supplies the context methods ESLint 10 removed.
    plugins: { 'jsx-a11y': fixupPluginRules(jsxA11y) },
  },
  storybook.configs['flat/recommended'],

  prettier,
]);
