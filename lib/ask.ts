import { atom, getDefaultStore } from 'jotai';
import { Keyboard } from 'react-native';

export type Answer = {
  text: string;
  kind: 'main' | 'destructive' | 'cancel';
  onPress?: () => void;
};
type Asked = { title: string; text?: string; answers: Answer[] };
export const askedAtom = atom<Asked | null>(null);

export function ask(title: string, text: string | undefined, answers: Answer[]) {
  Keyboard.dismiss();
  getDefaultStore().set(askedAtom, { title, text, answers });
}
