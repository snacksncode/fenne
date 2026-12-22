import { Stack, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PageButtons, type PageButton } from '@/components/native/page';
import { INSET } from '@/components/native/section';
import { MessageBar } from '@/components/ui/message-bar';
import { createStyles } from '@/hooks/use-styles';

type Props = {
  title: string;
  /** The check in the corner. */
  save?: Pick<PageButton, 'label' | 'onPress'>;
  /** Over the keyboard. */
  toolbar?: ReactNode;
  /** Sections. */
  children: ReactNode;
};

/** A modal screen with a form, like a contact being edited. Its route has `presentation: 'modal'`. */
export function FormPage({ title, save, toolbar, children }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <>
      <Stack.Screen options={{ title }} />
      <PageButtons
        left={[{ label: t('close'), symbol: 'close', onPress: () => router.back() }]}
        right={save && [{ ...save, symbol: 'check', isMain: true }]}
      />
      <KeyboardAwareScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bottomOffset={90}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        {children}
      </KeyboardAwareScrollView>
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
