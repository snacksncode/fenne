import { type ComponentRef, type ReactNode, useState } from 'react';
import { Keyboard, View } from 'react-native';
import type { Option } from '@/components/ui/options';
import { type Panel, type Place, PopMenu } from '@/components/ui/pop-menu';
import { haptics } from '@/lib/haptics';

type Props = { options?: Option[]; /** In place of the options: the picker of the system. */ panel?: Panel; /** A few can be chosen. */ staysOpen?: boolean; /** The row or the button, which calls `open` when it is touched and turns its arrow while the menu is there. */ children: (open: () => void, isOpen: boolean) => ReactNode };

/** A row or a button that opens a glass menu with a few values to choose from, right under itself. Its value looks like `Chosen`. Many values, or ones to be written, go in a sheet. The screen needs a `PortalHost`, which every `Page` has. */
export function Dropdown({ options = [], panel, staysOpen, children }: Props) {
  /** Not a ref, which cannot be given to `children` while rendering. */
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
