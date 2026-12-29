import { useAtomValue } from 'jotai';
import { sessionAtom, sessionStore } from '@/lib/session';

export const useSession = () => useAtomValue(sessionAtom, { store: sessionStore });
