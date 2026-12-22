import { Stack, useNavigation, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import type { SearchBarCommands } from 'react-native-screens';
import { PageButtons } from '@/components/native/page';
import { MessageBar } from '@/components/ui/message-bar';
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
 * A modal screen for finding things and adding one after another, with the system's search. Its route has
 * `presentation: 'modal'` in `app/(app)/_layout.tsx`. An empty `query` also clears the field and leaves the keyboard open.
 */
export function SearchPage({ title, placeholder, query, onQueryChange, onSubmit, isOnePick = false, children }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isKeyboardOpen } = useKeyboardOpen();
  const bar = useRef<SearchBarCommands>(null);
  useEffect(() => {
    if (!query) bar.current?.clearText();
  }, [query]);
  // The system ignores the focus before the screen has slid in.
  const navigation = useNavigation();
  const [initialQuery] = useState(query);
  useEffect(
    () =>
      navigation.addListener('transitionEnd' as never, () => {
        if (initialQuery) bar.current?.setText(initialQuery);
        bar.current?.focus();
      }),
    [navigation, initialQuery]
  );
  return (
    <>
      <Stack.Screen options={{ title }} />
      <PageButtons
        left={isOnePick ? [{ label: t('close'), symbol: 'close', onPress: () => router.back() }] : []}
        right={isOnePick ? [] : [{ label: t('close'), symbol: 'check', isMain: true, onPress: () => router.back() }]}
      />
      <Stack.SearchBar
        ref={bar}
        placeholder={placeholder}
        autoCapitalize="none"
        placement="stacked"
        hideNavigationBar={false}
        hideWhenScrolling={false}
        obscureBackground={false}
        onChangeText={({ nativeEvent }) => onQueryChange(nativeEvent.text)}
        onCancelButtonPress={() => onQueryChange('')}
        onSearchButtonPress={() => {
          onSubmit?.();
          // The key closes the keyboard, but there may be more to write.
          bar.current?.focus();
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: isKeyboardOpen ? 380 : 32 }}
      >
        {children}
      </ScrollView>
      <KeyboardStickyView offset={{ closed: -32, opened: -12 }} pointerEvents="box-none" style={styles.message}>
        <MessageBar />
      </KeyboardStickyView>
    </>
  );
}

const styles = StyleSheet.create({ message: { position: 'absolute', left: 20, right: 20, bottom: 0 } });
