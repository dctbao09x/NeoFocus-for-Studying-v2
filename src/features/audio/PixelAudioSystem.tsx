/**
 * PixelAudioSystem — subtle procedural audio for Vietnamese wartime-to-peace.
 * War: low rumble, distant wind, soft fire crackling, subtle heartbeat during focus.
 * Peace: gentle wind, birds (sine chirps), soft warmth.
 * ALL sounds are distant and atmospheric — never aggressive.
 */
import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import type { TimerMode } from '@/types';

interface Props {
  enabled: boolean;
  volume: number;
  mode: TimerMode;
  isRunning: boolean;
  focusMode: boolean;
  weather: 'clear' | 'rain' | 'stars' | 'ember' | 'smoke' | 'ash' | 'wind';
  worldEnergy: number;
  era?: 'war' | 'recovery' | 'hope' | 'peace';
}

export interface PixelAudioHandle {
  triggerFocusComplete: () => void;
  triggerBreakComplete: () => void;
}

interface AudioGraph {
  context: AudioContext;
  master: GainNode;
  wind: GainNode;
  rain: GainNode;
  fire: GainNode;     // Crackling fire
  ambience: GainNode; // Battlefield / Peace tones
  oscillators: OscillatorNode[];
  noiseSource?: AudioBufferSourceNode;
}

export const PixelAudioSystem = forwardRef<PixelAudioHandle, Props>(({ enabled, volume, mode, isRunning, focusMode, weather, worldEnergy, era = 'war' }, ref) => {
  const graphRef = useRef<AudioGraph | null>(null);

  // ─── STINGER SYNTHESIS ──────────────────────────────────────────────────────

  const playBrassSignal = () => {
    const g = graphRef.current;
    if (!g || !enabled) return;
    const ctx = g.context;
    const now = ctx.currentTime;
    const v = 0.8; // Relative to master volume

    // Era modifiers
    const isWar = era === 'war' || era === 'recovery';
    const fundamentalFreq = isWar ? 220 : 233.08; // A3 (War/Darker) vs Bb3 (Peace/Softer)
    const harmonicCount = isWar ? 5 : 3;
    const filterFreq = isWar ? 1200 : 800;

    // Harmonic stack for "Brass" feel
    const tones = [1, 2, 3, 4, 5]; // Harmonic ratios
    const notes = [0, 2, 4]; // Arpeggio steps (Major triad)

    notes.forEach((noteOffset, i) => {
      const startTime = now + i * 0.12;
      const baseFreq = fundamentalFreq * Math.pow(1.05946, noteOffset);

      tones.slice(0, harmonicCount).forEach((harmonic, hIdx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        // Micro-dynamics: subtle pitch drift & randomization
        const drift = (Math.random() - 0.5) * 0.4;
        osc.frequency.setValueAtTime(baseFreq * harmonic + drift, startTime);

        // Slightly rising tone (pitch envelope)
        osc.frequency.exponentialRampToValueAtTime(baseFreq * harmonic * 1.01 + drift, startTime + 0.8);

        // Timbre: Sawtooth mix for War, Triangle/Sine for Peace
        osc.type = isWar ? (hIdx % 2 === 0 ? 'sawtooth' : 'triangle') : 'triangle';

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, startTime);
        filter.Q.setValueAtTime(1, startTime);

        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(v * (0.25 / (hIdx + 1)), startTime + 0.05); // Sharp attack
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.8); // Gentle tail

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(g.master);

        osc.start(startTime);
        osc.stop(startTime + 2.0);
      });
    });

    // Sub-bass "Thump"
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.frequency.setValueAtTime(55, now);
    thump.frequency.exponentialRampToValueAtTime(30, now + 0.3);
    thumpGain.gain.setValueAtTime(v * 0.4, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    thump.connect(thumpGain);
    thumpGain.connect(g.master);
    thump.start(now);
    thump.stop(now + 0.6);
  };

  const playWoodenChime = () => {
    const g = graphRef.current;
    if (!g || !enabled) return;
    const ctx = g.context;
    const now = ctx.currentTime;
    const v = 0.6; // Relative to master volume

    const isWar = era === 'war' || era === 'recovery';
    const notes = [783.99, 659.25, 523.25]; // G5, E5, C5 (Falling melody)
    const filterFreq = isWar ? 1500 : 2500; // More muffled in war, clearer in peace

    notes.forEach((freq, i) => {
      const startTime = now + i * 0.2;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine'; // Bamboo/Wood feel

      // Micro-dynamics: tiny freq randomization
      const drift = (Math.random() - 0.5) * 1.5;
      osc.frequency.setValueAtTime(freq + drift, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, startTime);
      filter.Q.setValueAtTime(5, startTime); // Resonant "bell" feel

      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(v * 0.4, startTime + 0.02); // Soft attack
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.2); // Natural decay

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(g.master);

      osc.start(startTime);
      osc.stop(startTime + 1.5);
    });
  };


  useImperativeHandle(ref, () => ({
    triggerFocusComplete: playBrassSignal,
    triggerBreakComplete: playWoodenChime,
  }));

  useEffect(() => {
    const initAudio = () => {
      if (graphRef.current) {
        if (graphRef.current.context.state === 'suspended') {
          void graphRef.current.context.resume();
        }
        return;
      }

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      const context = new AudioContextClass();
      const master = context.createGain();
      const wind = context.createGain();
      const rain = context.createGain();
      const fire = context.createGain();
      const ambience = context.createGain();

      [master, wind, rain, fire, ambience].forEach(g => g.gain.value = 0);
      [wind, rain, fire, ambience].forEach(g => g.connect(master));
      master.connect(context.destination);

      const oscillators = setupOscillators(context, ambience);
      const noiseSource = setupNoiseAndFire(context, wind, rain, fire);

      graphRef.current = { context, master, wind, rain, fire, ambience, oscillators, noiseSource };
      if (context.state === 'suspended') void context.resume();
    };

    const handleInteraction = () => {
      initAudio();
    };

    window.addEventListener('pointerdown', handleInteraction, true);
    window.addEventListener('keydown', handleInteraction, true);

    return () => {
      window.removeEventListener('pointerdown', handleInteraction, true);
      window.removeEventListener('keydown', handleInteraction, true);
      if (graphRef.current) {
        graphRef.current.oscillators.forEach(o => { try { o.stop(); } catch { } });
        try { graphRef.current.noiseSource?.stop(); } catch { }
        void graphRef.current.context.close();
        graphRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const g = graphRef.current;
    if (!g) return;

    const now = g.context.currentTime;
    const isBreak = mode === 'shortBreak' || mode === 'longBreak';
    const t = 1.0; // Faster fade

    // MASTER VOLUME — Controlled by global volume setting
    const masterTarget = enabled ? (focusMode ? volume * 1.5 : volume) : 0;
    g.master.gain.setTargetAtTime(masterTarget, now, t);

    if (!enabled) return;

    // WIND — Present in all eras, stronger in war/windy weather
    const windTarget = (era === 'war' || weather === 'wind') ? 0.4 : 0.2;
    g.wind.gain.setTargetAtTime(windTarget, now, t);

    // FIRE — Stronger during 'war' (battlefield embers) or 'shortBreak' (campfire)
    const fireTarget = (era === 'war' || isBreak) ? 0.3 : 0.1;
    g.fire.gain.setTargetAtTime(fireTarget, now, t);

    // RAIN
    const rainTarget = (weather === 'rain') ? 0.35 : 0;
    g.rain.gain.setTargetAtTime(rainTarget, now, t);

    // AMBIENCE (Oscillators)
    const ambienceTarget = 0.3;
    g.ambience.gain.setTargetAtTime(ambienceTarget, now, t);

  }, [enabled, volume, focusMode, isRunning, mode, weather, era]);

  return null;
});

