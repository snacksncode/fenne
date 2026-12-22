import { useRouter } from 'expo-router';
import { House } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';
import { groupBy, sortBy } from 'remeda';
import { StockRow } from '@/components/home/stock-row';
import type { StockPart } from '@/components/home/use-stock-words';
import { AccountButton } from '@/components/ui/account-button';
import { AddBar } from '@/components/ui/add-bar';
import { AisleHeader } from '@/components/ui/aisle';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { LargeTitle, Screen } from '@/components/ui/screen';
import { Empty, Pending } from '@/components/ui/states';
import { useHome, type HomeItemDTO } from '@/data/home';
import { useAisles } from '@/hooks/use-aisles';
import { createStyles } from '@/hooks/use-styles';
import { useSheets } from '@/lib/sheet-context';

type Filter = 'all' | 'frozen' | 'remind';
type Section = { key: string; aisle: string; name: string; part: StockPart; data: HomeItemDTO[] };

export default function HomeScreen() {
  const { t, i18n } = useTranslation(['home', 'common', 'products']);
  const styles = useStyles();
  const router = useRouter();
  const { present } = useSheets();
  const query = useHome();
  const aisles = useAisles();
  const [chosen, setChosen] = useState<Filter>('all');

  const items = [...(query.data ?? [])].sort((one, other) =>
    one.product.name.localeCompare(other.product.name, i18n.language)
  );
  const frozen = items.filter((item) => item.frozen !== 0);
  const reminded = items.filter(({ product }) => product.remind);
  // A filter that would show nothing is not offered.
  const filters: Filter[] = ['all', ...(frozen.length ? ['frozen' as const] : []), ...(reminded.length ? ['remind' as const] : [])];
  const filter = filters.includes(chosen) ? chosen : 'all';

  const fresh = filter === 'frozen' ? [] : (filter === 'remind' ? reminded : items).filter((item) => item.fresh !== 0);
  const order = aisles.map(({ id }) => id);
  const sections: Section[] = sortBy(Object.entries(groupBy(fresh, ({ product }) => product.aisle)), ([aisle]) =>
    order.indexOf(aisle)
  ).map(([aisle, data]) => ({
    key: aisle, aisle, name: aisles.find(({ id }) => id === aisle)?.name ?? '', part: 'fresh', data,
  }));
  const shownFrozen = filter === 'remind' ? frozen.filter(({ product }) => product.remind) : frozen;
  if (shownFrozen.length) {
    sections.push({ key: 'frozen', aisle: 'mrozonki', name: t('frozen'), part: 'frozen', data: shownFrozen });
  }

  return (
    <Screen
      title={t('common:tabs.home')}
      right={<AccountButton />}
      dock={
        <AddBar
          label={t('search')}
          onPress={() => void present('home-search')}
          add={{ label: t('add'), onPress: () => void present('home-add') }}
        />
      }
    >
      {(scroll) => (
        <SectionList
          {...scroll}
          sections={sections}
          keyExtractor={({ product }) => String(product.id)}
          stickySectionHeadersEnabled={false}
          initialNumToRender={14}
          ListHeaderComponent={
            <>
              <LargeTitle>{t('common:tabs.home')}</LargeTitle>
              {filters.length > 1 && (
                <Chips
                  value={filter}
                  onChange={setChosen}
                  options={filters.map((value) => ({ value, label: t(`filter_${value}`) }))}
                />
              )}
            </>
          }
          renderSectionHeader={({ section }) => <AisleHeader aisle={section.aisle} name={section.name} />}
          renderItem={({ item, section }) => <StockRow item={item} part={section.part} />}
          ListEmptyComponent={
            query.data ? (
              <Empty icon={House} text={t('empty')} action={{ label: t('add'), onPress: () => void present('home-add') }} />
            ) : (
              <Pending query={query} />
            )
          }
          ListFooterComponent={
            <View style={styles.all}>
              <Button variant="link" title={t('products:all')} onPress={() => router.push('/items')} />
            </View>
          }
        />
      )}
    </Screen>
  );
}

const useStyles = createStyles(() => ({
  all: { alignItems: 'center', paddingTop: 20 },
}));
