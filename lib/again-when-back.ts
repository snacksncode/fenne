import { AppState } from 'react-native';
import { ApiError } from '@/lib/errors';

const untilOpen = () =>
  new Promise<void>((done) => {
    if (AppState.currentState === 'active') return done();
    const waiting = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      waiting.remove();
      done();
    });
  });

/** For what takes a while. iOS cuts the connections of an app that nobody looks at, so then it asks once more when somebody is back. */
export async function againWhenBack<T>(ask: () => Promise<T>): Promise<T> {
  let wasAway = false;
  const watching = AppState.addEventListener('change', (state) => {
    if (state === 'background') wasAway = true;
  });
  try {
    return await ask();
  } catch (error) {
    if (!wasAway || error instanceof ApiError) throw error;
    await untilOpen();
    return await ask();
  } finally {
    watching.remove();
  }
}
