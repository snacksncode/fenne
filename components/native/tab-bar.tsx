import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Image, Platform, Pressable, StyleSheet, useColorScheme, View, type ImageSourcePropType } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { Text } from '@/components/native/text';
import { Glass } from '@/components/native/glass';
import { FLOATING_MARGIN, TAB_BAR_HEIGHT } from '@/constants/design';
import { createStyles } from '@/hooks/use-styles';

type Icon = { quiet: ImageSourcePropType; full: ImageSourcePropType };
export type Tab = { name: string; label: string; light: Icon; dark: Icon };
type Props = Pick<BottomTabBarProps, 'state' | 'emitter' | 'navigateToTab'> & { tabs: Tab[]; bottom: number };

/**
 * The bar of the four tabs. It is ours, because the bar of iOS 26 draws the names of the other tabs in full black and
 * white. The keyboard sends it off the screen, so that it does not show through.
 */
export function TabBar({ state, emitter, navigateToTab, tabs, bottom }: Props) {
  const styles = useStyles();
  const isDark = useColorScheme() === 'dark';
  const isStill = useReducedMotion();
  const { progress } = useReanimatedKeyboardAnimation();
  const hidden = useAnimatedStyle(() => ({
    transform: [{ translateY: progress.get() * (TAB_BAR_HEIGHT + bottom + 20) }],
  }));
  return (
    <Animated.View pointerEvents="box-none" style={[styles.place, { bottom }, hidden]}>
      <Glass style={styles.bar}>
        <View accessibilityRole="tablist" style={styles.tabs}>
          <Animated.View
            style={[
              styles.pill,
              {
                transform: [{ translateX: `${state.index * 100}%` }],
                transitionProperty: 'transform',
                transitionDuration: isStill ? 0 : 220,
                transitionTimingFunction: 'ease-out',
              },
            ]}
          />
          {state.routes.map((route, index) => {
            const tab = tabs.find(({ name }) => name === route.name);
            if (!tab) return null;
            const isChosen = index === state.index;
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: isChosen }}
                accessibilityShowsLargeContentViewer
                accessibilityLargeContentTitle={tab.label}
                onPress={() => {
                  // The chosen tab pressed again goes to its top, which its screen does after this event.
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!isChosen && !event.defaultPrevented) navigateToTab(route.key);
                }}
                style={({ pressed }) => [styles.tab, pressed && !isChosen && styles.pressed]}
              >
                <Image
                  source={tab[isDark ? 'dark' : 'light'][isChosen ? 'full' : 'quiet']}
                  resizeMode="contain"
                  style={styles.icon}
                />
                <Text
                  variant="footnote"
                  color={isChosen ? 'label' : 'tabQuiet'}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  style={[styles.label, isChosen && styles.chosen]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Glass>
    </Animated.View>
  );
}

const GAP = 4;
const useStyles = createStyles((colors) => ({
  place: { position: 'absolute', left: FLOATING_MARGIN, right: FLOATING_MARGIN },
  bar: { height: TAB_BAR_HEIGHT, padding: GAP, borderRadius: TAB_BAR_HEIGHT / 2 },
  tabs: { flex: 1, flexDirection: 'row' },
  pill: {
    ...StyleSheet.absoluteFill,
    right: undefined,
    width: '25%',
    borderRadius: TAB_BAR_HEIGHT / 2 - GAP,
    backgroundColor: colors.tabChosen,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1 },
  pressed: { opacity: 0.6 },
  icon: { width: 24, height: 24 },
  label: { fontSize: 11, lineHeight: 14, ...(Platform.OS === 'android' && { includeFontPadding: false }) },
  chosen: { fontFamily: 'Satoshi-Bold' },
}));
