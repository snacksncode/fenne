import { useAtom } from 'jotai';
import { useRef } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/native/text';
import { BigButton } from '@/components/ui/options';
import { BottomSheet } from '@/components/ui/sheet';
import { SheetTitle } from '@/components/ui/sheet-title';
import { MARGIN } from '@/constants/design';
import { type Answer, askedAtom } from '@/lib/ask';

/** The question of `ask`. Going back or a touch next to it changes nothing, like "Anuluj". */
export function AskSheet() {
  const [asked, setAsked] = useAtom(askedAtom);
  const answer = useRef<() => void>(undefined);
  const close = () => setAsked(null);
  const main = asked?.answers.find(({ kind }) => kind === 'main');
  const others = asked?.answers.filter((one) => one !== main) ?? [];
  const choose = (chosen: Answer) => {
    answer.current = chosen.onPress;
    close();
  };
  return (
    <BottomSheet
      isOpen={!!asked}
      onClose={() => {
        close();
        // Only now, because it can open another sheet or leave the screen.
        const act = answer.current;
        answer.current = undefined;
        act?.();
      }}
    >
      {asked && (
        <View style={{ marginHorizontal: MARGIN }}>
          <SheetTitle style={{ marginHorizontal: 0, marginBottom: asked.text ? 6 : 0 }}>{asked.title}</SheetTitle>
          {asked.text && <Text color="onSurfaceMuted">{asked.text}</Text>}
          <View style={{ marginTop: 24, gap: 12 }}>
            {main && <BigButton text={main.text} onPress={() => choose(main)} />}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {others.map((one) => (
                <BigButton
                  key={one.text}
                  text={one.text}
                  isQuiet={one.kind === 'cancel' || !!main}
                  isDanger={one.kind === 'destructive'}
                  onPress={() => choose(one)}
                  style={{ flex: 1 }}
                />
              ))}
            </View>
          </View>
        </View>
      )}
    </BottomSheet>
  );
}
