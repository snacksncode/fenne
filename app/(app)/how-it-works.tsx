import { BookMarked, House, ListChecks, ShoppingBasket, Utensils } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Mark } from '@/components/native/mark';
import { Page } from '@/components/native/page';
import { Fox } from '@/components/native/states';
import { Text } from '@/components/native/text';
import { axis, DATE_MARK, GROUP_SPACE, MARGIN } from '@/constants/design';
import { createStyles, useColors } from '@/hooks/use-styles';

/** The way of the food through the app. The icons are the ones of the tabs, and at the end somebody eats it. */
export default function HowItWorksScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const colors = useColors();
  const steps = [
    { name: t('tabs.recipes'), text: t('how.recipes'), Icon: BookMarked },
    { name: t('tabs.menu'), text: t('how.menu'), Icon: Utensils },
    { name: t('how.shopping_name'), text: t('how.shopping'), Icon: ListChecks },
    { name: t('tabs.list'), text: t('how.list'), Icon: ShoppingBasket },
    { name: t('tabs.home'), text: t('how.home'), Icon: House },
  ];
  return (
    <Page hasLargeTitle title={t('how_it_works')}>
      <View style={styles.steps}>
        {steps.map(({ name, text, Icon }) => (
          <View key={name} accessible accessibilityLabel={`${name}. ${text}`} style={styles.step}>
            <View style={styles.marks}>
              <Mark size={DATE_MARK} background={colors.control}>
                <Icon size={24} color={colors.label} strokeWidth={2.2} />
              </Mark>
              <View style={styles.way} />
            </View>
            <View style={styles.texts}>
              <Text variant="headline">{name}</Text>
              <Text variant="subheadline" color="labelMuted">
                {text}
              </Text>
            </View>
          </View>
        ))}
        <Fox width={DATE_MARK} />
      </View>
    </Page>
  );
}

const useStyles = createStyles((colors) => ({
  steps: { paddingTop: GROUP_SPACE, paddingHorizontal: MARGIN },
  step: { flexDirection: 'row' },
  marks: { width: axis.date - MARGIN },
  way: {
    flex: 1,
    width: 2,
    marginLeft: DATE_MARK / 2 - 1,
    marginVertical: 6,
    borderRadius: 1,
    backgroundColor: colors.separator,
  },
  texts: { flex: 1, gap: 2, paddingBottom: 44 },
}));
