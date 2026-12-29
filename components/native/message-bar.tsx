import { TrueSheetOverlay } from '@lodev09/react-native-true-sheet';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Platform, Pressable } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { FloatingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { drop, flyUp, MESSAGE_LEAVES, spring } from '@/constants/motion';
import { MARGIN } from '@/constants/design';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { useReconnect } from '@/hooks/use-reconnect';
import { errorMessage } from '@/i18n/error-messages';
import { useFailedChange } from '@/lib/changes';
import { haptics } from '@/lib/haptics';
import { hideMessage, showError, useMessage } from '@/lib/message';

export function Messages() {
  const { top } = useSafeAreaInsets();
  const isMessage = !!useMessage();
  const isRefused = !!useFailedChange();
  const isAny = isMessage || isRefused;
  useEffect(() => {
    if (isRefused) haptics.refuse();
  }, [isRefused]);
  const [isHere, setIsHere] = useState(false);
  if (isAny && !isHere) setIsHere(true);
  useEffect(() => {
    if (isAny || !isHere) return;
    const timer = setTimeout(() => setIsHere(false), MESSAGE_LEAVES + 60);
    return () => clearTimeout(timer);
  }, [isAny, isHere]);
  if (!isAny && !isHere) return null;

  return (
    <TrueSheetOverlay>
      <GestureHandlerRootView pointerEvents="box-none" style={{ position: 'absolute', top: top + 4, left: MARGIN, right: MARGIN, gap: 8 }}>
        <RefusedChangeBar />
        <MessageBar />
      </GestureHandlerRootView>
    </TrueSheetOverlay>
  );
}

export function MessageBar() {
  const { t } = useTranslation();
  const message = useMessage();
  const isLargeText = useLargeText();
  const since = useRef(0);
  useEffect(() => {
    since.current = Date.now();
  }, [message]);
  useReconnect(() => {
    if (message?.isOffline && Date.now() - since.current >= LEAST) hideMessage();
  });
  if (!message) return null;

  const { text, undo, action } = message;
  const runUndo =
    undo &&
    (async () => {
      hideMessage();
      try {
        await undo();
      } catch (error) {
        showError(error, t);
      }
    });
  return <Bar key={text} text={text} lines={undo && !isLargeText ? 2 : undefined} action={runUndo ? { label: t('undo'), onPress: runUndo } : action} onClose={hideMessage} />;
}

export function RefusedChangeBar() {
  const { t } = useTranslation();
  const refused = useFailedChange();
  if (!refused) return null;
  const what = refused.thing ? t('change_refused_named', { thing: refused.thing }) : t('change_refused');
  const text = `${what} ${errorMessage(refused.error, t)}`;
  return <Bar text={text} onClose={refused.dismiss} />;
}

type BarProps = {
  text: string;
  lines?: number;
  action?: { label: string; onPress: () => void };
  onClose: () => void;
};

function Bar({ text, lines = 4, action, onClose }: BarProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }, [text]);
  const y = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetY: [-6, 6],
    onUpdate: ({ translationY }) => {
      'worklet';
      y.set(translationY < 0 ? translationY : translationY * 0.15);
    },
    onDeactivate: ({ translationY, velocityY, canceled }) => {
      'worklet';
      if (!canceled && translationY + velocityY * 0.1 < -24) return scheduleOnRN(onClose);
      y.set(withSpring(0, spring));
    },
  });
  const dragged = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <FloatingView entering={drop} exiting={flyUp}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.bar, dragged]}>
          <Text variant="subheadline" accessibilityLiveRegion="polite" color="onToast" numberOfLines={lines} style={styles.text}>
            {text}
          </Text>
          {action && <Answer {...action} isMain />}
          <Answer label={t('ok')} onPress={onClose} />
        </Animated.View>
      </GestureDetector>
    </FloatingView>
  );
}

function Answer({ label, isMain, onPress }: { label: string; isMain?: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.answer, pressed && styles.pressed]}
    >
      <Text variant="section" color={isMain ? 'toastAction' : 'onToast'}>
        {label}
      </Text>
    </Pressable>
  );
}

const LEAST = 5000;
const useStyles = createStyles((colors) => ({
  bar: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 18,
    paddingRight: 6,
    borderRadius: 24,
    borderCurve: 'continuous',
    backgroundColor: colors.toast,
  },
  text: { flex: 1, paddingVertical: 8, paddingRight: 6 },
  answer: { flexShrink: 0, minHeight: 48, minWidth: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  pressed: { opacity: 0.6 },
}));
