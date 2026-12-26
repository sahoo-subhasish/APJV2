import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import {
  ChevronRightIcon,
  LinkedInIcon,
  LockIcon,
  LogoutIcon,
  SunMoonIcon,
} from '../../components/common/Icons';
import { DEVELOPER_CREDIT } from '../../config/constants';
import { useLogout } from '../../hooks/mutations/useAuthMutations';
import { useAdminMe } from '../../hooks/queries/useAuthQueries';
import { AdminNavigator } from '../../navigation/AdminNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import { showAlert, showConfirm } from '../../utils/dialog';
import { getInitials } from '../../utils/formatters';

interface Props {
  componentId: string;
}

export function AdminProfileScreen({ componentId }: Props) {
  const { palette, mode } = useTheme();
  const adminMe = useAdminMe(true);
  const logoutMutation = useLogout();
  const admin = adminMe.data;

  const handleOpenDeveloperProfile = async () => {
    try {
      await Linking.openURL(DEVELOPER_CREDIT.linkedinUrl);
    } catch {
      showAlert('Unable to Open Link', 'Could not open LinkedIn profile on this device.', 'danger');
    }
  };

  const handleLogout = () => {
    showConfirm({
      title: 'Logout',
      message: 'Are you sure you want to sign out?',
      confirmLabel: 'Logout',
      variant: 'danger',
      onConfirm: () => logoutMutation.mutate('admin'),
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader title="Admin Profile" onBack={() => AdminNavigator.pop(componentId)} />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.profileHeader, { borderBottomColor: palette.border }]}>
          <View style={[styles.avatar, { backgroundColor: palette.primary }]}>
            <AppText variant="title" style={{ color: palette.primaryText }}>
              {getInitials(admin?.fullName)}
            </AppText>
          </View>
          <View style={styles.identity}>
            <AppText variant="title">{admin?.fullName ?? 'Admin'}</AppText>
            <AppText variant="caption" tone="muted" style={styles.phone}>
              {admin?.contactNumber ?? ''}
            </AppText>
            <View style={styles.badge}>
              <Badge label={admin?.role || 'Admin'} tone="info" />
            </View>
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Pressable
            onPress={() => AdminNavigator.openThemeSettings(componentId)}
            style={[styles.row, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border }]}
          >
            <View style={styles.left}>
              <SunMoonIcon size={19} color={palette.text} />
              <AppText variant="bodyMedium">Theme</AppText>
            </View>
            <View style={styles.right}>
              <AppText variant="caption" tone="muted">
                {mode === 'system' ? 'System' : mode === 'dark' ? 'Dark' : 'Light'}
              </AppText>
              <ChevronRightIcon size={18} color={palette.textMuted} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => AdminNavigator.openChangePassword(componentId, { role: 'admin' })}
            style={[styles.row, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border }]}
          >
            <View style={styles.left}>
              <LockIcon size={19} color={palette.text} />
              <AppText variant="bodyMedium">Change Password</AppText>
            </View>
            <ChevronRightIcon size={18} color={palette.textMuted} />
          </Pressable>

          <Pressable
            onPress={handleOpenDeveloperProfile}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
              pressed && { backgroundColor: palette.surface },
            ]}
          >
            <View style={styles.left}>
              <LinkedInIcon size={19} color={palette.text} />
              <View>
                <AppText variant="bodyMedium">Developed by</AppText>
                <AppText variant="small" tone="muted">
                  {DEVELOPER_CREDIT.name}
                </AppText>
              </View>
            </View>
            <View style={styles.right}>
              <AppText variant="caption" tone="muted">
                LinkedIn
              </AppText>
              <ChevronRightIcon size={18} color={palette.textMuted} />
            </View>
          </Pressable>

          <Pressable onPress={handleLogout} style={styles.row}>
            <View style={styles.left}>
              <LogoutIcon size={19} color={palette.error} />
              <AppText variant="bodyMedium" tone="error">
                {logoutMutation.isPending ? 'Logging out...' : 'Logout'}
              </AppText>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: SPACING.lg,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: SPACING.xl,
    marginBottom: SPACING.xl,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.lg,
  },
  identity: { flex: 1 },
  phone: { marginTop: 2 },
  badge: { marginTop: SPACING.sm },
  card: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
});
