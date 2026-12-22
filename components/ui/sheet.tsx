import { TrueSheet } from '@lodev09/react-native-true-sheet';
import { X } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/ui/icon-button';
import { MessageBar } from '@/components/ui/message-bar';
import { Text } from '@/components/ui/text';
import { createStyles, SurfaceContext, useColors } from '@/hooks/use-styles';
import { useMessage } from '@/lib/message';
import { SheetPresentedContext, useSheetSession } from '@/lib/sheet-context';

type Props = {
  title: string;
  /** As high as the screen, for lists and searching. Otherwise as high as the content. */
  isTall?: boolean;
  /** Stays at the bottom, usually the main button. */
  footer?: ReactNode;
  children: ReactNode;
};

/** The frame of every sheet registered in `components/<domain>/sheets.tsx`. */
export function Sheet(props: Props) {
  return (
    <SurfaceContext.Provider value="sheet">
      <SheetFrame {...props} />
    </SurfaceContext.Provider>
  );
}

function SheetFrame({ title, isTall = false, footer, children }: Props) {
  const { t } = useTranslation();
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const session = useSheetSession();
  const [footerHeight, setFooterHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const message = useMessage();
  // What was said before the sheet opened belongs to the screen under it.
  const [earlier] = useState(message);
  const [isPresented, setIsPresented] = useState(false);
  const { height } = useWindowDimensions();
  // With large text a short sheet may not fit either.
  const isFull = isTall || contentHeight > height - insets.top - 100;
  const sheet = useRef<TrueSheet>(null);
  useEffect(() => {
    if (sheet.current) session.attach(sheet.current);
  }, [session]);

  const header = (
    <View>
      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <IconButton variant="quiet" icon={X} label={t('close')} onPress={() => void session.dismiss()} />
      </View>
      <View style={styles.message}>
        {message !== earlier && <MessageBar />}
      </View>
    </View>
  );
  return (
    <TrueSheet
      ref={sheet}
      name={session.id}
      detents={[isFull ? 1 : 'auto']}
      scrollable={isFull}
      insetAdjustment="never"
      grabber={false}
      // Solid, because a sheet of glass takes the gray of the shade behind it.
      backgroundColor={colors.sheet}
      header={header}
      footer={
        footer ? (
          <View
            onLayout={({ nativeEvent }) => setFooterHeight(nativeEvent.layout.height)}
            style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}
          >
            {footer}
          </View>
        ) : undefined
      }
      footerOptions={{ keyboardOffset: -insets.bottom }}
      onDidPresent={() => setIsPresented(true)}
      onDidDismiss={session.didDismiss}
    >
      <ScrollView
        alwaysBounceVertical={false}
        onContentSizeChange={(_, newHeight) => setContentHeight(newHeight)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        // The footer floats over the content.
        contentContainerStyle={[styles.content, { paddingBottom: footerHeight || insets.bottom + 20 }]}
      >
        <SheetPresentedContext.Provider value={isPresented}>{children}</SheetPresentedContext.Provider>
      </ScrollView>
    </TrueSheet>
  );
}

const useStyles = createStyles((colors) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 16,
    paddingLeft: 22,
    paddingRight: 14,
  },
  title: { flex: 1 },
  message: { paddingHorizontal: 12, paddingBottom: 8 },
  content: { paddingHorizontal: 22 },
  footer: {
    paddingHorizontal: 22,
    paddingTop: 12,
    experimental_backgroundImage: `linear-gradient(${colors.sheet}00, ${colors.sheet} 24px)`,
  },
}));
