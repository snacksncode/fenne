import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';
import { GestureDetector, useNativeGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedRef, useScrollOffset, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AisleRow, type Drag, follow } from '@/components/account/aisle-row';
import { BackButton } from '@/components/ui/bars';
import { PageHeader, usePageTop } from '@/components/ui/page';
import { Card, SwitchRow } from '@/components/ui/rows';
import { GROUP_SPACE, MARGIN } from '@/constants/design';
import { useUpdateFamily } from '@/data/account';
import { useAisles } from '@/hooks/use-aisles';
import { useAttempt } from '@/hooks/use-attempt';
import { useEdgeScroll } from '@/hooks/use-edge-scroll';
import { useColors } from '@/hooks/use-styles';
import { haptics } from '@/lib/haptics';

/** How close to the edge of the list the finger starts to scroll it. */
const EDGE = 90;

/** The aisles in the order of the shop, each dragged by its handle. A change is saved at once. */
export function AisleOrder({ saved }: { saved: string[] }) {
  const { t } = useTranslation('account');
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  const pageTop = usePageTop();
  const list = useAnimatedRef<Animated.ScrollView>();
  const scroll = useNativeGesture({});
  const [content, setContent] = useState(0);

  const attempt = useAttempt();
  const update = useUpdateFamily();
  const chosen = (update.isPending && update.variables.aisle_order) || saved;
  const aisles = useAisles(chosen);
  const ids = aisles.map(({ id }) => id);
  const isAutomatic = !chosen.length;
  /** Nothing chosen is the automatic order. */
  const save = (next: string[]) => void attempt(() => update.mutateAsync({ aisle_order: next }), t('order_not_saved'));

  const order = useSharedValue(ids);
  const active = useSharedValue<string | null>(null);
  const latest = useSharedValue<string | null>(null);
  const y = useSharedValue(0);
  const finger = useSharedValue<number | null>(null);
  const grip = useSharedValue(0);
  const offset = useScrollOffset(list);
  const row = Math.round(60 * Math.min(Math.max(fontScale, 1), 1.6));
  const drag: Drag = { row, last: ids.length - 1, order, active, latest, y, finger, grip, offset };

  // Changed by the switch, by somebody else, or back after a change that was refused. Not under a finger.
  const current = ids.join();
  useEffect(() => {
    if (active.get() === null && order.get().join() !== current) order.set(current.split(','));
  }, [active, current, order]);

  const edge = useEdgeScroll({
    list, offset, finger, slowness: 9, end: Math.max(content - height, 0),
    top: pageTop + EDGE - 16,
    bottom: height - EDGE,
    onScroll: (next) => {
      'worklet';
      follow(drag, next);
    },
  });
  const grab = () => {
    haptics.tap();
    edge.start();
  };
  const drop = (next: string[]) => {
    edge.stop();
    if (next.join() !== current) save(next);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <GestureDetector gesture={scroll}>
        <Animated.ScrollView
          ref={list}
          onContentSizeChange={(_, next) => setContent(next)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: pageTop, paddingBottom: bottom + 16 }}
        >
          <View style={{ marginBottom: GROUP_SPACE, marginHorizontal: MARGIN }}>
            <Card><SwitchRow name={t('automatic')} isOn={isAutomatic} onChange={(isOn) => save(isOn ? [] : ids)} /></Card>
          </View>
          <View style={{ height: aisles.length * row }}>
            {aisles.map(({ id, name }, index) => (
              <AisleRow
                key={id}
                id={id}
                name={name}
                index={index}
                drag={drag}
                scroll={scroll}
                onGrab={grab}
                onDrop={drop}
                onMove={(by) => {
                  const next = ids.filter((other) => other !== id);
                  next.splice(index + by, 0, id);
                  save(next);
                }}
              />
            ))}
          </View>
        </Animated.ScrollView>
      </GestureDetector>
      <PageHeader title={t('aisle_order')} scrolled={offset} left={<BackButton />} />
    </View>
  );
}
