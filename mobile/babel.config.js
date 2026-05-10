module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@core': './core',
            '@features': './features',
            '@navigation': './navigation',
            '@shared': './shared',
          },
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};