PixelAudioSystem.displayName = 'PixelAudioSystem';


function setupOscillators(context: AudioContext, output: GainNode) {
  const tones = [
    { f: 42, type: 'sine' as OscillatorType, g: 0.15 },  // War rumble 1
    { f: 62, type: 'triangle' as OscillatorType, g: 0.1 }, // War rumble 2
    { f: 110, type: 'sine' as OscillatorType, g: 0.1 },  // Heartbeat/March
    { f: 329.63, type: 'sine' as OscillatorType, g: 0.08 }, // E4 Peace
    { f: 392.00, type: 'sine' as OscillatorType, g: 0.08 }, // G4 Peace
    { f: 523.25, type: 'sine' as OscillatorType, g: 0.06 }, // C5 Peace
  ];

  return tones.map(t => {
    const osc = context.createOscillator();
    const g = context.createGain();
    osc.type = t.type;
    osc.frequency.value = t.f;
    g.gain.value = t.g;
    osc.connect(g);
    g.connect(output);
    osc.start();
    return osc;
  });
}

function setupNoiseAndFire(context: AudioContext, windNode: GainNode, rainNode: GainNode, fireNode: GainNode) {
  const bufferSize = context.sampleRate * 2;
  const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  // WIND FILTER
  const windFilter = context.createBiquadFilter();
  windFilter.type = 'lowpass';
  windFilter.frequency.value = 400;
  source.connect(windFilter);
  windFilter.connect(windNode);

  // RAIN FILTER
  const rainFilter = context.createBiquadFilter();
  rainFilter.type = 'highpass';
  rainFilter.frequency.value = 1500;
  source.connect(rainFilter);
  rainFilter.connect(rainNode);

  // FIRE CRACKLE (Impulse noise)
  const crackleSource = context.createBufferSource();
  const cBuffer = context.createBuffer(1, bufferSize, context.sampleRate);
  const cData = cBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    // Sparse impulses for crackling
    cData[i] = Math.random() > 0.9995 ? (Math.random() * 2 - 1) : 0;
  }
  crackleSource.buffer = cBuffer;
  crackleSource.loop = true;

  const fireFilter = context.createBiquadFilter();
  fireFilter.type = 'bandpass';
  fireFilter.frequency.value = 1200;
  fireFilter.Q.value = 1;

  crackleSource.connect(fireFilter);
  fireFilter.connect(fireNode);
  crackleSource.start();

  source.start();
  return source;
}
