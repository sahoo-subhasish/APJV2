import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { ConcernStatus } from '../../types/models';
import { formatStatusLabel } from '../../utils/formatters';
import { AppText } from './AppText';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'inverse';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const { palette } = useTheme();

  const colors: Record<BadgeTone, { bg: string; fg: string; border: string }> = {
    neutral: { bg: palette.surfaceMuted, fg: palette.textSecondary, border: palette.border },
    success: { bg: palette.successBg, fg: palette.success, border: palette.success },
    warning: { bg: palette.warningBg, fg: palette.warning, border: palette.warning },
    error: { bg: palette.errorBg, fg: palette.error, border: palette.error },
    info: { bg: palette.infoBg, fg: palette.info, border: palette.info },
    inverse: { bg: palette.primary, fg: palette.primaryText, border: palette.primary },
  };

  const c = colors[tone];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: c.bg, borderColor: tone === 'neutral' ? c.border : 'transparent' },
      ]}
    >
      <AppText variant="small" style={{ color: c.fg, fontWeight: '600' }}>
        {label}
      </AppText>
    </View>
  );
}

export function ConcernStatusBadge({ status }: { status: ConcernStatus }) {
  const toneMap: Record<ConcernStatus, BadgeTone> = {
    pending: 'warning',
    forwarded: 'info',
    resolved: 'success',
    rejected: 'error',
  };
  return <Badge label={formatStatusLabel(status)} tone={toneMap[status]} />;
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
});
