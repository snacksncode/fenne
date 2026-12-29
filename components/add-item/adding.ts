import type { ProductOption } from '@/data/products';
import type { Amount } from '@/lib/amount';

/** Added since the screen was opened. */
export type Added = {
  option: ProductOption;
  amount: Amount;
  isFrozen: boolean;
  /** It was already on the List or at home. */
  wasThere: boolean;
};

export type Wanted = {
  /** For a new product its unit is known only after it was made. */
  amountFor: (product: ProductOption) => Amount;
  /** Somebody has written or chosen it. Without it a name written once more changes nothing. */
  isWritten: boolean;
  isFrozen: boolean;
};

/** The List and the home take things in their own ways. The screen that adds is the same. */
export type Adding = {
  /** The newest first. */
  added: Added[];
  /** Adds, or gives another amount to what was just added. False when it is still busy with this thing. */
  put: (option: ProductOption, wanted: Wanted, onFail: () => void) => boolean;
  /** Takes back only what was added here. */
  takeBack: (option: ProductOption) => void;
};
