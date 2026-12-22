import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList } from 'react-native';
import { groupBy, sortBy } from 'remeda';
import { StockRow } from '@/components/home/stock-row';
import type { StockPart } from '@/components/home/use-stock-words';
import { Page } from '@/components/native/page';
import { Placed, SectionHeader } from '@/components/native/section';
import { Empty, Pending } from '@/components/native/states';
import { useHome, type HomeItemDTO } from '@/data/home';
import { useOwnProducts } from '@/data/products';
import { useAisles } from '@/hooks/use-aisles';

type Filter = 'all' | 'frozen' | 'remind';
type Group = { key: string; aisle: string; name: string; part: StockPart; data: HomeItemDTO[] };

const FILTERS = [['all', 'all'], ['frozen', 'freeze'], ['remind', 'reminder']] as const;

export default function HomeScreen() {
  const { t, i18n } = useTranslation(['home', 'common', 'products']);
  const router = useRouter();
  const home = useHome();
  const aisles = useAisles();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const matching = useOwnProducts(query).map(({ id }) => id);
  const isQueried = !!query.trim();

  const items = [...(home.data ?? [])]
    .filter(({ product }) => (!isQueried || matching.includes(product.id)) && (filter !== 'remind' || product.remind))
    .sort((one, other) => one.product.name.localeCompare(other.product.name, i18n.language));
  const fresh = filter === 'frozen' ? [] : items.filter((item) => item.fresh !== 0);
  const frozen = items.filter((item) => item.frozen !== 0);

  const order = aisles.map(({ id }) => id);
  const groups: Group[] = sortBy(Object.entries(groupBy(fresh, ({ product }) => product.aisle)), ([aisle]) =>
    order.indexOf(aisle)
  ).map(([aisle, data]) => ({ key: aisle, aisle, name: aisles.find(({ id }) => id === aisle)?.name ?? '', part: 'fresh', data }));
  if (frozen.length) groups.push({ key: 'frozen', aisle: 'mrozonki', name: t('frozen'), part: 'frozen', data: frozen });

  const add = () => router.push('/add-to-home');
  return (
    <Page
      isTab
      title={filter === 'all' ? t('common:tabs.home') : t(`filter_${filter}`)}
      search={{ placeholder: t('search'), onChange: setQuery }}
      buttons={[
        {
          label: t('common:more'),
          symbol: 'more',
          items: [
            ...FILTERS.map(([value, symbol]) => ({
              label: t(`filter_${value}`), symbol, isOn: filter === value, onPress: () => setFilter(value),
            })),
            { label: t('products:all'), symbol: 'product', onPress: () => router.push('/items') },
          ],
        },
        { label: t('add'), symbol: 'add', isMain: true, onPress: add },
      ]}
    >
      {(scroll) => (
        <SectionList
          {...scroll}
          sections={groups}
          keyExtractor={({ product }) => String(product.id)}
          stickySectionHeadersEnabled={false}
          initialNumToRender={14}
          renderSectionHeader={({ section }) =>
            // The title of the screen already says it.
            filter === 'frozen' ? null : <SectionHeader aisle={section.aisle} title={section.name} />
          }
          contentContainerStyle={[scroll.contentContainerStyle, filter === 'frozen' && { paddingTop: 12 }]}
          renderItem={({ item, index, section }) => (
            <Placed isFirst={index === 0} isLast={index === section.data.length - 1}>
              <StockRow item={item} part={section.part} query={query} />
            </Placed>
          )}
          ListEmptyComponent={
            !home.data ? (
              <Pending query={home} />
            ) : isQueried || filter !== 'all' ? (
              <Empty symbol={isQueried ? 'search' : filter === 'frozen' ? 'freeze' : 'reminder'} text={t('no_match')} />
            ) : (
              <Empty symbol="home" text={t('empty')} action={{ label: t('add'), onPress: add }} />
            )
          }
        />
      )}
    </Page>
  );
}
