import { accountSheets } from '@/components/account/sheets';
import { homeSheets } from '@/components/home/sheets';
import { listSheets } from '@/components/list/sheets';
import { cookSheets } from '@/components/cook/sheets';
import { menuSheets } from '@/components/menu/sheets';
import { nativeSheets } from '@/components/native/sheets';
import { productsSheets } from '@/components/products/sheets';
import { recipesSheets } from '@/components/recipes/sheets';
import { shoppingSheets } from '@/components/shopping/sheets';
import { SheetRegister } from '@/lib/sheet-context';

/** A new sheet is added in the file of its domain. */
export const Sheets = () => (
  <SheetRegister
    sheets={{
      ...accountSheets,
      ...homeSheets,
      ...listSheets,
      ...cookSheets,
      ...menuSheets,
      ...nativeSheets,
      ...productsSheets,
      ...recipesSheets,
      ...shoppingSheets,
    }}
  />
);
