import React from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppCard } from '../../components/common/AppCard';
import { AppHeader } from '../../components/common/AppHeader';
import { AppText } from '../../components/common/AppText';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { PhoneIcon } from '../../components/common/Icons';
import { PullToRefresh } from '../../components/common/PullToRefresh';
import { CardListSkeleton } from '../../components/skeletons/ScreenSkeletons';
import { useAdminContacts } from '../../hooks/queries/useAdminContactQueries';
import { StudentNavigator } from '../../navigation/StudentNavigator';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import { getUserFriendlyError } from '../../utils/errorMessage';
import { getInitials } from '../../utils/formatters';

interface Props {
  componentId: string;
}

export function AdminContactsScreen({ componentId }: Props) {
  const { palette } = useTheme();
  const contactsQuery = useAdminContacts();

  const callNumber = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => undefined);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <AppHeader
        title="Admin Contacts"
        subtitle="Hostel wardens & administration"
        onBack={() => StudentNavigator.pop(componentId)}
      />

      {contactsQuery.isLoading ? (
        <CardListSkeleton count={3} />
      ) : contactsQuery.isError ? (
        <EmptyState
          title="Could not load contacts"
          description={getUserFriendlyError(contactsQuery.error)}
          actionLabel="Retry"
          onAction={() => contactsQuery.refetch()}
        />
      ) : (
        <PullToRefresh
          refreshing={contactsQuery.isRefetching && !contactsQuery.isLoading}
          onRefresh={() => {
            contactsQuery.refetch();
          }}
        >
          {(scrollProps) => (
            <FlatList
              data={contactsQuery.data ?? []}
              keyExtractor={(item) => item._id}
              contentContainerStyle={styles.listContent}
              {...scrollProps}
              renderItem={({ item }) => (
                <AppCard style={styles.card}>
                  <View style={styles.row}>
                    <View style={[styles.avatar, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}>
                      <AppText variant="bodySemiBold">{getInitials(item.fullName)}</AppText>
                    </View>

                    <View style={styles.info}>
                      <AppText variant="bodySemiBold">{item.fullName}</AppText>
                      <View style={styles.metaRow}>
                        <Badge label={item.role || 'Admin'} tone="neutral" />
                        <AppText variant="caption" tone="muted">
                          {item.contactNumber}
                        </AppText>
                      </View>
                    </View>

                    <Pressable
                      onPress={() => callNumber(item.contactNumber)}
                      accessibilityRole="button"
                      accessibilityLabel={`Call ${item.fullName}`}
                      style={[styles.callBtn, { borderColor: palette.borderStrong }]}
                    >
                      <PhoneIcon size={18} color={palette.text} />
                    </Pressable>
                  </View>
                </AppCard>
              )}
              ListEmptyComponent={
                <EmptyState
                  title="No contacts found"
                  description="Hostel admin contact details will appear here once available."
                />
              }
            />
          )}
        </PullToRefresh>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  info: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: 4,
  },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
