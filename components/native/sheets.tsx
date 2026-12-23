import { Section } from '@/components/native/section';
import { Row } from '@/components/native/row';
import { Sheet } from '@/components/native/sheet';
import { SystemIcon } from '@/components/native/system-icon';
import { useSheets, type SheetProps } from '@/lib/sheet-context';

declare module '@/lib/sheet-context' {
  interface Sheets {
    /** One of a few values. The result is the chosen one. */
    choice: { data: { title: string; options: { value: string; label: string }[]; value?: string }; result: string };
  }
}

function ChoiceSheet({ data: { title, options, value: current } }: SheetProps<'choice'>) {
  const { dismiss } = useSheets();
  return (
    <Sheet title={title}>
      <Section>
        {options.map(({ value, label }) => (
          <Row
            key={value}
            name={label}
            trailing={value === current && <SystemIcon of="check" size={20} color="label" weight="semibold" />}
            onPress={() => void dismiss('choice', value)}
          />
        ))}
      </Section>
    </Sheet>
  );
}

export const nativeSheets = { choice: ChoiceSheet };
