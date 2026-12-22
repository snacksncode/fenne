import type { ReactNode } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Text } from '@/components/ui/text';
import { createStyles, useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

type Props = {
  label: string;
  /** One sentence about what it changes. */
  explanation?: string;
  /** The current value or a control. It goes below the label when there is no room for both. */
  children: ReactNode;
};

export function SettingRow({ label, explanation, children }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <Text variant="strong" style={styles.label}>
          {label}
        </Text>
        {children}
      </View>
      {explanation && (
        <Text variant="detail" color="textMuted">
          {explanation}
        </Text>
      )}
    </View>
  );
}

type SwitchRowProps = Omit<Props, 'children'> & { value: boolean; onChange: (value: boolean) => void };

export function SwitchRow({ value, onChange, ...props }: SwitchRowProps) {
  const colors = useColors();
  return (
    <SettingRow {...props}>
      <Switch
        accessibilityLabel={props.label}
        value={value}
        onValueChange={(next) => {
          haptics.select();
          onChange(next);
        }}
        trackColor={{ true: colors.switchOn, false: colors.outline }}
        thumbColor="#ffffff"
      />
    </SettingRow>
  );
}

const useStyles = createStyles((colors) => ({
  row: { paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: colors.line },
  line: {
    minHeight: 48,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
    rowGap: 6,
  },
  label: { flexShrink: 1 },
}));
