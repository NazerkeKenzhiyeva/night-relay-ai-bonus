import { useCallback, useRef, useState } from "react";

export function useSound() {
  const [enabled, setEnabled] = useState(false);
  const audio = useRef(null);
  const playing = useRef(false);

  const play = useCallback((frequency) => {
    const context = audio.current;
    if (!playing.current || context?.state !== "running") return;

    const now = context.currentTime;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(.001, now);
    volume.gain.exponentialRampToValueAtTime(.16, now + .025);
    volume.gain.exponentialRampToValueAtTime(.001, now + .42);
    tone.connect(volume).connect(context.destination);
    tone.start(now);
    tone.stop(now + .43);
    tone.onended = () => { tone.disconnect(); volume.disconnect(); };
  }, []);

  async function toggle(previewFrequency) {
    if (playing.current) {
      playing.current = false;
      setEnabled(false);
      return;
    }

    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      playing.current = audio.current.state === "running";
    } catch {
      playing.current = false;
    }
    setEnabled(playing.current);
    play(previewFrequency);
  }

  return { enabled, play, toggle };
}
