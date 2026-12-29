import { Pencil, Plus, X } from 'lucide-react-native';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, ScrollView, StyleSheet, type TextInputInstance, View } from 'react-native';
import { MovingView, Still } from '@/components/native/moving-view';
import { AROUND, PILL, TimeChip } from '@/components/ui/time-chip';
import { GlassTouch } from '@/components/native/glass-touch';
import { Text } from '@/components/native/text';
import { Growing } from '@/components/recipes/form-parts';
import { BubbleAway } from '@/components/ui/bubble-away';
import { Dropdown } from '@/components/ui/dropdown';
import { mealIcons } from '@/components/ui/meal-icons';
import { MARGIN } from '@/constants/design';
import { comes, goes } from '@/constants/motion';
import { CATEGORIES } from '@/data/meals';
import type { MealCategory } from '@/data/recipes';
import { useColors, useMealColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

export function NameField({ name, isFresh, onChange }: { name: string; /** It has just taken the place of the name, so the sign comes to it. */ isFresh?: boolean; onChange: (name: string) => void }) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const field = useRef<TextInputInstance>(null);
  return (
    <View style={s.nameRow}>
      <Growing
        ref={field}
        variant="title"
        accessibilityLabel={t('name')}
        autoFocus={!name}
        onChangeText={(text) => onChange(text.replace(/\s*\n\s*/g, ' '))}
        placeholder={t('name')}
        returnKeyType="default"
        style={s.name}
        submitBehavior="blurAndSubmit"
        value={name}
      />
      {!!name && (
        <MovingView entering={isFresh ? comes : undefined} exiting={goes}>
          <Pressable accessible={false} onPress={() => field.current?.focus()} style={s.pencil}><Pencil size={20} color={c.onSurfaceFaint} strokeWidth={2.2} /></Pressable>
        </MovingView>
      )}
    </View>
  );
}

/** Only what is chosen, the same as in the recipe itself. Touching one takes it away, and the plus has all of them. One always stays, so the last one has no cross and nothing happens when it is touched. */
export function TimesField({ times, onChange }: { times: MealCategory[]; onChange: (times: MealCategory[]) => void }) {
  const { t } = useTranslation('meals');
  const c = useColors();
  const colors = useMealColors();
  const toggle = (time: MealCategory) => {
    const next = CATEGORIES.filter((other) => (other === time) !== times.includes(other));
    if (next.length) onChange(next);
  };
  const isLast = times.length === 1;
  return (
    <Dropdown staysOpen options={CATEGORIES.map((time) => ({ name: t(`categories.${time}`), Icon: mealIcons[time], color: colors[time].onTile, isChosen: times.includes(time), onPress: () => toggle(time) }))}>
      {(openMenu, isMenuOpen) => (
        <View style={s.times}>
          <View style={{ flex: 1 }}>
            <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={s.chosenTimes}>
              <Still>
                {CATEGORIES.filter((time) => times.includes(time)).map((time) => (
                  <BubbleAway key={time}>
                    {(remove) => (
                      <Still>
                        <TimeChip
                          time={time}
                          touch={{
                            accessibilityLabel: `${t(isLast ? 'category' : 'remove')}, ${t(`categories.${time}`)}`,
                            disabled: isLast,
                            onPress: () => {
                              haptics.select();
                              remove(() => toggle(time));
                            },
                          }}
                          // It has no `exiting`, because the pill gets smaller at once and the cross would stay outside.
                          sign={!isLast && <MovingView entering={comes} style={s.sign}><X size={16} color={colors[time].onTile} strokeWidth={2.5} /></MovingView>}
                        />
                      </Still>
                    )}
                  </BubbleAway>
                ))}
              </Still>
              {!times.length && <Text variant="headline">{t('category')}</Text>}
            </ScrollView>
            <View pointerEvents="none" style={[s.end, { experimental_backgroundImage: `linear-gradient(to right, ${c.pageClear}, ${c.page})` }]} />
          </View>
          <GlassTouch accessibilityLabel={t('category')} accessibilityState={{ expanded: isMenuOpen }} hitSlop={{ ...AROUND, left: 6, right: 6 }} onPress={openMenu} style={s.addTime}>
            <Plus size={18} color={c.onSurface} strokeWidth={2.4} />
          </GlassTouch>
        </View>
      )}
    </Dropdown>
  );
}

/** Above and under the pills. */
const ROOM = 8;
const END = 28;
/** iOS draws the words of a field a bit higher than a text, and the name must not move when it is changed. */
const NUDGE = Platform.OS === 'ios' ? 1.67 : 0;
const s = StyleSheet.create({
  nameRow: { flexDirection: 'row', gap: 8, marginHorizontal: MARGIN, marginTop: NUDGE, marginBottom: -NUDGE },
  // Room for the tops of large letters.
  name: { flex: 1, paddingTop: 6, marginTop: -6 },
  // 44 to touch, with the sign where it would be without that.
  pencil: { width: 44, height: 44, marginVertical: -5, marginHorizontal: -10, alignItems: 'center', justifyContent: 'center' },
  times: { flexDirection: 'row', alignItems: 'center', marginTop: 16 - ROOM, marginBottom: -ROOM, marginRight: MARGIN, gap: 4 },
  // Higher than the pills, because it cuts off what grows under the finger.
  chosenTimes: { minHeight: PILL + 2 * ROOM, alignItems: 'center', gap: 8, paddingLeft: MARGIN, paddingRight: END },
  sign: { width: 16, height: 16 },
  // The pills go away softly before the plus.
  end: { position: 'absolute', top: 0, bottom: 0, right: 0, width: END },
  addTime: { width: PILL, height: PILL, borderRadius: PILL / 2, alignItems: 'center', justifyContent: 'center' },
});
