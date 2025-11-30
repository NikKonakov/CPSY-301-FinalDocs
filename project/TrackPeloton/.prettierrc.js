module.exports = {
  // Basic settings
  semi: true,
  trailingComma: 'es5',
  singleQuote: true,
  printWidth: 80,
  tabWidth: 2,
  useTabs: false,

  // React/JSX settings
  jsxSingleQuote: false,
  bracketSameLine: false,

  // Arrow function settings
  arrowParens: 'always',

  // Tailwind CSS plugin (must be last)
  plugins: ['prettier-plugin-tailwindcss'],
};
