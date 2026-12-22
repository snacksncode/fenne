import { Switch } from 'react-native';
import { Row } from '@/components/native/row';
import { useColors } from '@/hooks/use-styles';

type Props = { name: string; value: boolean; onChange: (value: boolean) => void };

/** A setting that is on or off. */
export function SwitchRow({ name, value, onChange }: Props) {
  const colors = useColors();
  return (
    <Row
      name={name}
      role="switch"
      isChecked={value}
      trailing={
        <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.good }} accessible={false} />
      }
      onPress={() => onChange(!value)}
    />
  );
}
