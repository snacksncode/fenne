import type { ComponentProps, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import Animated, { type AnimatedRef, useAnimatedStyle } from 'react-native-reanimated';
import Sortable, { useItemContext } from 'react-native-sortables';
import { DragHandle } from '@/components/native/drag-handle';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props<Row> = Pick<ComponentProps<typeof Sortable.Grid>, 'itemEntering' | 'itemExiting'> & {
  scroll: AnimatedRef<KeyboardAwareScrollViewRef>;
  rows: Row[];
  /** For a screen reader. */
  nameOf: (row: Row) => string;
  onGrab?: () => void;
  onArrange: (rows: Row[]) => void;
  /** Draws a row. `handle` is what it is dragged by, at the right end of the view that it is put in. */
  children: (row: Row, index: number, handle: ReactElement) => ReactElement;
};

/** Rows of the form that can be put in another order: the ingredients and the text. */
export function MovableRows<Row extends { key: string }>({ scroll, rows, nameOf, onGrab, onArrange, children, ...motion }: Props<Row>) {
  const { t } = useTranslation('recipes');
  const move = (index: number, by: 1 | -1) => {
    const next = [...rows];
    next.splice(index + by, 0, ...next.splice(index, 1));
    onArrange(next);
  };
  return (
    <Sortable.Grid
      {...motion}
      columns={1}
      data={rows}
      keyExtractor={(row) => row.key}
      customHandle
      scrollableRef={scroll}
      dragActivationDelay={120}
      overDrag="vertical"
      activeItemScale={1.02}
      activeItemShadowOpacity={0}
      inactiveItemOpacity={1}
      onDragStart={() => {
        onGrab?.();
        haptics.tap();
      }}
      onOrderChange={haptics.select}
      onDragEnd={({ data }) => {
        haptics.tap();
        onArrange(data);
      }}
      renderItem={({ item, index }) => (
        <>
          {children(
            item,
            index,
            <DragHandle
              label={t('reorder', { name: nameOf(item) })}
              value={t('place', { place: index + 1, of: rows.length })}
              moves={{ up: t('move_up'), down: t('move_down') }}
              onMoveUp={index > 0 ? () => move(index, -1) : undefined}
              onMoveDown={index < rows.length - 1 ? () => move(index, 1) : undefined}
            />
          )}
          <Held />
        </>
      )}
    />
  );
}

/** The line around the row that is under the finger. */
function Held() {
  const c = useColors();
  const { activationAnimationProgress } = useItemContext();
  const shown = useAnimatedStyle(() => ({ opacity: activationAnimationProgress.get() }));
  return <Animated.View pointerEvents="none" style={[s.held, { borderColor: c.active }, shown]} />;
}

const s = StyleSheet.create({
  held: { position: 'absolute', left: 8, right: 8, top: 0, bottom: 0, borderWidth: 1.5, borderRadius: 16, borderCurve: 'continuous' },
});
