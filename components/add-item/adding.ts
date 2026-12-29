import type { ProductOption } from '@/data/products';
import type { Amount } from '@/lib/amount';

export type Added = {
  option: ProductOption;
  amount: Amount;
  isFrozen: boolean;
  wasThere: boolean;
};

export type Wanted = {
  amountFor: (product: ProductOption) => Amount;
  isWritten: boolean;
  isFrozen: boolean;
};

export type Adding = {
  added: Added[];
  put: (option: ProductOption, wanted: Wanted, onFail: () => void) => boolean;
  takeBack: (option: ProductOption) => void;
};
