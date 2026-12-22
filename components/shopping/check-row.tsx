import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAmounts } from '@/components/products/amounts';
import { useBought } from '@/components/shopping/words';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import { GUTTER } from '@/constants/layout';
import { useShoppingChanges, type CheckItem } from '@/data/shopping';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { useSheets } from '@/lib/sheet-context';

/** Something to look at in the kitchen, with "Mamy" and "Nie ma". Touching the chosen answer takes it back. */
export function CheckRow({ item, isSpice = false }: { item: CheckItem; isSpice?: boolean }) {
  const { t } = useTranslation(['shopping', 'home']);
  const styles = useStyles();
  const { present } = useSheets();
  const { describe, formatWhole } = useAmounts();
  const bought = useBought();
  const { answer, clearAnswer } = useShoppingChanges();
  const { product, amount, frozen, needed, missing, reminder } = item;

  const isDated = isSpice || !amount;
  const words = !isDated && describe(amount, product);
  // A fraction of a piece already says "ok.".
  const isMaybe = product.unit === 'szt.' && Number.isInteger(amount) && item.answer?.answer !== 'set';
  const notes = [
    frozen && t('frozen'),
    missing === 'on_list' && t('rest_on_list'),
    missing === 'to_buy' && t('needed', { amount: formatWhole(needed, product.unit) }),
  ].filter(Boolean);
  // What happens without an answer, where it is not simply what the row says.
  const assumed = amount === 0 || reminder ? 'gone' : isSpice ? 'have' : null;

  const option = (value: 'have' | 'gone', label: string) => {
    const isGiven = item.answer?.answer === value;
    const isAssumed = !item.answer && assumed === value;
    return (
      <Touchable
        haptic="check"
        accessibilityLabel={`${product.name}: ${label}`}
        accessibilityState={{ selected: isGiven || isAssumed }}
        onPress={() => (isGiven ? clearAnswer(item) : answer(item, value))}
        style={[styles.option, isSpice && styles.lowOption, isGiven && styles.given, isAssumed && styles.assumed]}
      >
        {(isGiven || isAssumed) && <Icon of={Check} size={20} strokeWidth={3.4} color={isGiven ? 'onText' : 'text'} />}
        <Text variant="name" color={isGiven ? 'onText' : 'text'} style={styles.optionText}>
          {label}
        </Text>
      </Touchable>
    );
  };

  return (
    <View style={[styles.row, isSpice && styles.lowRow]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          haptics.tap();
          void present('shopping-check', { data: { id: product.id, frozen, name: product.name } });
        }}
        style={({ pressed }) => [styles.words, pressed && styles.pressed]}
      >
        <Text variant={isSpice ? 'name' : 'heading'} style={!isSpice && styles.name}>
          {product.name}
        </Text>
        {isDated ? (
          <Text variant="detail" color="textMuted">
            {bought(item)}
          </Text>
        ) : (
          <Text variant="strong">{isMaybe ? t('maybe', { amount: words }) : words}</Text>
        )}
        {notes.length > 0 && (
          <Text variant="detail" color="textMuted" style={styles.note}>
            {notes.join(', ')}
          </Text>
        )}
      </Pressable>
      <View style={[styles.options, isSpice && styles.lowOptions]}>
        {option('have', t('home:have'))}
        {option('gone', t('home:not_have'))}
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  row: { marginHorizontal: GUTTER, paddingTop: 12, paddingBottom: 16, borderBottomWidth: StyleSheet.hairlineWidth * 2, borderBottomColor: colors.line },
  lowRow: { paddingTop: 10, paddingBottom: 14 },
  words: {
    minHeight: 48,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    alignContent: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  pressed: { opacity: 0.6 },
  name: { fontSize: 22, lineHeight: 26, letterSpacing: -0.4 },
  note: { width: '100%' },
  options: { flexDirection: 'row', gap: 8, marginTop: 10 },
  lowOptions: { marginTop: 4 },
  option: {
    flex: 1,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
    borderRadius: 27,
    borderCurve: 'continuous',
    borderWidth: 2.4,
    borderColor: colors.fill,
    backgroundColor: colors.fill,
  },
  lowOption: { minHeight: 48 },
  given: { borderColor: colors.text, backgroundColor: colors.text },
  assumed: { borderColor: colors.text, backgroundColor: colors.background },
  optionText: { flexShrink: 1, fontSize: 18 },
}));
