import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { MealReviewPostItem } from '../../types/models';
import { formatMealTypeLabel, getInitials } from '../../utils/formatters';
import { AppText } from '../common/AppText';
import { ExpandableText } from '../common/ExpandableText';
import { ReplyBubbleIcon, StarIcon, TrashIcon } from '../common/Icons';
import { RoleTag } from '../common/RoleTag';

interface MealReviewPostProps {
  review: MealReviewPostItem;
  showMealChip?: boolean;
  fullText?: boolean;
  onPress?: () => void;
  onReplyPress?: () => void;
  onDelete?: () => void;
  onPreviewImage?: (uri: string) => void;
}

/**
 * Clean Twitter/X-style meal review post row separated by hairline dividers.
 */
export function MealReviewPost({
  review,
  showMealChip = false,
  fullText = false,
  onPress,
  onReplyPress,
  onDelete,
  onPreviewImage,
}: MealReviewPostProps) {
  const { palette, isDark } = useTheme();
  const hasRole = Boolean(review.author?.roleTag);

  const avatarBorder =
    review.author?.roleTag === 'mess-admin'
      ? isDark
        ? '#E39A70'
        : '#A9562A'
      : hasRole
      ? palette.primary
      : palette.border;

  const content = (
    <View
      style={[
        styles.post,
        { borderBottomColor: palette.border },
      ]}
    >
      {/* Left Avatar Column */}
      <View
        style={[
          styles.avatar,
          {
            backgroundColor: hasRole ? palette.surface : palette.surfaceMuted,
            borderColor: avatarBorder,
            borderWidth: hasRole ? 1.5 : 1,
          },
        ]}
      >
        <AppText variant="captionMedium" style={{ color: palette.text, fontWeight: '700' }}>
          {getInitials(review.author?.fullName)}
        </AppText>
      </View>

      {/* Right Content Column */}
      <View style={styles.bodyCol}>
        {/* Author Name + Role Tag + Meta */}
        <View style={styles.headerRow}>
          <View style={styles.nameGroup}>
            <AppText variant="bodySemiBold" numberOfLines={1} style={styles.nameText}>
              {review.author?.fullName || 'Student'}
            </AppText>
            <RoleTag roleTag={review.author?.roleTag} />
          </View>
          {showMealChip ? (
            <View
              style={[
                styles.mealTag,
                { backgroundColor: palette.surfaceMuted },
              ]}
            >
              <AppText variant="small" tone="secondary" style={styles.mealTagText}>
                {formatMealTypeLabel(review.type)}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((star) => (
              <StarIcon
                key={star}
                size={13}
                color={star <= review.rating ? palette.warning : palette.border}
                filled={star <= review.rating}
              />
            ))}
          </View>
          <AppText variant="small" tone="muted">
            {review.rating}.0
            {review.author?.roomNumber ? ` · Room ${review.author.roomNumber}` : ''}
          </AppText>
        </View>

        {/* Expandable Comment Text */}
        {review.comment ? (
          <View style={styles.commentWrap}>
            <ExpandableText
              text={review.comment}
              numberOfLines={3}
              defaultExpanded={fullText}
            />
          </View>
        ) : null}

        {/* Attached Photo */}
        {review.image ? (
          <Pressable
            onPress={() => onPreviewImage?.(review.image)}
            accessibilityRole="imagebutton"
            accessibilityLabel="View meal review photo"
            style={styles.imageWrap}
          >
            <Image
              source={{ uri: review.image }}
              style={[styles.postImage, { borderColor: palette.border }]}
              resizeMode="cover"
            />
          </Pressable>
        ) : null}

        {/* Minimal X/Twitter Action Bar */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={onReplyPress ?? onPress}
            hitSlop={10}
            style={styles.actionItem}
            accessibilityRole="button"
            accessibilityLabel="Reply to meal review"
          >
            <ReplyBubbleIcon size={16} color={palette.textMuted} />
            <AppText variant="small" tone="muted">
              {review.replyCount > 0 ? String(review.replyCount) : 'Reply'}
            </AppText>
          </Pressable>

          {review.canDelete && onDelete ? (
            <Pressable
              onPress={onDelete}
              hitSlop={10}
              style={styles.actionItem}
              accessibilityRole="button"
              accessibilityLabel="Delete your meal rating"
            >
              <TrashIcon size={15} color={palette.error} />
              <AppText variant="small" tone="error">
                Delete
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [pressed && { backgroundColor: palette.surface }]}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  post: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: SPACING.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyCol: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  nameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  nameText: {
    fontSize: 14.5,
    lineHeight: 19,
  },
  mealTag: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  mealTagText: {
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  stars: {
    flexDirection: 'row',
    gap: 1.5,
  },
  commentWrap: {
    marginTop: 6,
  },
  imageWrap: {
    marginTop: SPACING.sm + 2,
  },
  postImage: {
    width: '100%',
    height: 195,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xl,
    marginTop: SPACING.sm + 2,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
});
