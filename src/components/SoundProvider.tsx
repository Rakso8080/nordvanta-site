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
  unlock: () => void;
};

const SoundContext = createContext<SoundContextValue>({
  enabled: false,
  toggle: () => {},
  play: () => {},
  unlock: () => {},
});

export function useSound() {
  return useContext(SoundContext);
}

const STORAGE_KEY = "nordvanta-sound";

function audioCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext || win.webkitAudioContext || null;
}

/**
 * Optional, subtle sound. OFF by default, never autoplays.
 * Interaction tones and a very quiet water ambience are synthesised with the
 * Web Audio API: no audio files, no network requests.
 *
 * The audio context is created on a user gesture and re-created if the browser
 * closed it, and it is resumed whenever the browser suspends it (iOS, tab
 * switching, screen lock). Phones mute or suspend audio often; this keeps the
 * next tap working without a reload.
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const enabledRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const ambienceRef = useRef<{
    gain: GainNode;
    sources: AudioScheduledSourceNode[];
    lfo: OscillatorNode;
  } | null>(null);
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

  /**
   * Return a usable context. Creates one if missing or closed, and starts it
   * again if the browser suspended it. The short silent buffer unlocks audio
   * on iOS inside the same user gesture.
   */
  const ensure = useCallback((): AudioContext | null => {
    try {
      let ctx = ctxRef.current;
      if (!ctx || ctx.state === "closed") {
        const AC = audioCtor();
        if (!AC) return null;
        ctx = new AC();
        ctxRef.current = ctx;
        ambienceRef.current = null;
        try {
          const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
          const silent = ctx.createBufferSource();
          silent.buffer = buffer;
          silent.connect(ctx.destination);
          silent.start(0);
        } catch {
          /* unlock is best effort */
        }
      }
      if (ctx.state !== "running") {
        void ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }, []);

  const unlock = useCallback(() => {
    ensure();
  }, [ensure]);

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
    if (ctx.state !== "running") return;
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
      if (ctx && ctx.state !== "closed") {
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

  /* Start ambience when sound is on, and start it again after any suspension. */
  useEffect(() => {
    if (!enabled || !gestured) return;

    const tryStart = () => {
      const ctx = ctxRef.current;
      if (!ctx || ctx.state !== "running") return;
      startAmbience(ctx);
    };

    const wake = () => {
      if (!enabledRef.current) return;
      const ctx = ensure();
      if (!ctx) return;
      if (ctx.state === "running") {
        startAmbience(ctx);
      } else {
        void ctx.resume().then(tryStart).catch(() => {});
      }
    };

    wake();
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);
    window.addEventListener("touchstart", wake, { passive: true });
    window.addEventListener("pageshow", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("touchstart", wake);
      window.removeEventListener("pageshow", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [enabled, gestured, ensure, startAmbience]);

  useEffect(() => {
    return () => {
      stopAmbience();
      const ctx = ctxRef.current;
      ctxRef.current = null;
      ambienceRef.current = null;
      try {
        void ctx?.close();
      } catch {
        /* ignore */
      }
    };
  }, [stopAmbience]);

  const play = useCallback(
    (name: SoundName) => {
      if (!enabledRef.current) return;
      const ctx = ensure();
      if (!ctx) return;

      let played = false;
      const run = () => {
        if (played) return;
        if (ctx.state === "closed") return;
        played = true;
        try {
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
      };

      if (ctx.state === "running") {
        run();
        return;
      }
      /* Suspended (iOS, tab switch, screen lock): resume, then play once. */
      void ctx.resume().then(run).catch(run);
      window.setTimeout(run, 180);
    },
    [ensure, tone],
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
      /* Create and start the context now, inside the user gesture. */
      ensure();
      window.setTimeout(() => play("success"), 40);
    } else {
      stopAmbience();
    }
  }, [ensure, play, stopAmbience]);

  return (
    <SoundContext.Provider value={{ enabled, toggle, play, unlock }}>
      {children}
    </SoundContext.Provider>
  );
}
