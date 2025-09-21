/** @type {import('tailwindcss').Config} */
module.exports = {
  /**
   * !REMINDER!
   * Add path to a new files or folders to make Tailwind see components!
   * Now it covers only {components, app} folders
   * Check it!
   */
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {},
  },
  plugins: [],
};
