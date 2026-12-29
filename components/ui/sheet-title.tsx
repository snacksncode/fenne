import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, type TextStyle, View } from 'react-native';
import { Text } from '@/components/native/text';
import { CloseButton } from '@/components/ui/bars';
import { MARGIN } from '@/constants/design';

export const SheetTitle = ({ children, style }: { children: string; style?: StyleProp<TextStyle> }) => <Text accessibilityRole="header" variant="title2" style={[s.title, style]}>{children}</Text>;

type Props = {
  title: string;
  children?: ReactNode;
  icon?: ReactNode;
  button?: ReactNode;
  onClose: () => void;
};

export function SheetHeader({ title, children, icon, button, onClose }: Props) {
  return (
    <View style={[s.header, !!icon && s.withIcon]}>
      {icon}
      <View style={s.words}>
        <Text accessibilityRole="header" variant="title2">{title}</Text>
        {children}
      </View>
      <View style={[s.buttons, !!icon && s.atTop]}>
        {button}
        <CloseButton onPress={onClose} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  title: { marginTop: 26, marginBottom: 12, marginHorizontal: MARGIN },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: MARGIN, paddingTop: 26, paddingBottom: 6 },
  withIcon: { paddingTop: 24, paddingBottom: 8 },
  words: { flex: 1 },
  buttons: { flexDirection: 'row', gap: 12 },
  atTop: { alignSelf: 'flex-start' },
});
