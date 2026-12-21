const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The web build's scripts are shipped as plain files and loaded inside the WebView.
config.resolver.assetExts.push('webjs');

module.exports = config;
