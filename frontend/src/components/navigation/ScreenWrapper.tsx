import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme/ThemeContext';
import { queryClient } from '../../utils/queryClient';

export function withAppProviders<P extends object>(
  Component: React.ComponentType<P>
): React.ComponentType<P> {
  function WrappedComponent(props: P) {
    return (
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <Component {...props} />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    );
  }

  WrappedComponent.displayName = `withAppProviders(${
    Component.displayName || Component.name || 'Screen'
  })`;

  return WrappedComponent;
}
