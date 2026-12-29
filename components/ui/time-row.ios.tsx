import { Host, HStack, Picker, Text } from '@expo/ui/swift-ui';
import { accessibilityLabel, clipped, font, foregroundStyle, frame, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { useTranslation } from 'react-i18next';
import { Dropdown } from '@/components/ui/dropdown';
import { Row } from '@/components/ui/rows';
import type { TimeRowProps } from '@/components/ui/time-row';
import { type } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { partsOf, timeOf } from '@/lib/clock';

/** Of the wheels of the system. */
const HEIGHT = 216;
/** Nobody needs a reminder at 19:03. */
const STEP = 5;
/** Half of the menu. */
const WHEEL = 130;

/**
 * A time of the day, chosen on the wheels of the system, in the same glass as every menu. Not its picker for dates: that one
 * writes AM and PM on a phone set so, while both of our languages write 24 hours, and it cannot have our font.
 */
export function TimeRow({ time, onChange, ...row }: TimeRowProps) {
  const { t } = useTranslation();
  if (!time || row.isBusy || row.detail) return <Row {...row} value={time} />;
  const { hour, minute: exact } = partsOf(time);
  const minute = exact - (exact % STEP);
  const wheels = (
    <Host style={{ height: HEIGHT }}>
      <HStack spacing={0}>
        <Wheel name={t('hour')} count={24} chosen={hour} onChoose={(next) => onChange(timeOf(next, minute))} />
        <Wheel name={t('minute')} count={60} step={STEP} chosen={minute} onChoose={(next) => onChange(timeOf(hour, next))} />
      </HStack>
    </Host>
  );
  return (
    <Dropdown panel={{ height: HEIGHT, content: wheels }}>
      {(open, isOpen) => <Row {...row} value={time} leads="open" isOpen={isOpen} onPress={open} />}
    </Dropdown>
  );
}

function Wheel({ name, count, step = 1, chosen, onChoose }: { name: string; count: number; step?: number; chosen: number; onChoose: (value: number) => void }) {
  const c = useColors();
  const { fontFamily, fontSize } = type.title2;
  const look = [font({ family: fontFamily, size: fontSize }), foregroundStyle(c.onSurface)];
  return (
    <Picker
      selection={chosen}
      onSelectionChange={(next: number) => { if (next !== chosen) onChoose(next); }}
      modifiers={[pickerStyle('wheel'), frame({ width: WHEEL, height: HEIGHT }), clipped(), accessibilityLabel(name)]}
    >
      {Array.from({ length: count / step }, (_, at) => at * step).map((value) => <Text key={value} modifiers={[...look, tag(value)]}>{String(value).padStart(2, '0')}</Text>)}
    </Picker>
  );
}
