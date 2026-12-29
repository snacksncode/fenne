import { type ComponentProps, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, type TextInputInstance, View } from 'react-native';
import { Field } from '@/components/account/field';
import { explain, type Refusal } from '@/components/account/refusal';
import { ErrorLine } from '@/components/native/error-line';
import { BigButton } from '@/components/ui/options';
import { SheetHeader } from '@/components/ui/sheet-title';
import { MARGIN } from '@/constants/design';
import { useReconnect } from '@/hooks/use-reconnect';
import { haptics } from '@/lib/haptics';
import { closeSheets } from '@/lib/sheets';

type FieldProps = Pick<ComponentProps<typeof Field>, 'autoComplete' | 'autoCapitalize' | 'secureTextEntry'> & {
  label: string;
  initial?: string;
  /** The server's rule, checked before asking it. Says what is wrong. */
  check?: (value: string) => string | undefined;
};

type Props = {
  title: string;
  /** "Zapisz" when it is left out. */
  action?: string;
  /** By the names that the server uses. */
  fields: Record<string, FieldProps>;
  /** Also closes the sheet. */
  save: (values: Record<string, string>) => Promise<unknown>;
};

/** A short form that saves. A refusal goes under the field it is about, and the cursor to the first such field. */
export function SheetForm({ title, save, action, fields }: Props) {
  const { t } = useTranslation(['account', 'errors']);
  const names = Object.keys(fields);
  const inputs = useRef<Record<string, TextInputInstance | null>>({});
  const [values, setValues] = useState(() => Object.fromEntries(names.map((name) => [name, fields[name]!.initial ?? ''])));
  const [wrong, setWrong] = useState<Record<string, string | undefined>>({});
  /** Not about one of the fields. */
  const [refusal, setRefusal] = useState<Pick<Refusal, 'text' | 'isUnreached'>>();
  const [isSending, setIsSending] = useState(false);
  // A double touch comes before the button is drawn as busy.
  const isLocked = useRef(false);
  const isFilled = names.every((name) => !!values[name]!.trim());
  useReconnect(() => {
    if (refusal?.isUnreached) setRefusal(undefined);
  });

  const wrongIn = (name: string) => {
    const { check, secureTextEntry } = fields[name]!;
    const value = values[name]!;
    // Spaces around a password are a part of it.
    return check?.(secureTextEntry ? value : value.trim());
  };
  const refuse = (about: Record<string, string | undefined>) => {
    haptics.refuse();
    setWrong(about);
    const first = names.find((name) => about[name]);
    if (first) inputs.current[first]?.focus();
  };
  const submit = async () => {
    if (isLocked.current || !isFilled) return;
    const about = Object.fromEntries(names.map((name) => [name, wrongIn(name)]));
    if (Object.values(about).some(Boolean)) return refuse(about);
    isLocked.current = true;
    setIsSending(true);
    setWrong({});
    setRefusal(undefined);
    try {
      await save(values);
    } catch (error) {
      const { text, isUnreached, fields: refused } = explain(error as Error, t);
      const others = Object.keys(refused).filter((name) => !(name in fields)).map((name) => refused[name]);
      const isWhole = !Object.keys(refused).length;
      if (isWhole || others.length) setRefusal({ text: isWhole ? text : others.join(' '), isUnreached });
      refuse(refused);
    }
    isLocked.current = false;
    setIsSending(false);
  };

  return (
    <>
      <SheetHeader title={title} onClose={() => void closeSheets()} />
      <View style={s.form}>
        {names.map((name, index) => {
          const { initial, check, label, ...field } = fields[name]!;
          return (
            <View key={name} style={{ gap: 6 }}>
              <Field
                {...field}
                ref={(input) => {
                  inputs.current[name] = input;
                }}
                accessibilityLabel={label}
                autoFocus={index === 0}
                onChangeText={(value) => {
                  setValues({ ...values, [name]: value });
                  setWrong({ ...wrong, [name]: undefined });
                  setRefusal(undefined);
                }}
                // Not while writing. An empty field is only not filled in yet.
                onBlur={() => {
                  if (values[name]!.trim()) setWrong({ ...wrong, [name]: wrongIn(name) });
                }}
                onSubmitEditing={() => {
                  const next = names[index + 1];
                  if (next) inputs.current[next]?.focus();
                  else void submit();
                }}
                // The title says it when there is only one.
                placeholder={names.length > 1 ? label : undefined}
                value={values[name]}
              />
              {!!wrong[name] && <ErrorLine style={s.error}>{wrong[name]}</ErrorLine>}
            </View>
          );
        })}
        {!!refusal && <ErrorLine style={s.error}>{refusal.text}</ErrorLine>}
        <BigButton text={action ?? t('save')} isOff={!isFilled} isBusy={isSending} onPress={() => void submit()} />
      </View>
    </>
  );
}

const s = StyleSheet.create({
  form: { paddingTop: 10, paddingHorizontal: MARGIN, gap: 12 },
  error: { paddingHorizontal: 18 },
});
