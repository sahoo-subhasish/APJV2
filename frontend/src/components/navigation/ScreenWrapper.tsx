import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../theme/ThemeContext';
import { queryClient } from '../../utils/queryClient';
import { AppDialogHost } from '../common/AppDialogHost';

export function withAppProviders<P extends object>(
  Component: React.ComponentType<P>
): React.ComponentType<P> {
  function WrappedComponent(props: P) {
    const componentId = (props as { componentId?: string }).componentId;
    return (
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <Component {...props} />
            <AppDialogHost componentId={componentId} />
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
