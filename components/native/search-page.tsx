import { Stack, useNavigation, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { PageButtons } from '@/components/native/page';
import { SearchField } from '@/components/native/search-field';
import { MessageBar } from '@/components/ui/message-bar';
import { BAR_HEIGHT, FLOATING_MARGIN } from '@/constants/design';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';

type Props = {
  title: string;
  placeholder: string;
  query: string;
  onQueryChange: (query: string) => void;
  /** The key on the keyboard: takes what was typed. */
  onSubmit?: () => void;
  /** Picking closes the screen, so its button is a plain way out instead of the check. */
  isOnePick?: boolean;
  /** Sections with what was found. */
  children: ReactNode;
};

/**
 * A modal screen for finding things and adding one after another, with one way out. Its route has
 * `presentation: 'modal'` in `app/(app)/_layout.tsx`.
 */
export function SearchPage({ title, placeholder, query, onQueryChange, onSubmit, isOnePick = false, children }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isKeyboardOpen } = useKeyboardOpen();
  const field = useRef<TextInputInstance>(null);
  // The system ignores the focus before the screen has slid in.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('transitionEnd' as never, () => field.current?.focus()), [navigation]);
  const headerHeight = useHeaderHeight();
  // On iOS the content goes under the bar.
  const top = Platform.OS === 'ios' ? headerHeight : 0;
  return (
    <>
      <Stack.Screen options={{ title }} />
      <PageButtons
        left={isOnePick ? [{ label: t('close'), symbol: 'close', onPress: () => router.back() }] : []}
        right={isOnePick ? [] : [{ label: t('close'), symbol: 'check', isMain: true, onPress: () => router.back() }]}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: FIELD_SPACE, paddingBottom: isKeyboardOpen ? 380 : 32 }}
      >
        {children}
      </ScrollView>
      <View pointerEvents="box-none" style={[styles.field, { top }]}>
        <SearchField
          ref={field}
          symbol="search"
          placeholder={placeholder}
          value={query}
          onChange={onQueryChange}
          onSubmit={onSubmit}
          style={styles.input}
        />
      </View>
      <KeyboardStickyView offset={{ closed: -32, opened: -12 }} pointerEvents="box-none" style={styles.message}>
        <MessageBar />
      </KeyboardStickyView>
    </>
  );
}

const FIELD_SPACE = BAR_HEIGHT;
const styles = StyleSheet.create({
  field: { position: 'absolute', left: 0, right: 0 },
  input: { marginTop: 4, marginHorizontal: FLOATING_MARGIN },
  message: { position: 'absolute', left: 20, right: 20, bottom: 0 },
});
