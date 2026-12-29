import { Bell } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, type TextInputInstance, View } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { Growing } from '@/components/recipes/form-parts';
import { MARGIN } from '@/constants/design';
import { appear, vanish } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';

/** What comes as a notification a day before the dish. Without a text it is a row that adds one, and there is no reminder. */
export function ReminderField({ text, onChange }: { text: string; onChange: (text: string) => void }) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const field = useRef<TextInputInstance>(null);
  const [isWriting, setIsWriting] = useState(false);
  return (
    <Pressable accessible={false} onPress={() => field.current?.focus()} style={s.row}>
      <Bell size={20} color={c.onSurfaceMuted} strokeWidth={2.2} />
      <View style={{ flex: 1 }}>
        <Growing
          ref={field}
          accessibilityLabel={t('reminder')}
          onBlur={() => setIsWriting(false)}
          onChangeText={onChange}
          onFocus={() => setIsWriting(true)}
          placeholder={t(isWriting ? 'reminder_example' : 'reminder')}
          returnKeyType="default"
          submitBehavior="blurAndSubmit"
          value={text}
          variant="headline"
        />
      </View>
      {(isWriting || !!text) && (
        <MovingView entering={appear} exiting={vanish}><Text variant="subheadline" color="onSurfaceMuted">{t('day_before')}</Text></MovingView>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  // The same as the rows under it.
  row: { minHeight: 52, paddingHorizontal: MARGIN, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
