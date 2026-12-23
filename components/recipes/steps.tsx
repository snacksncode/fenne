import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/native/text';
import { Heading } from '@/components/recipes/heading';
import { axis, GROUP_SPACE, MARGIN } from '@/constants/design';
import type { RecipeStep } from '@/lib/recipe-steps';

/** How to make it. The numbers are the same as while cooking, and a single step needs none. */
export function Steps({ title, steps }: { title: string; steps: RecipeStep[] }) {
  return steps.map(({ section, text }, index) => {
    const isFirst = index === 0;
    const isNewPart = isFirst || section !== steps[index - 1].section;
    return (
      <Fragment key={index}>
        {isNewPart && <Heading>{section ?? title}</Heading>}
        <View style={[styles.step, !isNewPart && styles.next]}>
          {steps.length > 1 && (
            <Text variant="date" color="labelMuted" style={styles.number}>
              {index + 1}
            </Text>
          )}
          <Text selectable style={styles.text}>
            {text}
          </Text>
        </View>
      </Fragment>
    );
  });
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', paddingTop: 10, paddingHorizontal: MARGIN },
  next: { paddingTop: GROUP_SPACE - 6 },
  number: { minWidth: axis.list - MARGIN, lineHeight: 26 },
  text: { flex: 1, lineHeight: 26 },
});
