import { useAmounts, useAmountWords } from '@/components/products/amounts';
import { tidy } from '@/lib/amount';

export const TO_TASTE = 'do smaku';

export function useIngredientAmount() {
  const { format } = useAmounts();
  const { write } = useAmountWords();
  return ({ quantity, unit }: { quantity: number | null; unit: string | null }, isSpice = false) => {
    if (unit === TO_TASTE || (quantity === null && isSpice)) return format(null, TO_TASTE);
    if (quantity === null) return undefined;
    return unit ? write(tidy({ count: quantity, unit })) : format(quantity, null);
  };
}
