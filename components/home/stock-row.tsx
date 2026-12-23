import { useRouter } from 'expo-router';
import { useStockActions } from '@/components/home/use-stock-actions';
import { useStockWords, type StockPart } from '@/components/home/use-stock-words';
import { AisleTile } from '@/components/native/aisle-tile';
import { Row } from '@/components/native/row';
import type { HomeItemDTO } from '@/data/home';

type Props = {
  item: HomeItemDTO;
  part: StockPart;
  query?: string;
  /** Another name, when it is why this one was found. */
  foundBy?: string;
};

/** What there is and how much of it. Everything else is on the product's screen. */
export function StockRow({ item, part, query, foundBy }: Props) {
  const router = useRouter();
  const { amount } = useStockWords();
  const { menu } = useStockActions(item.product, item, part);
  const { id, name, aisle } = item.product;
  return (
    <Row
      // What was found is not under the tiles of the aisles.
      start="list"
      leading={query && <AisleTile aisle={part === 'frozen' ? 'mrozonki' : aisle} />}
      height="home"
      name={name.trim()}
      query={query}
      detail={foundBy}
      value={amount(item, part)}
      actions={menu}
      onPress={() => router.push({ pathname: '/product/[id]', params: { id } })}
    />
  );
}
