// Soft tones, short buzzes and keeping the screen on. Every failure is silent: cues are extras.
import { useEffect } from 'react';
import { getState } from './store';

let audio: AudioContext | null = null;

/** Browsers only allow sound after a tap, so call this from one. */
export function unlockSound() {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch { /* no audio */ }
}

function tone(freq: number, seconds: number, delay = 0) {
  if (!audio || !getState().settings.sound) return;
  try {
    const at = audio.currentTime + delay;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.14, at + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + seconds);
  } catch { /* no audio */ }
}

export function buzz(pattern: number | number[] = 30) {
  if (!getState().settings.haptics) return;
  try { navigator.vibrate?.(pattern); } catch { /* not supported */ }
}

export function cueTick() { tone(440, 0.18); buzz(15); }
export function cueEnd() { tone(523, 0.5); tone(784, 0.7, 0.14); buzz([40, 60, 40]); }

export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: WakeLockSentinel | null = null, gone = false;
    const take = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock?.request('screen');
        if (gone) void next?.release(); else lock = next ?? null;
      } catch { /* low battery or not supported */ }
    };
    void take();
    document.addEventListener('visibilitychange', take);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', take);
      void lock?.release().catch(() => {});
    };
  }, [on]);
}
