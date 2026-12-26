const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

const defaultConfig = getDefaultConfig(__dirname);

const config = {
  resolver: {
    // Add extensions for TensorFlow.js models
    assetExts: [...defaultConfig.resolver.assetExts, 'bin', 'pb'],
  },
};

module.exports = mergeConfig(defaultConfig, config);
