import { useRouter } from 'expo-router';
import { useStockActions } from '@/components/home/use-stock-actions';
import { useStockWords, type StockPart } from '@/components/home/use-stock-words';
import { Row } from '@/components/native/row';
import type { HomeItemDTO } from '@/data/home';

/** What there is and how much of it. Everything else is on the product's screen. */
export function StockRow({ item, part, query }: { item: HomeItemDTO; part: StockPart; query?: string }) {
  const router = useRouter();
  const { amount } = useStockWords();
  const { menu } = useStockActions(item.product, item, part);
  const { id, name } = item.product;
  return (
    <Row
      start="list"
      height="home"
      name={name.trim()}
      query={query}
      value={amount(item, part)}
      actions={menu}
      onPress={() => router.push({ pathname: '/product/[id]', params: { id } })}
    />
  );
}
