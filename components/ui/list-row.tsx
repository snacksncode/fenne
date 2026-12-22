import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CheckCircle, type CheckCircleProps } from '@/components/ui/check-circle';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { GUTTER, radius } from '@/constants/layout';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  name: string;
  /** One short reason. Anything other than a text comes with its own look, e.g. with a `Badge`. */
  detail?: ReactNode;
  amount?: string;
  amountDetail?: string;
  /** Makes the row a checkbox. */
  check?: CheckCircleProps;
  /** Before the name, instead of the circle. */
  leading?: ReactNode;
  /** After the amount; only a picture. */
  trailing?: ReactNode;
  /** A separate button at the end, e.g. for opening the product. */
  action?: { icon: LucideIcon; label: string; onPress: () => void };
  /** Bought: the name is crossed out and the reason disappears. */
  isCrossedOut?: boolean;
  /** Left out for now. */
  isMuted?: boolean;
  /** For lists in sheets: lower, with a line above and without side margins. */
  isInSheet?: boolean;
  onPress: () => void;
};

export function ListRow(props: Props) {
  const { name, detail, amount, amountDetail, check, leading, trailing, action, isInSheet, onPress } = props;
  const styles = useStyles();
  const isLargeText = useLargeText();

  const title = (
    <Text
      variant={isInSheet ? 'strong' : 'name'}
      color={props.isCrossedOut || props.isMuted ? 'textMuted' : 'text'}
      style={props.isCrossedOut && styles.crossedOut}
    >
      {name}
    </Text>
  );
  const amounts = (amount || amountDetail) && (
    <View style={isLargeText ? styles.amountBelow : styles.amount}>
      {amount && (
        <Text variant="strong" style={!isLargeText && styles.amountText}>
          {amount}
        </Text>
      )}
      {amountDetail && (
        <Text variant="small" color="textMuted" style={!isLargeText && styles.amountText}>
          {amountDetail}
        </Text>
      )}
    </View>
  );

  return (
    <View style={[styles.row, isInSheet && styles.rowInSheet]}>
      <Pressable
        accessibilityRole={check ? 'checkbox' : 'button'}
        accessibilityState={check && { checked: check.isChecked }}
        accessibilityLabel={props.isCrossedOut ? name : undefined}
        onPress={() => {
          haptics[check ? 'check' : 'tap']();
          onPress();
        }}
        style={({ pressed }) => [
          styles.main,
          isInSheet && styles.mainInSheet,
          !action && !isInSheet && styles.mainAlone,
          pressed && styles.pressed,
        ]}
      >
        {check ? <CheckCircle {...check} /> : leading}
        <View style={styles.texts}>
          {/* Stays in place under the crossed out name, so that the row keeps its height. */}
          <View style={props.isCrossedOut && styles.hidden}>
            {title}
            {typeof detail === 'string' ? (
              <Text variant="detail" color="textMuted" style={styles.detail}>
                {detail}
              </Text>
            ) : (
              detail
            )}
            {isLargeText && amounts}
          </View>
          {props.isCrossedOut && <View style={styles.crossedOutName}>{title}</View>}
        </View>
        {!isLargeText && amounts}
        {trailing}
      </Pressable>
      {action && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={() => {
            haptics.tap();
            action.onPress();
          }}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Icon of={action.icon} size={20} color="outline" />
        </Pressable>
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row' },
  rowInSheet: { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: colors.line },
  main: {
    flex: 1,
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 9,
    paddingLeft: GUTTER,
    borderTopRightRadius: radius.row,
    borderBottomRightRadius: radius.row,
  },
  mainAlone: { paddingRight: GUTTER, borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  mainInSheet: { minHeight: 56, paddingVertical: 6, paddingLeft: 0 },
  pressed: { backgroundColor: colors.fill },
  texts: { flex: 1 },
  detail: { marginTop: 2 },
  hidden: { opacity: 0 },
  crossedOut: { textDecorationLine: 'line-through' },
  crossedOutName: { position: 'absolute', inset: 0, justifyContent: 'center' },
  amount: { alignItems: 'flex-end', maxWidth: '45%' },
  amountText: { textAlign: 'right' },
  amountBelow: { marginTop: 3, flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, alignItems: 'baseline' },
  action: { width: 52, alignItems: 'center', justifyContent: 'center', borderRadius: radius.row },
}));
