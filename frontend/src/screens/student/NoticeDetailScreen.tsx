import React, { useEffect, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { DetailSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { useMarkNoticeRead } from '../../hooks/mutations/useNoticeMutations';
import { useStudentNotices } from '../../hooks/queries/useNoticeQueries';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { NoticeAuthor } from '../../types/models';
import type { NoticeDetailProps } from '../../types/navigation';
import { formatDateTime, getInitials } from '../../utils/formatters';

interface Props extends NoticeDetailProps {
  componentId: string;
}

function parseBlogNotice(raw: string): {
  headline: string;
  paragraphs: string[];
  readMinutes: number;
} {
  const cleaned = raw.trim();
  const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 180));

  const lines = cleaned
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length > 1) {
    return {
      headline: lines[0],
      paragraphs: lines.slice(1),
      readMinutes,
    };
  }

  return {
    headline: 'Official Hostel Announcement',
    paragraphs: [cleaned],
    readMinutes,
  };
}

export function NoticeDetailScreen({ componentId, noticeId, initialNotice }: Props) {
  const { palette } = useTheme();
  const noticesQuery = useStudentNotices();
  const markReadMutation = useMarkNoticeRead();
  const didMarkRef = useRef(false);

  const notice = useMemo(
    () => noticesQuery.data?.notices.find((n) => n._id === noticeId) ?? initialNotice,
    [noticesQuery.data?.notices, noticeId, initialNotice]
  );

  // Mark this specific notice as read ONLY once the student opens it.
  useEffect(() => {
    if (!notice || didMarkRef.current) return;
    if (notice.isNew) {
      didMarkRef.current = true;
      markReadMutation.mutate(notice._id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice?._id, notice?.isNew]);

  const author =
    notice && typeof notice.adminId === 'object' && notice.adminId !== null
      ? (notice.adminId as NoticeAuthor)
      : null;

  const parsed = useMemo(
    () => (notice ? parseBlogNotice(notice.notice) : null),
    [notice]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Notice"
        onBack={() => StudentNavigator.pop(componentId)}
      />

      {!notice && noticesQuery.isLoading ? (
        <DetailSkeleton />
      ) : !notice || !parsed ? (
        <EmptyState
          title="Notice not found"
          description="This notice may have been removed by the hostel administration."
          actionLabel="Go Back"
          onAction={() => StudentNavigator.pop(componentId)}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Editorial Category Label */}
          <View style={styles.kickerRow}>
            <View style={[styles.kickerPill, { backgroundColor: palette.accentBg }]}>
              <AppText variant="overline" style={{ color: palette.accent }}>
                HOSTEL NOTICE
              </AppText>
            </View>
            <AppText variant="small" tone="muted">
              {parsed.readMinutes} min read
            </AppText>
          </View>

          {/* Blog Headline */}
          <AppText variant="display" style={styles.headline}>
            {parsed.headline}
          </AppText>

          {/* Author Byline */}
          <View
            style={[
              styles.bylineRow,
              { borderBottomColor: palette.border },
            ]}
          >
            <View
              style={[
                styles.avatar,
                { backgroundColor: palette.primary },
              ]}
            >
              <AppText variant="captionMedium" style={{ color: palette.primaryText }}>
                {getInitials(author?.fullName ?? 'Hostel Admin')}
              </AppText>
            </View>

            <View style={styles.bylineMeta}>
              <View style={styles.authorLine}>
                <AppText variant="bodySemiBold" numberOfLines={1}>
                  {author?.fullName ?? 'Hostel Admin'}
                </AppText>
                {author?.role ? <Badge label={author.role} tone="neutral" /> : null}
              </View>
              <AppText variant="small" tone="muted" style={styles.date}>
                Published on {formatDateTime(notice.createdAt)}
              </AppText>
            </View>
          </View>

          {/* Editorial Article Body */}
          <View style={styles.articleBody}>
            {parsed.paragraphs.map((paragraph, index) => (
              <AppText
                key={index}
                variant="body"
                tone="secondary"
                style={styles.paragraph}
              >
                {paragraph}
              </AppText>
            ))}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.xxxl + 16,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  kickerPill: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  headline: {
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: -0.4,
    marginBottom: SPACING.xl,
  },
  bylineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: SPACING.lg,
    marginBottom: SPACING.xl,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  bylineMeta: {
    flex: 1,
  },
  authorLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  date: {
    marginTop: 2,
  },
  articleBody: {
    gap: SPACING.lg,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 27,
  },
});
