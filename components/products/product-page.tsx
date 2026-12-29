import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { Package, RotateCcw } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pending } from '@/components/native/states';
import { useGoToKept } from '@/components/products/use-go-to-kept';
import { Empty } from '@/components/ui/empty';
import { BigButton } from '@/components/ui/options';
import { Page } from '@/components/ui/page';
import { useIsProductChanging, useKeptProduct, useProduct, useRestoreProduct, type ProductDTO } from '@/data/products';
import { useAttempt } from '@/hooks/use-attempt';

export const useProductId = () => Number(useLocalSearchParams<{ id: string }>().id);

type Props = {
  title: string;
  screen: 'settings' | 'history';
  /** The whole screen, with its own `Page`. */
  children: (product: ProductDTO) => ReactNode;
};

/** A screen about one product, which may have been deleted in the meantime. */
export function ProductPage({ title, screen, children }: Props) {
  const { t } = useTranslation('products');
  const id = useProductId();
  const query = useProduct(id);
  const { data: current } = query;
  const [last, setLast] = useState(current);
  if (current && current !== last) setLast(current);
  // Deleted or merged from here, so this screen is about to be left and must not change on the way.
  const isChanging = useIsProductChanging();
  const isFocused = useIsFocused();
  const [wasChanging, setWasChanging] = useState(isChanging);
  if (current && wasChanging !== isChanging) setWasChanging(isChanging);
  const product = current === null && (wasChanging || !isFocused) ? last : current;
  if (product) return children(product);
  return <Page title={title}>{product === null ? <Gone id={id} screen={screen} /> : <Pending query={query} what={t('not_loaded')} />}</Page>;
}

/** Deleted, so it can come back, or merged into another product, which then has everything it had. */
function Gone({ id, screen }: { id: number; screen: Props['screen'] }) {
  const { t } = useTranslation('products');
  const query = useKeptProduct(id);
  const restore = useRestoreProduct();
  const attempt = useAttempt();
  const goToKept = useGoToKept();
  const { data: kept } = query;
  if (kept === undefined) return <Pending query={query} what={t('not_loaded')} />;
  if (kept) {
    return (
      <Empty Icon={Package} text={t('merge_done', { name: kept.name.trim() })}>
        <BigButton isQuiet text={t('open_kept')} onPress={() => goToKept(id, kept.id, screen)} />
      </Empty>
    );
  }
  return (
    <Empty Icon={Package} text={t('gone')}>
      <BigButton isQuiet text={t('bring_back')} Icon={RotateCcw} isBusy={restore.isPending} onPress={() => void attempt(() => restore.mutateAsync(id), t('not_restored'))} />
    </Empty>
  );
}
