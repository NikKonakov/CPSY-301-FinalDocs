// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');
const typescriptEslint = require('@typescript-eslint/eslint-plugin');
const typescriptParser = require('@typescript-eslint/parser');

module.exports = defineConfig([
  // Base Expo configuration
  expoConfig,

  // Prettier must be last to override conflicting rules
  eslintPluginPrettierRecommended,

  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    ignores: [
      'dist/*',
      'node_modules/*',
      '.expo/*',
      '.expo-shared/*',
      'android/*',
      'ios/*',
      'web-build/*',
      '_examples/*',
    ],

    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
      },
    },

    plugins: {
      '@typescript-eslint': typescriptEslint,
    },

    rules: {
      // === TypeScript strict type rules ===
      '@typescript-eslint/no-explicit-any': 'error',

      // === Prettier rules (managed via .prettierrc.js) ===
      'prettier/prettier': [
        'error',
        {
          singleQuote: true,
          semi: true,
          trailingComma: 'es5',
        },
        {
          usePrettierrc: true,
        },
      ],

      // === React/React Native rules for Expo ===
      'react/react-in-jsx-scope': 'off', // not needed in React 17+
      'react/prop-types': 'off', // using TypeScript instead
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',

      // === General code rules ===
      //Uncomment after the development phase is over
      // 'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-unused-vars': 'off', // using TypeScript version
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
    },
  },
]);
