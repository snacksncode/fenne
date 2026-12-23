import { useState, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable from 'react-native-sortables';
import { sortBy } from 'remeda';
import { hasFailed } from '@/components/account/busy-row';
import { AisleTile } from '@/components/native/aisle-tile';
import { DragHandle, handleSpace } from '@/components/native/drag-handle';
import { PageTitle } from '@/components/native/page';
import { Row } from '@/components/native/row';
import { Placed } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Pending } from '@/components/native/states';
import { useAttempt } from '@/components/products/use-changes';
import { useFamily, useUpdateFamily } from '@/data/account';
import { useCatalog } from '@/data/products';
import { useAisles } from '@/hooks/use-aisles';
import { useDelayed } from '@/hooks/use-delayed';
import { haptics } from '@/lib/haptics';

export function AisleOrder({ scroll }: { scroll: ComponentProps<typeof Animated.ScrollView> }) {
  const { t } = useTranslation('account');
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const catalog = useCatalog();
  const household = useFamily();
  // Without the household it would be the usual order, and moving one aisle would save it over the real one.
  const isLoaded = !!catalog.data && !!household.data;
  const missing = catalog.data ? household : catalog;
  const isLate = useDelayed(!isLoaded);
  const attempt = useAttempt();
  const update = useUpdateFamily();
  const saved = useAisles();
  const saving = update.isPending ? update.variables.aisle_order : undefined;
  const aisles = saving ? sortBy(saved, ({ id }) => saving.indexOf(id)) : saved;
  /** While a row is being dragged, so that the card keeps its round corners. */
  const [dragged, setDragged] = useState<string[] | null>(null);
  const order = dragged ?? aisles.map(({ id }) => id);

  const save = (order: string[]) => void attempt(() => update.mutateAsync({ aisle_order: order }), t('order_not_saved'));
  const move = (index: number, by: 1 | -1) => {
    const moved = aisles.map(({ id }) => id);
    const [id] = moved.splice(index, 1);
    moved.splice(index + by, 0, id);
    save(moved);
  };

  return (
    <Animated.ScrollView {...scroll} ref={scrollRef}>
      <PageTitle>{t('aisle_order')}</PageTitle>
      {!hasFailed(missing) && <View style={styles.space} />}
      {isLoaded && !isLate ? (
        <Sortable.Grid
          columns={1}
          data={aisles}
          keyExtractor={({ id }) => id}
          scrollableRef={scrollRef}
          customHandle
          dragActivationDelay={120}
          overDrag="vertical"
          activeItemScale={1.02}
          inactiveItemOpacity={1}
          onDragStart={haptics.check}
          onOrderChange={({ indexToKey }) => {
            haptics.select();
            setDragged([...indexToKey]);
          }}
          onDragEnd={({ data, fromIndex, toIndex }) => {
            setDragged(null);
            if (fromIndex !== toIndex) save(data.map(({ id }) => id));
          }}
          renderItem={({ item: { id, name }, index }) => (
            <Placed isFirst={order[0] === id} isLast={order.at(-1) === id}>
              <Row name={name} leading={<AisleTile aisle={id} />} trailing={handleSpace} />
              <DragHandle
                label={name}
                value={`${index + 1}`}
                moves={{ up: t('move_up'), down: t('move_down') }}
                onMoveUp={index > 0 ? () => move(index, -1) : undefined}
                onMoveDown={index < aisles.length - 1 ? () => move(index, 1) : undefined}
              />
            </Placed>
          )}
        />
      ) : (
        <Pending
          query={missing}
          what={t('aisles_not_loaded')}
          skeleton={<SkeletonRows count={12} start="tile" height="list" />}
        />
      )}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({ space: { height: 20 } });
