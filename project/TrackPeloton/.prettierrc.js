module.exports = {
  // Basic settings
  semi: true,
  trailingComma: 'es5',
  singleQuote: true,
  printWidth: 100, // Increased for better readability
  tabWidth: 2,
  useTabs: false,

  // React/JSX settings
  jsxSingleQuote: false,
  bracketSameLine: false,

  // Arrow function settings
  arrowParens: 'always',

  // Object/Array formatting
  bracketSpacing: true,

  // Prose wrapping for markdown
  proseWrap: 'preserve',

  // Tailwind CSS plugin (must be last)
  plugins: ['prettier-plugin-tailwindcss'],
};
