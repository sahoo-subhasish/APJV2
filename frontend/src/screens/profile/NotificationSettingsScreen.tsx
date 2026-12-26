import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../../components/common/AppButton';
import { AppCard } from '../../components/common/AppCard';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { SPACING } from '../../theme/tokens';
import { showAlert } from '../../utils/dialog';
import { syncStudentFCMToken } from '../../utils/notifications';
import { triggerNotificationVibration } from '../../utils/vibration';

interface Props {
  componentId: string;
}

export function NotificationSettingsScreen({ componentId }: Props) {
  const { palette } = useTheme();
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const token = await syncStudentFCMToken();
      if (token) {
        showAlert(
          'Notifications Active',
          'Your device is registered for hostel notices and meal alerts.',
          'success'
        );
      } else {
        showAlert(
          'Permission Required',
          'Could not register notifications. Please verify notification permission is enabled in system settings.',
          'warning'
        );
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Notifications"
        subtitle="Alerts & vibration"
        onBack={() => StudentNavigator.pop(componentId)}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <AppCard style={styles.card}>
          <AppText variant="subtitle">Push Alerts</AppText>
          <AppText variant="caption" tone="muted" style={styles.desc}>
            Receive instant alerts whenever a new hostel notice is posted or a meal window goes live.
          </AppText>
          <AppButton
            label="Enable & Sync Notifications"
            loading={syncing}
            onPress={handleSync}
            style={styles.btn}
          />
        </AppCard>

        <AppCard style={styles.card}>
          <AppText variant="subtitle">Notification Vibration</AppText>
          <AppText variant="caption" tone="muted" style={styles.desc}>
            Incoming alerts trigger a single steady 1-second vibration so you never miss meal timings or urgent notices.
          </AppText>
          <View style={styles.mtMd}>
            <AppButton
              label="Test Vibration"
              variant="outline"
              compact
              onPress={() => triggerNotificationVibration(`test-${Date.now()}`)}
            />
          </View>
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: SPACING.lg,
  },
  card: {
    marginBottom: SPACING.lg,
  },
  desc: {
    marginTop: SPACING.xs + 2,
  },
  btn: {
    marginTop: SPACING.lg,
  },
  mtMd: {
    marginTop: SPACING.md,
  },
});
