import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Blank } from '@/components/products/blank';
import { axis, MARGIN } from '@/constants/design';
import { useLargeText } from '@/hooks/use-large-text';
import { createStyles } from '@/hooks/use-styles';

/** Steps that are still being fetched, in the places of `Step`: a number and lines of large text, nothing between them. */
export function CookSkeleton() {
  const { t } = useTranslation('common');
  const styles = useStyles();
  const line = useLargeText() ? 48 : 32;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={styles.steps}>
      {STEPS.map((lines, step) => (
        <View key={step} style={styles.step}>
          <View style={[styles.number, { height: line }]}>
            <Blank width={14} height={18} />
          </View>
          <View style={styles.words}>
            {lines.map((width, index) => (
              <View key={index} style={[styles.line, { height: line }]}>
                <Blank width={width} height={16} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const STEPS = [
  ['94%', '58%'],
  ['88%', '96%', '40%'],
  ['72%'],
  ['90%', '64%'],
] as const;

const useStyles = createStyles(() => ({
  // As the steps under their fade.
  steps: { paddingTop: 16 },
  step: { flexDirection: 'row', paddingVertical: 14, paddingHorizontal: MARGIN },
  number: { width: axis.list - MARGIN, justifyContent: 'center' },
  words: { flex: 1 },
  line: { justifyContent: 'center' },
}));
