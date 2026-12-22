import { BuyPage } from '@/components/shopping/buy-page';
import { useShopping } from '@/data/shopping';

/** The second step, after the look in the kitchen. */
export default function BuyScreen() {
  return <BuyPage shopping={useShopping()} />;
}
