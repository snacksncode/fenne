import { useNavigation } from 'expo-router';
import { type RefObject, useEffect } from 'react';
import type { TextInputInstance } from 'react-native';

export function useFocusOnOpen(field: RefObject<TextInputInstance | null>, isOn = true) {
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('transitionEnd' as never, (({ data }: { data?: { closing: boolean } }) => isOn && !data?.closing && field.current?.focus()) as never), [navigation, field, isOn]);
}
