import React, { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MealReviewPost } from '../../components/cards/MealReviewPost';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { ExpandableText } from '../../components/common/ExpandableText';
import { ReplyBubbleIcon, SendIcon, TrashIcon } from '../../components/common/Icons';
import { RoleTag } from '../../components/common/RoleTag';
import { useDeleteMealRating } from '../../hooks/mutations/useMealMutations';
import {
  useCreateMealReply,
  useDeleteMealReply,
  useMealThread,
} from '../../hooks/queries/useMealFeedQueries';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { MealReplyItem } from '../../types/models';
import type { MealThreadProps } from '../../types/navigation';
import { showAlert, showConfirm } from '../../utils/dialog';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { formatMealTypeLabel, formatRelativeDate, getInitials } from '../../utils/formatters';
import { haptics } from '../../utils/haptics';

interface Props extends MealThreadProps {
  componentId: string;
}

interface ThreadedReply extends MealReplyItem {
  isChild: boolean;
}

export function MealThreadScreen({
  componentId,
  mealId,
  mealEntryId,
  type,
  initialReview,
  highlightReplyId,
}: Props) {
  const { palette, isDark } = useTheme();
  const threadQuery = useMealThread(mealId, mealEntryId, type);
  const createReply = useCreateMealReply();
  const deleteReply = useDeleteMealReply();
  const deleteRating = useDeleteMealRating();

  const [replyText, setReplyText] = useState('');
  const [replyTarget, setReplyTarget] = useState<{ id: string; name: string } | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const listRef = useRef<FlatList<ThreadedReply>>(null);
  const scrolledToHighlightRef = useRef<string | null>(null);
  const highlightOpacity = useRef(new Animated.Value(0)).current;
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);

  const review = threadQuery.data?.review ?? initialReview;
  const rawReplies = threadQuery.data?.replies ?? [];

  // Order top-level replies oldest-first, grouping direct children underneath with a thread connector line
  const threadedReplies = useMemo<ThreadedReply[]>(() => {
    const topLevel: MealReplyItem[] = [];
    const childrenMap = new Map<string, MealReplyItem[]>();

    for (const r of rawReplies) {
      if (!r.parentReplyId) {
        topLevel.push(r);
      } else {
        const list = childrenMap.get(r.parentReplyId) ?? [];
        list.push(r);
        childrenMap.set(r.parentReplyId, list);
      }
    }

    const result: ThreadedReply[] = [];
    const visited = new Set<string>();

    const appendDescendants = (parentId: string) => {
      const kids = childrenMap.get(parentId);
      if (!kids) return;
      for (const kid of kids) {
        if (visited.has(kid._id)) continue;
        visited.add(kid._id);
        result.push({ ...kid, isChild: true });
        appendDescendants(kid._id);
      }
    };

    for (const root of topLevel) {
      if (visited.has(root._id)) continue;
      visited.add(root._id);
      result.push({ ...root, isChild: false });
      appendDescendants(root._id);
    }

    // Safety net for any orphaned child
    for (const r of rawReplies) {
      if (!visited.has(r._id)) {
        result.push({ ...r, isChild: Boolean(r.parentReplyId) });
      }
    }

    return result;
  }, [rawReplies]);

  // Auto-scroll and briefly highlight the exact reply when opened from a notification
  useEffect(() => {
    if (!highlightReplyId || scrolledToHighlightRef.current === highlightReplyId) return;
    if (!threadedReplies.length) return;
    const index = threadedReplies.findIndex((r) => r._id === highlightReplyId);
    if (index < 0) return;

    scrolledToHighlightRef.current = highlightReplyId;
    setActiveHighlightId(highlightReplyId);
    highlightOpacity.setValue(1);

    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.35 });
      Animated.timing(highlightOpacity, {
        toValue: 0,
        duration: 2400,
        useNativeDriver: true,
      }).start(() => setActiveHighlightId(null));
    }, 280);

    return () => clearTimeout(timer);
  }, [highlightReplyId, threadedReplies, highlightOpacity]);

  const handleSendReply = async () => {
    const trimmed = replyText.trim();
    if (!trimmed || createReply.isPending) return;
    try {
      await createReply.mutateAsync({
        mealId,
        mealEntryId,
        type,
        body: trimmed,
        parentReplyId: replyTarget?.id ?? null,
      });
      setReplyText('');
      setReplyTarget(null);
      haptics.success();
    } catch (err) {
      haptics.error();
      showAlert('Reply Failed', getUserFriendlyError(err), 'danger');
    }
  };

  const handleDeleteReply = (replyId: string) => {
    showConfirm({
      title: 'Delete Reply',
      message: 'Remove this reply from the thread?',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await deleteReply.mutateAsync(replyId);
          haptics.success();
        } catch (err) {
          haptics.error();
          showAlert('Delete Failed', getUserFriendlyError(err), 'danger');
        }
      },
    });
  };

  const handleDeletePost = () => {
    showConfirm({
      title: 'Delete Rating',
      message: 'Delete your meal rating and all replies on it?',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await deleteRating.mutateAsync({ mealId, mealEntryId, type });
          haptics.success();
          await StudentNavigator.pop(componentId);
        } catch (err) {
          haptics.error();
          showAlert('Delete Failed', getUserFriendlyError(err), 'danger');
        }
      },
    });
  };

  const startReplyTo = (reply: MealReplyItem) => {
    setReplyTarget({ id: reply._id, name: reply.author?.fullName || 'Member' });
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const renderReply = ({ item }: { item: ThreadedReply }) => {
    const hasRole = Boolean(item.author?.roleTag);
    const avatarBorder =
      item.author?.roleTag === 'mess-admin'
        ? isDark
          ? '#E39A70'
          : '#A9562A'
        : hasRole
        ? palette.primary
        : palette.border;

    const isHighlighted = activeHighlightId === item._id;

    return (
      <View
        style={[
          styles.replyRow,
          item.isChild && styles.childReplyIndent,
          { borderBottomColor: palette.border },
        ]}
      >
        {isHighlighted ? (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark
                  ? 'rgba(59, 130, 196, 0.24)'
                  : 'rgba(37, 95, 148, 0.13)',
                opacity: highlightOpacity,
              },
            ]}
          />
        ) : null}

        {item.isChild ? (
          <View style={[styles.connectorLine, { backgroundColor: palette.border }]} />
        ) : null}

        <View
          style={[
            styles.replyAvatar,
            {
              backgroundColor: item.isDeleted ? palette.surface : palette.surfaceMuted,
              borderColor: item.isDeleted ? palette.border : avatarBorder,
              borderWidth: !item.isDeleted && hasRole ? 1.5 : 1,
            },
          ]}
        >
          <AppText variant="small" style={{ color: item.isDeleted ? palette.textMuted : palette.text, fontWeight: '700' }}>
            {item.isDeleted ? '—' : getInitials(item.author?.fullName)}
          </AppText>
        </View>

        <View style={styles.replyBodyCol}>
          {item.isDeleted ? (
            <AppText variant="caption" tone="muted" style={styles.deletedText}>
              This reply was deleted
            </AppText>
          ) : (
            <>
              <View style={styles.replyHeader}>
                <AppText variant="bodySemiBold" numberOfLines={1} style={styles.replyName}>
                  {item.author?.fullName || 'Member'}
                </AppText>
                <RoleTag roleTag={item.author?.roleTag} />
                <AppText variant="small" tone="muted">
                  · {formatRelativeDate(item.createdAt)}
                </AppText>
              </View>

              {item.replyingToName ? (
                <AppText variant="small" tone="muted" style={styles.replyingToLine}>
                  Replying to{' '}
                  <AppText variant="small" style={{ color: palette.primary, fontWeight: '600' }}>
                    @{item.replyingToName}
                  </AppText>
                </AppText>
              ) : null}

              <View style={styles.replyTextWrap}>
                <ExpandableText text={item.body} numberOfLines={4} collapseThreshold={180} />
              </View>

              <View style={styles.replyActions}>
                <Pressable
                  onPress={() => startReplyTo(item)}
                  hitSlop={10}
                  style={styles.replyActionBtn}
                >
                  <ReplyBubbleIcon size={14} color={palette.textMuted} />
                  <AppText variant="small" tone="muted">
                    Reply
                  </AppText>
                </Pressable>

                {item.canDelete ? (
                  <Pressable
                    onPress={() => handleDeleteReply(item._id)}
                    hitSlop={10}
                    style={styles.replyActionBtn}
                  >
                    <TrashIcon size={14} color={palette.error} />
                    <AppText variant="small" tone="error">
                      Delete
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title={`${formatMealTypeLabel(type)} Review`}
        onBack={() => StudentNavigator.pop(componentId)}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          ref={listRef}
          data={threadedReplies}
          keyExtractor={(item) => item._id}
          renderItem={renderReply}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          onScrollToIndexFailed={({ index }) => {
            setTimeout(() => {
              listRef.current?.scrollToOffset({ offset: index * 110, animated: true });
            }, 120);
          }}
          ListHeaderComponent={
            review ? (
              <View>
                <MealReviewPost
                  review={review}
                  showMealChip
                  fullText
                  onReplyPress={() => {
                    setReplyTarget(null);
                    inputRef.current?.focus();
                  }}
                  onDelete={review.canDelete ? handleDeletePost : undefined}
                  onPreviewImage={setPreviewUri}
                />
                <View style={[styles.repliesHeader, { borderBottomColor: palette.border }]}>
                  <AppText variant="captionMedium" tone="secondary">
                    Replies ({rawReplies.filter((r) => !r.isDeleted).length})
                  </AppText>
                </View>
              </View>
            ) : threadQuery.isLoading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="small" color={palette.primary} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            threadQuery.isLoading ? undefined : threadQuery.isError ? (
              <EmptyState
                title="Could not load replies"
                description={getUserFriendlyError(threadQuery.error)}
                actionLabel="Retry"
                onAction={() => threadQuery.refetch()}
              />
            ) : (
              <View style={styles.emptyReplies}>
                <AppText variant="caption" tone="muted">
                  No replies yet. Be the first to join the conversation.
                </AppText>
              </View>
            )
          }
        />

        {/* Sticky X/Twitter-style Reply Composer */}
        <SafeAreaView
          edges={['bottom']}
          style={[
            styles.composerWrap,
            { backgroundColor: palette.background, borderTopColor: palette.border },
          ]}
        >
          {replyTarget ? (
            <View style={styles.targetBanner}>
              <AppText variant="small" tone="muted">
                Replying to{' '}
                <AppText variant="small" style={{ color: palette.primary, fontWeight: '600' }}>
                  {replyTarget.name}
                </AppText>
              </AppText>
              <Pressable onPress={() => setReplyTarget(null)} hitSlop={10}>
                <AppText variant="small" tone="muted">
                  Cancel
                </AppText>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.composerRow}>
            <TextInput
              ref={inputRef}
              value={replyText}
              onChangeText={setReplyText}
              placeholder={
                replyTarget ? `Reply to ${replyTarget.name}...` : 'Post your reply...'
              }
              placeholderTextColor={palette.textMuted}
              multiline
              maxLength={500}
              style={[
                styles.input,
                {
                  color: palette.text,
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            />
            <Pressable
              onPress={handleSendReply}
              disabled={!replyText.trim() || createReply.isPending}
              accessibilityRole="button"
              accessibilityLabel="Send reply"
              style={({ pressed }) => [
                styles.sendBtn,
                { backgroundColor: palette.primary },
                (!replyText.trim() || createReply.isPending) && styles.sendDisabled,
                pressed && styles.pressed,
              ]}
            >
              {createReply.isPending ? (
                <ActivityIndicator size="small" color={palette.primaryText} />
              ) : (
                <SendIcon size={16} color={palette.primaryText} />
              )}
            </Pressable>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>

      {/* Fullscreen Photo Preview */}
      {previewUri ? (
        <Modal
          visible
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setPreviewUri(null)}
        >
          <Pressable style={styles.lightboxBackdrop} onPress={() => setPreviewUri(null)}>
            <Image
              source={{ uri: previewUri }}
              style={styles.lightboxImage}
              resizeMode="contain"
            />
            <AppText variant="caption" style={styles.lightboxHint}>
              Tap anywhere to close
            </AppText>
          </Pressable>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  listContent: {
    paddingBottom: SPACING.xl,
  },
  loadingWrap: {
    paddingVertical: SPACING.xxxl,
    alignItems: 'center',
  },
  repliesHeader: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  emptyReplies: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xxl,
    alignItems: 'center',
  },
  replyRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: SPACING.sm + 2,
    position: 'relative',
  },
  childReplyIndent: {
    paddingLeft: SPACING.lg + 30,
  },
  connectorLine: {
    position: 'absolute',
    left: SPACING.lg + 14,
    top: 0,
    bottom: 0,
    width: 1.5,
  },
  replyAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyBodyCol: {
    flex: 1,
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  replyName: {
    fontSize: 13.5,
    lineHeight: 18,
  },
  replyingToLine: {
    marginTop: 1,
  },
  replyTextWrap: {
    marginTop: 4,
  },
  deletedText: {
    fontStyle: 'italic',
    paddingVertical: 4,
  },
  replyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    marginTop: SPACING.xs + 2,
  },
  replyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  composerWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  targetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 108,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: SPACING.md + 2,
    paddingTop: Platform.OS === 'ios' ? 10 : 8,
    paddingBottom: Platform.OS === 'ios' ? 10 : 8,
    fontSize: 14,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.85,
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  lightboxImage: {
    width: '100%',
    height: '76%',
  },
  lightboxHint: {
    color: 'rgba(255, 255, 255, 0.72)',
    marginTop: SPACING.md,
  },
});
