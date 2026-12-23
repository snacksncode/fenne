import { Stack, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PageButton } from '@/components/native/page';
import { KeyboardBack } from '@/components/native/fade';
import { INSET } from '@/components/native/section';
import { SheetHeader } from '@/components/native/sheet-header';
import { MessageBar } from '@/components/native/message-bar';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  title: string;
  /** The check in the corner. */
  save?: Pick<PageButton, 'label' | 'onPress' | 'isDisabled'>;
  /** Over the keyboard. */
  toolbar?: ReactNode;
  /** Sections. */
  children: ReactNode;
};

/** A modal screen with a form, like a contact being edited. Its route has `presentation: 'modal'`. */
export function FormPage({ title, save, toolbar, children }: Props) {
  const router = useRouter();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <>
      <Stack.Screen options={{ title, headerShown: false }} />
      <SheetHeader isModal title={title} onClose={() => router.back()} save={save} />
      <View pointerEvents="none" style={styles.top} />
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bottomOffset={90}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        {children}
      </KeyboardAwareScrollView>
      <View pointerEvents="none" style={[styles.bottom, { height: insets.bottom + BOTTOM }]} />
      <KeyboardBack />
      <View pointerEvents="box-none" style={[styles.floating, { paddingBottom: insets.bottom + 8 }]}>
        <MessageBar />
      </View>
      {toolbar}
    </>
  );
}

const TOP = 14;
const BOTTOM = 28;
const useStyles = createStyles(({ page }) => ({
  // Takes no place, and the rows go away softly under the header.
  top: {
    height: TOP,
    marginBottom: -TOP,
    zIndex: 1,
    experimental_backgroundImage: `linear-gradient(to bottom, ${page}, ${page}00)`,
  },
  // Solid where round corners, also of a sheet above this one, would cut the rows.
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    experimental_backgroundImage: `linear-gradient(to bottom, ${page}00 0px, ${page} ${BOTTOM}px)`,
  },
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: INSET },
}));
