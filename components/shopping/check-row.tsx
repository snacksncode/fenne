import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Placed, RowFrame, Section } from '@/components/native/section';
import { RowSkeleton } from '@/components/native/skeleton';
import { SystemIcon } from '@/components/native/system-icon';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { useAmounts } from '@/components/products/amounts';
import { MARGIN } from '@/constants/design';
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
      <Touch
        accessibilityLabel={`${name}: ${label}`}
        accessibilityState={{ selected: isChosen }}
        hitSlop={{ top: 8, bottom: 8 }}
        onPress={() => {
          haptics.check();
          // "Mamy" would bring back the amount from before the correction.
          if (isChosen && item.answer?.answer === 'set') return;
          if (item.answer?.answer === value) clearAnswer(item);
          else answer(item, value);
        }}
        containerStyle={isLargeText && styles.wide}
        style={[styles.option, isLargeText && styles.wideOption, isChosen && styles.chosen]}
      >
        <Text variant={isChosen ? 'section' : 'subheadline'} color={isChosen ? 'onText' : 'label'}>
          {label}
        </Text>
      </Touch>
    );
  };
  return (
    <RowFrame>
      <View style={[styles.row, isLargeText && styles.tall]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[name, frozen && t('frozen'), words].filter(Boolean).join(', ')}
          onPress={() => {
            haptics.tap();
            void present('shopping-check', { data: { id: product.id, frozen, name } });
          }}
          style={({ pressed }) => [styles.words, pressed && styles.pressed]}
        >
          <Text variant="headline" numberOfLines={isLargeText ? undefined : words || frozen ? 1 : 2}>
            {name}
          </Text>
          {(!!words || frozen) && (
            <View style={styles.amount}>
              {frozen && <SystemIcon of="freeze" size={14} color="labelMuted" />}
              <Text
                variant="footnote"
                color="labelMuted"
                numberOfLines={isLargeText ? undefined : 1}
                style={styles.shrunk}
              >
                {words || t('frozen')}
              </Text>
            </View>
          )}
        </Pressable>
        <View style={styles.options}>
          {option('have', t('home:have'))}
          {option('gone', t('home:not_have'))}
        </View>
      </View>
    </RowFrame>
  );
}

/** Rows that are still being counted, with the same columns. */
export function CheckSkeleton() {
  const { t } = useTranslation(['home', 'common']);
  const styles = useStyles();
  const isLargeText = useLargeText();
  const option = (label: string) => (
    <View style={isLargeText && styles.wide}>
      <View style={[styles.option, isLargeText && styles.wideOption]}>
        <Text variant="subheadline" color="labelMuted">
          {label}
        </Text>
      </View>
    </View>
  );
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('common:loading')}>
      <Section>
        {Array.from({ length: 6 }, (_, index) => (
          <RowFrame key={index}>
            <View style={[styles.row, isLargeText && styles.tall]}>
              <View style={[styles.words, styles.unknown, isLargeText && styles.unknownTall]}>
                {/* The line under the row is already here. */}
                <Placed isFirst isLast>
                  <RowSkeleton hasDetail index={index} />
                </Placed>
              </View>
              <View style={styles.options}>
                {option(t('have'))}
                {option(t('not_have'))}
              </View>
            </View>
          </RowFrame>
        ))}
      </Section>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: MARGIN, backgroundColor: colors.cell },
  tall: { flexDirection: 'column', alignItems: 'stretch', gap: 8, paddingVertical: 12 },
  words: { flex: 1, minHeight: 60, justifyContent: 'center' },
  // A skeleton has margins of its own.
  unknown: { marginHorizontal: -MARGIN },
  unknownTall: { marginVertical: -8 },
  pressed: { opacity: 0.6 },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  shrunk: { flexShrink: 1 },
  options: { flexDirection: 'row', gap: 6 },
  option: {
    // Also for the thicker letters of a chosen one, so that nothing moves.
    minWidth: 74,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 22,
    borderCurve: 'continuous',
    backgroundColor: colors.controlQuiet,
  },
  wide: { flex: 1 },
  wideOption: { height: undefined, minHeight: 50, paddingVertical: 6, borderRadius: 25 },
  chosen: { backgroundColor: colors.label },
}));
