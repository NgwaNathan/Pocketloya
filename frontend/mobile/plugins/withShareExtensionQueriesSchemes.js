const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * expo-share-intent's iOS Share Extension reopens the host app via the app's
 * custom URL scheme (e.g. `pocketloya://dataUrl=...`). From inside an app
 * extension, `canOpenURL` only succeeds when that scheme is declared in the
 * extension's own `LSApplicationQueriesSchemes`. expo-share-intent does not add
 * it, so without this the redirect hits the "canOpenURL KO" branch and the main
 * app never opens. This plugin injects the scheme into the generated
 * ShareExtension-Info.plist after prebuild.
 */
module.exports = function withShareExtensionQueriesSchemes(config) {
  const scheme = Array.isArray(config.scheme) ? config.scheme[0] : config.scheme;

  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      if (!scheme) return cfg;
      const plistPath = path.join(
        cfg.modRequest.platformProjectRoot,
        'ShareExtension',
        'ShareExtension-Info.plist',
      );
      if (!fs.existsSync(plistPath)) return cfg;

      let contents = fs.readFileSync(plistPath, 'utf8');
      if (contents.includes('LSApplicationQueriesSchemes')) return cfg;

      contents = contents.replace(
        /\s*<\/dict>\s*<\/plist>\s*$/,
        `\n    <key>LSApplicationQueriesSchemes</key>\n` +
          `    <array>\n      <string>${scheme}</string>\n    </array>\n` +
          `  </dict>\n</plist>\n`,
      );
      fs.writeFileSync(plistPath, contents);
      return cfg;
    },
  ]);
};
