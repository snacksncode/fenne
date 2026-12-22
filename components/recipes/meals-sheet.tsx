import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { capitalize } from 'remeda';
import { Row } from '@/components/native/row';
import { Section } from '@/components/native/section';
import { Sheet } from '@/components/native/sheet';
import { SystemIcon } from '@/components/native/system-icon';
import { CATEGORIES } from '@/data/meals';
import type { SheetProps } from '@/lib/sheet-context';

/** What the recipe is for. More than one is fine. */
export function MealsSheet({ data: { value, onChange } }: SheetProps<'recipe-meals'>) {
  const { t } = useTranslation(['recipes', 'meals']);
  const [chosen, setChosen] = useState(value);
  const toggle = (category: (typeof CATEGORIES)[number]) => {
    const next = CATEGORIES.filter((other) => (other === category) !== chosen.includes(other));
    setChosen(next);
    onChange(next);
  };
  return (
    <Sheet title={t('meals')}>
      <Section>
        {CATEGORIES.map((category) => {
          const isChecked = chosen.includes(category);
          return (
            <Row
              key={category}
              name={capitalize(t(`meals:categories.${category}`))}
              isChecked={isChecked}
              trailing={isChecked && <SystemIcon of="check" size={17} color="tint" weight="semibold" />}
              onPress={() => toggle(category)}
            />
          );
        })}
      </Section>
    </Sheet>
  );
}
