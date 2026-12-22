import { TrueSheet } from '@lodev09/react-native-true-sheet';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundButton } from '@/components/native/round-button';
import { Text } from '@/components/native/text';
import { MessageBar } from '@/components/ui/message-bar';
import { FLOATING_MARGIN, MARGIN } from '@/constants/design';
import { createStyles, SurfaceContext, useColors } from '@/hooks/use-styles';
import { useMessage } from '@/lib/message';
import { SheetPresentedContext, useSheetSession } from '@/lib/sheet-context';

type Props = {
  title: string;
  /** The check in the corner, for a sheet that saves. Otherwise everything is saved at once. */
  save?: { label: string; onPress: () => void; isSaving?: boolean };
  /** Sections. */
  children: ReactNode;
};

/** The system's sheet, as high as its content. Registered in `components/<domain>/sheets.tsx`. */
export function Sheet(props: Props) {
  return (
    <SurfaceContext.Provider value="sheet">
      <SheetFrame {...props} />
    </SurfaceContext.Provider>
  );
}

function SheetFrame({ title, save, children }: Props) {
  const { t } = useTranslation();
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const session = useSheetSession();
  const { height } = useWindowDimensions();
  const [contentHeight, setContentHeight] = useState(0);
  const [isPresented, setIsPresented] = useState(false);
  const message = useMessage();
  // What was said before the sheet opened belongs to the screen under it.
  const [earlier] = useState(message);
  const isFull = contentHeight > height - insets.top - 100;
  const sheet = useRef<TrueSheet>(null);
  useEffect(() => {
    if (sheet.current) session.attach(sheet.current);
  }, [session]);

  const header = (
    <View>
      <View style={styles.header}>
        <Text variant="title2" accessibilityRole="header" numberOfLines={2} style={styles.title}>
          {title}
        </Text>
        <RoundButton symbol="close" label={t('close')} onPress={() => void session.dismiss()} />
        {save && <RoundButton symbol="check" isMain label={save.label} isBusy={save.isSaving} onPress={save.onPress} />}
      </View>
      {message !== earlier && (
        <View style={styles.message}>
          <MessageBar />
        </View>
      )}
    </View>
  );
  return (
    <TrueSheet
      ref={sheet}
      name={session.id}
      detents={[isFull ? 1 : 'auto']}
      scrollable={isFull}
      insetAdjustment="never"
      // Solid, because a sheet of glass takes the gray of the shade behind it.
      backgroundColor={colors.page}
      header={header}
      onDidPresent={() => setIsPresented(true)}
      onDidDismiss={session.didDismiss}
    >
      <ScrollView
        alwaysBounceVertical={false}
        onContentSizeChange={(_, newHeight) => setContentHeight(newHeight)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
      >
        <SheetPresentedContext.Provider value={isPresented}>{children}</SheetPresentedContext.Provider>
      </ScrollView>
    </TrueSheet>
  );
}

const useStyles = createStyles(() => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 18,
    paddingLeft: MARGIN,
    paddingRight: FLOATING_MARGIN,
  },
  title: { flex: 1 },
  message: { paddingTop: 10, paddingHorizontal: 16 },
}));
