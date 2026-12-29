import { CircleMinus, House, Plus, SearchX, ShoppingBasket } from 'lucide-react-native';
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedRef, useReducedMotion, useScrollOffset } from 'react-native-reanimated';
import { groupBy } from 'remeda';
import { MovingView, Still } from '@/components/native/moving-view';
import { FREEZER } from '@/constants/aisles';
import { forEyes } from '@/lib/for-eyes';
import { Pending } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { useAmountWords } from '@/components/products/amounts';
import { AISLE, AisleIcon } from '@/components/ui/aisle-icon';
import { Dock, DockButton, GlassField, useTabsBottom } from '@/components/ui/bars';
import { Empty } from '@/components/ui/empty';
import { findByName, FoundName } from '@/components/ui/found';
import { LineRow } from '@/components/ui/line-row';
import { BigButton } from '@/components/ui/options';
import { Page } from '@/components/ui/page';
import { Pill } from '@/components/ui/pill';
import { closeSwiped, Swipe, type SwipeAction, swipeActionsOf } from '@/components/ui/swipe';
import { useMoved } from '@/hooks/use-moved';
import { TAB_BAR_HEIGHT, TITLED_SPACE } from '@/constants/design';
import { appear, moving, vanish } from '@/constants/motion';
import { useHome, useSetStock, type HomeItemDTO } from '@/data/home';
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

/** What is at home, by the aisles of the shop, and the freezer. */
export default function HomeScreen() {
  const { t } = useTranslation(['home', 'common']);
  const home = useHome();
  const catalog = useCatalog();
  const areAislesKnown = useAreAislesKnown();
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const [query, setQuery] = useState('');
  const isStill = useReducedMotion();
  useTabAgain('home', () => scroll.current?.scrollTo({ y: 0, animated: !isStill }));

  const isReady = !!home.data && areAislesKnown;
  const groups = useGroups(query);
  const { height } = useWindowDimensions();
  const moved = useMoved(useScrollOffset(scroll));
  // One more screen is ready under the one that is seen.
  const { near, left } = firstOf(groups, (moved + 2 * height) / ROW);

  const rows = new Set(groups.flatMap(({ id, items }) => [id, ...items.map((item) => rowOf(id, item))]));

  const tabs = useTabsBottom() + TAB_BAR_HEIGHT;
  const typed = query.trim();
  const isEmpty = home.data?.length === 0;
  // Other results begin at the top.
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
            <GlassField placeholder={t('search')} value={query} onChange={search} />
            <DockButton isMain label={t('add')} Icon={Plus} onPress={() => add(typed)} />
          </Dock>
        )
      }
    >
      {!isReady && <Pending query={home.data ? catalog : home} what={t('not_loaded')} skeleton={<HomeSkeleton />} />}
      {isReady && (
        <Still rows={rows}>
          <View onTouchStart={closeSwiped} style={s.groups}>
            {near.map(({ id, name, aisle, isFrozen, items }) => (
              <MovingView key={id} row={id} entering={appear} exiting={vanish} layout={typed ? undefined : moving} style={s.group}>
                {!!name && (
                  <View style={s.header}>
                    <AisleIcon aisle={aisle} />
                    <Text accessibilityRole="header" variant="headline" color="onSurfaceMuted" style={s.fill}>{name}</Text>
                  </View>
                )}
                <View>
                  {items.map((item, index) => <ItemRow key={item.product.id} row={rowOf(id, item)} item={item} isFrozen={isFrozen} isFirst={index === 0} query={query} />)}
                </View>
              </MovingView>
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

/** The lowest a row can be. A heading with the space above it is never lower. */
const ROW = 52;

/** The groups without what is further than so many rows, and how many rows are left. */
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

/** Only what fits the query, also by the other names of a product. */
function useGroups(query: string): Group[] {
  const { t, i18n } = useTranslation('home');
  const { data: home = [] } = useHome();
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

/** It is not drawn again when others come under it. */
const ItemRow = memo(function ItemRow({ row, item, isFrozen, isFirst, query }: { /** Its name in `Still`. */ row: string; item: HomeItemDTO; isFrozen?: boolean; isFirst: boolean; query: string }) {
  const { t } = useTranslation('home');
  const { write } = useAmountWords();
  const setStock = useSetStock();
  const addToList = useAddToList();
  const isOnList = useIsOnList();
  const isLargeText = useLargeText();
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
      // Another swipe does not buy it twice.
      if (isOnList(item.product)) return;
      haptics.done();
      addToList(item.product);
    },
  };
  return (
    <MovingView row={row} entering={appear} exiting={vanish} layout={query.trim() ? undefined : moving}>
      <Swipe isWide hasLine={!isFirst} right={[gone]} left={[toList]}>
        <LineRow isStacked label={amount ? `${name.trim()}, ${amount}` : name.trim()} isFirst onPress={open} actions={swipeActionsOf([gone, toList])}>
          <Text variant="headline" style={!isLargeText && s.fill}><FoundName query={query}>{name.trim()}</FoundName></Text>
          <Pill amount={amount} />
        </LineRow>
      </Swipe>
    </MovingView>
  );
});

/** Two aisles with their things. */
function HomeSkeleton() {
  const { t } = useTranslation('common');
  const c = useColors();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={s.groups}>
      {[[128, 164, 112, 148], [176, 120, 136]].map((widths) => (
        <View key={widths.length} style={s.group}>
          <View style={s.header}>
            <View style={{ width: AISLE, height: AISLE }} />
            <View style={{ width: 104, height: 14, borderRadius: 7, backgroundColor: c.control }} />
          </View>
          <View>
            {widths.map((width, index) => (
              <View key={width} style={[s.bone, { borderTopWidth: index === 0 ? 0 : 1, borderColor: c.divider }]}>
                <View style={{ width, height: 16, borderRadius: 8, backgroundColor: c.control }} />
                <View style={{ width: 64, height: 28, borderRadius: 14, backgroundColor: c.control }} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  groups: { gap: TITLED_SPACE },
  group: { gap: 4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bone: { minHeight: ROW, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
