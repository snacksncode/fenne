import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Sortable from 'react-native-sortables';
import { DragHandle, handleSpace } from '@/components/native/drag-handle';
import { Row, Swipe } from '@/components/native/row';
import { Placed } from '@/components/native/section';
import { SystemIcon } from '@/components/native/system-icon';
import { useAmounts } from '@/components/products/amounts';
import { createStyles } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';
import type { DraftIngredient } from '@/lib/recipe-draft';

export type EditedIngredient = DraftIngredient & { key: string };

type Props = {
  ingredients: EditedIngredient[];
  onEdit: (ingredient: EditedIngredient) => void;
  onRemove: (ingredient: EditedIngredient) => void;
  onReorder: (ingredients: EditedIngredient[]) => void;
};

/** The beginning of a group that ends with adding another one. */
export function IngredientsEditor({ ingredients, onEdit, onRemove, onReorder }: Props) {
  const { t } = useTranslation('recipes');
  const styles = useStyles();
  const { format } = useAmounts();
  const move = (index: number, by: 1 | -1) => {
    const moved = [...ingredients];
    const [ingredient] = moved.splice(index, 1);
    moved.splice(index + by, 0, ingredient);
    onReorder(moved);
  };
  return (
    <Sortable.Grid
      columns={1}
      data={ingredients}
      keyExtractor={({ key }) => key}
      customHandle
      dragActivationDelay={120}
      overDrag="vertical"
      activeItemScale={1.02}
      inactiveItemOpacity={1}
      onDragStart={haptics.select}
      onDragEnd={({ data }) => onReorder(data)}
      renderItem={({ item, index }) => {
        const name = (item.label ?? item.name).trim();
        return (
          <Placed isFirst={index === 0} isLast={false}>
            <Swipe actions={[{ label: t('remove'), symbol: 'trash', isDestructive: true, onPress: () => onRemove(item) }]}>
              <Row
                name={name}
                value={format(item.quantity, item.unit)}
                trailing={
                  <>
                    {item.uncertain && <SystemIcon of={{ ios: 'questionmark.circle.fill', android: 'help' }} size={22} color="primary" />}
                    {handleSpace}
                  </>
                }
                onPress={() => onEdit(item)}
              />
              {item.uncertain && (
                <View accessible accessibilityLabel={t('uncertain', { name })} pointerEvents="none" style={styles.uncertain} />
              )}
              <DragHandle
                label={t('reorder', { name })}
                moves={{ up: t('move_up'), down: t('move_down') }}
                onMoveUp={index > 0 ? () => move(index, -1) : undefined}
                onMoveDown={index < ingredients.length - 1 ? () => move(index, 1) : undefined}
              />
            </Swipe>
          </Placed>
        );
      }}
    />
  );
}

const useStyles = createStyles((colors) => ({
  uncertain: { position: 'absolute', top: 2, bottom: 2, left: 10, right: 10, borderRadius: 12, backgroundColor: colors.uncertain },
}));
