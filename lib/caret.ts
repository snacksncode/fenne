import { Platform } from 'react-native';

export const caret = (color: string) =>
  Platform.OS === 'ios' ? { selectionColor: color } : { cursorColor: color, selectionHandleColor: color, selectionColor: `${color}55` };
