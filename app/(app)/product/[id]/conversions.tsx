import { useTranslation } from 'react-i18next';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { useAmounts } from '@/components/products/amounts';
import { ProductPage } from '@/components/products/product-page';
import { useConversions, type ProductDTO } from '@/data/products';
import { useSheets } from '@/lib/sheet-context';

/** How much a spoon or a piece of the product is. */
export default function ConversionsScreen() {
  const { t } = useTranslation('products');
  return <ProductPage title={t('conversions')}>{(product) => <Conversions product={product} />}</ProductPage>;
}

function Conversions({ product }: { product: ProductDTO }) {
  const { t } = useTranslation('products');
  const { present } = useSheets();
  const { format } = useAmounts();
  const conversions = useConversions(product);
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
      </Section>
      <Section>
        <Row name={t('conversion_new')} tone="tint" onPress={() => void present('product-conversion', { data: { product } })} />
      </Section>
    </>
  );
}
