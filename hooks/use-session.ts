import { useAtomValue } from 'jotai';
import { sessionAtom, sessionStore } from '@/lib/session';

/** Who is signed in on this phone. The root layout reads it from the phone when the app starts. */
export const useSession = () => useAtomValue(sessionAtom, { store: sessionStore });
