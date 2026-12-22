import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Platform, Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { Text } from '@/components/native/text';
import { createStyles } from '@/hooks/use-styles';
import { useReconnect } from '@/hooks/use-reconnect';
import { errorMessage } from '@/i18n/error-messages';
import { useFailedChange } from '@/lib/changes';
import { haptics } from '@/lib/haptics';
import { hideMessage, showError, useMessage } from '@/lib/message';

/** What `showMessage` said, with "Cofnij". `Screen` and `Sheet` have it already. */
export function MessageBar() {
  const { t } = useTranslation();
  const message = useMessage();
  useReconnect(() => {
    if (message?.isOffline) hideMessage();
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
  return <Bar key={text} text={text} action={undo && { label: t('undo'), onPress: runUndo }} />;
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
  const text = `${t('change_refused')} ${errorMessage(refused.error, t)}`;
  return <Bar text={text} action={{ label: t('ok'), onPress: refused.dismiss }} />;
}

function Bar({ text, action }: { text: string; action?: { label: string; onPress: () => void } }) {
  const styles = useStyles();
  useEffect(() => {
    // Android reads the live region by itself.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }, [text]);
  return (
    <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(200)} style={styles.bar}>
      <Text variant="subheadline" accessibilityLiveRegion="polite" color="onMessage" style={[styles.text, !action && styles.textAlone]}>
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
          <Text variant="subheadline" color="messageAction" style={styles.actionText}>
            {action.label}
          </Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const useStyles = createStyles((colors) => ({
  bar: {
    alignSelf: 'center',
    maxWidth: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 18,
    borderRadius: 22,
    borderCurve: 'continuous',
    backgroundColor: colors.message,
    boxShadow: '0 4px 16px #00000026',
  },
  text: { flexShrink: 1, paddingVertical: 8 },
  textAlone: { paddingRight: 18 },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18 },
  pressed: { opacity: 0.6 },
  actionText: { fontWeight: '600' },
}));
