module.exports = function (api) {
  api.cache(true);
  let plugins = ["babel-plugin-react-compiler"];
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins,
  };
};
