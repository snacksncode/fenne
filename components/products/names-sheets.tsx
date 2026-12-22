import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useAttempt, useSaveAndClose } from '@/components/products/use-changes';
import { Button } from '@/components/ui/button';
import { ListRow } from '@/components/ui/list-row';
import { SettingRow } from '@/components/ui/setting-row';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useMergeProducts, useOwnProducts, useProduct, useSplitProduct } from '@/data/products';
import { createStyles } from '@/hooks/use-styles';
import { showMessage } from '@/lib/message';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

/** Other names of the product. Each can become a separate product again. */
export function NamesSheet({ data }: SheetProps<'product-names'>) {
  const { t } = useTranslation('products');
  const styles = useStyles();
  const { present } = useSheets();
  const attempt = useAttempt();
  const split = useSplitProduct();
  const merge = useMergeProducts();
  const product = useProduct(data.product.id).data ?? data.product;
  const { id } = product;

  const separate = (name: string) =>
    attempt(async () => {
      const [, separated] = await split.mutateAsync({ id, name });
      showMessage({ text: t('split_done', { name }), undo: () => merge.mutateAsync({ id, otherId: separated.id }) });
    });
  return (
    <Sheet title={t('names')}>
      <View style={styles.form}>
        <Text color="textMuted">{t('names_why')}</Text>
        <View>
          {product.names
            .filter((name) => name !== product.name)
            .map((name) => (
              <SettingRow key={name} label={name}>
                <Button
                  variant="secondary"
                  title={t('split')}
                  accessibilityLabel={`${t('split')}: ${name}`}
                  onPress={() => separate(name)}
                />
              </SettingRow>
            ))}
        </View>
        <Button variant="secondary" title={t('merge')} onPress={() => void present('product-merge', { data: { product } })} />
      </View>
    </Sheet>
  );
}

export function MergeSheet({ data: { product } }: SheetProps<'product-merge'>) {
  const { t } = useTranslation('products');
  const styles = useStyles();
  const [query, setQuery] = useState('');
  const others = useOwnProducts(query).filter(({ id }) => id !== product.id);
  const merge = useMergeProducts();
  const split = useSplitProduct();
  const { run, error } = useSaveAndClose();
  const { id } = product;

  const combine = async (other: { id: number; name: string }) => {
    await merge.mutateAsync({ id, otherId: other.id });
    showMessage({
      text: t('merge_done', { name: other.name }),
      undo: () => split.mutateAsync({ id, name: other.name }),
    });
  };
  return (
    <Sheet title={t('merge')} isTall>
      <View style={styles.form}>
        <Text color="textMuted">{t('merge_why', { name: product.name })}</Text>
        {error && <Text color="danger">{error}</Text>}
        <TextField accessibilityLabel={t('search')} placeholder={t('search')} value={query} onChangeText={setQuery} autoFocus />
      </View>
      {others.slice(0, 20).map((other) => (
        <ListRow key={other.id} isInSheet name={other.name} onPress={() => void run(() => combine(other))} />
      ))}
      {!others.length && <Text color="textMuted">{t('no_match')}</Text>}
    </Sheet>
  );
}

const useStyles = createStyles(() => ({
  form: { gap: 14, paddingBottom: 8 },
}));
