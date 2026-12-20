const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
// The imported anatomy atlas (assets/anatomy/atlas.bin, see tools/atlas/README.md) ships as an asset.
config.resolver.assetExts.push('bin');

module.exports = withNativeWind(config, { input: './global.css' });
