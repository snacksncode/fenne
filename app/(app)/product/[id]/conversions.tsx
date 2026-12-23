import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { SkeletonRows } from '@/components/native/skeleton';
import { Pending } from '@/components/native/states';
import { useAmounts } from '@/components/products/amounts';
import { ProductPage } from '@/components/products/product-page';
import { useCatalog, useConversions, type ProductDTO } from '@/data/products';
import { useDelayed } from '@/hooks/use-delayed';
import { useSheets } from '@/lib/sheet-context';

/** How much a spoon or a piece of the product is. */
export default function ConversionsScreen() {
  const { t } = useTranslation('products');
  return (
    <ProductPage title={t('conversions')} above={2} skeleton={<SkeletonRows count={3} hasValue />}>
      {(product) => <Conversions product={product} />}
    </ProductPage>
  );
}

function Conversions({ product }: { product: ProductDTO }) {
  const { t } = useTranslation('products');
  const { present } = useSheets();
  const { format } = useAmounts();
  const conversions = useConversions(product);
  const catalog = useCatalog();
  // A product that the catalogue does not know has only the household's own ones.
  const isMissing = !catalog.data && product.catalog_id !== null;
  const isHeld = useDelayed(isMissing);
  return (
    <>
      <Section>
        {conversions.map((conversion) => {
          const { ile, miara, na, baza } = conversion;
          return (
            <Row
              key={`${miara} ${baza}`}
              name={format(ile, miara)}
              value={format(na, baza)}
              isLink
              onPress={() => void present('product-conversion', { data: { product, conversion } })}
            />
          );
        })}
        {!conversions.length && !isMissing && <Row name={t('no_conversions')} isMuted />}
      </Section>
      {(isMissing || isHeld) && (
        <Pending isSmall query={catalog} what={t('conversions_not_loaded')} skeleton={<SkeletonRows count={3} hasValue />} />
      )}
      <Section>
        <Row name={t('conversion_new')} tone="tint" onPress={() => void present('product-conversion', { data: { product } })} />
      </Section>
    </>
  );
}
