import { useRouter } from 'expo-router';

/** After a merge the product of this screen can be gone, and nothing may lead back to it. */
export function useGoToKept() {
  const router = useRouter();
  /** `above` is how many screens lie on the product's own one. */
  return (keptId: number, above: number) => {
    if (above) router.dismiss(above);
    router.replace({ pathname: '/product/[id]', params: { id: keptId } });
  };
}
