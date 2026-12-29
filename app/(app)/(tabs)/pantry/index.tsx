import { CircleMinus, House, Plus, SearchX, ShoppingBasket } from 'lucide-react-native';
import { memo, useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedRef, useReducedMotion, useScrollOffset } from 'react-native-reanimated';
import { groupBy } from 'remeda';
import { MovingView, Still } from '@/components/native/moving-view';
import { FREEZER } from '@/constants/aisles';
import { forEyes } from '@/lib/for-eyes';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { useAmountWords } from '@/components/products/amounts';
import { AisleGroup, AisleSkeleton } from '@/components/ui/aisle-group';
import { Dock, DockButton, GlassField, useTabsBottom } from '@/components/ui/bars';
import { Empty } from '@/components/ui/empty';
import { findByName, FoundName } from '@/components/ui/found';
import { BigButton } from '@/components/ui/options';
import { Page } from '@/components/ui/page';
import { Pill } from '@/components/ui/pill';
import { closeSwiped, Swipe, type SwipeAction, swipeActionsOf } from '@/components/ui/swipe';
import { useMoved } from '@/hooks/use-moved';
import { CARD_SPACE, TAB_BAR_HEIGHT } from '@/constants/design';
import { appear, moving, vanish } from '@/constants/motion';
import { useSetStock, useShownHome, type HomeItemDTO } from '@/data/home';
import { useAddToList, useIsOnList } from '@/data/list';
import { useCatalog, useOwnProducts, useProducts } from '@/data/products';
import { useAisles, useAreAislesKnown } from '@/hooks/use-aisles';
import { useLargeText } from '@/hooks/use-large-text';
import { useColors } from '@/hooks/use-styles';
import { amountOf } from '@/lib/amount';
import { haptics } from '@/lib/haptics';
import { go } from '@/lib/navigation';
import { openProduct } from '@/lib/opened-product';
import { useTabAgain } from '@/lib/tab-signals';
import { sortByName } from '@/utils/in-language';
import { rememberLast } from '@/utils/remember-last';

type Group = { id: string; name: string; aisle: string; isFrozen?: boolean; items: HomeItemDTO[] };

