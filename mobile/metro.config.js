// metro.config.js
// Expo Metro configuration with feature-based path alias resolution.
// Aliases mirror tsconfig.json paths so Metro and TypeScript stay in sync.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getDefaultConfig } = require('expo/metro-config');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Path alias resolution — no Babel plugin required.
// When Metro encounters e.g. "@core/api/client" it maps "@core" → ./core
// then resolves "api/client.ts" relative to that directory.
config.resolver.extraNodeModules = {
  '@core':       path.resolve(__dirname, 'core'),
  '@features':   path.resolve(__dirname, 'features'),
  '@navigation': path.resolve(__dirname, 'navigation'),
  '@shared':     path.resolve(__dirname, 'shared'),
  '@assets':     path.resolve(__dirname, 'assets'),
};

module.exports = config;