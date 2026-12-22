import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Text } from '@/components/native/text';
import { createStyles } from '@/hooks/use-styles';

type TextLine = { x: number; y: number; width: number; height: number };

type Props = {
  /** From 0 to 1, the same as in `Check`. */
  progress: SharedValue<number>;
  isMuted?: boolean;
  numberOfLines?: number;
  children: ReactNode;
};

/** A name that a line crosses out from the left, one line of text after another. */
export function Strike({ progress, isMuted, numberOfLines, children }: Props) {
  const [lines, setLines] = useState<TextLine[]>([]);
  return (
    <View>
      <Text
        variant="headline"
        color={isMuted ? 'labelMuted' : 'label'}
        numberOfLines={numberOfLines}
        onTextLayout={({ nativeEvent }) => setLines(nativeEvent.lines)}
      >
        {children}
      </Text>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {lines.map((line, index) => (
          <Line key={index} progress={progress} {...line} />
        ))}
      </View>
    </View>
  );
}

function Line({ progress, x, y, width, height }: { progress: SharedValue<number> } & TextLine) {
  const styles = useStyles();
  const drawn = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(progress.get() - 0.2, 0) / 0.8 }] }));
  return <Animated.View style={[styles.line, { left: x, top: y + height * 0.54, width }, drawn]} />;
}

const useStyles = createStyles((colors) => ({
  line: {
    position: 'absolute',
    height: 1.5,
    borderRadius: 1,
    transformOrigin: 'left',
    backgroundColor: colors.labelMuted,
  },
}));
