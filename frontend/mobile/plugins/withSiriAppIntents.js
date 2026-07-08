const {
  withDangerousMod,
  withXcodeProject,
  IOSConfig,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Adds the Siri "Ask Pocket Loya" App Intents to the iOS app and registers them
 * in the Xcode project so they compile into the main target. `expo prebuild`
 * (especially with --clean) regenerates the ios/ directory and drops any
 * hand-added native files, so we re-apply them here on every prebuild.
 *
 * The two Swift files live in plugins/siri/ as the source of truth; Siri opens
 * the app via `pocketloya://ask?q=...`, which the chat screen already handles.
 */
const SIRI_FILES = ['AppShortcuts.swift', 'AskPocketLoyaIntent.swift'];

const withSiriFiles = (config) =>
  withDangerousMod(config, [
    'ios',
    (cfg) => {
      const { projectName, platformProjectRoot } = cfg.modRequest;
      const srcDir = path.join(__dirname, 'siri');
      const destDir = path.join(platformProjectRoot, projectName, 'Intents');
      fs.mkdirSync(destDir, { recursive: true });
      for (const f of SIRI_FILES) {
        fs.copyFileSync(path.join(srcDir, f), path.join(destDir, f));
      }
      return cfg;
    },
  ]);

const withSiriBuildFiles = (config) =>
  withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const { projectName } = cfg.modRequest;
    const groupName = `${projectName}/Intents`;
    for (const f of SIRI_FILES) {
      const filepath = `${projectName}/Intents/${f}`;
      // Avoid duplicate references on incremental (non --clean) prebuilds.
      if (!project.hasFile(filepath)) {
        IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
          filepath,
          groupName,
          project,
        });
      }
    }
    return cfg;
  });

module.exports = (config) => withSiriBuildFiles(withSiriFiles(config));
