import { type ComponentProps, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, type TextInputInstance, View } from 'react-native';
import Animated, { useAnimatedStyle, ZoomIn } from 'react-native-reanimated';
import { CODE, type CodeKind, isWhole, LONG_CODE, writeCode } from '@/components/account/codes';
import { Field } from '@/components/account/field';
import type { useSteps } from '@/components/account/use-steps';
import { ErrorLine } from '@/components/native/error-line';
import { MovingView, Still } from '@/components/native/moving-view';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { CloseButton } from '@/components/ui/bars';
import { BigButton } from '@/components/ui/options';
import { Swap } from '@/components/ui/swap';
import { MARGIN } from '@/constants/design';
import { comes, slidesIn, vanish } from '@/constants/motion';
import { useColors } from '@/hooks/use-styles';
import { closeSheets } from '@/lib/sheets';

type State = Pick<ReturnType<typeof useSteps>, 'isBack' | 'text' | 'refusal' | 'isSending' | 'shake' | 'write'>;

type StepProps = {
  state: State;
  /** A different one on every step. */
  title: string;
  /** One line of words, or the places for a code, whose last sign sends it. */
  field: Pick<ComponentProps<typeof Field>, 'autoCapitalize' | 'autoComplete' | 'keyboardType' | 'onSubmitEditing' | 'placeholder' | 'secureTextEntry' | 'textContentType'> | CodeProps;
  /** Written on the step before, with a way to change it. */
  address?: { text: string; onChange: () => void };
  button: ComponentProps<typeof BigButton>;
  /** Another way, under the button. */
  other?: { text: string; isBusy?: boolean; onPress?: () => void };
};
type CodeProps = { code: CodeKind; onWhole: (code: string) => void };

/** One question in a sheet. The next one comes at the same place, over the same button, so neither the sheet nor the keyboard moves. */
export function Step({ state, title, field, address, button, other }: StepProps) {
  const { t } = useTranslation('account');
  const { shake, refusal } = state;
  const shaken = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  return (
    <Still>
      <View style={s.step}>
        <View style={s.header}>
          <MovingView key={title} entering={slidesIn(state.isBack ? -1 : 1)} exiting={vanish} style={{ flex: 1 }}>
            <Text accessibilityRole="header" variant="title2" maxFontSizeMultiplier={1.4}>{title}</Text>
          </MovingView>
          <CloseButton onPress={() => void closeSheets()} />
        </View>
        <Animated.View style={shaken}><StepField state={state} title={title} field={field} /></Animated.View>
        {/* Its place is always there, so nothing moves. */}
        <View style={s.under}>
          {refusal ? (
            <ErrorLine>{refusal.text}</ErrorLine>
          ) : (
            address && (
              <>
                <Text variant="subheadline" color="onSurfaceMuted" numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ flexShrink: 1 }}>{address.text}</Text>
                <Touch accessibilityLabel={`${t('other_address')}: ${address.text}`} onPress={address.onChange} style={s.change}>
                  <Text variant="section" color="accent" maxFontSizeMultiplier={1.4}>{t('other_address')}</Text>
                </Touch>
              </>
            )
          )}
        </View>
        <BigButton {...button} />
        {other && (
          <Touch accessibilityState={{ busy: other.isBusy, disabled: !other.onPress }} disabled={!other.onPress || other.isBusy} onPress={other.onPress} style={s.other}>
            <Swap id={other.isBusy ? 'busy' : other.text}>
              {other.isBusy ? <ActivityIndicator /> : <Text variant="section" color={other.onPress ? 'accent' : 'onSurfaceMuted'}>{other.text}</Text>}
            </Swap>
          </Touch>
        )}
      </View>
    </Still>
  );
}

/** Long enough to see the last sign, and to write one more when the code is an older, longer one. */
const LOOK = 400;

/** The same field on every step. With a new one iOS would leave the sheet behind the keyboard. */
function StepField({ state, title, field }: Pick<StepProps, 'state' | 'title' | 'field'>) {
  const c = useColors();
  const { text, refusal, isSending } = state;
  const input = useRef<TextInputInstance>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Back to the field when what was written is refused.
  useEffect(() => {
    if (refusal?.text) input.current?.focus();
  }, [refusal?.text]);
  useEffect(() => () => clearTimeout(timer.current), [title]);
  // The button was quicker.
  useEffect(() => {
    if (isSending) clearTimeout(timer.current);
  }, [isSending]);

  const isCode = 'code' in field;
  const isWrong = !!(refusal?.fields.code ?? refusal?.fields.join_code);
  const write = (next: string) => {
    if (!isCode) return void state.write(next);
    const written = writeCode(field.code, text, next, isWrong);
    if (written === text || !state.write(written)) return;
    clearTimeout(timer.current);
    if (written.length < text.length || !isWhole(field.code, written)) return;
    timer.current = setTimeout(() => field.onWhole(written), LOOK);
  };
  return (
    <View>
      {isCode && <Places code={text} isWrong={isWrong} />}
      <Field
        ref={input}
        accessibilityLabel={title}
        autoFocus
        {...(isCode ? codeProps[field.code] : field)}
        // Invisible letters over the drawn ones, so that pasting and the code from a message work.
        {...(isCode && { autoCapitalize: 'characters', caretHidden: true, selectionColor: 'transparent', style: [s.real, { color: c.unseen }] })}
        onChangeText={write}
        value={text}
      />
    </View>
  );
}

const codeProps = {
  email: { autoComplete: 'one-time-code', keyboardType: 'number-pad', textContentType: 'oneTimeCode' },
  home: { autoComplete: 'off', keyboardType: 'ascii-capable', textContentType: 'none' },
} as const satisfies Record<CodeKind, ComponentProps<typeof Field>>;

function Places({ code, isWrong }: { code: string; isWrong: boolean }) {
  const c = useColors();
  const places = code.length > CODE ? LONG_CODE : CODE;
  return (
    <MovingView entering={comes} pointerEvents="none" style={[StyleSheet.absoluteFill, s.code]}>
      {Array.from({ length: places }, (_, index) => (
        <View
          key={index}
          style={[s.place, index === places / 2 && s.half, (isWrong || index === code.length) && s.marked, { backgroundColor: c.field, borderColor: isWrong ? c.danger : index === code.length ? c.active : c.cardOutline }]}
        >
          {code[index] && (
            <Animated.Text key={code[index]} allowFontScaling={false} entering={ZoomIn.springify().damping(14).stiffness(260)} style={[s.sign, places > CODE && s.small, { color: c.onSurface }]}>
              {code[index]}
            </Animated.Text>
          )}
        </View>
      ))}
    </MovingView>
  );
}

const s = StyleSheet.create({
  step: { paddingHorizontal: MARGIN },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 26, paddingBottom: 16 },
  code: { flexDirection: 'row', gap: 6 },
  place: { flex: 1, borderRadius: 16, borderCurve: 'continuous', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  marked: { borderWidth: 2 },
  half: { marginLeft: 8 },
  sign: { fontFamily: 'Satoshi-Black', fontSize: 30, lineHeight: 38, fontVariant: ['tabular-nums'] },
  small: { fontSize: 24 },
  real: { backgroundColor: 'transparent', borderColor: 'transparent', fontSize: 30, paddingHorizontal: 0, paddingVertical: 0 },
  under: { minHeight: 48, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  change: { minHeight: 44, justifyContent: 'center', paddingLeft: 16 },
  other: { minHeight: 48, alignSelf: 'center', paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
});
