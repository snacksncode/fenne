import { BookPlus, CalendarPlus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GroupTitle } from '@/components/ui/group-title';
import { OptionRows } from '@/components/ui/options';
import { CARD_SPACE, TITLED_SPACE } from '@/constants/design';

type Props = {
  title: string;
  isUnder: boolean;
  onWithRecipe: () => void;
  onWithout: () => void;
};

export function NewDish({ title, isUnder, onWithRecipe, onWithout }: Props) {
  const { t } = useTranslation('meals');
  return (
    <View style={{ marginTop: isUnder ? TITLED_SPACE - CARD_SPACE : 0 }}>
      <GroupTitle isLarge>{title}</GroupTitle>
      <OptionRows
        options={[
          { name: t('with_recipe'), Icon: BookPlus, onPress: onWithRecipe },
          { name: t('without_recipe'), Icon: CalendarPlus, onPress: onWithout },
        ]}
      />
    </View>
  );
}
