import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACING } from '../../theme/tokens';
import { haptics } from '../../utils/haptics';
import { AppText } from './AppText';

export interface SegmentOption<T extends string> {
  label: string;
  value: T;
  badgeCount?: number;
}

interface SegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
  style?: ViewStyle;
  activeColor?: string;
}

const CONTAINER_PADDING = 3;

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
  activeColor,
}: SegmentedControlProps<T>) {
  const { palette } = useTheme();
  const [innerWidth, setInnerWidth] = useState(0);

  const activeIndex = Math.max(
    0,
    options.findIndex((item) => item.value === value)
  );
  const itemWidth = options.length > 0 ? innerWidth / options.length : 0;

  const translateX = useRef(new Animated.Value(0)).current;
  const hasMeasured = useRef(false);

  useEffect(() => {
    if (itemWidth <= 0) return;
    const targetX = activeIndex * itemWidth;

    if (!hasMeasured.current) {
      hasMeasured.current = true;
      translateX.setValue(targetX);
      return;
    }

    Animated.spring(translateX, {
      toValue: targetX,
      stiffness: 320,
      damping: 28,
      mass: 0.85,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, itemWidth, translateX]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.width - CONTAINER_PADDING * 2;
    if (measured > 0 && Math.abs(measured - innerWidth) > 0.5) {
      setInnerWidth(measured);
    }
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
        style,
      ]}
    >
      {itemWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: itemWidth,
              backgroundColor: activeColor ?? palette.primary,
              transform: [{ translateX }],
            },
          ]}
        />
      ) : null}

      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                haptics.selection();
                onChange(option.value);
              }
            }}
            style={styles.item}
          >
            <AppText
              variant="captionMedium"
              style={{
                color: active ? palette.primaryText : palette.textSecondary,
                fontWeight: active ? '600' : '500',
              }}
              numberOfLines={1}
            >
              {option.label}
              {option.badgeCount && option.badgeCount > 0 ? ` (${option.badgeCount})` : ''}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: CONTAINER_PADDING,
    position: 'relative',
    overflow: 'hidden',
  },
  thumb: {
    position: 'absolute',
    top: CONTAINER_PADDING,
    bottom: CONTAINER_PADDING,
    left: CONTAINER_PADDING,
    borderRadius: RADIUS.sm + 2,
  },
  item: {
    flex: 1,
    paddingVertical: SPACING.sm + 1,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
