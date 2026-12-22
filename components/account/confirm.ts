import type { TFunction } from 'i18next';
import { Alert, type AlertButton } from 'react-native';

type Question = {
  title: string;
  text: string;
  /** What will happen. */
  action: string;
  onConfirm: () => void;
  /** Something better to do first. */
  instead?: AlertButton;
};

/** Only for what "Cofnij" cannot take back or what others will notice. */
export const confirm = (t: TFunction<'account'>, { title, text, action, onConfirm, instead }: Question) =>
  Alert.alert(title, text, [
    ...(instead ? [instead] : []),
    { text: action, style: 'destructive', onPress: onConfirm },
    { text: t('cancel'), style: 'cancel' },
  ]);
