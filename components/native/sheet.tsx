import { TrueSheet } from '@lodev09/react-native-true-sheet';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SystemIcon, type IconName } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Glass } from '@/components/ui/glass';
import { MessageBar } from '@/components/ui/message-bar';
import { createStyles, SurfaceContext, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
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
        <CornerButton symbol="close" label={t('close')} onPress={() => void session.dismiss()} />
        <Text variant="headline" accessibilityRole="header" numberOfLines={2} style={styles.title}>
          {title}
        </Text>
        {save ? <CornerButton symbol="check" isMain {...save} /> : <View style={styles.corner} />}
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

type CornerProps = { symbol: IconName; label: string; isMain?: boolean; isSaving?: boolean; onPress: () => void };

function CornerButton({ symbol, label, isMain, isSaving, onPress }: CornerProps) {
  const styles = useStyles();
  const colors = useColors();
  const content = isSaving ? (
    <ActivityIndicator color={colors.onPrimary} />
  ) : (
    <SystemIcon of={symbol} size={19} color={isMain ? 'onPrimary' : 'label'} weight="semibold" />
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: isSaving }}
      disabled={isSaving}
      hitSlop={4}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
    >
      {isMain ? (
        <View style={[styles.corner, styles.main]}>{content}</View>
      ) : (
        <Glass isInteractive style={styles.corner}>
          {content}
        </Glass>
      )}
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 16, paddingHorizontal: 16 },
  title: { flex: 1, textAlign: 'center' },
  corner: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  main: { backgroundColor: colors.primary },
  message: { paddingTop: 10, paddingHorizontal: 16 },
}));
