import { Stack, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PageButton } from '@/components/native/page';
import { KeyboardBack } from '@/components/native/fade';
import { INSET } from '@/components/native/section';
import { SheetHeader } from '@/components/native/sheet-header';
import { MessageBar } from '@/components/ui/message-bar';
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
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bottomOffset={90}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        {children}
      </KeyboardAwareScrollView>
      <KeyboardBack />
      <View pointerEvents="box-none" style={[styles.floating, { paddingBottom: insets.bottom + 8 }]}>
        <MessageBar />
      </View>
      {toolbar}
    </>
  );
}

const useStyles = createStyles(() => ({
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: INSET },
}));
