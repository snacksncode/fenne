import { Stack, useNavigation, useRouter } from 'expo-router';
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { ScrollView, View, type TextInputInstance } from 'react-native';
import { KeyboardStickyView, useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Edge, Fade, KeyboardBack } from '@/components/native/fade';
import { Found } from '@/components/native/found';
import { SearchField } from '@/components/native/search-field';
import { SheetHeader } from '@/components/native/sheet-header';
import { MessageBar } from '@/components/ui/message-bar';
import { BAR_GAP, FLOATING_MARGIN, MARGIN } from '@/constants/design';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  /** The field, to come back to it after a sheet. */
  ref?: Ref<TextInputInstance>;
  title: string;
  placeholder: string;
  query: string;
  onQueryChange: (query: string) => void;
  /** The key on the keyboard: takes what was typed. */
  onSubmit?: () => void;
  /** The field stands on the keyboard with what was found right above it, as on the List. */
  isFieldBelow?: boolean;
  /** Under the title, where it stays while what was found moves. Only with `isFieldBelow`. */
  top?: ReactNode;
  /** Sections with what was found, from the best, or a function that is told how much of them is above the keyboard. */
  children: ReactNode | ((visible: number) => ReactNode);
};

/**
 * A modal screen for finding things and adding one after another. Everything is saved at once, so there is only one way
 * out. Its route has `presentation: 'modal'` in `app/(app)/_layout.tsx`.
 */
export function SearchPage({
  ref,
  title,
  placeholder,
  query,
  onQueryChange,
  onSubmit,
  isFieldBelow,
  top,
  children,
}: Props) {
  const styles = useStyles();
  const router = useRouter();
  const { isKeyboardOpen } = useKeyboardOpen();
  const keyboardHeight = useKeyboardState((state) => state.height);
  const [height, setHeight] = useState(0);
  const field = useRef<TextInputInstance>(null);
  useImperativeHandle(ref, () => field.current!);
  // The system ignores the focus before the screen has slid in.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('transitionEnd' as never, () => field.current?.focus()), [navigation]);
  const { bottom } = useSafeAreaInsets();
  const below = Math.max(bottom, 16);
  const search = { ref: field, placeholder, value: query, onChange: onQueryChange, onSubmit };
  const content = typeof children === 'function' ? children(height - keyboardHeight) : children;
  const header = (
    <>
      <Stack.Screen options={{ title, headerShown: false }} />
      <SheetHeader isModal title={title} onClose={() => router.back()} />
    </>
  );
  if (isFieldBelow) {
    return (
      <View style={styles.page}>
        {header}
        {top}
        <View style={styles.found}>
          <Found query={query} below={below}>
            {content}
          </Found>
          <View pointerEvents="none" style={styles.edge}>
            <Edge />
          </View>
        </View>
        <KeyboardBack />
        <KeyboardStickyView
          offset={{ closed: 0, opened: below - BAR_GAP }}
          pointerEvents="box-none"
          style={[styles.floating, { paddingBottom: below }]}
        >
          <Fade />
          <MessageBar />
          <SearchField {...search} />
        </KeyboardStickyView>
      </View>
    );
  }
  return (
    <View style={styles.page}>
      {header}
      <SearchField {...search} isFlat symbol="search" style={styles.field} />
      <View onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)} style={styles.found}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: isKeyboardOpen ? 380 : 32 }}
        >
          {content}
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
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: BAR_GAP, paddingHorizontal: FLOATING_MARGIN },
  message: { position: 'absolute', left: MARGIN, right: MARGIN, bottom: 0 },
}));
