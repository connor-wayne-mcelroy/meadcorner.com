const IS_DEV = process.env.APP_VARIANT === 'development';

module.exports = ({ config }) => {
  if (process.env.EAS_BUILD_PROFILE === 'production' && process.env.EXPO_PUBLIC_SANDBOX !== '0') {
    throw new Error('Production requires the hosted release configuration');
  }
  if (process.env.EXPO_PUBLIC_SANDBOX === '0') {
    if (IS_DEV || !process.env.MC_ARTWORK_FILE || !process.env.GOOGLE_SERVICES_JSON) {
      throw new Error('Incomplete production configuration');
    }
    const { execFileSync } = require('node:child_process');
    execFileSync(process.execPath, ['../../infra/prepare.mjs', 'native'], { cwd: __dirname, stdio: 'inherit' });
    const official = require('./official.json');
    return {
      ...config, ...official,
      android: { ...official.android, googleServicesFile: process.env.GOOGLE_SERVICES_JSON },
      plugins: [...official.plugins, 'expo-web-browser', 'expo-font'],
    };
  }
  return sandboxConfig(config);
};

const sandboxConfig = (config) => ({
  ...config,
  name: IS_DEV ? config.name + ' (Dev)' : config.name,
  ios: {
    ...config.ios,
    bundleIdentifier: getUniqueIdentifier(),
  },
  android: {
    ...config.android,
    package: getUniqueIdentifier(),
  },
  plugins: [
    ...(config.plugins ?? []),
    "expo-web-browser",
    "expo-font",
  ],
});

const getUniqueIdentifier = () => {
  if (IS_DEV) {
    return 'test.example.journal.dev';
  }

  return 'test.example.journal';
};
