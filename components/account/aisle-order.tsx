import { GripVertical } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable from 'react-native-sortables';
import { sortBy } from 'remeda';
import { aisleIcon } from '@/components/ui/aisle';
import { Icon } from '@/components/ui/icon';
import { LargeTitle } from '@/components/ui/screen';
import { Pending } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { GUTTER } from '@/constants/layout';
import { useFamily, useUpdateFamily } from '@/data/account';
import { useCatalog } from '@/data/products';
import { useAisles } from '@/hooks/use-aisles';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { showError, showMessage } from '@/lib/message';

export function AisleOrder({ scroll }: { scroll: ComponentProps<typeof Animated.ScrollView> }) {
  const { t } = useTranslation('account');
  const styles = useStyles();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const catalog = useCatalog();
  const { data: household } = useFamily();
  const update = useUpdateFamily();
  const saved = useAisles();
  const saving = update.isPending ? update.variables.aisle_order : undefined;
  const aisles = saving ? sortBy(saved, ({ id }) => saving.indexOf(id)) : saved;

  const save = (order: string[]) => {
    const previous = household?.aisle_order ?? [];
    update.mutate(
      { aisle_order: order },
      {
        onSuccess: () =>
          showMessage({ text: t('aisles_moved'), undo: () => update.mutateAsync({ aisle_order: previous }) }),
        onError: (error) => showError(error, t),
      }
    );
  };
  /** For the screen reader, which cannot drag. */
  const move = (index: number, by: number) => {
    const order = aisles.map(({ id }) => id);
    const [id] = order.splice(index, 1);
    order.splice(Math.max(0, index + by), 0, id);
    save(order);
  };

  return (
    <Animated.ScrollView {...scroll} ref={scrollRef}>
      <LargeTitle>{t('aisle_order')}</LargeTitle>
      <Text color="textMuted" style={styles.explanation}>
        {t('aisle_order_long')}
      </Text>
      {catalog.data ? (
        <Sortable.Grid
          columns={1}
          data={aisles}
          keyExtractor={({ id }) => id}
          scrollableRef={scrollRef}
          customHandle
          dragActivationDelay={0}
          overDrag="vertical"
          activeItemScale={1.03}
          onDragStart={haptics.check}
          onOrderChange={haptics.select}
          onDragEnd={({ data, fromIndex, toIndex }) => {
            if (fromIndex !== toIndex) save(data.map(({ id }) => id));
          }}
          renderItem={({ item: { id, name }, index }) => (
            <View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={name}
              accessibilityValue={{ text: `${index + 1}` }}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={({ nativeEvent }) => move(index, nativeEvent.actionName === 'increment' ? -1 : 1)}
              style={styles.row}
            >
              <Icon of={aisleIcon(id)} color="textMuted" />
              <Text variant="name" style={styles.name}>
                {name}
              </Text>
              <Sortable.Handle>
                <View style={styles.handle}>
                  <Icon of={GripVertical} color="outline" />
                </View>
              </Sortable.Handle>
            </View>
          )}
        />
      ) : (
        <Pending query={catalog} />
      )}
    </Animated.ScrollView>
  );
}

const useStyles = createStyles((colors) => ({
  explanation: { paddingHorizontal: GUTTER, paddingBottom: 12 },
  row: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingLeft: GUTTER,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.line,
    backgroundColor: colors.background,
  },
  name: { flex: 1 },
  handle: { width: 60, height: 56, alignItems: 'center', justifyContent: 'center' },
}));
