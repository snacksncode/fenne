import { type ReactNode, useDeferredValue, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { MovingView } from '@/components/native/moving-view';
import { AddingCard } from '@/components/add-item/adding-card';
import { useAlready } from '@/components/add-item/already';
import { OptionRow } from '@/components/add-item/option-row';
import { type EntryProps, useEntry } from '@/components/add-item/use-entry';
import { Pending } from '@/components/native/states';
import { Glass } from '@/components/native/glass';
import { Text } from '@/components/native/text';
import { useAmountWords } from '@/components/products/amounts';
import { GlassField } from '@/components/ui/bars';
import { FoundRows } from '@/components/ui/found-rows';
import { GroupTitle } from '@/components/ui/group-title';
import { usePageScroll } from '@/components/ui/page';
import { SheetScreen, useSheetSpace } from '@/components/ui/sheet-screen';
import { MARGIN, TITLED_SPACE } from '@/constants/design';
import { vanish } from '@/constants/motion';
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
  const { scrolled, onScroll } = usePageScroll();
  const space = useSheetSpace();
  const entry = useEntry(props);
  const { field, card, isDone, token } = entry;
  /** The list. The field and the card never wait for it, however fast somebody writes. */
  const list = useDeferredValue(entry);
  const alreadyOf = useAlready(where);
  const { products, isReady, isWritten, query, options, addedCount } = list;

  useEffect(() => scrolled.set(0), [query, scrolled]);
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
            <MovingView exiting={vanish} pointerEvents={isDone ? 'none' : 'auto'}>
              <AddingCard {...card} where={where} added={entry.addedOf(card.option)} isDone={isDone} onAmount={entry.step} onPlace={entry.choosePlace} onAisle={entry.chooseAisle} onAdd={entry.press} />
            </MovingView>
          )}
        </>
      }
      field={
        <GlassField ref={field} placeholder={t(where === 'list' ? 'add_example' : 'home:what_have')} value={entry.text} onChange={entry.edit} onSubmit={entry.addBest} isFocused>
          {token && (
            <Glass tint={c.pill} edge={c.pillOutline} style={s.token}>
              <Text variant="section" color="onPill" numberOfLines={1} maxFontSizeMultiplier={1.4}>{write(token)}</Text>
            </Glass>
          )}
        </GlassField>
      }
    >
      {isReady ? (
        <FoundRows
          key={isWritten ? 'found' : 'recent'}
          // The best ones are right above the card, the recent ones are read from the top.
          isRising={isWritten}
          items={options}
          keyOf={(option) => (isWritten && option === list.created ? 'new' : `${option.id} ${option.name}`)}
          query={query}
          onScroll={onScroll}
          underHeader={space.underHeader}
          underFloating={space.underFloating}
        >
          {(option, index) => (
            <>
              {groupAt(index)}
              <OptionRow
                option={option}
                isNew={isWritten && option === list.created}
                query={query}
                foundBy={isWritten ? list.foundBy.get(option) : undefined}
                amount={list.amountOf(option)}
                facts={alreadyOf(option, list.addedOf(option))}
                added={list.addedOf(option)}
                hasLine={hasLine(index)}
                onPick={() => list.pick(option)}
                onPlus={() => list.toggle(option)}
              />
            </>
          )}
        </FoundRows>
      ) : (
        <Pending query={products} what={t('home:products_not_loaded')} skeleton={<View />} />
      )}
    </SheetScreen>
  );
}

const s = StyleSheet.create({
  group: { minHeight: 28, paddingTop: 4, paddingHorizontal: MARGIN },
  next: { marginTop: TITLED_SPACE - 4 },
  token: { minHeight: 28, borderRadius: 14, paddingHorizontal: 10, justifyContent: 'center' },
});
