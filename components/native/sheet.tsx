import { TrueSheet } from '@lodev09/react-native-true-sheet';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SheetHeader } from '@/components/native/sheet-header';
import { MessageBar } from '@/components/native/message-bar';
import { MARGIN } from '@/constants/design';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import { createStyles, SurfaceContext, useColors } from '@/hooks/use-styles';
import { useMessage } from '@/lib/message';
import { SheetPresentedContext, useSheetSession } from '@/lib/sheet-context';

type Props = {
  title: string;
  /** The check in the corner, for a sheet that saves. Otherwise everything is saved at once. */
  save?: { label: string; onPress: () => void; isSaving?: boolean; isDisabled?: boolean };
  rename?: ComponentProps<typeof SheetHeader>['rename'];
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

function SheetFrame({ title, rename, save, children }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isKeyboardOpen } = useKeyboardOpen();
  const session = useSheetSession();
  const { height } = useWindowDimensions();
  const [contentHeight, setContentHeight] = useState(0);
  const [isPresented, setIsPresented] = useState(false);
  const [isInFront, setIsInFront] = useState(true);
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
      <SheetHeader title={title} rename={rename} save={save} onClose={() => void session.dismiss()} />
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
      // Under another sheet only that one has it.
      grabber={isInFront}
      onWillBlur={() => setIsInFront(false)}
      onWillFocus={() => setIsInFront(true)}
      onDidPresent={() => setIsPresented(true)}
      onDidDismiss={session.didDismiss}
    >
      <ScrollView
        alwaysBounceVertical={false}
        onContentSizeChange={(_, newHeight) => setContentHeight(newHeight)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: isKeyboardOpen ? 20 : insets.bottom + 20 }}
      >
        <SheetPresentedContext.Provider value={isPresented}>{children}</SheetPresentedContext.Provider>
      </ScrollView>
    </TrueSheet>
  );
}

const useStyles = createStyles(() => ({
  message: { paddingTop: 10, paddingHorizontal: MARGIN },
}));
