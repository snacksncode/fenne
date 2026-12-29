import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Import } from 'lucide-react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { WebView, type WebViewProps } from 'react-native-webview';
import { BigButton } from '@/components/ui/options';
import { CARD_RADIUS, MARGIN } from '@/constants/design';
import { useColors } from '@/hooks/use-styles';
import { type PageSnapshot, quietPage, readPage, type RecipePage, snapshotOf, withoutTracking } from '@/lib/page-reader';

export type ReadPage = { page: RecipePage; url: string } & Pick<PageSnapshot, 'photo' | 'pictures'>;

type Props = {
  url: string;
  isShown: boolean;
  onRead: (read: ReadPage) => void;
  onChosen: (read: ReadPage) => void;
  onNeedsPerson: () => void;
  onLeave: () => void;
  onFail: () => void;
};

const TIME_TO_OPEN = 20_000;

const isPage = (url: string) => /^https?:\/\//i.test(url);
const hostOf = (url: string) => url.match(/^https?:\/\/([^/?#]+)/i)?.[1]?.toLowerCase();
const safe = (url: string) => url.replace(/^http:/i, 'https:');
const isMissing = (status: number) => status === 404 || status === 410 || (status >= 500 && status !== 503);

export function PageView({ url, isShown, onRead, onChosen, onNeedsPerson, onLeave, onFail }: Props) {
  const { t } = useTranslation('recipes');
  const c = useColors();
  const { height } = useWindowDimensions();
  const [opened, setOpened] = useState({ url: safe(url), key: 0 });
  const [last, setLast] = useState<ReadPage | null>(null);
  const current = useRef(opened.url);

  const askPerson = useEffectEvent(() => {
    if (!last) onNeedsPerson();
  });
  useEffect(() => {
    const opening = setTimeout(() => askPerson(), TIME_TO_OPEN);
    return () => clearTimeout(opening);
  }, []);

  const goTo = (next: string) => {
    if (!isPage(next)) return;
    setLast(null);
    setOpened(({ key }) => ({ url: safe(next), key: key + 1 }));
  };

  const receive: WebViewProps['onMessage'] = ({ nativeEvent }) => {
    const snapshot = snapshotOf(nativeEvent.data);
    if (!snapshot || !isPage(nativeEvent.url)) return;
    const { photo, pictures, ...page } = snapshot;
    const read = { page, photo, pictures, url: withoutTracking(nativeEvent.url) };
    setLast(read);
    onRead(read);
  };

  const allow: WebViewProps['onShouldStartLoadWithRequest'] = ({ url: next, isTopFrame, navigationType }) => {
    if (isTopFrame === false) return /^(?:https?|about|data|blob):/i.test(next);
    if (!isPage(next)) return next === 'about:blank';
    if (navigationType !== 'click' || hostOf(next) === hostOf(current.current)) return true;
    goTo(next);
    return false;
  };

  return (
    <View pointerEvents={isShown ? 'auto' : 'none'} accessibilityElementsHidden={!isShown} importantForAccessibility={isShown ? 'auto' : 'no-hide-descendants'} style={isShown ? s.shown : s.hidden}>
      <View style={[s.frame, { height: height * 0.6, backgroundColor: c.field }]}>
        <WebView
          key={opened.key}
          source={{ uri: opened.url }}
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={allow}
          onOpenWindow={({ nativeEvent }) => isShown && goTo(nativeEvent.targetUrl)}
          onNavigationStateChange={({ url: next }) => {
            current.current = next;
          }}
          onLoadStart={() => {
            setLast(null);
            onLeave();
          }}
          injectedJavaScriptBeforeContentLoaded={quietPage + readPage}
          injectedJavaScript={readPage}
          onMessage={receive}
          onError={onFail}
          onHttpError={({ nativeEvent }) => isMissing(nativeEvent.statusCode) && onFail()}
          onContentProcessDidTerminate={onFail}
          onRenderProcessGone={onFail}
          onFileDownload={() => {}}
          mediaCapturePermissionGrantType="deny"
          geolocationEnabled={false}
          mediaPlaybackRequiresUserAction
          allowsInlineMediaPlayback
          allowsBackForwardNavigationGestures
        />
      </View>
      {isShown && <BigButton text={t('import_page')} Icon={Import} isOff={!last?.page.html} onPress={() => last && onChosen(last)} />}
    </View>
  );
}

const s = StyleSheet.create({
  shown: { gap: 12 },
  hidden: { position: 'absolute', left: MARGIN, right: MARGIN, top: 0, opacity: 0 },
  frame: { borderRadius: CARD_RADIUS, borderCurve: 'continuous', overflow: 'hidden' },
});
