module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-native-navigation|react-native-svg|react-native-safe-area-context|react-native-keychain|react-native-haptic-feedback|react-native-image-picker|react-native-vision-camera|react-native-vision-camera-barcode-scanner|react-native-nitro-modules|@react-native-async-storage|@react-native-firebase|@tanstack)/)',
  ],
};
