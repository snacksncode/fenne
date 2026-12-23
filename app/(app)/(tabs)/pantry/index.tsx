import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';
import { groupBy, sortBy } from 'remeda';
import { homeMenu, type HomeFilter } from '@/components/home/menu';
import { StockRow } from '@/components/home/stock-row';
import type { StockPart } from '@/components/home/use-stock-words';
import { Page } from '@/components/native/page';
import { Placed, Section, SectionHeader } from '@/components/native/section';
import { RowSkeleton, SkeletonRows } from '@/components/native/skeleton';
import { Empty, Pending } from '@/components/native/states';
import { axis, GROUP_SPACE, MARGIN, rowHeight } from '@/constants/design';
import { useHome, type HomeItemDTO } from '@/data/home';
import { useCatalog, useOwnProducts, useProducts } from '@/data/products';
import { useAisles } from '@/hooks/use-aisles';
import { useDelayed } from '@/hooks/use-delayed';

type Group = { key: string; aisle: string; name: string; part: StockPart; data: HomeItemDTO[] };

const SYMBOLS = { all: 'all', frozen: 'freeze', remind: 'reminder' } as const;

export default function HomeScreen() {
  const { t, i18n } = useTranslation(['home', 'common', 'products']);
  const router = useRouter();
  const home = useHome();
  const own = useProducts();
  const { data: products } = own;
  const catalog = useCatalog();
  const aisles = useAisles();
  const [filter, setFilter] = useState<HomeFilter>('all');
  const [query, setQuery] = useState('');
  const matching = useOwnProducts(query);
  const isQueried = !!query.trim();
  const hasNothing = home.data?.length === 0;
  const { filters, hasProducts } = homeMenu(filter, home.data, products);

  const all = [...(home.data ?? [])]
    .sort((one, other) => one.product.name.localeCompare(other.product.name, i18n.language));
  const items = all.filter(({ product }) => filter !== 'remind' || product.remind);
  const isThere = (part: StockPart) => (item: HomeItemDTO) => item[part] !== 0;
  const fresh = filter === 'frozen' ? [] : items.filter(isThere('fresh'));
  const frozen = items.filter(isThere('frozen'));

  // The names of the aisles come with the catalogue. When it fails, the things are there without them.
  const isWithoutAisles = !aisles.length;
  const isNamed = !isWithoutAisles || !catalog.isLoading || catalog.failureCount > 0;
  const isReady = !!home.data && isNamed;
  const isWaiting = useDelayed(!isReady) || !isReady;

  const order = aisles.map(({ id }) => id);
  const groups: Group[] = sortBy(Object.entries(groupBy(fresh, ({ product }) => (isWithoutAisles ? 'all' : product.aisle))), ([aisle]) =>
    order.indexOf(aisle)
  ).map(([aisle, data]) => ({ key: aisle, aisle, name: aisles.find(({ id }) => id === aisle)?.name ?? '', part: 'fresh', data }));
  if (frozen.length) groups.push({ key: 'frozen', aisle: 'mrozonki', name: t('frozen'), part: 'frozen', data: frozen });

  // The whole home, whatever the filter, the best first.
  const parts = matching
    .flatMap(({ product: { id }, foundBy }) => {
      const item = all.find(({ product }) => product.id === id);
      return item ? { item, foundBy } : [];
    })
    .flatMap(({ item, foundBy }) =>
      (['fresh', 'frozen'] as const).filter((part) => isThere(part)(item)).map((part) => ({ item, part, foundBy }))
    );
  const missing = !home.data
    ? { query: home, what: t('not_loaded') }
    : !products
      ? { query: own, what: t('products_not_loaded') }
      : null;
  const results: ReactNode = missing ? (
    <Pending {...missing} skeleton={<SkeletonRows count={4} start="tile" height="home" hasValue />} />
  ) : parts.length ? (
    <Section>
      {parts.map(({ item, part, foundBy }) => (
        <StockRow key={`${item.product.id}-${part}`} item={item} part={part} query={query} foundBy={foundBy} />
      ))}
    </Section>
  ) : (
    <Empty
      symbol="search"
      text={t('no_match', { name: shorten(query.trim()) })}
      action={{ label: t('add'), onPress: () => router.push({ pathname: '/add-to-home', params: { name: query.trim() } }) }}
    />
  );

  const more = [
    ...filters.map((value) => ({
      label: t(`filter_${value}`), symbol: SYMBOLS[value], isOn: filter === value, onPress: () => setFilter(value),
    })),
    ...(hasProducts ? [{ label: t('products:all'), symbol: 'product' as const, onPress: () => router.push('/items') }] : []),
  ];

  return (
    <Page
      isTab
      title={filter === 'all' ? t('common:tabs.home') : t(`filter_${filter}`)}
      search={
        hasNothing && !query ? undefined : { placeholder: t('search'), onChange: setQuery, results: isQueried && results }
      }
      add={{ label: t('add'), onPress: () => router.push('/add-to-home') }}
      buttons={more.length ? [{ label: t('common:more'), symbol: 'more', items: more }] : []}
    >
      {(scroll) => (
        <SectionList
          {...scroll}
          sections={isWaiting ? [] : groups}
          keyExtractor={({ product }) => String(product.id)}
          stickySectionHeadersEnabled={false}
          initialNumToRender={14}
          renderSectionHeader={({ section }) =>
            // The title of the screen already says it.
            filter === 'frozen' || !section.name ? null : <SectionHeader aisle={section.aisle} title={section.name} />
          }
          contentContainerStyle={[scroll.contentContainerStyle, (filter === 'frozen' || isWithoutAisles) && groups.length > 0 && { paddingTop: 12 }]}
          renderItem={({ item, index, section }) => (
            <Placed isFirst={index === 0} isLast={index === section.data.length - 1}>
              <StockRow item={item} part={section.part} />
            </Placed>
          )}
          ListEmptyComponent={
            isWaiting ? (
              <Pending query={home.data ? catalog : home} what={t('not_loaded')} skeleton={<HomeSkeleton />} />
            ) : filter !== 'all' ? (
              <Empty isQuiet symbol={SYMBOLS[filter]} text={t(`none_${filter}`)} action={{ label: t('show_all'), onPress: () => setFilter('all') }} />
            ) : (
              <Empty symbol="home" text={t('empty')} detail={t('empty_detail')} />
            )
          }
        />
      )}
    </Page>
  );
}

/** The end of a long one would push the button off the screen. */
const shorten = (name: string) => (name.length > 40 ? `${name.slice(0, 39).trim()}…` : name);

/** Two aisles, each with its tile and with rows under its name. */
const HomeSkeleton = () =>
  [3, 4].map((count) => (
    <View key={count} style={{ paddingTop: ABOVE_AISLE }}>
      <RowSkeleton start="tile" height="home" />
      <View style={{ marginTop: -LOWER, paddingLeft: axis.list - MARGIN }}>
        <SkeletonRows count={count} height="home" hasValue />
      </View>
    </View>
  ));

/** `SectionHeader` is 40 high and stands 4 closer to what is above it. A row is higher, so its middle has to be moved. */
const LOWER = (rowHeight.home - 40) / 2;
const ABOVE_AISLE = GROUP_SPACE - 4 - LOWER;
