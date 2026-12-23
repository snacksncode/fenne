import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { useFields } from '@/components/account/fields';
import { Button } from '@/components/native/button';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { FLOATING_MARGIN, MARGIN } from '@/constants/design';
import { haptics } from '@/lib/haptics';

type Props = Pick<ReturnType<typeof useFields>, 'rows' | 'submit' | 'isSending' | 'isFilled'> & {
  /** What the button does. */
  label: string;
  /** Another way to do the same. */
  other?: { label: string; onPress: () => void };
};

/** Fields with a button that says what comes next. A sheet that only saves has the check in its corner instead. */
export const Step = ({ rows, submit, isSending, isFilled, label, other }: Props) => (
  <>
    {rows}
    {/* The keyboard covers a little of the space that a sheet leaves above it. */}
    <View style={{ gap: 4, paddingTop: 20, paddingBottom: other ? 0 : 6, paddingHorizontal: FLOATING_MARGIN }}>
      <Button variant="main" title={label} isLoading={isSending} isDisabled={!isFilled} onPress={submit} />
      {other && (
        <Touch
          onPress={() => {
            haptics.tap();
            other.onPress();
          }}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Text variant="headline" style={{ textAlign: 'center' }}>
            {other.label}
          </Text>
        </Touch>
      )}
    </View>
  </>
);

/** What has to be known before writing anything. */
export const StepNote = ({ children }: { children: ReactNode }) => (
  <Text style={{ paddingTop: 12, paddingHorizontal: MARGIN }}>{children}</Text>
);
