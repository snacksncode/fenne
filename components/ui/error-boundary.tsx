import { Component, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Empty } from '@/components/ui/states';
import { createStyles } from '@/hooks/use-styles';
import { queryClient } from '@/query-client';

/** Catches a crash while drawing. The person stays signed in and changes that wait for a connection stay on disk. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { hasCrashed: boolean }> {
  state = { hasCrashed: false };
  crashes = 0;

  static getDerivedStateFromError = () => ({ hasCrashed: true });

  componentDidCatch(error: Error) {
    console.error(error);
    this.crashes++;
  }

  retry = () => {
    // The second crash in a row may come from the saved data, so the app fetches everything again.
    if (this.crashes > 1) queryClient.removeQueries();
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
      <Empty icon={TriangleAlert} text={t('crashed')} action={{ label: t('try_again'), onPress: onRetry }} />
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, justifyContent: 'center', backgroundColor: colors.background },
}));
