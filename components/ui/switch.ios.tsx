import { Switch as SystemSwitch } from 'react-native';
import type { SwitchProps } from '@/components/ui/switch';
import { useColors } from '@/hooks/use-styles';

export function Switch({ isOn, onChange }: SwitchProps) {
  const c = useColors();
  return <SystemSwitch value={isOn} onValueChange={onChange} trackColor={{ true: c.primary, false: c.switchOff }} ios_backgroundColor={c.control} style={{ alignSelf: 'center' }} />;
}
