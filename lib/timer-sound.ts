import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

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
