import { atom, getDefaultStore } from 'jotai';
import { Keyboard } from 'react-native';

export type Answer = {
  text: string;
  /** `main` is the best thing to do, `destructive` takes something away and `cancel` changes nothing. */
  kind: 'main' | 'destructive' | 'cancel';
  onPress?: () => void;
};
type Asked = { title: string; text?: string; answers: Answer[] };
/** `AskSheet` shows it. */
export const askedAtom = atom<Asked | null>(null);

/** A question that has to be answered. Our own, so that it is the same on every phone. */
export function ask(title: string, text: string | undefined, answers: Answer[]) {
  Keyboard.dismiss();
  getDefaultStore().set(askedAtom, { title, text, answers });
}
