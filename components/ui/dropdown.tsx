import { type ComponentRef, type ReactNode, useState } from 'react';
import { Keyboard, View } from 'react-native';
import type { Option } from '@/components/ui/options';
import { type Panel, type Place, PopMenu } from '@/components/ui/pop-menu';
import { haptics } from '@/lib/haptics';

type Props = { options?: Option[]; panel?: Panel; staysOpen?: boolean; children: (open: () => void, isOpen: boolean) => ReactNode };

export function Dropdown({ options = [], panel, staysOpen, children }: Props) {
  const [row, setRow] = useState<ComponentRef<typeof View> | null>(null);
  const [place, setPlace] = useState<Place>();
  const [isOpen, setIsOpen] = useState(false);
  const open = () => {
    Keyboard.dismiss();
    row?.measureInWindow((x, y, width, height) => {
      setPlace({ x, y, width, height });
      setIsOpen(true);
    });
  };
  const choose = (option: Option) => () => {
    haptics.select();
    option.onPress?.();
  };
  return (
    <View ref={setRow} collapsable={false}>
      {children(open, isOpen)}
      <PopMenu isOpen={isOpen} onClose={() => setIsOpen(false)} row={place} staysOpen={staysOpen} panel={panel} options={options.map((option) => ({ ...option, onPress: choose(option) }))} />
    </View>
  );
}
