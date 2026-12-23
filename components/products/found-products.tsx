import { useTranslation } from 'react-i18next';
import { AisleTile } from '@/components/native/aisle-tile';
import { Mark } from '@/components/native/mark';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import type { ProductOption } from '@/data/products';
import { useColors } from '@/hooks/use-styles';

/** More would only push away what was typed. */
const MOST = 8;

type Found = { option: ProductOption; isPicked: boolean; value?: string; foundBy?: string };
type Props = {
  query: string;
  /** Picked since the screen opened, the newest first. */
  added: Found[];
  /** Already found and sorted. Without a query, the ones bought recently. */
  found: Found[];
  /** What was typed, when it is a new product. */
  typed: ProductOption | null;
  onPick: (option: ProductOption) => void;
};

/** In the place of the tile of an aisle, because nobody knows yet where the new product belongs. */
export function AddTile() {
  return (
    <Mark background={useColors().control}>
      <SystemIcon isFixed of="add" size={18} color="labelMuted" />
    </Mark>
  );
}

/** The content of a `SearchPage` that adds products, from the best. A new product is the last one. */
export function FoundProducts({ query, added, found, typed, onPick }: Props) {
  const { t } = useTranslation(['common', 'products']);
  const row = ({ option, isPicked, value, foundBy }: Found) => (
    <Row
      key={option.id ?? option.name}
      name={option.name.trim()}
      query={query}
      value={value}
      detail={foundBy}
      leading={<AisleTile aisle={option.aisle} />}
      isChecked={isPicked}
      trailing={<SystemIcon of={isPicked ? 'checked' : 'add'} size={22} color={isPicked ? 'primary' : 'labelMuted'} />}
      onPress={() => onPick(option)}
    />
  );
  return (
    <>
      <Section>{added.map(row)}</Section>
      <Section title={query.trim() ? undefined : t('products:recently_bought')}>
        {found.slice(0, MOST).map(row)}
      </Section>
      <Section>
        {typed && (
          <Row name={t('add_named', { name: typed.name })} leading={<AddTile />} onPress={() => onPick(typed)} />
        )}
      </Section>
    </>
  );
}
