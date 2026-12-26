import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SPACING } from '../../theme/tokens';
import { AppButton } from './AppButton';
import { AppText } from './AppText';

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <AppText variant="subtitle" style={styles.center}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="caption" tone="muted" style={[styles.center, styles.description]}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} compact variant="outline" style={styles.btn} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl + 8,
    paddingHorizontal: SPACING.xxl,
  },
  icon: {
    marginBottom: SPACING.md,
    opacity: 0.75,
  },
  center: {
    textAlign: 'center',
  },
  description: {
    marginTop: SPACING.xs + 2,
    maxWidth: 280,
  },
  btn: {
    marginTop: SPACING.lg,
  },
});
