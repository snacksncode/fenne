import { Stack, useNavigation, useRouter } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import type { SearchBarCommands } from 'react-native-screens';
import { PageButtons } from '@/components/native/page';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';

type Props = {
  title: string;
  placeholder: string;
  query: string;
  onQueryChange: (query: string) => void;
  /** The key on the keyboard: takes what was typed. */
  onSubmit?: () => void;
  /** Sections with what was found. */
  children: ReactNode;
};

/**
 * A modal screen for finding things and adding one after another, with the system's search. Its route has
 * `presentation: 'modal'` in `app/(app)/_layout.tsx`. An empty `query` also clears the field and leaves the keyboard open.
 */
export function SearchPage({ title, placeholder, query, onQueryChange, onSubmit, children }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isKeyboardOpen } = useKeyboardOpen();
  const bar = useRef<SearchBarCommands>(null);
  useEffect(() => {
    if (!query) bar.current?.clearText();
  }, [query]);
  // The system ignores the focus before the screen has slid in.
  const navigation = useNavigation();
  useEffect(
    () => navigation.addListener('transitionEnd' as never, () => bar.current?.focus()),
    [navigation]
  );
  return (
    <>
      <Stack.Screen options={{ title }} />
      <PageButtons right={[{ label: t('close'), symbol: 'check', isMain: true, onPress: () => router.back() }]} />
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
    </>
  );
}
