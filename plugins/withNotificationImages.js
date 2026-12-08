const fs = require('fs');
const path = require('path');
const { withXcodeProject } = require('@expo/config-plugins');
const TARGET = 'NKNotificationService';

function configureProject(project, config, platformRoot) {
  const bundleIdentifier = `${config.ios.bundleIdentifier}.notifications`;
  const directory = path.join(platformRoot, TARGET);
  fs.mkdirSync(directory, { recursive: true });
  for (const file of ['NotificationService.swift', 'Info.plist']) {
    fs.copyFileSync(path.join(__dirname, '../native/notification-service', file), path.join(directory, file));
  }

  const targets = project.pbxNativeTargetSection();
  let entry = Object.entries(targets).find(([key, value]) =>
    !key.endsWith('_comment') && String(value.name).replaceAll('"', '') === TARGET);
  if (!entry) {
    const target = project.addTarget(TARGET, 'app_extension', TARGET, bundleIdentifier);
    project.addBuildPhase([`${TARGET}/NotificationService.swift`], 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);
    project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target.uuid);
    entry = [target.uuid, target.pbxNativeTarget];
  }

  const configurationLists = project.pbxXCConfigurationList();
  const configurations = project.pbxXCBuildConfigurationSection();
  const main = project.getFirstTarget().firstTarget;
  const mainConfigs = configurationLists[main.buildConfigurationList].buildConfigurations;
  for (const reference of mainConfigs) {
    const settings = configurations[reference.value].buildSettings;
    if (config.version) settings.MARKETING_VERSION = config.version;
    if (config.ios.buildNumber) settings.CURRENT_PROJECT_VERSION = config.ios.buildNumber;
  }
  const targetConfigs = configurationLists[entry[1].buildConfigurationList].buildConfigurations;
  for (const reference of targetConfigs) {
    const configuration = configurations[reference.value];
    const mainReference = mainConfigs.find(ref => configurations[ref.value].name === configuration.name);
    const settings = configurations[(mainReference || mainConfigs[0]).value].buildSettings;
    Object.assign(configuration.buildSettings, {
      INFOPLIST_FILE: `"${TARGET}/Info.plist"`,
      PRODUCT_BUNDLE_IDENTIFIER: `"${bundleIdentifier}"`,
      SWIFT_VERSION: '5.0',
      APPLICATION_EXTENSION_API_ONLY: 'YES',
      CODE_SIGN_STYLE: 'Automatic',
      IPHONEOS_DEPLOYMENT_TARGET: settings.IPHONEOS_DEPLOYMENT_TARGET || '15.1',
      TARGETED_DEVICE_FAMILY: settings.TARGETED_DEVICE_FAMILY || '"1,2"',
      CURRENT_PROJECT_VERSION: config.ios.buildNumber || settings.CURRENT_PROJECT_VERSION || '1',
      MARKETING_VERSION: config.version || settings.MARKETING_VERSION || '1.0',
      GENERATE_INFOPLIST_FILE: 'NO',
      CLANG_ENABLE_MODULES: 'YES',
    });
    const team = settings.DEVELOPMENT_TEAM || config.ios.appleTeamId;
    if (team) configuration.buildSettings.DEVELOPMENT_TEAM = team;
  }
  // The product is signed by its own target; retain standard embed attributes.
  for (const [key, file] of Object.entries(project.pbxBuildFileSection())) {
    if (!key.endsWith('_comment') && file.fileRef === entry[1].productReference) {
      file.settings = { ATTRIBUTES: ['RemoveHeadersOnCopy'] };
    }
  }
  return project;
}

function withNotificationImages(config) {
  if (!config.ios?.bundleIdentifier) throw new Error('iOS bundleIdentifier is required for notification images');
  const eas = config.extra?.eas || {};
  const build = eas.build || {};
  const experimental = build.experimental || {};
  const ios = experimental.ios || {};
  config.extra = {
    ...config.extra,
    eas: { ...eas, build: { ...build, experimental: { ...experimental, ios: {
      ...ios,
      appExtensions: [
        ...(ios.appExtensions || []).filter(extension => extension.targetName !== TARGET),
        { targetName: TARGET, bundleIdentifier: `${config.ios.bundleIdentifier}.notifications`, entitlements: {} },
      ],
    } } } },
  };
  return withXcodeProject(config, (mod) => {
    configureProject(mod.modResults, mod, mod.modRequest.platformProjectRoot);
    return mod;
  });
}
module.exports = withNotificationImages;
module.exports.configureProject = configureProject;
