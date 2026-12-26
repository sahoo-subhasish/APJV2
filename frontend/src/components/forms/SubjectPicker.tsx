import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { CONCERN_SUBJECTS } from '../../config/constants';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { ConcernSubject } from '../../types/models';
import { formatSubjectLabel } from '../../utils/formatters';
import { AppModal } from '../common/AppModal';
import { AppText } from '../common/AppText';
import { ChevronRightIcon } from '../common/Icons';

interface SubjectPickerProps {
  value: ConcernSubject | '';
  onSelect: (value: ConcernSubject) => void;
  error?: string;
  touched?: boolean;
}

export function SubjectPicker({ value, onSelect, error, touched }: SubjectPickerProps) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);
  const showError = Boolean(touched && error);

  return (
    <View style={styles.container}>
      <AppText variant="captionMedium" tone="secondary" style={styles.label}>
        Subject
      </AppText>

      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Select concern subject"
        style={[
          styles.trigger,
          {
            backgroundColor: palette.card,
            borderColor: showError ? palette.error : palette.border,
          },
        ]}
      >
        <AppText variant="body" tone={value ? 'primary' : 'muted'}>
          {value ? formatSubjectLabel(value) : 'Select a subject'}
        </AppText>
        <ChevronRightIcon size={18} color={palette.textMuted} />
      </Pressable>

      {showError ? (
        <AppText variant="small" tone="error" style={styles.error}>
          {error}
        </AppText>
      ) : null}

      <AppModal visible={open} title="Select Subject" onClose={() => setOpen(false)}>
        <FlatList
          data={CONCERN_SUBJECTS}
          keyExtractor={(item) => item.value}
          renderItem={({ item }) => {
            const selected = item.value === value;
            return (
              <Pressable
                onPress={() => {
                  onSelect(item.value);
                  setOpen(false);
                }}
                style={[
                  styles.option,
                  {
                    borderColor: selected ? palette.primary : palette.border,
                    backgroundColor: selected ? palette.surfaceMuted : palette.card,
                  },
                ]}
              >
                <AppText variant={selected ? 'bodySemiBold' : 'body'}>{item.label}</AppText>
                {selected ? (
                  <AppText variant="small" tone="secondary">
                    Selected
                  </AppText>
                ) : null}
              </Pressable>
            );
          }}
        />
      </AppModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.lg,
  },
  label: {
    marginBottom: SPACING.xs + 2,
  },
  trigger: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  error: {
    marginTop: SPACING.xs,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md + 2,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
  },
});
