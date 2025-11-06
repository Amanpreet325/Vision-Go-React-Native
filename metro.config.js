const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add tflite and other asset extensions
config.resolver.assetExts.push(
  'onnx',
  'tflite',
  'bin',
  'txt',
  'pb',
  'xml'
);

module.exports = config;