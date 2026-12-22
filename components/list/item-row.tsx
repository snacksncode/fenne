import { ChevronRight, Pencil, Trash2, type LucideIcon } from 'lucide-react-native';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { daysToWait, mealsAhead } from '@/components/list/arrange';
import { NearestMeals } from '@/components/list/nearest-meals';
import { packOf, quantityText } from '@/components/list/quantity';
import { useAmounts } from '@/components/products/amounts';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Text } from '@/components/ui/text';
import { Touchable } from '@/components/ui/touchable';
import type { Colors } from '@/constants/colors';
import { radius } from '@/constants/layout';
import type { ListItemDTO } from '@/data/list';
import { createStyles } from '@/hooks/use-styles';
import { useToday } from '@/hooks/use-today';

type Props = {
  row: ListItemDTO;
  /** Written by the other person while the list was open. */
  isNew: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onRemove: () => void;
};

/** One thing to buy. Touching it anywhere ticks it; details and removing are also in the sheet behind the arrow. */
export function ItemRow({ row, isNew, onToggle, onOpen, onRemove }: Props) {
  const { t } = useTranslation(['common', 'list']);
  const styles = useStyles();
  const { format } = useAmounts();
  const swipe = useRef<SwipeableMethods>(null);
  const name = row.label ?? row.product.name;

  const action = (icon: LucideIcon, label: string, color: keyof Colors, run: () => void) => (
    <Touchable
      onPress={() => {
        swipe.current?.close();
        run();
      }}
      style={[styles.action, color === 'onText' && styles.remove]}
    >
      <Icon of={icon} size={20} color={color} />
      <Text variant="small" color={color} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
    </Touchable>
  );

  return (
    <ReanimatedSwipeable
      ref={swipe}
      friction={1.5}
      rightThreshold={35}
      overshootFriction={8}
      renderRightActions={() => (
        // The sheet has the same, and hidden buttons would be read before every row.
        <View style={styles.actions} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {action(Pencil, t('list:change'), 'text', onOpen)}
          {action(Trash2, t('list:remove'), 'onText', onRemove)}
        </View>
      )}
      childrenContainerStyle={styles.row}
    >
      <ListRow
        name={name}
        detail={<Reason row={row} isNew={isNew} />}
        amount={quantityText(row, format)}
        check={{ isChecked: !!row.checked_at }}
        isCrossedOut={!!row.checked_at}
        action={{ icon: ChevronRight, label: t('list:details', { name }), onPress: onOpen }}
        onPress={onToggle}
      />
    </ReanimatedSwipeable>
  );
}

/** What it is for, how much of it is needed or who has just written it. */
function Reason({ row, isNew }: Pick<Props, 'row' | 'isNew'>) {
  const { t } = useTranslation('list');
  const { formatWhole } = useAmounts();
  const today = useToday();
  const meals = mealsAhead(row, today);
  return (
    <View style={{ marginTop: 2 }}>
      {meals.length > 0 && <NearestMeals meals={meals} isLater={daysToWait(row, today) > 0} />}
      {!!row.needed_amount && !packOf(row) && row.amount === null && (
        <Text variant="detail" color="textMuted">
          {t('needed', { amount: formatWhole(row.needed_amount, row.unit) })}
        </Text>
      )}
      {isNew && !meals.length && (
        <Text variant="label" color="accent">
          {t('just_added', { name: row.added_by?.name })}
        </Text>
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  row: { backgroundColor: colors.background },
  actions: { flexDirection: 'row', gap: 6, paddingVertical: 4, paddingHorizontal: 8 },
  action: { minWidth: 72, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: radius.row, backgroundColor: colors.fill },
  remove: { backgroundColor: colors.danger },
}));
