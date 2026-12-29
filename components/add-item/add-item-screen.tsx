import { type ReactNode, useDeferredValue, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { type FlatList, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { MovingView } from '@/components/native/moving-view';
import { AddingCard } from '@/components/add-item/adding-card';
import { OptionRow } from '@/components/add-item/option-row';
import { type EntryProps, useEntry } from '@/components/add-item/use-entry';
import { Pending } from '@/components/native/states';
import { Glass } from '@/components/native/glass';
import { Text } from '@/components/native/text';
import { useAmountWords } from '@/components/products/amounts';
import { GlassField } from '@/components/ui/bars';
import { GroupTitle } from '@/components/ui/group-title';
import { usePageScroll } from '@/components/ui/page';
import { SheetScreen, useSheetSpace } from '@/components/ui/sheet-screen';
import { MARGIN, TITLED_SPACE } from '@/constants/design';
import { bubblesAway, bubblesUp, comesGlass, goes } from '@/constants/motion';
import type { ProductOption } from '@/data/products';
import { useFocusOnOpen } from '@/hooks/use-focus-on-open';
import { useColors } from '@/hooks/use-styles';

type Props = EntryProps & {
  /** Something to answer, above the card. */
  question?: ReactNode;
};

/** One way of adding, for the List and for the home: writing things one after another. */
export function AddItemScreen({ question, ...props }: Props) {
  const { where } = props;
  const { t } = useTranslation(['list', 'home']);
  const c = useColors();
  const { write } = useAmountWords();
  const rows = useRef<FlatList<ProductOption>>(null);
  const { scrolled, onScroll } = usePageScroll();
  const space = useSheetSpace();
  const entry = useEntry(props);
  const { field, card, isDone, token } = entry;
  /** The list. The field and the card never wait for it, however fast somebody writes. */
  const list = useDeferredValue(entry);
  const { products, isReady, isWritten, query, options, addedCount } = list;

  useEffect(() => {
    rows.current?.scrollToOffset({ offset: 0, animated: false });
    scrolled.set(0);
  }, [query, scrolled]);
  useFocusOnOpen(field);

  /** Over the first row of a group. */
  const groupAt = (index: number) => {
    if (isWritten || (index !== 0 && index !== addedCount)) return null;
    const isRecent = index === addedCount;
    return <GroupTitle kind={isRecent ? 'recent' : 'added'} isOverLines style={[s.group, index > 0 && s.next]}>{t(isRecent ? 'adding.recent' : 'adding.done')}</GroupTitle>;
  };
  // Found ones go up from the card, and the last row before another group has no line.
  const hasLine = (index: number) => (isWritten ? index > 0 : index < options.length - 1 && index + 1 !== addedCount);

  return (
    <SheetScreen
      title={t(where === 'list' ? 'add' : 'home:add')}
      space={space}
      scrolled={isWritten ? undefined : scrolled}
      aboveField={
        <>
          {question}
          {card && (
            <MovingView entering={comesGlass} exiting={goes} pointerEvents={isDone ? 'none' : 'auto'}>
              <AddingCard {...card} where={where} added={entry.addedOf(card.option)} isDone={isDone} onAmount={entry.step} onPlace={entry.choosePlace} onAdd={entry.press} />
            </MovingView>
          )}
        </>
      }
      field={
        <GlassField ref={field} placeholder={t(where === 'list' ? 'add_example' : 'home:what_have')} value={entry.text} onChange={entry.edit} onSubmit={entry.addBest} isFocused>
          {token && (
            <MovingView entering={bubblesUp} exiting={bubblesAway}><Glass tint={c.pill} edge={c.pillOutline} style={s.token}>
              <Text variant="section" color="onPill" numberOfLines={1} maxFontSizeMultiplier={1.4}>{write(token)}</Text>
            </Glass></MovingView>
          )}
        </GlassField>
      }
    >
      <Animated.FlatList
        ref={rows as never}
        key={isWritten ? 'found' : 'recent'}
        // The best ones are right above the card, the recent ones are read from the top.
        inverted={isWritten}
        data={options}
        keyExtractor={(option) => `${option.id} ${option.name}`}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        automaticallyAdjustsScrollIndicatorInsets={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={isWritten ? space.underFloating : space.underHeader}
        ListFooterComponent={isWritten ? space.underHeader : space.underFloating}
        contentContainerStyle={{ flexGrow: 1 }}
        ListEmptyComponent={isReady ? undefined : <Pending query={products} what={t('home:products_not_loaded')} skeleton={<View />} />}
        renderItem={({ item, index }) => (
          <>
            {groupAt(index)}
            <OptionRow
              option={item}
              isNew={isWritten && item === list.created}
              query={query}
              foundBy={isWritten ? list.foundBy.get(item) : undefined}
              amount={list.amountOf(item)}
              where={where}
              added={list.addedOf(item)}
              hasLine={hasLine(index)}
              onPick={() => list.pick(item)}
              onPlus={() => list.toggle(item)}
            />
          </>
        )}
      />
    </SheetScreen>
  );
}

const s = StyleSheet.create({
  group: { minHeight: 28, paddingTop: 4, paddingHorizontal: MARGIN },
  next: { marginTop: TITLED_SPACE - 4 },
  token: { minHeight: 28, borderRadius: 14, paddingHorizontal: 10, justifyContent: 'center' },
});
