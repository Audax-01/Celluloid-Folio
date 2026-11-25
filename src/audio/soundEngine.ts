import { AudioMotifSpec, SoundMode, SynthTimbre } from '../types/cinema';

/**
 * Hover soundtrack engine:
 * 1. Streams official soundtrack / famous song previews via HTMLAudioElement.
 * 2. Falls back automatically to a polyphonic Web Audio API theme synthesizer.
 * Stops immediately when hover leaves.
 */

type Listener = (state: AuditionStatus) => void;

export interface AuditionStatus {
  isAudioUnlocked: boolean;
  activeWorkId: string | null;
  activeWorkTitle: string | null;
  activeThemeTitle: string | null;
  activeComposer: string | null;
  isPlayingMusic: boolean;
  usingRealTrack: boolean;
  levels: number[];
}

class HoverSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private unlocked = false;
  private volume = 0.36;

  private activeWorkId: string | null = null;
  private schedulerTimer: number | null = null;
  private fadeTimer: number | null = null;
  private levelRaf: number | null = null;
  private stepIndex = 0;
  private lastTickTime = 0;
  private rollSource: AudioBufferSourceNode | null = null;
  private rollFilter: BiquadFilterNode | null = null;
  private rollGain: GainNode | null = null;
  private rollLfo: OscillatorNode | null = null;
  private rollLfoGain: GainNode | null = null;
  private humOsc1: OscillatorNode | null = null;
  private humOsc2: OscillatorNode | null = null;
  private humNoiseSource: AudioBufferSourceNode | null = null;
  private humLfo: OscillatorNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private humGain: GainNode | null = null;
  private humAuxNodes: AudioNode[] = [];
  private listeners = new Set<Listener>();

  public playSprocketTick(mode: SoundMode = 'on') {
    if (mode === 'off' || !this.unlocked || !this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 55) return;
    this.lastTickTime = nowMs;

    const now = this.ctx.currentTime;
    if (this.masterGain.gain.value < 0.02) {
      this.masterGain.gain.setValueAtTime(Math.min(0.32, this.volume * 0.72), now);
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.018);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  public updateFilmRollSound(kineticEnergy: number, mode: SoundMode = 'on') {
    if (mode === 'off' || !this.ctx || !this.masterGain || !this.unlocked) {
      this.stopFilmRollSound();
      return;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    if (!this.rollSource) {
      // Synthesize 2 seconds of warm pink-filtered tape noise for realistic film transport sound
      const length = Math.floor(this.ctx.sampleRate * 2);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.08) * 0.65;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 520;
      filter.Q.value = 1.25;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;

      // Subtle 24fps mechanical projector roller flutter
      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 24;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      lfo.start(now);

      this.rollSource = src;
      this.rollFilter = filter;
      this.rollGain = gain;
      this.rollLfo = lfo;
      this.rollLfoGain = lfoGain;
    }

    if (this.masterGain.gain.value < 0.05) {
      this.masterGain.gain.setTargetAtTime(Math.min(0.42, this.volume + 0.05), now, 0.05);
    }

    const clamped = Math.max(0, Math.min(1, kineticEnergy));
    const targetVol = clamped > 0.015 ? 0.03 + clamped * 0.22 : 0.0001;
    const targetFreq = 360 + clamped * 680;
    const targetLfoHz = 14 + clamped * 16;

    this.rollGain?.gain.setTargetAtTime(targetVol, now, 0.045);
    this.rollFilter?.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.rollLfo?.frequency.setTargetAtTime(targetLfoHz, now, 0.06);
  }

  public stopFilmRollSound() {
    if (this.rollGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.rollGain.gain.setTargetAtTime(0.0001, now, 0.04);
    }
    if (this.rollSource) {
      try {
        this.rollSource.stop();
        this.rollSource.disconnect();
      } catch {
        // Ignore already-stopped source errors
      }
      this.rollSource = null;
    }
    if (this.rollLfo) {
      try {
        this.rollLfo.stop();
        this.rollLfo.disconnect();
      } catch {
        // Ignore already-stopped oscillator errors
      }
      this.rollLfo = null;
    }
    this.rollLfoGain?.disconnect();
    this.rollFilter?.disconnect();
    this.rollGain?.disconnect();
    this.rollLfoGain = null;
    this.rollFilter = null;
    this.rollGain = null;
  }

  public startProjectorHum(mode: SoundMode = 'on') {
    if (mode === 'off') {
      this.stopProjectorHum();
      return;
    }
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.humGain) return;

    const now = this.ctx.currentTime;
    if (this.masterGain.gain.value < 0.05) {
      this.masterGain.gain.setTargetAtTime(Math.min(0.42, this.volume + 0.05), now, 0.08);
    }

    // Warm low-pass filter shaping vintage 35mm projector motor & cooling air resonance
    const lpFilter = this.ctx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.setValueAtTime(195, now);
    lpFilter.Q.setValueAtTime(1.5, now);

    const humGain = this.ctx.createGain();
    humGain.gain.setValueAtTime(0.0001, now);
    humGain.gain.setTargetAtTime(0.085, now, 0.24);

    // AC projector motor fundamental (58 Hz) + warm 2nd harmonic (116.4 Hz)
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(58, now);
    const osc1Mix = this.ctx.createGain();
    osc1Mix.gain.setValueAtTime(0.28, now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(116.4, now);
    const osc2Mix = this.ctx.createGain();
    osc2Mix.gain.setValueAtTime(0.16, now);

    // Smooth looping brown-weighted blower/mechanism air noise
    const length = Math.floor(this.ctx.sampleRate * 2.5);
    const noiseBuf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.025 * white) / 1.025;
      ch[i] = brown * 2.4;
    }
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    const noiseMix = this.ctx.createGain();
    noiseMix.gain.setValueAtTime(0.48, now);

    // Subtle 24fps shutter-blade pulse on the ambient motor hum
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(24, now);
    const lfoMix = this.ctx.createGain();
    lfoMix.gain.setValueAtTime(0.012, now);
    lfo.connect(lfoMix);
    lfoMix.connect(humGain.gain);

    osc1.connect(osc1Mix);
    osc2.connect(osc2Mix);
    noiseSrc.connect(noiseMix);
    osc1Mix.connect(lpFilter);
    osc2Mix.connect(lpFilter);
    noiseMix.connect(lpFilter);
    lpFilter.connect(humGain);
    humGain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    noiseSrc.start(now);
    lfo.start(now);

    this.humOsc1 = osc1;
    this.humOsc2 = osc2;
    this.humNoiseSource = noiseSrc;
    this.humLfo = lfo;
    this.humFilter = lpFilter;
    this.humGain = humGain;
    this.humAuxNodes = [osc1Mix, osc2Mix, noiseMix, lfoMix];
  }

  public stopProjectorHum() {
    if (this.humGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.humGain.gain.setTargetAtTime(0.0001, now, 0.04);
    }
    const stopNodes: (AudioScheduledSourceNode | null)[] = [
      this.humOsc1,
      this.humOsc2,
      this.humNoiseSource,
      this.humLfo,
    ];
    for (const node of stopNodes) {
      if (!node) continue;
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-stopped source errors
      }
    }
    for (const aux of this.humAuxNodes) {
      try {
        aux.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    this.humFilter?.disconnect();
    this.humGain?.disconnect();

    this.humOsc1 = null;
    this.humOsc2 = null;
    this.humNoiseSource = null;
    this.humLfo = null;
    this.humFilter = null;
    this.humGain = null;
    this.humAuxNodes = [];
  }

  private status: AuditionStatus = {
    isAudioUnlocked: false,
    activeWorkId: null,
    activeWorkTitle: null,
    activeThemeTitle: null,
    activeComposer: null,
    isPlayingMusic: false,
    usingRealTrack: false,
    levels: new Array(12).fill(0.15),
  };

  public setVolume(v: number) {
    this.volume = Math.max(0.05, Math.min(0.85, v));
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.volume = this.volume;
    }
    if (this.ctx && this.masterGain && this.status.isPlayingMusic) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.08);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.status);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    for (const fn of this.listeners) {
      fn({ ...this.status, levels: [...this.status.levels] });
    }
  }

  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (AudioCtx && !this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.78;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.audioEl && typeof Audio !== 'undefined') {
      this.audioEl = new Audio();
      this.audioEl.preload = 'none';
    }

    this.unlocked = true;
    this.status.isAudioUnlocked = true;
    this.emit();
    return true;
  }

  public playCameraRoll(mode: SoundMode = 'on') {
    this.unlock();
    if (mode === 'off' || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(Math.min(0.45, this.volume + 0.08), now + 0.04);

    // Mechanical 35mm camera shutter & gate latch click
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(240, now);
    clickOsc.frequency.exponentialRampToValueAtTime(52, now + 0.055);
    clickGain.gain.setValueAtTime(0.001, now);
    clickGain.gain.linearRampToValueAtTime(0.32, now + 0.006);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    clickOsc.connect(clickGain);
    clickGain.connect(this.masterGain);
    clickOsc.start(now);
    clickOsc.stop(now + 0.09);

    // Subtle 24fps film transport cadence (3 soft pulses)
    [0.09, 0.175, 0.26].forEach((offset, idx) => {
      const pulseOsc = this.ctx!.createOscillator();
      const pulseGain = this.ctx!.createGain();
      pulseOsc.type = 'sine';
      pulseOsc.frequency.setValueAtTime(140 - idx * 12, now + offset);
      pulseOsc.frequency.exponentialRampToValueAtTime(64, now + offset + 0.03);
      pulseGain.gain.setValueAtTime(0.001, now + offset);
      pulseGain.gain.linearRampToValueAtTime(0.09, now + offset + 0.004);
      pulseGain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.045);
      pulseOsc.connect(pulseGain);
      pulseGain.connect(this.masterGain!);
      pulseOsc.start(now + offset);
      pulseOsc.stop(now + offset + 0.05);
    });

    // Warm cinematic D-minor 9th swell as REC rolls into the archive
    const chord = [50, 57, 64, 65, 72];
    chord.forEach((midi, idx) => {
      const freq = this.midiToFreq(midi);
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const env = this.ctx!.createGain();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.14);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380, now + 0.14);
      filter.frequency.exponentialRampToValueAtTime(1550, now + 0.65);

      env.gain.setValueAtTime(0.0001, now + 0.14);
      env.gain.linearRampToValueAtTime(0.08, now + 0.34);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain!);

      osc.start(now + 0.14);
      osc.stop(now + 1.6);
    });
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private getWaveShape(timbre: SynthTimbre): OscillatorType {
    switch (timbre) {
      case 'organ':
      case 'brass':
      case 'strings':
      case 'cello':
        return 'sawtooth';
      case 'synth':
      case 'harpsichord':
        return 'square';
      case 'piano':
      case 'jazz':
      default:
        return 'triangle';
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    timbre: SynthTimbre,
    volume: number,
    filterCutoff = 1600
  ) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscDetune = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = this.getWaveShape(timbre);
    osc.frequency.setValueAtTime(freq, now);

    oscDetune.type = timbre === 'piano' || timbre === 'jazz' ? 'sine' : this.getWaveShape(timbre);
    oscDetune.frequency.setValueAtTime(freq * 1.0035, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterCutoff, now);
    filter.Q.setValueAtTime(timbre === 'synth' ? 3.2 : 1.1, now);

    const attack = timbre === 'strings' || timbre === 'organ' || timbre === 'cello' ? 0.14 : 0.025;
    const sustain = Math.max(0.05, durationSec - attack - 0.12);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + attack);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.55), now + attack + sustain);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    oscDetune.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    oscDetune.start(now);
    osc.stop(now + durationSec + 0.04);
    oscDetune.stop(now + durationSec + 0.04);
  }

  private startSynthMotif(workId: string, motif: AudioMotifSpec) {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.25);

    motif.padChordMidi.forEach((m) => {
      this.playTone(this.midiToFreq(m), 3.6, motif.timbre, 0.08, 950);
    });

    this.stepIndex = 0;
    const stepMs = Math.max(180, Math.round((60 / motif.bpm) * 500));

    const playStep = () => {
      if (this.activeWorkId !== workId) return;
      const melodyNote = motif.melodyMidi[this.stepIndex % motif.melodyMidi.length];
      const bassNote = motif.bassMidi[Math.floor(this.stepIndex / 2) % motif.bassMidi.length];

      const cutoff =
        motif.timbre === 'brass'
          ? 1450
          : motif.timbre === 'synth'
          ? 2400
          : motif.timbre === 'organ'
          ? 1750
          : 1350;

      this.playTone(this.midiToFreq(melodyNote), (stepMs / 1000) * 1.45, motif.timbre, 0.16, cutoff);

      if (this.stepIndex % 2 === 0) {
        this.playTone(this.midiToFreq(bassNote), (stepMs / 1000) * 2.2, 'organ', 0.13, 520);
      }

      if (this.stepIndex > 0 && this.stepIndex % 8 === 0) {
        motif.padChordMidi.forEach((m) => {
          this.playTone(this.midiToFreq(m), 3.4, motif.timbre, 0.07, 900);
        });
      }

      this.stepIndex += 1;
    };

    playStep();
    this.schedulerTimer = window.setInterval(playStep, stepMs);
    this.status.isPlayingMusic = true;
    this.status.usingRealTrack = false;
  }

  private startLevelLoop() {
    if (this.levelRaf !== null) cancelAnimationFrame(this.levelRaf);

    const tick = () => {
      if (!this.status.isPlayingMusic) {
        this.status.levels = new Array(12).fill(0.12);
        this.emit();
        return;
      }

      if (this.analyser && !this.status.usingRealTrack) {
        const data = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.getByteFrequencyData(data);
        const bars: number[] = [];
        for (let i = 0; i < 12; i++) {
          const val = data[i + 1] ?? 0;
          bars.push(Math.max(0.14, Math.min(1, val / 195)));
        }
        this.status.levels = bars;
      } else {
        const t = performance.now() / 150;
        this.status.levels = Array.from({ length: 12 }, (_, idx) =>
          Math.max(0.18, Math.min(0.95, 0.5 + 0.38 * Math.sin(t + idx * 0.65)))
        );
      }

      this.emit();
      this.levelRaf = requestAnimationFrame(tick);
    };

    this.levelRaf = requestAnimationFrame(tick);
  }

  public startAudition(params: {
    workId: string;
    title: string;
    motif: AudioMotifSpec;
    mode: SoundMode;
    audioPreviewUrl?: string;
    realTrackTitle?: string;
    realArtistName?: string;
    forceUnlock?: boolean;
  }) {
    const {
      workId,
      title,
      motif,
      mode,
      audioPreviewUrl,
      realTrackTitle,
      realArtistName,
      forceUnlock,
    } = params;

    if (this.activeWorkId === workId && this.status.isPlayingMusic) {
      return;
    }

    this.stopAudition(false);
    this.activeWorkId = workId;

    this.status.activeWorkId = workId;
    this.status.activeWorkTitle = title;
    this.status.activeThemeTitle = realTrackTitle || motif.themeTitle;
    this.status.activeComposer = realArtistName || motif.composer;

    if (mode === 'off') {
      this.emit();
      return;
    }

    if (forceUnlock) {
      this.unlock();
    }

    const canPlayAudio = this.unlocked || forceUnlock;
    if (!canPlayAudio) {
      this.emit();
      return;
    }

    if (!this.audioEl && typeof Audio !== 'undefined') {
      this.audioEl = new Audio();
      this.audioEl.preload = 'none';
    }

    if (audioPreviewUrl && this.audioEl) {
      const el = this.audioEl;
      el.pause();
      el.src = audioPreviewUrl;
      el.currentTime = 0;
      el.volume = 0.02;
      el.loop = true;

      this.status.isPlayingMusic = true;
      this.status.usingRealTrack = true;

      const playPromise = el.play();
      if (playPromise) {
        playPromise
          .then(() => {
            if (this.activeWorkId !== workId) {
              el.pause();
              return;
            }
            let vol = 0.04;
            const target = this.volume;
            if (this.fadeTimer !== null) clearInterval(this.fadeTimer);
            this.fadeTimer = window.setInterval(() => {
              if (this.activeWorkId !== workId) {
                if (this.fadeTimer !== null) clearInterval(this.fadeTimer);
                return;
              }
              vol = Math.min(target, vol + 0.05);
              el.volume = vol;
              if (vol >= target && this.fadeTimer !== null) {
                clearInterval(this.fadeTimer);
                this.fadeTimer = null;
              }
            }, 45);
          })
          .catch(() => {
            if (this.activeWorkId === workId) {
              this.startSynthMotif(workId, motif);
            }
          });
      }
    } else {
      this.startSynthMotif(workId, motif);
    }

    this.startLevelLoop();
    this.emit();
  }

  public stopAudition(clearMetadata = true) {
    this.stopFilmRollSound();
    this.stopProjectorHum();
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.levelRaf !== null) {
      cancelAnimationFrame(this.levelRaf);
      this.levelRaf = null;
    }

    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // Ignore audio pause errors
      }
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.16);
    }

    this.status.isPlayingMusic = false;
    this.status.usingRealTrack = false;
    this.status.levels = new Array(12).fill(0.12);

    if (clearMetadata) {
      this.activeWorkId = null;
      this.status.activeWorkId = null;
      this.status.activeWorkTitle = null;
      this.status.activeThemeTitle = null;
      this.status.activeComposer = null;
    }

    this.emit();
  }
}

export const soundEngine = new HoverSoundEngine();
