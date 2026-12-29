import * as Clipboard from 'expo-clipboard';
import { Check, Copy, RefreshCw } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Swap } from '@/components/ui/swap';
import Svg, { Line, Path } from 'react-native-svg';
import { formatJoinCode } from '@/components/account/codes';
import { Text } from '@/components/native/text';
import { Touch } from '@/components/native/touch';
import { palettes, paper } from '@/constants/colors';
import { haptics } from '@/lib/haptics';

const { good } = palettes.light.screen;
const TICKET = 218;
const TEAR = 150;
const NOTCH = 13;
const PADDING = 24;
const INSET = 0.75;
const MOST = 1.35;

function ticketPath(fullWidth: number) {
  const width = fullWidth - INSET * 2;
  const count = Math.round(width / 20);
  const step = width / count;
  const flat = step * 0.3;
  const bite = step - flat;
  const edge = (sign: 1 | -1) => `h${(sign * flat) / 2} a${bite / 2} ${bite / 2} 0 0 0 ${sign * bite} 0 h${(sign * flat) / 2} `.repeat(count);
  const notch = (sign: 1 | -1) => `a${NOTCH} ${NOTCH} 0 0 0 0 ${sign * NOTCH * 2}`;
  return `M${INSET} ${INSET} ${edge(1)} V${TEAR - NOTCH} ${notch(1)} V${TICKET - INSET} ${edge(-1)} V${TEAR + NOTCH} ${notch(-1)} Z`;
}

type Props = { width: number; joinCode: string; isChanging: boolean; onChange: () => void };

export function Ticket({ width, joinCode, isChanging, onChange }: Props) {
  const { t } = useTranslation(['account', 'common']);
  const code = formatJoinCode(joinCode);
  const [copied, setCopied] = useState<string>();
  const isCopied = copied === code;
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(undefined), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <View style={{ width, height: TICKET }}>
      <Svg width={width} height={TICKET} style={StyleSheet.absoluteFill}>
        <Path d={ticketPath(width)} fill={paper.page} stroke={paper.outline} strokeWidth={INSET * 2} strokeLinejoin="round" />
        <Line x1={NOTCH + 12} x2={width - NOTCH - 12} y1={TEAR} y2={TEAR} stroke={paper.outline} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="1 9" />
      </Svg>
      <Touch
        accessibilityLabel={isCopied ? t('common:copied') : t('copy_code', { code: [...joinCode].join(' ') })}
        accessibilityLiveRegion="polite"
        onPress={() => {
          haptics.tap();
          void Clipboard.setStringAsync(code);
          setCopied(code);
        }}
        style={s.top}
      >
        <View style={s.head}>
          <Text variant="section" maxFontSizeMultiplier={MOST} style={{ color: paper.onPaperMuted }}>{t('household_code')}</Text>
          <View style={s.copy}>
            <Swap id={isCopied ? 'done' : 'copy'} style={s.sign}>{isCopied ? <Check size={18} color={good} strokeWidth={3} /> : <Copy size={17} color={paper.accent} strokeWidth={2.4} />}</Swap>
            <Text variant="section" maxFontSizeMultiplier={MOST} style={{ color: isCopied ? good : paper.accent }}>{t(isCopied ? 'common:copied' : 'common:copy')}</Text>
          </View>
        </View>
        <Text allowFontScaling={false} adjustsFontSizeToFit minimumFontScale={0.7} numberOfLines={1} style={[s.code, { color: paper.onPaper, fontSize: Math.min((width - PADDING * 2) / (code.length * 0.85), 60) }]}>
          {code}
        </Text>
      </Touch>
      <Touch accessibilityState={{ busy: isChanging }} disabled={isChanging} onPress={onChange} style={s.stub}>
        <Swap id={isChanging ? 'busy' : 'ready'} style={s.sign}>{isChanging ? <ActivityIndicator color={paper.accent} /> : <RefreshCw size={18} color={paper.accent} strokeWidth={2.4} />}</Swap>
        <Text variant="headline" maxFontSizeMultiplier={MOST} style={{ color: paper.accent }}>{t('new_code')}</Text>
      </Touch>
    </View>
  );
}

const s = StyleSheet.create({
  sign: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  top: { height: TEAR, paddingTop: 24, paddingHorizontal: PADDING },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  copy: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  code: { height: 72, marginTop: 10, textAlign: 'center', fontFamily: 'Satoshi-Black', lineHeight: 72 },
  stub: { height: TICKET - TEAR, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
