import { TrueSheetOverlay } from '@lodev09/react-native-true-sheet';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Platform, Pressable } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Text } from '@/components/native/text';
import { MARGIN } from '@/constants/design';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { useReconnect } from '@/hooks/use-reconnect';
import { errorMessage } from '@/i18n/error-messages';
import { useFailedChange } from '@/lib/changes';
import { haptics } from '@/lib/haptics';
import { hideMessage, showError, useMessage } from '@/lib/message';

/** The only place for what the app has to say: the top of the screen, over everything, also over sheets and the keyboard. For the layout of the whole app. */
export function Messages() {
  const { top } = useSafeAreaInsets();
  const isMessage = !!useMessage();
  const isRefused = !!useFailedChange();
  const isAny = isMessage || isRefused;
  useEffect(() => {
    if (isRefused) haptics.refuse();
  }, [isRefused]);
  /** A moment longer, for the way out. Not all the time, because a screen that slides in later would cover it. */
  const [isHere, setIsHere] = useState(false);
  if (isAny && !isHere) setIsHere(true);
  useEffect(() => {
    if (isAny || !isHere) return;
    const timer = setTimeout(() => setIsHere(false), LEAVING + 60);
    return () => clearTimeout(timer);
  }, [isAny, isHere]);
  if (!isAny && !isHere) return null;

  return (
    <TrueSheetOverlay>
      {/* The overlay is outside of the one for the whole app, and Android has no gestures without it. */}
      <GestureHandlerRootView pointerEvents="box-none" style={{ position: 'absolute', top: top + 4, left: MARGIN, right: MARGIN, gap: 8 }}>
        <RefusedChangeBar />
        <MessageBar />
      </GestureHandlerRootView>
    </TrueSheetOverlay>
  );
}

/** What `showMessage` said. */
export function MessageBar() {
  const { t } = useTranslation();
  const message = useMessage();
  const isLargeText = useLargeText();
  const since = useRef(0);
  useEffect(() => {
    since.current = Date.now();
  }, [message]);
  // Any answer of the server counts as a connection, also one that comes a moment after a failure.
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

/** A change made earlier, perhaps without a connection, that the server has refused in the end. */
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
  /** Fewer for what only names a thing, because its name can be very long. An error has to be read whole. */
  lines?: number;
  /** What can be done about it, before "OK". */
  action?: { label: string; onPress: () => void };
  onClose: () => void;
};

/** From behind the top edge, so nothing has to fade. */
const FAR = 200;
const LEAVING = 180;
const drop = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: -FAR }] }, animations: { transform: [{ translateY: withSpring(0, { duration: 420, dampingRatio: 0.75 }) }] } };
};
const lift = () => {
  'worklet';
  return { initialValues: { transform: [{ translateY: 0 }] }, animations: { transform: [{ translateY: withTiming(-FAR, { duration: LEAVING }) }] } };
};

/** "OK" or a throw upwards closes it. */
function Bar({ text, lines = 4, action, onClose }: BarProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  useEffect(() => {
    // Android reads the live region by itself.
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
      y.set(withSpring(0, { duration: 300, dampingRatio: 0.8 }));
    },
  });
  const dragged = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <Animated.View entering={drop} exiting={lift}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.bar, dragged]}>
          <Text variant="subheadline" accessibilityLiveRegion="polite" color="onToast" numberOfLines={lines} style={styles.text}>
            {text}
          </Text>
          {action && <Answer {...action} isMain />}
          <Answer label={t('ok')} onPress={onClose} />
        </Animated.View>
      </GestureDetector>
    </Animated.View>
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

/** To read it all. */
const LEAST = 5000;
const useStyles = createStyles((colors) => ({
  // As wide as the header, or it would cover half of a title and half of a button.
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
