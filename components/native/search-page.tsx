import { Stack, useNavigation, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, View, type TextInputInstance } from 'react-native';
import { KeyboardStickyView, useKeyboardState } from 'react-native-keyboard-controller';
import { Edge, KeyboardBack } from '@/components/native/fade';
import { SearchField } from '@/components/native/search-field';
import { SheetHeader } from '@/components/native/sheet-header';
import { MessageBar } from '@/components/ui/message-bar';
import { MARGIN } from '@/constants/design';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  title: string;
  placeholder: string;
  query: string;
  onQueryChange: (query: string) => void;
  /** The key on the keyboard: takes what was typed. */
  onSubmit?: () => void;
  /** Sections with what was found, or a function that is told how much of them is above the keyboard. */
  children: ReactNode | ((visible: number) => ReactNode);
};

/**
 * A modal screen for finding things and adding one after another. Everything is saved at once, so there is only one way
 * out. Its route has `presentation: 'modal'` in `app/(app)/_layout.tsx`.
 */
export function SearchPage({ title, placeholder, query, onQueryChange, onSubmit, children }: Props) {
  const styles = useStyles();
  const router = useRouter();
  const { isKeyboardOpen } = useKeyboardOpen();
  const keyboardHeight = useKeyboardState((state) => state.height);
  const [height, setHeight] = useState(0);
  const field = useRef<TextInputInstance>(null);
  // The system ignores the focus before the screen has slid in.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('transitionEnd' as never, () => field.current?.focus()), [navigation]);
  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title, headerShown: false }} />
      <SheetHeader isModal title={title} onClose={() => router.back()} />
      <SearchField
        ref={field}
        isFlat
        symbol="search"
        placeholder={placeholder}
        value={query}
        onChange={onQueryChange}
        onSubmit={onSubmit}
        style={styles.field}
      />
      <View onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)} style={styles.found}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: isKeyboardOpen ? 380 : 32 }}
        >
          {typeof children === 'function' ? children(height - keyboardHeight) : children}
        </ScrollView>
        <View pointerEvents="none" style={styles.edge}>
          <Edge />
        </View>
      </View>
      <KeyboardBack />
      <KeyboardStickyView offset={{ closed: -32, opened: -12 }} pointerEvents="box-none" style={styles.message}>
        <MessageBar />
      </KeyboardStickyView>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  page: { flex: 1, backgroundColor: colors.page },
  field: { marginTop: 6, marginHorizontal: MARGIN },
  found: { flex: 1 },
  edge: { position: 'absolute', top: 0, left: 0, right: 0 },
  message: { position: 'absolute', left: MARGIN, right: MARGIN, bottom: 0 },
}));
