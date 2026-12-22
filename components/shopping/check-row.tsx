import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { CELL_RADIUS, INSET, PlaceContext } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { useAmounts } from '@/components/products/amounts';
import { useShoppingChanges, type CheckItem } from '@/data/shopping';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import { useSheets } from '@/lib/sheet-context';

type Answer = 'have' | 'gone';

/** What counts for the shopping: the given answer or, without one, what is certain anyway. */
function countedAnswer({ answer, amount, reminder }: CheckItem, isSure: boolean): Answer | null {
  if (answer?.answer === 'have' || answer?.answer === 'gone') return answer.answer;
  if (amount === 0 || reminder) return 'gone';
  return isSure || answer ? 'have' : null;
}

type Props = {
  item: CheckItem;
  /** At home unless somebody says otherwise: a spice or a full pack. */
  isSure?: boolean;
};

/** Something to look at in the kitchen, always of the same height. Touching a given answer takes it back. */
export function CheckRow({ item, isSure = false }: Props) {
  const { t } = useTranslation(['shopping', 'home']);
  const styles = useStyles();
  const isLargeText = useLargeText();
  const { isFirst, isLast } = useContext(PlaceContext);
  const { present } = useSheets();
  const { describe } = useAmounts();
  const { answer, clearAnswer } = useShoppingChanges();
  const { product, amount, frozen } = item;
  const name = product.name.trim();
  const words = amount ? describe(amount, product) : '';
  const counted = countedAnswer(item, isSure);

  const option = (value: Answer, label: string) => {
    const isChosen = counted === value;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}: ${label}`}
        accessibilityState={{ selected: isChosen }}
        hitSlop={{ top: 6, bottom: 6 }}
        onPress={() => {
          haptics.check();
          // "Mamy" would bring back the amount from before the correction.
          if (isChosen && item.answer?.answer === 'set') return;
          if (item.answer?.answer === value) clearAnswer(item);
          else answer(item, value);
        }}
        style={({ pressed }) => [styles.option, isLargeText && styles.wideOption, isChosen && styles.chosen, pressed && styles.pressed]}
      >
        <Text variant="subheadline" color={isChosen ? 'onText' : 'label'} style={styles.optionText}>
          {label}
        </Text>
      </Pressable>
    );
  };
  return (
    <View style={[styles.row, isFirst && styles.first, isLast && styles.last, isLargeText && styles.tall]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[name, frozen && t('frozen'), words].filter(Boolean).join(', ')}
        onPress={() => {
          haptics.tap();
          void present('shopping-check', { data: { id: product.id, frozen, name } });
        }}
        style={({ pressed }) => [styles.words, pressed && styles.pressed]}
      >
        <Text numberOfLines={isLargeText ? undefined : words || frozen ? 1 : 2}>{name}</Text>
        {(!!words || frozen) && (
          <View style={styles.amount}>
            {frozen && <SystemIcon of="freeze" size={14} color="labelMuted" />}
            <Text variant="subheadline" color="labelMuted" numberOfLines={isLargeText ? undefined : 1} style={styles.shrunk}>
              {words || t('frozen')}
            </Text>
          </View>
        )}
      </Pressable>
      <View style={[styles.options, isLargeText && styles.wideOptions]}>
        {option('have', t('home:have'))}
        {option('gone', t('home:not_have'))}
      </View>
      {!isLast && <View style={styles.line} />}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: INSET,
    paddingLeft: INSET,
    paddingRight: 12,
    borderCurve: 'continuous',
    backgroundColor: colors.cell,
  },
  tall: { flexDirection: 'column', alignItems: 'stretch', gap: 8, paddingRight: INSET, paddingVertical: 12 },
  first: { borderTopLeftRadius: CELL_RADIUS, borderTopRightRadius: CELL_RADIUS },
  last: { borderBottomLeftRadius: CELL_RADIUS, borderBottomRightRadius: CELL_RADIUS },
  words: { flexGrow: 1, flexShrink: 1, minHeight: 60, justifyContent: 'center' },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  shrunk: { flexShrink: 1 },
  options: { flexDirection: 'row', padding: 2, borderRadius: 19, borderCurve: 'continuous', backgroundColor: colors.control },
  wideOptions: { borderRadius: 26 },
  option: { minWidth: 66, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, borderRadius: 17, borderCurve: 'continuous' },
  wideOption: { flex: 1, minHeight: 48, borderRadius: 24 },
  chosen: { backgroundColor: colors.label },
  optionText: { fontWeight: '600', textAlign: 'center' },
  pressed: { opacity: 0.6 },
  line: { position: 'absolute', left: INSET, right: INSET, bottom: 0, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.separator },
}));