export default function HomeScreen() {
  const { t } = useTranslation(['home', 'common']);
  const home = useShownHome();
  const catalog = useCatalog();
  const areAislesKnown = useAreAislesKnown();
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const [query, setQuery] = useState('');
  const [isFieldFocused, setIsFieldFocused] = useState(false);
  const isStill = useReducedMotion();
  useTabAgain('home', () => scroll.current?.scrollTo({ y: 0, animated: !isStill }));

  const isReady = !!home.data && areAislesKnown;
  const typed = useDeferredValue(query.trim());
  const groups = useGroups(typed);
  const isSearching = isFieldFocused || !!query || !!typed;
  const wasSearching = useDeferredValue(isSearching);
  const { height } = useWindowDimensions();
  const moved = useMoved(useScrollOffset(scroll));
  const { near, left } = firstOf(groups, (moved + 2 * height) / ROW);

  const rows = new Set(groups.flatMap(({ id, items }) => [id, ...items.map((item) => rowOf(id, item))]));

  const tabs = useTabsBottom() + TAB_BAR_HEIGHT;
  const isEmpty = home.data?.length === 0;
  const search = (next: string) => {
    setQuery(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const add = (name?: string) => {
    Keyboard.dismiss();
    go.addItem('home', name);
  };

  return (
    <Page
      title={t('common:tabs.home')}
      tab="home"
      hasDock={!isEmpty}
      scrollRef={scroll}
      floating={
        !isEmpty && (
          <Dock hasTabs>
            <GlassField placeholder={t('search')} value={query} onChange={search} onFocusChange={setIsFieldFocused} />
            <DockButton isMain label={t('add')} Icon={Plus} onPress={() => add(query.trim())} />
          </Dock>
        )
      }
    >
      {!isReady && <Pending query={home.data ? catalog : home} what={t('not_loaded')} skeleton={<AisleSkeleton />} />}
      {isReady && (
        <Still rows={rows} isStill={isSearching || wasSearching}>
          <View onTouchStart={closeSwiped} style={s.groups}>
            {near.map(({ id, name, aisle, isFrozen, items }) => (
              <AisleGroup key={id} row={id} aisle={name ? { id: aisle, name } : undefined} entering={appear} exiting={vanish} layout={moving}>
                {items.map((item) => <ItemRow key={item.product.id} row={rowOf(id, item)} item={item} isFrozen={isFrozen} query={typed} />)}
              </AisleGroup>
            ))}
          </View>
          <View style={{ height: left * ROW }} />
        </Still>
      )}
      {isReady && isEmpty && (
        <Empty isNew Icon={House} text={t('empty')}><BigButton text={t('add')} Icon={Plus} onPress={() => add()} /></Empty>
      )}
      {isReady && !isEmpty && groups.length === 0 && (
        <Empty fieldBottom={tabs} Icon={SearchX} text={t('no_match', { name: typed })}>
          <BigButton isQuiet text={t('common:add_named', { name: typed })} Icon={Plus} onPress={() => add(typed)} />
        </Empty>
      )}
    </Page>
  );
}

const rowOf = (group: string, { product }: HomeItemDTO) => `${group} ${product.id}`;

const ROW = 52;

function firstOf(groups: Group[], count: number) {
  let left = 0;
  const near = groups.flatMap((group) => {
    const items = group.items.slice(0, Math.max(0, count - 1));
    count -= group.items.length + 1;
    left += group.items.length - items.length;
    return items.length > 0 ? { ...group, items } : [];
  });
  return { near, left };
}

const inOrder = rememberLast((home: HomeItemDTO[], language: string) => sortByName(home, language, ({ product }) => product.name));

function useGroups(query: string): Group[] {
  const { t, i18n } = useTranslation('home');
  const { data: home = [] } = useShownHome();
  const { data: products } = useProducts();
  const findOwn = useOwnProducts();
  const aisles = useAisles();

  const all = inOrder(home, i18n.language);
  const search = () => {
    const ids = new Set(products ? findOwn(query).map(({ product }) => product.id) : findByName(all.map(({ product }) => product), query).map(({ id }) => id));
    return all.filter(({ product }) => ids.has(product.id));
  };
  const found = query.trim() ? search() : all;
  const known = new Set(aisles.map(({ id }) => id));
  const fresh = groupBy(found.filter((item) => item.fresh !== 0), ({ product }) => (known.has(product.aisle) ? product.aisle : 'rest'));
  return [
    ...aisles.map(({ id, name }) => ({ id, name, aisle: id, items: fresh[id] ?? [] })),
    { id: 'rest', name: '', aisle: '', items: fresh.rest ?? [] },
    { id: 'freezer', name: t('freezer'), aisle: FREEZER, isFrozen: true, items: found.filter((item) => item.frozen !== 0) },
  ].filter(({ items }) => items.length > 0);
}

const ItemRow = memo(function ItemRow({ row, item, isFrozen, query }: { row: string; item: HomeItemDTO; isFrozen?: boolean; query: string }) {
  const { t } = useTranslation('home');
  const { write } = useAmountWords();
  const setStock = useSetStock();
  const addToList = useAddToList();
  const isOnList = useIsOnList();
  const isLargeText = useLargeText();
  const c = useColors();
  const { id, name, unit } = item.product;
  const there = isFrozen ? item.frozen : item.fresh;
  const amount = there === null ? undefined : write(amountOf(forEyes(there, unit), unit));
  const open = () => {
    Keyboard.dismiss();
    openProduct({ from: 'home', productId: id, isFrozen });
  };
  const gone: SwipeAction = {
    name: t('swipe.none'),
    Icon: CircleMinus,
    kind: 'remove',
    isLeaving: true,
    onPress: () => setStock(id, { amount: 0, unit, ...(isFrozen && { frozen: true }) }),
  };
  const toList: SwipeAction = {
    name: t('swipe.to_list'),
    Icon: ShoppingBasket,
    kind: 'add',
    onPress: () => {
      if (isOnList(item.product)) return;
      haptics.done();
      addToList(item.product);
    },
  };
  return (
    <MovingView layout={moving}>
      <Swipe right={[gone]} left={[toList]}>
        <Pressable
          {...swipeActionsOf([gone, toList])}
          accessibilityRole="button"
          accessibilityLabel={amount ? `${name.trim()}, ${amount}` : name.trim()}
          onPress={open}
          style={({ pressed }) => [s.row, isLargeText && s.stacked, pressed && { backgroundColor: c.pressed }]}
        >
          <MovingView row={row} entering={appear} exiting={vanish} style={!isLargeText && s.fill}><Text variant="headline"><FoundName query={query}>{name.trim()}</FoundName></Text></MovingView>
          <Pill amount={amount} />
        </Pressable>
      </Swipe>
    </MovingView>
  );
});

const s = StyleSheet.create({
  fill: { flex: 1 },
  groups: { gap: CARD_SPACE },
  row: { minHeight: ROW, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 16 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start', gap: 6 },
});
