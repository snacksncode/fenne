import { useNavigation } from 'expo-router';
import { type RefObject, useEffect } from 'react';
import type { TextInputInstance } from 'react-native';

/** For a sheet with one thing to do: write. Next to `isFocused` of the field, because the system can ignore that one before the sheet has slid in. */
export function useFocusOnOpen(field: RefObject<TextInputInstance | null>, isOn = true) {
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('transitionEnd' as never, (({ data }: { data?: { closing: boolean } }) => isOn && !data?.closing && field.current?.focus()) as never), [navigation, field, isOn]);
}
