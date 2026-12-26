import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  PanResponder,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { haptics } from '../../utils/haptics';

const PULL_TRIGGER = 60;
const MAX_PULL = 108;
const REFRESH_HOLD = 58;
const MIN_REFRESH_MS = 550;

interface PullToRefreshProps {
  refreshing: boolean;
  onRefresh: () => void;
  style?: ViewStyle;
  children: (scrollProps: {
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
    scrollEventThrottle: number;
    overScrollMode: 'never';
    bounces: boolean;
  }) => React.ReactNode;
}

/**
 * Push-down pull-to-refresh wrapper: pulling down at the top of a list/scroll
 * view physically shifts the screen down to reveal a centered spinner above it.
 */
export function PullToRefresh({
  refreshing,
  onRefresh,
  style,
  children,
}: PullToRefreshProps) {
  const { palette } = useTheme();
  const pullY = useRef(new Animated.Value(0)).current;
  const scrollYRef = useRef(0);
  const refreshingRef = useRef(refreshing);
  const holdingRef = useRef(false);
  const holdStartedAtRef = useRef(0);
  const thresholdHapticRef = useRef(false);
  const onRefreshRef = useRef(onRefresh);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [holding, setHolding] = useState(false);

  onRefreshRef.current = onRefresh;
  refreshingRef.current = refreshing;

  const snapClosed = useCallback(() => {
    holdingRef.current = false;
    setHolding(false);
    Animated.spring(pullY, {
      toValue: 0,
      stiffness: 280,
      damping: 26,
      mass: 0.85,
      useNativeDriver: true,
    }).start();
  }, [pullY]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (refreshing) {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      if (!holdingRef.current) {
        holdingRef.current = true;
        holdStartedAtRef.current = Date.now();
        setHolding(true);
      }
      Animated.timing(pullY, {
        toValue: REFRESH_HOLD,
        duration: 160,
        useNativeDriver: true,
      }).start();
      return;
    }

    if (holdingRef.current) {
      const elapsed = Date.now() - holdStartedAtRef.current;
      const waitMs = Math.max(0, MIN_REFRESH_MS - elapsed);
      hideTimerRef.current = setTimeout(() => {
        snapClosed();
      }, waitMs);
    } else {
      snapClosed();
    }
  }, [refreshing, pullY, snapClosed]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Claim BEFORE Android's native ScrollView hits its ~8dp touchSlop.
        onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
          if (refreshingRef.current || holdingRef.current) return false;
          if (scrollYRef.current > 2) return false;
          return gesture.dy > 2 && Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.2;
        },
        onMoveShouldSetPanResponder: (_evt, gesture) => {
          if (refreshingRef.current || holdingRef.current) return false;
          if (scrollYRef.current > 2) return false;
          return gesture.dy > 2 && Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.2;
        },
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderMove: (_evt, gesture) => {
          if (gesture.dy <= 0) {
            pullY.setValue(0);
            thresholdHapticRef.current = false;
            return;
          }
          const damped = Math.min(MAX_PULL, gesture.dy * 0.58);
          pullY.setValue(damped);

          if (damped >= PULL_TRIGGER && !thresholdHapticRef.current) {
            thresholdHapticRef.current = true;
            haptics.light();
          } else if (damped < PULL_TRIGGER && thresholdHapticRef.current) {
            thresholdHapticRef.current = false;
          }
        },
        onPanResponderRelease: (_evt, gesture) => {
          const damped = Math.min(MAX_PULL, Math.max(0, gesture.dy * 0.58));
          thresholdHapticRef.current = false;

          if (damped >= PULL_TRIGGER) {
            holdingRef.current = true;
            holdStartedAtRef.current = Date.now();
            setHolding(true);
            Animated.timing(pullY, {
              toValue: REFRESH_HOLD,
              duration: 140,
              useNativeDriver: true,
            }).start();
            onRefreshRef.current();

            // Safety fallback in case parent query resolves instantaneously without flipping refreshing.
            if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
            hideTimerRef.current = setTimeout(() => {
              if (!refreshingRef.current) {
                snapClosed();
              }
            }, MIN_REFRESH_MS + 120);
          } else {
            snapClosed();
          }
        },
        onPanResponderTerminate: () => {
          thresholdHapticRef.current = false;
          if (!refreshingRef.current && !holdingRef.current) {
            snapClosed();
          }
        },
      }),
    [pullY, snapClosed]
  );

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = Math.max(0, event.nativeEvent.contentOffset.y);
  }, []);

  const spinnerOpacity = pullY.interpolate({
    inputRange: [0, 14, PULL_TRIGGER],
    outputRange: [0, 0.4, 1],
    extrapolate: 'clamp',
  });

  const spinnerScale = pullY.interpolate({
    inputRange: [0, PULL_TRIGGER],
    outputRange: [0.65, 1],
    extrapolate: 'clamp',
  });

  const showSpinner = refreshing || holding;

  return (
    <View style={[styles.container, style]} {...panResponder.panHandlers}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.spinnerArea,
          {
            opacity: showSpinner ? 1 : spinnerOpacity,
            transform: [{ scale: showSpinner ? 1 : spinnerScale }],
          },
        ]}
      >
        <ActivityIndicator size="small" color={palette.primary} />
      </Animated.View>

      <Animated.View
        style={[
          styles.content,
          {
            backgroundColor: palette.background,
            transform: [{ translateY: pullY }],
          },
        ]}
      >
        {children({
          onScroll: handleScroll,
          scrollEventThrottle: 16,
          overScrollMode: 'never',
          bounces: false,
        })}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  spinnerArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: REFRESH_HOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
});
