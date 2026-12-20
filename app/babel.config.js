module.exports = function (api) {
  api.cache(true);
  return {
    // babel-preset-expo already adds the Reanimated/worklets plugin (SDK 50+).
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
  };
};
