"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type SoundName = "tap" | "switch" | "open" | "close" | "success";

type SoundContextValue = {
  enabled: boolean;
  toggle: () => void;
  play: (name: SoundName) => void;
};

const SoundContext = createContext<SoundContextValue>({
  enabled: false,
  toggle: () => {},
  play: () => {},
});

export function useSound() {
  return useContext(SoundContext);
}

const STORAGE_KEY = "nordvanta-sound";

/**
 * Optional, subtle sound. OFF by default, never autoplays.
 * Interaction tones and a very quiet water ambience are synthesised with the
 * Web Audio API: no audio files, no network requests.
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const enabledRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const ambienceRef = useRef<{ gain: GainNode; sources: AudioScheduledSourceNode[]; lfo: OscillatorNode } | null>(
    null,
  );
  const [gestured, setGestured] = useState(false);

  /* Restore the saved preference, but wait for a user gesture before audio starts. */
  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "on") {
        enabledRef.current = true;
        setEnabled(true);
      }
    } catch {
      /* storage blocked: stay off */
    }
    const onGesture = () => setGestured(true);
    window.addEventListener("pointerdown", onGesture, { once: true, passive: true });
    window.addEventListener("keydown", onGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
  }, []);

  const tone = useCallback(
    (
      ctx: AudioContext,
      freq: number,
      start: number,
      dur: number,
      peak: number,
      type: OscillatorType = "sine",
    ) => {
      const t0 = ctx.currentTime + start;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    },
    [],
  );

  const startAmbience = useCallback((ctx: AudioContext) => {
    if (ambienceRef.current) return;
    try {
      const length = Math.floor(ctx.sampleRate * 3);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const low = ctx.createBiquadFilter();
      low.type = "lowpass";
      low.frequency.value = 760;
      low.Q.value = 0.4;

      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 340;
      band.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      gain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 2.2);

      /* Slow swell, like distant water movement. */
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.018;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      lfo.start();

      source.connect(low);
      low.connect(band);
      band.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      ambienceRef.current = { gain, sources: [source, lfo], lfo };
    } catch {
      /* ambience is optional */
    }
  }, []);

  const stopAmbience = useCallback(() => {
    const ambience = ambienceRef.current;
    if (!ambience) return;
    ambienceRef.current = null;
    try {
      const ctx = ctxRef.current;
      if (ctx) {
        ambience.gain.gain.cancelScheduledValues(ctx.currentTime);
        ambience.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
      }
      window.setTimeout(() => {
        ambience.sources.forEach((source) => {
          try {
            source.stop();
          } catch {
            /* already stopped */
          }
        });
        try {
          ambience.gain.disconnect();
        } catch {
          /* ignore */
        }
      }, 900);
    } catch {
      /* ignore */
    }
  }, []);

  /* Start ambience only when sound is on and the visitor has interacted. */
  useEffect(() => {
    if (!enabled || !gestured) return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!ctxRef.current) ctxRef.current = new AC();
      const ctx = ctxRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      startAmbience(ctx);
    } catch {
      /* ignore */
    }
  }, [enabled, gestured, startAmbience]);

  useEffect(() => {
    return () => {
      stopAmbience();
      try {
        void ctxRef.current?.close();
      } catch {
        /* ignore */
      }
    };
  }, [stopAmbience]);

  const play = useCallback(
    (name: SoundName) => {
      if (!enabledRef.current) return;
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        if (!ctxRef.current) ctxRef.current = new AC();
        const ctx = ctxRef.current;
        if (ctx.state === "suspended") void ctx.resume();

        if (name === "tap") {
          tone(ctx, 660, 0, 0.1, 0.03);
          tone(ctx, 990, 0.015, 0.1, 0.013);
        } else if (name === "switch") {
          tone(ctx, 520, 0, 0.13, 0.026);
        } else if (name === "open") {
          tone(ctx, 392, 0, 0.2, 0.026);
          tone(ctx, 587.33, 0.07, 0.26, 0.02);
        } else if (name === "close") {
          tone(ctx, 587.33, 0, 0.16, 0.024);
          tone(ctx, 392, 0.06, 0.22, 0.024);
        } else if (name === "success") {
          tone(ctx, 523.25, 0, 0.32, 0.026);
          tone(ctx, 659.25, 0.09, 0.32, 0.024);
          tone(ctx, 783.99, 0.18, 0.5, 0.022);
        }
      } catch {
        /* audio not available: ignore */
      }
    },
    [tone],
  );

  const toggle = useCallback(() => {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    setGestured(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      /* ignore */
    }
    if (next) {
      window.setTimeout(() => play("success"), 40);
    } else {
      stopAmbience();
    }
  }, [play, stopAmbience]);

  return <SoundContext.Provider value={{ enabled, toggle, play }}>{children}</SoundContext.Provider>;
}
