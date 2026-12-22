import React, { useCallback, useState } from 'react';
import { StyleSheet, View, LayoutChangeEvent } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import Animated, { useSharedValue, useDerivedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Typography } from '@/components/Typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnPressWithFeedback } from '@/hooks/use-tap-feedback-gesture';
import { NavigationRoute, ParamListBase } from 'expo-router/react-navigation';
import { GestureDetector } from 'react-native-gesture-handler';
import { colors } from '@/constants/colors';

type Props = BottomTabBarProps;

const Tab = ({
  route,
  emitter,
  navigateToTab,
  descriptors,
  isFocused,
}: {
  route: NavigationRoute<ParamListBase, string>;
  emitter: BottomTabBarProps['emitter'];
  navigateToTab: BottomTabBarProps['navigateToTab'];
  descriptors: BottomTabBarProps['descriptors'];
  isFocused: boolean;
}) => {
  const { options } = descriptors[route.key];
  const label = typeof options.tabBarLabel === 'string' ? options.tabBarLabel : (options.title ?? route.name);
  const accessibilityLabel = options.tabBarAccessibilityLabel ?? label;
  const contentColor = colors.cream[100];

  const onPress = () => {
    const event = emitter.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (!event.defaultPrevented) {
      navigateToTab(route.key);
    }
  };

  const { gesture, scaleStyle } = useOnPressWithFeedback({ onPress, scaleTo: 0.9, feedbackStyle: null });

  return (
    <GestureDetector gesture={gesture}>
      <View
        key={route.key}
        accessible
        accessibilityActions={[{ name: 'activate' }]}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'activate') onPress();
        }}
        onAccessibilityTap={onPress}
        testID={options.tabBarButtonTestID}
        style={styles.tab}
      >
        <Animated.View style={[styles.tabInner, scaleStyle]}>
          {options.tabBarIcon
            ? options.tabBarIcon({
                focused: isFocused,
                size: 28,
                color: contentColor,
              })
            : null}
          <Typography variant="body-xs" weight="bold" color={contentColor}>
            {label}
          </Typography>
        </Animated.View>
      </View>
    </GestureDetector>
  );
};

export const TabBar = ({ state, emitter, navigateToTab, descriptors }: Props) => {
  const insets = useSafeAreaInsets();

  const [rowWidth, setRowWidth] = useState(0);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setRowWidth(e.nativeEvent.layout.width);
  }, []);

  const routes = state.routes.filter((r) => !['_sitemap', '+not-found'].includes(r.name));
  const tabWidth = rowWidth > 0 ? (rowWidth - 16) / routes.length : 0;

  const animatedIndex = useSharedValue(state.index);
  React.useEffect(() => {
    animatedIndex.value = withSpring(state.index, {
      stiffness: 1600,
      damping: 120,
      mass: 3,
    });
  }, [state.index, animatedIndex]);

  // Pill translateX derived from index
  const translateX = useDerivedValue(() => {
    return tabWidth * animatedIndex.value;
  }, [tabWidth]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={[styles.wrapper, { bottom: insets.bottom }]} pointerEvents="box-none">
      <View onLayout={onLayout} style={styles.tabBar}>
        {tabWidth > 0 && <Animated.View pointerEvents="none" style={[styles.pill, { width: tabWidth }, pillStyle]} />}
        {routes.map((route) => (
          <Tab
            key={route.name}
            route={route}
            emitter={emitter}
            navigateToTab={navigateToTab}
            descriptors={descriptors}
            isFocused={state.routes[state.index]?.key === route.key}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  tabBar: {
    marginHorizontal: 16,
    backgroundColor: colors.brown[900],
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    padding: 8,
  },
  pill: {
    position: 'absolute',
    left: 8,
    top: 8,
    bottom: 8,
    borderRadius: 999,
    backgroundColor: colors.orange[500],
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: colors.orange[600],
  },
  tab: {
    flex: 1,
    height: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInner: {
    height: 56,
    paddingHorizontal: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
});
