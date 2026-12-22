import { Snowflake } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useStockWords, type StockPart } from '@/components/home/use-stock-words';
import { useAmounts } from '@/components/products/amounts';
import { useAttempt } from '@/components/products/use-changes';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { SettingRow } from '@/components/ui/setting-row';
import { Text } from '@/components/ui/text';
import { GUTTER } from '@/constants/layout';
import { useConfirmStock, useMoveStock, useSetStock, useUndoMovement, type HomeItemDTO } from '@/data/home';
import type { ProductDTO } from '@/data/products';
import { toDay } from '@/date-tools';
import { createStyles } from '@/hooks/use-styles';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** The top of the product's screen: what is at home and the quick corrections. */
export function Stock({ product, item }: { product: ProductDTO; item: HomeItemDTO | undefined }) {
  const styles = useStyles();
  return (
    <View style={styles.stock}>
      {item ? (
        <>
          {item.fresh !== 0 && <Part product={product} item={item} part="fresh" />}
          {item.frozen !== 0 && <Part product={product} item={item} part="frozen" />}
          <Needs item={item} />
        </>
      ) : (
        <Nothing product={product} />
      )}
    </View>
  );
}

function Part({ product, item, part }: { product: ProductDTO; item: HomeItemDTO; part: StockPart }) {
  const { t } = useTranslation('home');
  const styles = useStyles();
  const { present } = useSheets();
  const { estimate } = useAmounts();
  const { amount, age, relative } = useStockWords();
  const setStock = useSetStock();
  const freeze = useFreeze();

  const value = item[part];
  const isFresh = part === 'fresh';
  const facts = [
    value !== null && product.unit !== 'szt.' && product.pack_size && estimate(value, product),
    isFresh && age(item),
    isFresh && item.expires_on && t('disappears', { when: relative(item.expires_on) }),
  ];
  const remove = () =>
    showMessage({
      text: t('changed'),
      undo: setStock(product.id, { amount: 0, unit: product.unit, frozen: !isFresh }),
    });
  const move = () => {
    if (isFresh && value !== null) void present('stock-amount', { data: { product, item, purpose: 'freeze' } });
    else void freeze(product.id, isFresh);
  };

  return (
    <View style={styles.part}>
      {!isFresh && (
        <View style={styles.frozen}>
          <Icon of={Snowflake} size={20} color="textMuted" />
          <Text variant="label" color="textMuted">
            {t('frozen')}
          </Text>
        </View>
      )}
      <Text variant="display">{value === null ? t('is_home') : amount(item, part)}</Text>
      <Text color="textMuted">{facts.filter(Boolean).join(', ')}</Text>
      <View style={styles.buttons}>
        <Button variant="secondary" title={t('not_have')} onPress={remove} style={styles.button} />
        <Button
          variant="secondary"
          title={value === null ? t('enter') : t('fix')}
          onPress={() => void present('stock-amount', { data: { product, item, purpose: part } })}
          style={styles.button}
        />
        <Button
          variant="secondary"
          title={isFresh ? t('freeze') : t('unfreeze')}
          onPress={move}
          style={styles.button}
        />
      </View>
    </View>
  );
}

/** Moves everything, or an amount, into the freezer or out of it. */
export function useFreeze() {
  const { t } = useTranslation('home');
  const attempt = useAttempt();
  const move = useMoveStock();
  const undo = useUndoMovement();
  return (product_id: number, frozen: boolean) =>
    attempt(async () => {
      const { id } = await move.mutateAsync({ product_id, frozen });
      showMessage({
        text: t(frozen ? 'frozen_done' : 'unfrozen_done'),
        undo: () => undo.mutateAsync({ id, undone: true }),
      });
    });
}

/** Says it with three numbers that add up, so that "free" needs no explanation. */
function Needs({ item: { needed, free, fresh, frozen, product } }: { item: HomeItemDTO }) {
  const { t } = useTranslation('home');
  const styles = useStyles();
  const { formatWhole, estimate } = useAmounts();
  // Without a known amount there is nothing to compare, and the meals below say what they need.
  if (!needed || free === null) return null;

  const missing = needed - (fresh ?? 0) - (frozen ?? 0);
  const line = (label: string, amount: string) => (
    <SettingRow label={label}>
      <Text variant="strong">{amount}</Text>
    </SettingRow>
  );
  return (
    <View style={styles.needs}>
      {line(t('needed'), formatWhole(needed, product.unit))}
      {missing > 0 ? line(t('missing'), estimate(missing, product)) : line(t('left'), estimate(free, product))}
    </View>
  );
}

function Nothing({ product }: { product: ProductDTO }) {
  const { t } = useTranslation(['home', 'products']);
  const styles = useStyles();
  const { present } = useSheets();
  const { relative } = useStockWords();
  const confirm = useConfirmStock();
  const { last_bought_at } = product;
  return (
    <View style={styles.part}>
      <Text variant="display">{product.always_have ? t('products:always_have') : t('not_home')}</Text>
      <Text color="textMuted">
        {last_bought_at ? t('last_bought', { when: relative(toDay(last_bought_at)) }) : t('never_bought')}
      </Text>
      <View style={styles.buttons}>
        <Button
          variant="secondary"
          title={t('have')}
          onPress={() => showMessage({ text: t('changed'), undo: confirm(product.id) })}
          style={styles.button}
        />
        <Button
          variant="secondary"
          title={t('enter')}
          onPress={() => void present('stock-amount', { data: { product, purpose: 'fresh' } })}
          style={styles.button}
        />
      </View>
    </View>
  );
}

const useStyles = createStyles(() => ({
  stock: { gap: 28, paddingHorizontal: GUTTER },
  part: { gap: 4 },
  frozen: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 10 },
  button: { flexGrow: 1 },
  needs: { marginTop: -8 },
}));
