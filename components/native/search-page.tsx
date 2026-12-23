import { Stack, useNavigation, useRouter } from 'expo-router';
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Edge, Fade, KeyboardBack } from '@/components/native/fade';
import { Found } from '@/components/native/found';
import { SearchField } from '@/components/native/search-field';
import { SheetHeader } from '@/components/native/sheet-header';
import { MessageBar, RefusedChangeBar } from '@/components/native/message-bar';
import { BAR_GAP, BAR_HEIGHT, FLOATING_MARGIN } from '@/constants/design';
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
  /** Under the title, where it stays while what was found moves. */
  top?: ReactNode;
  /** Sections with what was found, from the best. */
  children: ReactNode;
};

/**
 * A modal screen for finding things and adding one after another. The field stands on the keyboard with what was found
 * right above it, as on the List. Everything is saved at once, so there is only one way out. Its route has `presentation: 'modal'` in `app/(app)/_layout.tsx`.
 */
export function SearchPage({ ref, title, placeholder, query, onQueryChange, onSubmit, top, children }: Props) {
  const styles = useStyles();
  const router = useRouter();
  const field = useRef<TextInputInstance>(null);
  useImperativeHandle(ref, () => field.current!);
  // The system ignores the focus before the screen has slid in.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('transitionEnd' as never, () => field.current?.focus()), [navigation]);
  const { bottom } = useSafeAreaInsets();
  const below = Math.max(bottom, 16);
  const [floatingHeight, setFloatingHeight] = useState(0);
  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title, headerShown: false }} />
      <SheetHeader isModal title={title} onClose={() => router.back()} />
      {top}
      <View style={styles.found}>
        <Found query={query} below={below} height={Math.max(floatingHeight - below, BAR_HEIGHT)}>
          {children}
        </Found>
        <View pointerEvents="none" style={styles.edge}>
          <Edge isLong />
        </View>
      </View>
      <KeyboardBack />
      <KeyboardStickyView
        offset={{ closed: 0, opened: below - BAR_GAP }}
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => setFloatingHeight(nativeEvent.layout.height)}
        style={[styles.floating, { paddingBottom: below }]}
      >
        <Fade />
        <RefusedChangeBar />
        <MessageBar />
        <SearchField ref={field} placeholder={placeholder} value={query} onChange={onQueryChange} onSubmit={onSubmit} />
      </KeyboardStickyView>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  page: { flex: 1, backgroundColor: colors.page },
  found: { flex: 1 },
  edge: { position: 'absolute', top: 0, left: 0, right: 0 },
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: BAR_GAP, paddingHorizontal: FLOATING_MARGIN },
}));
