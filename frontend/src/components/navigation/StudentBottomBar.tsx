import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { StudentTabKey } from '../../types/models';
import { haptics } from '../../utils/haptics';
import { AppText } from '../common/AppText';
import {
  ConcernIcon,
  HomeIcon,
  MessIcon,
  QrScanIcon,
  UserIcon,
} from '../common/Icons';

interface StudentBottomBarProps {
  activeTab: StudentTabKey;
  onSelect: (tab: StudentTabKey) => void;
  unseenNotices?: number;
  unresolvedConcerns?: number;
}

export function StudentBottomBar({
  activeTab,
  onSelect,
  unseenNotices = 0,
  unresolvedConcerns = 0,
}: StudentBottomBarProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();

  const handlePress = (tab: StudentTabKey) => {
    if (tab === 'scan' || tab !== activeTab) {
      haptics.selection();
      onSelect(tab);
    }
  };

  const renderTab = (
    key: Exclude<StudentTabKey, 'scan'>,
    label: string,
    IconComponent: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>,
    showDot = false,
    badgeCount = 0
  ) => {
    const active = activeTab === key;
    const color = active ? palette.tabBarActive : palette.tabBarInactive;

    return (
      <Pressable
        key={key}
        onPress={() => handlePress(key)}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={label}
        style={styles.tabItem}
      >
        <View style={styles.iconWrap}>
          <IconComponent size={21} color={color} strokeWidth={active ? 2.2 : 1.75} />
          {badgeCount > 0 ? (
            <View
              style={[
                styles.countBadge,
                { backgroundColor: palette.error, borderColor: palette.tabBarBackground },
              ]}
            >
              <AppText variant="small" style={styles.countBadgeText}>
                {badgeCount > 99 ? '99+' : badgeCount}
              </AppText>
            </View>
          ) : showDot ? (
            <View
              style={[
                styles.dot,
                { backgroundColor: palette.error, borderColor: palette.tabBarBackground },
              ]}
            />
          ) : null}
        </View>
        <AppText
          variant="small"
          style={{
            color,
            fontWeight: active ? '700' : '500',
            marginTop: 3,
          }}
          numberOfLines={1}
        >
          {label}
        </AppText>
      </Pressable>
    );
  };

  const isScanActive = activeTab === 'scan';

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: palette.tabBarBackground,
          borderTopColor: palette.border,
          paddingBottom: Math.max(insets.bottom, SPACING.sm),
        },
      ]}
    >
      {renderTab('home', 'Home', HomeIcon, unseenNotices > 0)}
      {renderTab('concerns', 'Concerns', ConcernIcon, false, unresolvedConcerns)}

      <View style={styles.centerSlot}>
        <Pressable
          onPress={() => handlePress('scan')}
          accessibilityRole="button"
          accessibilityLabel="Scan Mess QR"
          style={({ pressed }) => [
            styles.scanButton,
            {
              backgroundColor: palette.primary,
              borderColor: isScanActive ? palette.accent : palette.card,
            },
            pressed && styles.scanPressed,
          ]}
        >
          <QrScanIcon size={26} color={palette.primaryText} />
        </Pressable>
      </View>

      {renderTab('mess', 'Mess', MessIcon)}
      {renderTab('profile', 'Profile', UserIcon)}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    paddingTop: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  iconWrap: {
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  countBadge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    lineHeight: 11,
    fontWeight: '700',
  },
  centerSlot: {
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
  },
  scanButton: {
    width: 58,
    height: 58,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
  },
  scanPressed: {
    opacity: 0.84,
    transform: [{ scale: 0.96 }],
  },
});
