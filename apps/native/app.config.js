const IS_DEV = process.env.APP_VARIANT === 'development';

export default ({ config }) => ({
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
