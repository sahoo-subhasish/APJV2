import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { QrScanIcon, RefreshIcon } from '../../components/common/Icons';
import { useRegenerateMessQR } from '../../hooks/mutations/useMessAdminMutations';
import {
  useMessOverview,
  useMessQRCurrent,
} from '../../hooks/queries/useMessAdminQueries';
import { AdminNavigator } from '../../navigation/AdminNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import { showAlert, showConfirm } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { formatMealTypeLabel } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

interface Props {
  componentId: string;
}

function formatClock(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatCountdown(secondsLeft: number): string {
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MessQRScreen({ componentId }: Props) {
  const { palette } = useTheme();
  const qrQuery = useMessQRCurrent();
  const overviewQuery = useMessOverview();
  const regenerateMutation = useRegenerateMessQR();
  const [nowMs, setNowMs] = useState(() => Date.now());

  const qr = qrQuery.data;
  const nextRegenerateMs = qr?.nextRegenerateAt
    ? new Date(qr.nextRegenerateAt).getTime()
    : 0;
  const remainingSeconds =
    nextRegenerateMs > nowMs ? Math.ceil((nextRegenerateMs - nowMs) / 1000) : 0;

  useEffect(() => {
    if (remainingSeconds <= 0) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [remainingSeconds]);

  const handleRefreshQR = () => {
    showConfirm({
      title: 'Refresh QR Code',
      message: 'Generating a new QR code will immediately expire the previous one.',
      confirmLabel: 'Refresh QR',
      variant: 'warning',
      onConfirm: async () => {
        try {
          await regenerateMutation.mutateAsync();
          setNowMs(Date.now());
          haptics.success();
          showAlert('QR Refreshed', 'A new QR code is now active for students.', 'success');
        } catch (err) {
          haptics.error();
          showAlert('Refresh Failed', getUserFriendlyError(err), 'danger');
        }
      },
    });
  };

  const schedule = overviewQuery.data?.schedule;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Meal QR Code"
        subtitle="Display this code at the dining hall entrance"
        onBack={() => AdminNavigator.pop(componentId)}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {qrQuery.isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={palette.primary} />
            <AppText variant="caption" tone="muted" style={styles.loadingText}>
              Loading active meal QR...
            </AppText>
          </View>
        ) : qrQuery.isError || !qr ? (
          <View>
            <EmptyState
              icon={<QrScanIcon size={36} color={palette.textMuted} />}
              title="No active meal window"
              description={getUserFriendlyError(
                qrQuery.error,
                'A QR code is available only during Breakfast, Lunch, or Dinner timings.'
              )}
              actionLabel="Check Again"
              onAction={() => {
                qrQuery.refetch();
                overviewQuery.refetch();
              }}
            />

            {schedule ? (
              <AppCard style={styles.scheduleCard}>
                <AppText variant="subtitle" style={styles.scheduleTitle}>
                  Today&apos;s Serving Schedule
                </AppText>
                {(['breakfast', 'lunch', 'dinner'] as const).map((slot, index) => (
                  <View
                    key={slot}
                    style={[
                      styles.scheduleRow,
                      index < 2 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: palette.border,
                      },
                    ]}
                  >
                    <AppText variant="bodyMedium">{formatMealTypeLabel(slot)}</AppText>
                    <AppText variant="caption" tone="muted">
                      {schedule[slot].startTime} – {schedule[slot].endTime} IST
                    </AppText>
                  </View>
                ))}
              </AppCard>
            ) : null}
          </View>
        ) : (
          <View style={styles.qrSection}>
            <AppText variant="title" style={styles.mealHeading}>
              {formatMealTypeLabel(qr.type)} Attendance
            </AppText>
            <AppText variant="caption" tone="muted">
              {formatClock(qr.startsAt)} – {formatClock(qr.expiresAt)} · {qr.dateKey}
            </AppText>

            {/* Always crisp white surface for reliable camera scanning even in dark mode */}
            <View style={[styles.qrFrame, { borderColor: palette.border }]}>
              <Image
                source={{ uri: qr.qrImage }}
                style={styles.qrImage}
                resizeMode="contain"
              />
            </View>

            <AppText variant="caption" tone="muted" style={styles.scanHint}>
              Students scan this code from their Mess tab to mark meal attendance.
            </AppText>

            <View style={styles.refreshWrap}>
              <AppButton
                label={
                  remainingSeconds > 0
                    ? `Refresh QR (${formatCountdown(remainingSeconds)})`
                    : 'Refresh QR Code'
                }
                icon={
                  <RefreshIcon
                    size={18}
                    color={palette.primaryText}
                  />
                }
                loading={regenerateMutation.isPending}
                disabled={remainingSeconds > 0}
                onPress={handleRefreshQR}
                enableHaptic={false}
              />
              <AppText variant="small" tone="muted" style={styles.cooldownNote}>
                {remainingSeconds > 0
                  ? 'Cooldown active — QR can be refreshed once every 5 minutes.'
                  : 'Refreshing immediately invalidates the old QR code.'}
              </AppText>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    flexGrow: 1,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxxl * 2,
  },
  loadingText: {
    marginTop: SPACING.md,
  },
  scheduleCard: {
    marginTop: SPACING.lg,
  },
  scheduleTitle: {
    marginBottom: SPACING.sm,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm + 2,
  },
  qrSection: {
    alignItems: 'center',
    paddingTop: SPACING.md,
  },
  mealHeading: {
    marginBottom: 4,
  },
  qrFrame: {
    width: 288,
    height: 288,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    marginTop: SPACING.xl,
    elevation: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
  qrImage: {
    width: 256,
    height: 256,
  },
  scanHint: {
    textAlign: 'center',
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  refreshWrap: {
    width: '100%',
    marginTop: SPACING.xxl,
  },
  cooldownNote: {
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
});
