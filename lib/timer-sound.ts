import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

/** Rings once, also on a muted phone, because somebody has started that timer to hear it. Music gets quieter for that moment and does not stop. Only while the app is open: outside it there is the notification from `lib/cooking-timers.ts`. */
export async function ring() {
  try {
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' });
    const player = createAudioPlayer(require('@/assets/sounds/timer.m4a'));
    player.addListener('playbackStatusUpdate', ({ didJustFinish }) => {
      if (didJustFinish) player.remove();
    });
    player.play();
  } catch (error) {
    console.error(error);
  }
}
