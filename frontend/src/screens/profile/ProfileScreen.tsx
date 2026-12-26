import React from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import {
  BellIcon,
  BookIcon,
  CalendarIcon,
  ChevronRightIcon,
  LinkedInIcon,
  LockIcon,
  LogoutIcon,
  PhoneIcon,
  SunMoonIcon,
} from '../../components/common/Icons';
import { DEVELOPER_CREDIT } from '../../config/constants';
import { useLogout } from '../../hooks/mutations/useAuthMutations';
import { useToggleAttendance } from '../../hooks/mutations/useStudentMutations';
import { useStudentMe } from '../../hooks/queries/useAuthQueries';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import { showAlert, showConfirm } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { getInitials } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

interface ProfileScreenProps {
  componentId: string;
}

interface MenuRowProps {
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  onPress: () => void;
  destructive?: boolean;
  isLast?: boolean;
}

function MenuRow({
  icon,
  label,
  subtitle,
  trailing,
  onPress,
  destructive = false,
  isLast = false,
}: MenuRowProps) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        !isLast && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: palette.border,
        },
        pressed && { backgroundColor: palette.surface },
      ]}
    >
      <View style={styles.menuLeft}>
        <View style={styles.menuIcon}>{icon}</View>
        <View style={styles.flexShrink}>
          <AppText variant="bodyMedium" tone={destructive ? 'error' : 'primary'}>
            {label}
          </AppText>
          {subtitle ? (
            <AppText variant="small" tone="muted">
              {subtitle}
            </AppText>
          ) : null}
        </View>
      </View>
      <View style={styles.menuRight}>
        {trailing}
        {!destructive ? <ChevronRightIcon size={18} color={palette.textMuted} /> : null}
      </View>
    </Pressable>
  );
}

export function ProfileScreen({ componentId }: ProfileScreenProps) {
  const { palette, mode } = useTheme();
  const meQuery = useStudentMe(true);
  const toggleAttendance = useToggleAttendance();
  const logoutMutation = useLogout();
  const student = meQuery.data;

  const handleTogglePresence = async () => {
    if (toggleAttendance.isPending) return;
    try {
      await toggleAttendance.mutateAsync();
      haptics.selection();
    } catch (err) {
      haptics.error();
      showAlert('Update Failed', getUserFriendlyError(err), 'danger');
    }
  };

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
      onConfirm: () => {
        logoutMutation.mutate('student');
      },
    });
  };

  const themeLabel =
    mode === 'system' ? 'System' : mode === 'dark' ? 'Dark' : 'Light';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Page Header matching Concerns & Mess */}
      <AppText variant="display" style={styles.pageTitle}>
        Profile
      </AppText>

      {/* Profile Header matching Image 3 #2 wireframe */}
      <View style={[styles.profileHeader, { borderBottomColor: palette.border }]}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: palette.primary, borderColor: palette.border },
          ]}
        >
          <AppText variant="title" style={{ color: palette.primaryText }}>
            {getInitials(student?.fullName)}
          </AppText>
        </View>

        <View style={styles.identity}>
          <AppText variant="title" numberOfLines={1}>
            {student?.fullName ?? 'Student'}
          </AppText>
          {student ? (
            <>
              <AppText variant="caption" tone="secondary" style={styles.idLine}>
                {student.program} : {student.branch} · {student.regNumber}
              </AppText>
              <AppText variant="caption" tone="secondary">
                Room : {student.roomNumber}  ·  Bed : {student.bed}
              </AppText>
              {student.role === 'committee-member' ? (
                <View style={styles.roleBadge}>
                  <Badge label="Committee Member" tone="info" />
                </View>
              ) : student.role === 'general-secretary' ? (
                <View style={styles.roleBadge}>
                  <Badge label="General Secretary" tone="info" />
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </View>

      {/* All 7 Profile Actions from Image 3 #2 */}
      <View
        style={[
          styles.menuCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View
          style={[
            styles.menuRow,
            {
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: palette.border,
            },
          ]}
        >
          <View style={styles.menuLeft}>
            <View style={styles.menuIcon}>
              <CalendarIcon size={19} color={palette.text} />
            </View>
            <View>
              <AppText variant="bodyMedium">Hostel Presence</AppText>
              {student ? (
                <AppText
                  variant="small"
                  tone={student.present ? 'success' : 'warning'}
                >
                  {student.present ? 'Present' : 'Absent'}
                </AppText>
              ) : null}
            </View>
          </View>
          <View style={styles.menuRight}>
            {toggleAttendance.isPending ? (
              <ActivityIndicator size="small" color={palette.primary} />
            ) : (
              <Switch
                value={Boolean(student?.present)}
                onValueChange={handleTogglePresence}
                trackColor={{ false: palette.border, true: palette.success }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={palette.border}
                accessibilityLabel="Toggle hostel presence"
              />
            )}
          </View>
        </View>

        <MenuRow
          icon={<SunMoonIcon size={19} color={palette.text} />}
          label="Theme"
          onPress={() => StudentNavigator.openThemeSettings(componentId)}
          trailing={
            <AppText variant="caption" tone="muted" style={styles.mrSm}>
              {themeLabel}
            </AppText>
          }
        />

        <MenuRow
          icon={<BookIcon size={19} color={palette.text} />}
          label="Hostel Rules & Regulation"
          onPress={() => StudentNavigator.openHostelRules(componentId)}
        />

        <MenuRow
          icon={<BellIcon size={19} color={palette.text} />}
          label="Notifications"
          onPress={() => StudentNavigator.openNotificationSettings(componentId)}
        />

        <MenuRow
          icon={<LockIcon size={19} color={palette.text} />}
          label="Change Password"
          onPress={() => StudentNavigator.openChangePassword(componentId, { role: 'student' })}
        />

        <MenuRow
          icon={<PhoneIcon size={19} color={palette.text} />}
          label="Admin Contacts"
          onPress={() => StudentNavigator.openAdminContacts(componentId)}
        />

        <MenuRow
          icon={<LinkedInIcon size={19} color={palette.text} />}
          label="Developed by"
          subtitle={DEVELOPER_CREDIT.name}
          onPress={handleOpenDeveloperProfile}
          trailing={
            <AppText variant="caption" tone="muted" style={styles.mrSm}>
              LinkedIn
            </AppText>
          }
        />

        <MenuRow
          icon={<LogoutIcon size={19} color={palette.error} />}
          label={logoutMutation.isPending ? 'Logging out...' : 'Logout'}
          onPress={handleLogout}
          destructive
          isLast
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xxxl + 16,
  },
  pageTitle: {
    marginBottom: SPACING.lg,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: SPACING.xl,
    marginBottom: SPACING.xl,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.lg,
  },
  identity: {
    flex: 1,
  },
  idLine: {
    marginTop: 3,
  },
  roleBadge: {
    marginTop: SPACING.sm,
  },
  menuCard: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg - 1,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  flexShrink: {
    flexShrink: 1,
  },
  menuIcon: {
    width: 28,
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mrSm: {
    marginRight: SPACING.sm,
  },
});
