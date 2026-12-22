import type { ReactNode } from 'react';
import { View } from 'react-native';
import { MARK } from '@/constants/design';

/** What opens a group: a date, an aisle, a letter or the number of a step. Always in the left column. */
export function Mark({
  size = MARK,
  background,
  children,
}: {
  size?: number;
  background: string;
  children: ReactNode;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: background,
      }}
    >
      {children}
    </View>
  );
}
