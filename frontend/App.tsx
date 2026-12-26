import React from 'react';
import { LoginScreen } from './src/screens/auth/LoginScreen';
import { withAppProviders } from './src/components/navigation/ScreenWrapper';

const RootFallback = withAppProviders(LoginScreen);

/**
 * Navigation is bootstrapped in index.js via Wix react-native-navigation.
 * This export is preserved for tooling / tests.
 */
export default function App() {
  return <RootFallback />;
}
