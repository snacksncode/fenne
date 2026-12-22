import { Ghost, Search } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { aisleIcon } from '@/components/ui/aisle';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { PickMark } from '@/components/ui/pick-mark';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { createStyles } from '@/hooks/use-styles';

/** `key` is up to the screen, because a product from the catalogue has no id in the household yet. */
export type ProductChoice = { key: string; name: string; aisle: string };

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  placeholder: string;
  /** Already found and sorted. Without a query, the ones bought recently. */
  products: ProductChoice[];
  picked?: string[];
  onPick: (product: ProductChoice) => void;
  /** Enter. It takes what was typed, not the first result. */
  onSubmit?: () => void;
  /** Offers what was typed as a new product. Leave it out when that name already exists. */
  onCreate?: (name: string) => void;
};

/** The content of a tall sheet: a field and what was found. */
export function ProductSearch({ query, onQueryChange, placeholder, products, picked = [], ...props }: Props) {
  const { t } = useTranslation(['common', 'products']);
  const styles = useStyles();
  const { onPick, onSubmit, onCreate } = props;
  const name = query.trim();

  return (
    <View>
      <TextField
        icon={Search}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        value={query}
        onChangeText={onQueryChange}
        onSubmitEditing={onSubmit}
        submitBehavior="submit"
        returnKeyType="done"
        autoFocus
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={styles.field}
      />
      {!name && products.length > 0 && (
        <Text variant="label" color="textMuted" style={styles.label}>
          {t('products:recently_bought')}
        </Text>
      )}
      {products.map((product) => (
        <ListRow
          key={product.key}
          isInSheet
          name={product.name}
          leading={<Icon of={aisleIcon(product.aisle)} color="textMuted" />}
          trailing={<PickMark isPicked={picked.includes(product.key)} />}
          onPress={() => onPick(product)}
        />
      ))}
      {!!name && onCreate && (
        <ListRow
          isInSheet
          name={t('quoted', { name })}
          leading={<Icon of={Ghost} color="textMuted" />}
          trailing={<PickMark />}
          onPress={() => onCreate(name)}
        />
      )}
    </View>
  );
}

const useStyles = createStyles(() => ({
  field: { marginTop: 2, marginBottom: 8 },
  label: { paddingTop: 4, paddingBottom: 4 },
}));
