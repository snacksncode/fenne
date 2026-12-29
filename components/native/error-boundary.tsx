import { SplashScreen } from 'expo-router';
import { Component, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button } from '@/components/native/button';
import { EmptyTile } from '@/components/native/empty-tile';
import { Text } from '@/components/native/text';
import { createStyles } from '@/hooks/use-styles';
import { forgetCrash, forgetServerData, rememberCrash } from '@/lib/session';

const RUNS_WELL_AFTER = 60_000;

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasCrashed: boolean }> {
  state = { hasCrashed: false };
  crashes = 0;
  timer?: ReturnType<typeof setTimeout>;

  static getDerivedStateFromError = () => ({ hasCrashed: true });

  componentDidCatch(error: Error) {
    console.error(error);
    clearTimeout(this.timer);
    this.crashes++;
    SplashScreen.hide();
    void rememberCrash();
  }

  componentWillUnmount() {
    clearTimeout(this.timer);
  }

  retry = async () => {
    if (this.crashes > 1) await forgetServerData().catch(console.error);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.crashes = 0;
      void forgetCrash();
    }, RUNS_WELL_AFTER);
    this.setState({ hasCrashed: false });
  };

  render() {
    return this.state.hasCrashed ? <CrashScreen onRetry={this.retry} /> : this.props.children;
  }
}

function CrashScreen({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.screen}>
      <EmptyTile symbol="warning" />
      <View style={styles.words}>
        <Text variant="title2" style={styles.text}>{t('crashed')}</Text>
        <Text color="onSurfaceMuted" style={styles.text}>{t('crashed_detail')}</Text>
      </View>
      <Button title={t('try_again')} onPress={onRetry} />
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 40, backgroundColor: colors.page },
  words: { alignItems: 'center', gap: 6 },
  text: { textAlign: 'center' },
}));
