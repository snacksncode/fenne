import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Platform, Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { Text } from '@/components/native/text';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { useReconnect } from '@/hooks/use-reconnect';
import { errorMessage } from '@/i18n/error-messages';
import { useFailedChange } from '@/lib/changes';
import { haptics } from '@/lib/haptics';
import { hideMessage, showError, useMessage } from '@/lib/message';

/** What `showMessage` said, with "Cofnij". `Page` and `Sheet` have it already. */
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

  const { text, undo } = message;
  const runUndo = async () => {
    hideMessage();
    try {
      await undo?.();
    } catch (error) {
      showError(error as Error, t);
    }
  };
  return <Bar key={text} text={text} lines={undo && !isLargeText ? 2 : undefined} action={undo && { label: t('undo'), onPress: runUndo }} />;
}

/** A change made earlier, perhaps without a connection, that the server has refused in the end. */
export function RefusedChangeBar() {
  const { t } = useTranslation();
  const refused = useFailedChange();
  const isRefused = !!refused;
  useEffect(() => {
    if (isRefused) haptics.refuse();
  }, [isRefused]);

  if (!refused) return null;
  const what = refused.thing ? t('change_refused_named', { thing: refused.thing }) : t('change_refused');
  const text = `${what} ${errorMessage(refused.error, t)}`;
  return <Bar text={text} action={{ label: t('ok'), onPress: refused.dismiss }} />;
}

type BarProps = {
  text: string;
  /** Fewer for what only names a thing, because its name can be very long. An error has to be read whole. */
  lines?: number;
  action?: { label: string; onPress: () => void };
};

function Bar({ text, lines = 4, action }: BarProps) {
  const styles = useStyles();
  useEffect(() => {
    // Android reads the live region by itself.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }, [text]);
  return (
    <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(200)} style={styles.bar}>
      <Text variant="subheadline" accessibilityLiveRegion="polite" color="onMessage" numberOfLines={lines} style={[styles.text, !action && styles.textAlone]}>
        {text}
      </Text>
      {action && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            haptics.tap();
            action.onPress();
          }}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text variant="section" color="messageAction">
            {action.label}
          </Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

/** To read it all. */
const LEAST = 5000;
const useStyles = createStyles((colors) => ({
  bar: {
    alignSelf: 'center',
    maxWidth: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 18,
    borderRadius: 24,
    borderCurve: 'continuous',
    backgroundColor: colors.message,
    boxShadow: '0 4px 16px #00000026',
  },
  text: { flexShrink: 1, paddingVertical: 8 },
  textAlone: { paddingRight: 18 },
  action: { flexShrink: 0, minHeight: 44, justifyContent: 'center', paddingHorizontal: 18 },
  pressed: { opacity: 0.6 },
}));
