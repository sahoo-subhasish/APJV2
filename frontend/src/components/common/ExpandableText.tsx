import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type TextStyle, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { TYPOGRAPHY } from '../../theme/tokens';

interface ExpandableTextProps {
  text: string;
  numberOfLines?: number;
  collapseThreshold?: number;
  style?: StyleProp<TextStyle>;
  defaultExpanded?: boolean;
}

/**
 * Truncates long comments with a clean inline "more" / "less" toggle.
 */
export function ExpandableText({
  text,
  numberOfLines = 3,
  collapseThreshold = 135,
  style,
  defaultExpanded = false,
}: ExpandableTextProps) {
  const { palette } = useTheme();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [overflows, setOverflows] = useState(() => text.length > collapseThreshold);

  if (!text) return null;

  return (
    <View>
      <Text
        style={[
          styles.body,
          { color: palette.text },
          style,
        ]}
        numberOfLines={expanded ? undefined : numberOfLines}
        onTextLayout={(e) => {
          if (!expanded && e.nativeEvent.lines.length > numberOfLines) {
            setOverflows(true);
          }
        }}
      >
        {text}
      </Text>
      {overflows ? (
        <Pressable
          onPress={() => setExpanded((prev) => !prev)}
          hitSlop={8}
          style={styles.toggleWrap}
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Show less' : 'Show more'}
        >
          <Text style={[styles.toggle, { color: palette.primary }]}>
            {expanded ? 'less' : 'more'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    ...TYPOGRAPHY.body,
    fontSize: 14.5,
    lineHeight: 20,
  },
  toggleWrap: {
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  toggle: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '600',
  },
});
