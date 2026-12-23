import { useForm, useStore } from '@tanstack/react-form';
import { useRef, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import type { TextInputInstance } from 'react-native';
import { isEmptyish, partition } from 'remeda';
import { Field as FieldRow } from '@/components/native/field';
import { INSET, Section } from '@/components/native/section';
import { Text } from '@/components/native/text';
import { useReconnect } from '@/hooks/use-reconnect';
import { errorMessage, errorMessages, offlineMessage } from '@/i18n/error-messages';
import { ApiError } from '@/lib/errors';

type Field = Pick<
  ComponentProps<typeof FieldRow>,
  'autoFocus' | 'keyboardType' | 'autoComplete' | 'autoCapitalize' | 'autoCorrect' | 'secureTextEntry' | 'maxLength'
> & {
  label: string;
  initial?: string;
  /** The server's rule, checked before asking it. */
  isValid?: (value: string) => boolean;
};

type Props = {
  /** By the names that the server uses. */
  fields: Record<string, Field>;
  send: (values: Record<string, string>) => Promise<unknown>;
};

/** A short form for a sheet. A refusal goes under the field it is about, and the cursor to the first such field. */
export function useFields({ send, ...props }: Props) {
  const { t } = useTranslation();
  const fields = Object.entries(props.fields);
  const inputs = useRef<Record<string, TextInputInstance | null>>({});

  const describe = (error: Error) => {
    if (!(error instanceof ApiError) || error.status >= 500 || isEmptyish(error.errors)) return errorMessage(error, t);
    const [here, others] = partition(Object.entries(errorMessages(error, t)), ([name]) => name in props.fields);
    return { form: others.map(([, text]) => text).join(' '), fields: Object.fromEntries(here) };
  };

  const form = useForm({
    defaultValues: Object.fromEntries(fields.map(([name, { initial = '' }]) => [name, initial])),
    canSubmitWhenInvalid: true,
    validators: {
      onSubmit: ({ value }) => {
        const wrong = fields.flatMap(([name, { isValid }]) => {
          const text = value[name]?.trim();
          if (!text) return [[name, ['required']]];
          return isValid && !isValid(text) ? [[name, ['invalid']]] : [];
        });
        return wrong.length ? describe(new ApiError(422, Object.fromEntries(wrong))) : undefined;
      },
      onSubmitAsync: ({ value }) =>
        send(value).then(
          () => undefined,
          (error: Error) => describe(error)
        ),
    },
    onSubmitInvalid: ({ formApi }) => {
      const wrong = fields.find(([name]) => formApi.getFieldMeta(name)?.errors.length);
      if (wrong) inputs.current[wrong[0]]?.focus();
    },
  });
  const isSending = useStore(form.store, ({ isSubmitting }) => isSubmitting);
  const isFilled = useStore(form.store, ({ values }) => fields.every(([name]) => !!values[name]?.trim()));
  const error = useStore(form.store, ({ errorMap }) => errorMap.onSubmit);

  useReconnect(() => {
    if (form.state.errorMap.onSubmit === offlineMessage(t)) form.setErrorMap({ onSubmit: undefined });
  });

  const submit = () => {
    if (!form.state.isSubmitting) void form.handleSubmit();
  };
  // Each on its own card, so that it is clear which one an error is about.
  const rows = (
    <>
      {fields.map(([name, { initial, isValid, label, ...field }], index) => (
        <form.Field key={name} name={name}>
          {({ state, handleChange }) => (
            <Section>
              <FieldRow
                // Digits have no such key, so the system would add a bar for it.
                returnKeyType={field.keyboardType === 'number-pad' ? undefined : index + 1 < fields.length ? 'next' : 'go'}
                submitBehavior="submit"
                {...field}
                ref={(input) => {
                  inputs.current[name] = input;
                }}
                accessibilityLabel={label}
                placeholder={label}
                value={state.value ?? ''}
                error={state.meta.errors[0]}
                onChangeText={(text) => {
                  handleChange(text);
                  // A code with a known length does not need the button.
                  if (text.length === field.maxLength) submit();
                }}
                onSubmitEditing={() => {
                  const next = fields[index + 1];
                  if (next) inputs.current[next[0]]?.focus();
                  else submit();
                }}
              />
            </Section>
          )}
        </form.Field>
      ))}
      {!!error && typeof error === 'string' && (
        <Text
          variant="footnote"
          color="destructive"
          accessibilityLiveRegion="assertive"
          style={{ paddingTop: 8, paddingHorizontal: INSET * 2 }}
        >
          {error}
        </Text>
      )}
    </>
  );
  const valueOf = (name: string) => form.state.values[name] ?? '';
  return { rows, submit, isSending, isFilled, valueOf };
}
