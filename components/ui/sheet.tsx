import { TrueSheet, type TrueSheetProps } from '@lodev09/react-native-true-sheet';
import { memo, type ReactElement, type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, type ScrollViewInstance, type ScrollViewProps } from 'react-native';
import { SHEET_RADIUS } from '@/constants/design';
import { useBottomInset } from '@/hooks/use-bottom-inset';
import { SurfaceContext, useColors } from '@/hooks/use-styles';

type FrameProps = TrueSheetProps & { ref?: Ref<TrueSheet>; scroll?: ScrollViewProps };

const ABOVE_KEYBOARD = 20;

/** The system's sheet, as high as its content, which scrolls when it is higher than the screen. It follows the finger and can be thrown down. */
export function SheetFrame({ scroll, children, ...props }: FrameProps) {
  const { t } = useTranslation();
  const c = useColors('sheet');
  const space = Math.max(useBottomInset(), 16) + 4;
  const content = useRef<ScrollViewInstance>(null);
  return (
    <SurfaceContext value="sheet">
      <TrueSheet
        detents={['auto']}
        scrollableRef={content}
        // The space at the bottom is ours, and above the keyboard there is less of it.
        insetAdjustment="never"
        scrollableOptions={{ contentInsetAdjustment: 'never', keyboardOffset: ABOVE_KEYBOARD - space }}
        cornerRadius={SHEET_RADIUS}
        elevation={0}
        {...(Platform.OS === 'android' && { dimColor: c.scrim, dimOpacity: 1 })}
        // Exactly this color. The system mixes `backgroundColor` with what is behind the sheet.
        backgroundStyle={{ backgroundColor: c.page }}
        accessibilityOptions={{ grabberLabel: t('sheet_grabber'), expandedValue: t('sheet_open') }}
        {...props}
      >
        <ScrollView
          ref={content}
          alwaysBounceVertical={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: space }}
          {...scroll}
        >
          {children}
        </ScrollView>
      </TrueSheet>
    </SurfaceContext>
  );
}

/** What was in the sheet last stays on its way down, when what it is about may already be gone. */
const Kept = memo(function Kept({ children }: { isOpen: boolean; children: ReactNode }) {
  return children;
}, (_, next) => !next.isOpen);

type Props = { isOpen: boolean; onClose: () => void; /** Stays while the rest scrolls. */ header?: ReactElement; children: ReactNode };

/** Every sheet that is kept next to what opens it. The children stay until it is gone. */
export function BottomSheet({ isOpen, onClose, header, children }: Props) {
  const sheet = useRef<TrueSheet>(null);
  const [isShown, setIsShown] = useState(false);
  /** From the first moment until it is gone from the screen. A closed sheet has nothing in it, or it would follow every change of the data. */
  const [isThere, setIsThere] = useState(isOpen);
  const [hasHeader, setHasHeader] = useState(!!header);
  if (isOpen && !isThere) setIsThere(true);
  if (isOpen && hasHeader !== !!header) setHasHeader(!!header);
  useEffect(() => {
    if (isOpen === isShown) return;
    void (isOpen ? sheet.current?.present() : sheet.current?.dismiss());
  }, [isOpen, isShown]);
  return (
    <SheetFrame
      ref={sheet}
      header={isThere && hasHeader ? <Kept isOpen={isOpen}>{header}</Kept> : undefined}
      onDidPresent={() => setIsShown(true)}
      onDidDismiss={() => {
        setIsShown(false);
        setIsThere(false);
        onClose();
      }}
      scroll={{ keyboardDismissMode: 'on-drag' }}
    >
      {isThere && <Kept isOpen={isOpen}>{children}</Kept>}
    </SheetFrame>
  );
}
