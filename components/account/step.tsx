import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { useFields } from '@/components/account/fields';
import { Button } from '@/components/native/button';
import { INSET } from '@/components/native/section';
import { Text } from '@/components/native/text';
import { FLOATING_MARGIN } from '@/constants/design';

type Props = Pick<ReturnType<typeof useFields>, 'rows' | 'submit' | 'isSending'> & {
  /** What the button does. */
  label: string;
  /** Another way to do the same. */
  other?: { label: string; onPress: () => void };
};

/** Fields with a button that says what comes next. A sheet that only saves has the check in its corner instead. */
export const Step = ({ rows, submit, isSending, label, other }: Props) => (
  <>
    {rows}
    <View style={{ gap: 8, paddingTop: 20, paddingHorizontal: FLOATING_MARGIN }}>
      <Button variant="main" title={label} isLoading={isSending} onPress={submit} />
      {other && <Button title={other.label} onPress={other.onPress} />}
    </View>
  </>
);

/** What has to be known before writing anything. */
export const StepNote = ({ children }: { children: ReactNode }) => (
  <Text style={{ paddingTop: 20, paddingHorizontal: INSET * 2, textAlign: 'center' }}>{children}</Text>
);
