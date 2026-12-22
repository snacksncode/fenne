import { useRouter } from 'expo-router';
import { PartyPopper } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { arrange } from '@/components/list/arrange';
import { BuyRow } from '@/components/shopping/buy-row';
import { DayButton } from '@/components/shopping/day-button';
import { asListRow } from '@/components/shopping/words';
import { AisleHeader } from '@/components/ui/aisle';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { Empty, Pending } from '@/components/ui/states';
import { useCatalog } from '@/data/products';
import { useSaveShopping, useShopping, useUndoShopping } from '@/data/shopping';
import { useAisles } from '@/hooks/use-aisles';
import { useToday } from '@/hooks/use-today';
import { hideMessage, showError, showMessage } from '@/lib/message';

/** The second step: what is missing for the meals. Nothing is saved before "Dodaj na Listę". */
export default function ReadyShoppingScreen() {
  const { t } = useTranslation('shopping');
  const router = useRouter();
  const today = useToday();
  const catalog = useCatalog();
  const aisles = useAisles();
  const shopping = useShopping();
  const save = useSaveShopping();
  const undo = useUndoShopping();
  // Saving counts everything again and starts a new shopping, which must not flash on the way out.
  const [saved, setSaved] = useState<typeof shopping | null>(null);
  const { until, buy, canSave, isUnfinished, query } = saved ?? shopping;

  const addToList = async () => {
    setSaved(shopping);
    hideMessage();
    try {
      const { id, count } = await save.mutateAsync();
      showMessage({
        text: count ? t('added', { count }) : t('nothing_added'),
        undo: () => undo.mutateAsync(id),
        path: '/groceries',
      });
      router.dismissTo('/groceries');
    } catch (error) {
      setSaved(null);
      showError(error as Error, t);
    }
  };

  const isReady = buy && aisles.length > 0;
  const items = new Map(buy?.map((item) => [String(item.product.id), item]));
  return (
    <Screen
      leave="back"
      title={t('buy')}
      titleStyle="plain"
      right={until && <DayButton until={until} />}
      dock={
        isReady && (
          <Button title={buy.length || isUnfinished ? t('add') : t('finish')} isLoading={!!saved || !canSave} onPress={() => void addToList()} />
        )
      }
    >
      {!isReady && <Pending query={buy ? catalog : query} />}
      {isReady && !buy.length && <Empty icon={PartyPopper} text={t('nothing_to_buy')} />}
      {isReady &&
        arrange(buy.map(asListRow), aisles, today).map((entry) =>
          entry.type === 'aisle' ? (
            <AisleHeader key={entry.aisle.id} aisle={entry.aisle.id} name={entry.aisle.name} />
          ) : (
            <BuyRow key={entry.row.id} item={items.get(entry.row.id)!} />
          )
        )}
    </Screen>
  );
}
