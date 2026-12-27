import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StudentBottomBar } from '../../components/navigation/StudentBottomBar';
import { useCommitteeConcerns, useStudentConcerns } from '../../hooks/queries/useConcernQueries';
import { useUnseenNoticeCount } from '../../hooks/queries/useNoticeQueries';
import { useAuthState } from '../../hooks/useAuthState';
import { useTheme } from '../../theme/ThemeContext';
import type { StudentTabKey } from '../../types/models';
import type { StudentShellProps } from '../../types/navigation';
import { MyConcernsScreen } from '../concerns/MyConcernsScreen';
import { MessScreen } from '../mess/MessScreen';
import { QRScannerScreen } from '../mess/QRScannerScreen';
import { ProfileScreen } from '../profile/ProfileScreen';
import { StudentHomeScreen } from './StudentHomeScreen';

interface Props extends StudentShellProps {
  componentId: string;
}

type PagerTab = Exclude<StudentTabKey, 'scan'>;

const PAGER_TABS: ReadonlyArray<PagerTab> = ['home', 'concerns', 'mess', 'profile'];

const MemoHome = memo(StudentHomeScreen);
const MemoConcerns = memo(MyConcernsScreen);
const MemoMess = memo(MessScreen);
const MemoProfile = memo(ProfileScreen);

export function StudentShellScreen({ componentId, initialTab = 'home' }: Props) {
  const { palette } = useTheme();
  const { width } = useWindowDimensions();
  const { student } = useAuthState();

  const initialPagerTab: PagerTab = initialTab === 'scan' ? 'home' : initialTab;
  const [activePagerTab, setActivePagerTab] = useState<PagerTab>(initialPagerTab);
  const [scanOpen, setScanOpen] = useState<boolean>(initialTab === 'scan');
  const [scanMounted, setScanMounted] = useState<boolean>(initialTab === 'scan');

  const pagerRef = useRef<ScrollViewInstance>(null);
  const activeTabRef = useRef<PagerTab>(initialPagerTab);
  const scanOpacity = useRef(new Animated.Value(initialTab === 'scan' ? 1 : 0)).current;

  const unseenQuery = useUnseenNoticeCount();
  const isCommitteeReviewer =
    student?.role === 'committee-member' || student?.role === 'general-secretary';

  const committeePendingQuery = useCommitteeConcerns(
    { status: 'pending' },
    isCommitteeReviewer
  );
  const ownPendingQuery = useStudentConcerns({ status: 'pending' });

  const unresolvedConcerns = isCommitteeReviewer
    ? committeePendingQuery.data?.counts?.pending ?? 0
    : ownPendingQuery.data?.length ?? 0;

  useEffect(() => {
    const idx = PAGER_TABS.indexOf(initialPagerTab);
    if (idx > 0 && width > 0) {
      pagerRef.current?.scrollTo({ x: idx * width, animated: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openScanner = useCallback(() => {
    setScanMounted(true);
    setScanOpen(true);
    scanOpacity.stopAnimation();
    Animated.timing(scanOpacity, {
      toValue: 1,
      duration: 120,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [scanOpacity]);

  const closeScanner = useCallback(() => {
    setScanOpen(false);
    scanOpacity.stopAnimation();
    Animated.timing(scanOpacity, {
      toValue: 0,
      duration: 100,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setScanMounted(false);
      }
    });
  }, [scanOpacity]);

  const handleSelectTab = useCallback(
    (nextTab: StudentTabKey) => {
      if (nextTab === 'scan') {
        if (scanOpen) {
          closeScanner();
        } else {
          openScanner();
        }
        return;
      }

      if (scanOpen) {
        closeScanner();
      }

      const nextIdx = PAGER_TABS.indexOf(nextTab);
      if (nextIdx < 0) return;

      activeTabRef.current = nextTab;
      setActivePagerTab(nextTab);

      pagerRef.current?.scrollTo({ x: nextIdx * width, animated: true });
    },
    [scanOpen, closeScanner, openScanner, width]
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width <= 0) return;
      const offsetX = event.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / width);
      const clamped = Math.max(0, Math.min(PAGER_TABS.length - 1, pageIndex));
      const tab = PAGER_TABS[clamped];
      if (tab !== activeTabRef.current) {
        activeTabRef.current = tab;
        setActivePagerTab(tab);
      }
    },
    [width]
  );

  const activeBarTab: StudentTabKey = scanOpen ? 'scan' : activePagerTab;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.background }]}
      edges={['top']}
    >
      <View style={styles.content}>
        <ScrollView
          ref={pagerRef}
          horizontal
          pagingEnabled
          decelerationRate="fast"
          disableIntervalMomentum
          bounces={false}
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={handleScroll}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={!scanOpen}
        >
          <View style={{ width, flex: 1 }}>
            <MemoHome componentId={componentId} onSwitchTab={handleSelectTab} />
          </View>
          <View style={{ width, flex: 1 }}>
            <MemoConcerns componentId={componentId} />
          </View>
          <View style={{ width, flex: 1 }}>
            <MemoMess componentId={componentId} />
          </View>
          <View style={{ width, flex: 1 }}>
            <MemoProfile componentId={componentId} />
          </View>
        </ScrollView>

        {scanMounted ? (
          <Animated.View
            style={[
              styles.scannerOverlay,
              { opacity: scanOpacity },
            ]}
            pointerEvents={scanOpen ? 'auto' : 'none'}
          >
            <QRScannerScreen isFocused={scanOpen} />
          </Animated.View>
        ) : null}
      </View>

      <StudentBottomBar
        activeTab={activeBarTab}
        onSelect={handleSelectTab}
        unseenNotices={unseenQuery.data ?? 0}
        unresolvedConcerns={unresolvedConcerns}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    flex: 1,
    position: 'relative',
  },
  scannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
