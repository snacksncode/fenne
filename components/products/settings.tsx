import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useAmounts } from '@/components/products/amounts';
import { Section } from '@/components/products/section';
import { useAttempt, useSaveProduct } from '@/components/products/use-changes';
import { Button } from '@/components/ui/button';
import { SettingRow, SwitchRow } from '@/components/ui/setting-row';
import { useConversions, useDeleteProduct, useRestoreProduct, type ProductDTO } from '@/data/products';
import { useAisles } from '@/hooks/use-aisles';
import { createStyles } from '@/hooks/use-styles';
import { showMessage } from '@/lib/message';
import { useSheets } from '@/lib/sheet-context';

/** What is true about the product everywhere, unlike the amount to buy on the list. */
export function ProductSettings({ product }: { product: ProductDTO }) {
  const { t } = useTranslation('products');
  const styles = useStyles();
  const { present } = useSheets();
  const { format, shelfTime } = useAmounts();
  const attempt = useAttempt();
  const { save, shown } = useSaveProduct(product);
  const conversions = useConversions(product);
  const aisle = useAisles().find(({ id }) => id === product.aisle)?.name ?? '';
  const remove = useDeleteProduct();
  const restore = useRestoreProduct();

  const row = (label: string, value: string, onPress: () => void, explanation?: string) => (
    <SettingRow label={label} explanation={explanation}>
      <Button variant="secondary" title={value} accessibilityLabel={`${label}: ${value}`} onPress={onPress} />
    </SettingRow>
  );
  const otherNames = product.names.filter((name) => name !== product.name);

  return (
    <>
      <Section title={t('settings')} note={t('settings_scope')}>
        {row(t('name'), product.name, () => void present('product-name', { data: { product } }))}
        {row(t('aisle'), aisle, () => void present('product-aisle', { data: { product } }))}
        {row(
          t('pack'),
          product.pack_size ? format(product.pack_size, product.unit) : t('unknown'),
          () => void present('product-pack', { data: { product } }),
          t('pack_why')
        )}
        {product.unit !== 'szt.' && !product.pack_size && (
          <SwitchRow
            label={t('ask_pack')}
            value={shown.ask_pack}
            onChange={(ask_pack) => attempt(() => save({ ask_pack }))}
          />
        )}
        {row(
          t('shelf'),
          shelfTime(product.shelf_days),
          () => void present('product-shelf', { data: { product } }),
          t('shelf_why')
        )}
        <SwitchRow
          label={t('remind')}
          explanation={shown.remind ? t('remind_on', { time: shelfTime(product.shelf_days) }) : t('remind_off')}
          value={shown.remind}
          onChange={(remind) => attempt(() => save({ remind }))}
        />
        <SwitchRow
          label={t('always_have')}
          explanation={t('always_have_why')}
          value={shown.always_have}
          onChange={(always_have) => attempt(() => save({ always_have }))}
        />
        {row(
          t('names'),
          otherNames.join(', ') || t('names_none'),
          () => void present('product-names', { data: { product } })
        )}
      </Section>

      <Section title={t('conversions')}>
        <View style={styles.buttons}>
          {conversions.map((conversion) => {
            const { ile, miara, na, baza, isEstimated } = conversion;
            const sides = { left: format(ile, miara), right: format(na, baza) };
            return (
              <Button
                key={`${miara} ${baza}`}
                variant="secondary"
                title={isEstimated ? t('equation_about', sides) : t('equation', sides)}
                onPress={() => void present('product-conversion', { data: { product, conversion } })}
              />
            );
          })}
          <Button
            variant="link"
            title={t('conversion_new')}
            onPress={() => void present('product-conversion', { data: { product } })}
          />
        </View>
      </Section>

      <View style={styles.delete}>
        <Button
          variant="link"
          title={t('delete')}
          isLoading={remove.isPending}
          onPress={() =>
            attempt(async () => {
              await remove.mutateAsync(product.id);
              showMessage({ text: t('deleted', { name: product.name }), undo: () => restore.mutateAsync(product.id) });
            })
          }
        />
      </View>
    </>
  );
}

const useStyles = createStyles(() => ({
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  delete: { alignItems: 'center', paddingTop: 32 },
}));
