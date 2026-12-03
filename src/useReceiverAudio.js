import { useEffect, useRef, useState } from "react";

export default function useReceiverAudio(strength, locked) {
  const audio = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!audio.current) return;
    const { context, oscillator, gain } = audio.current;
    const now = context.currentTime;
    oscillator.frequency.setTargetAtTime(locked ? 540 : 130 + strength * 3, now, .06);
    gain.gain.setTargetAtTime(enabled ? (locked ? .036 : .009 + strength / 3600) : 0, now, .06);
  }, [enabled, strength, locked]);

  useEffect(() => () => { audio.current?.context.close().catch(() => {}); }, []);

  async function toggle() {
    if (enabled) { setEnabled(false); return; }
    try {
      if (!audio.current) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        const context = new Audio();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        gain.gain.value = 0;
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        audio.current = { context, oscillator, gain };
      }
      await audio.current.context.resume();
      setError("");
      setEnabled(true);
    } catch {
      setError("Audio is unavailable. You can still use the signal meter.");
    }
  }

  return { enabled, toggle, error };
}
