import { useNavigation } from 'expo-router';
import { SearchX } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type FlatList, Pressable, StyleSheet, type TextInputInstance, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Pending } from '@/components/native/states';
import { Spinner } from '@/components/native/spinner';
import { Text } from '@/components/native/text';
import { forgetProduct } from '@/components/products/left-cards';
import { useProductId } from '@/components/products/product-page';
import { useGoToKept } from '@/components/products/use-go-to-kept';
import { AISLE, AisleIcon } from '@/components/ui/aisle-icon';
import { GlassField, useTabsBottom } from '@/components/ui/bars';
import { Empty } from '@/components/ui/empty';
import { FoundName } from '@/components/ui/found';
import { SheetScreen, useSheetSpace } from '@/components/ui/sheet-screen';
import { BAR_GAP, MARGIN } from '@/constants/design';
import { useMergeProducts, useOwnProducts, useProduct, useProducts, useSplitProduct, type ProductDTO } from '@/data/products';
import { useAttempt } from '@/hooks/use-attempt';
import { useFocusOnOpen } from '@/hooks/use-focus-on-open';
import { useColors } from '@/hooks/use-styles';
import { leave } from '@/lib/navigation';
import { showMessage } from '@/lib/message';

const MOST = 20;

/** Chooses the product that becomes one with this one. */
export default function MergeScreen() {
  const { t } = useTranslation('products');
  const c = useColors();
  const bottom = useTabsBottom();
  const id = useProductId();
  const products = useProducts();
  const { combine, combining } = useCombine(id);
  const [query, setQuery] = useState('');
  const typed = query.trim();
  const own = useOwnProducts()(query);
  // Without a word there is nothing to begin from in a long list by name.
  const others = typed ? own.filter(({ product }) => product.id !== id).slice(0, MOST) : [];

  const field = useRef<TextInputInstance>(null);
  const rows = useRef<FlatList<(typeof others)[number]>>(null);
  useEffect(() => {
    rows.current?.scrollToOffset({ offset: 0, animated: false });
  }, [typed]);
  useFocusOnOpen(field);

  const space = useSheetSpace();
  return (
    <SheetScreen title={t('merge')} space={space} field={<GlassField ref={field} placeholder={t('search')} value={query} onChange={setQuery} isFocused />}>
      {others.length > 0 ? (
        <Animated.FlatList
          ref={rows as never}
          // The best one is right above the field.
          inverted
          data={others}
          keyExtractor={({ product }) => String(product.id)}
          showsVerticalScrollIndicator={false}
          automaticallyAdjustsScrollIndicatorInsets={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={space.underFloating}
          ListFooterComponent={space.underHeader}
          renderItem={({ item: { product, foundBy }, index }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: combining === product.id, disabled: combining !== undefined }}
              disabled={combining !== undefined}
              onPress={() => void combine(product)}
              style={({ pressed }) => [s.row, pressed && { backgroundColor: c.card }]}
            >
              <AisleIcon aisle={product.aisle} />
              <View style={s.fill}>
                <Text variant="headline" numberOfLines={2}><FoundName query={query}>{product.name.trim()}</FoundName></Text>
                {foundBy && <Text variant="subheadline" color="onSurfaceMuted" numberOfLines={1}>{foundBy}</Text>}
              </View>
              {combining === product.id && <Spinner />}
              {index > 0 && <View style={[s.line, { backgroundColor: c.divider }]} />}
            </Pressable>
          )}
        />
      ) : (
        !!typed && (
          <View style={[s.nothing, { paddingBottom: space.floatingHeight }]}>
            {space.underHeader}
            {products.data ? <Empty fieldBottom={bottom - BAR_GAP} Icon={SearchX} text={t('no_match_named', { name: typed })} /> : <Pending query={products} what={t('all_not_loaded')} />}
          </View>
        )
      )}
    </SheetScreen>
  );
}

function useCombine(id: number) {
  const { t } = useTranslation('products');
  const navigation = useNavigation();
  const { data: product } = useProduct(id);
  const goToKept = useGoToKept();
  const attempt = useAttempt();
  const merge = useMergeProducts();
  const split = useSplitProduct();
  // A quick second touch comes before the rows are turned off.
  const isRunning = useRef(false);
  const combine = async (other: ProductDTO) => {
    if (isRunning.current) return;
    isRunning.current = true;
    await attempt(async () => {
      const kept = await merge.mutateAsync({ id, otherId: other.id });
      const isSame = kept.id === id;
      // The name of the one that is not here any more once the products are read again.
      const gone = isSame ? other.name : (product?.name ?? '');
      forgetProduct(isSame ? other.id : id, kept.id);
      // The person may have closed this screen in the meantime.
      const isHere = navigation.isFocused();
      if (isHere && isSame) leave();
      else if (isHere) goToKept(id, kept.id, 'settings', 1);
      showMessage({
        text: t('merge_done', { name: gone.trim() }),
        undo: () => split.mutateAsync({ id: kept.id, name: gone }),
        path: isHere ? `/product/${kept.id}/settings` : undefined,
      });
    }, t('not_merged'));
    isRunning.current = false;
  };
  return { combine, combining: merge.isPending ? merge.variables.otherId : undefined };
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  nothing: { flex: 1, paddingHorizontal: MARGIN },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: MARGIN, paddingVertical: 5 },
  /** From where the names begin. */
  line: { position: 'absolute', left: MARGIN + AISLE + 12, right: MARGIN, bottom: 0, height: 1 },
});
