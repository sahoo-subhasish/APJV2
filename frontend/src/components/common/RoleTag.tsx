import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import type { MealRoleTag } from '../../types/models';
import { RADIUS } from '../../theme/tokens';
import { AppText } from './AppText';

const ROLE_CONFIG: Record<Exclude<MealRoleTag, null>, { label: string }> = {
  'mess-admin': { label: 'Mess Admin' },
  'mess-committee': { label: 'Mess Committee' },
  'general-secretary': { label: 'Gen. Sec.' },
  warden: { label: 'Warden' },
};

export function RoleTag({ roleTag }: { roleTag?: MealRoleTag }) {
  const { palette, isDark } = useTheme();
  if (!roleTag) return null;

  const isMessAdmin = roleTag === 'mess-admin';
  const isCommittee = roleTag === 'mess-committee';

  const bg = isMessAdmin
    ? isDark
      ? '#3A2114'
      : '#FCEEE6'
    : isCommittee
    ? isDark
      ? '#0F253D'
      : '#E8F2FC'
    : palette.infoBg;

  const fg = isMessAdmin
    ? isDark
      ? '#F2A374'
      : '#A9562A'
    : isCommittee
    ? isDark
      ? '#6EB3F5'
      : '#255F94'
    : palette.info;

  return (
    <View style={[styles.pill, { backgroundColor: bg, borderColor: fg }]}>
      <AppText variant="small" style={[styles.label, { color: fg }]}>
        {ROLE_CONFIG[roleTag].label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  label: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
