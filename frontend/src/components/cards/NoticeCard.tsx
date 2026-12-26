import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { Notice, NoticeAuthor } from '../../types/models';
import { formatRelativeDate, getInitials } from '../../utils/formatters';
import { AppText } from '../common/AppText';
import { TrashIcon } from '../common/Icons';

interface NoticeCardProps {
  notice: Notice;
  fallbackAuthor?: string;
  onPress?: () => void;
  onDelete?: () => void;
  numberOfLines?: number;
}

export function NoticeCard({
  notice,
  fallbackAuthor = 'Hostel Admin',
  onPress,
  onDelete,
  numberOfLines = 2,
}: NoticeCardProps) {
  const { palette } = useTheme();
  const author =
    typeof notice.adminId === 'object' && notice.adminId !== null
      ? (notice.adminId as NoticeAuthor).fullName
      : fallbackAuthor;

  const isUnread = Boolean(notice.isNew);

  const inner = (
    <View style={styles.row}>
      {/* Unread dot indicator (YouTube notification style) */}
      <View style={styles.dotSlot}>
        {isUnread ? (
          <View style={[styles.unreadDot, { backgroundColor: palette.primary }]} />
        ) : null}
      </View>

      {/* Circular Author Avatar */}
      <View
        style={[
          styles.avatar,
          {
            backgroundColor: isUnread ? palette.primary : palette.surfaceMuted,
            borderColor: isUnread ? palette.primary : palette.border,
          },
        ]}
      >
        <AppText
          variant="captionMedium"
          style={{
            color: isUnread ? palette.primaryText : palette.textSecondary,
            fontWeight: '700',
          }}
        >
          {getInitials(author)}
        </AppText>
      </View>

      {/* Text Content */}
      <View style={styles.content}>
        <AppText
          variant={isUnread ? 'bodySemiBold' : 'bodyMedium'}
          numberOfLines={1}
        >
          {author}
        </AppText>

        <AppText
          variant="caption"
          tone={isUnread ? 'primary' : 'secondary'}
          numberOfLines={numberOfLines}
          ellipsizeMode="tail"
          style={styles.preview}
        >
          {notice.notice}
        </AppText>

        <AppText variant="small" tone="muted" style={styles.time}>
          {formatRelativeDate(notice.createdAt)}
        </AppText>
      </View>

      {/* Optional Delete Button (Admin) */}
      {onDelete ? (
        <Pressable
          onPress={onDelete}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Delete notice"
          style={[styles.deleteBtn, { borderColor: palette.border }]}
        >
          <TrashIcon size={16} color={palette.error} />
        </Pressable>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.container,
          {
            backgroundColor: isUnread ? palette.surface : palette.background,
            borderBottomColor: palette.border,
          },
          pressed && { opacity: 0.72 },
        ]}
      >
        {inner}
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isUnread ? palette.surface : palette.background,
          borderBottomColor: palette.border,
        },
      ]}
    >
      {inner}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RADIUS.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 2,
    paddingVertical: SPACING.md,
    paddingRight: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dotSlot: {
    width: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 18,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  content: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  preview: {
    marginTop: 2,
    lineHeight: 19,
  },
  time: {
    marginTop: 4,
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
});
