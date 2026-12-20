// The test renderer has no native font loader. Keep Expo's actual icon glyph maps.
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  isLoaded: () => true,
}));
