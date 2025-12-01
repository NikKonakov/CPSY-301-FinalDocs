// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');
const typescriptEslint = require('@typescript-eslint/eslint-plugin');
const typescriptParser = require('@typescript-eslint/parser');

module.exports = defineConfig([
  // Base Expo configuration
  expoConfig,

  // Prettier config disables conflicting rules (but doesn't add prettier/prettier rule)
  prettierConfig,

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
