import type { HomesteadScene, WeatherType } from '../sim/types';

export type SoundHint =
  | 'click'
  | 'success'
  | 'water'
  | 'warn'
  | 'trip'
  | 'cash'
  | 'guitar'
  | 'harvest'
  | 'engine'
  | 'ebike'
  | 'dawn';

export type FootstepSurface = 'sand' | 'wood' | 'metal';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambienceStarted = false;

  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private fridgeGain: GainNode | null = null;
  private cricketGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.windGain) this.windGain.gain.setTargetAtTime(next ? 0 : 0.02, now, 0.15);
      if (this.rainGain && next) this.rainGain.gain.setTargetAtTime(0, now, 0.15);
      if (this.fridgeGain && next) this.fridgeGain.gain.setTargetAtTime(0, now, 0.15);
      if (this.cricketGain && next) this.cricketGain.gain.setTargetAtTime(0, now, 0.15);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.ambienceStarted) {
      this.initAmbienceLayers();
    }
  }

  private getOrCreateNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;

    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private initAmbienceLayers(): void {
    if (!this.ctx || this.ambienceStarted) return;
    this.ambienceStarted = true;
    const buffer = this.getOrCreateNoiseBuffer();
    if (!buffer) return;

    // 1. Desert Wind Noise Bed
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = buffer;
    windSrc.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.4;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ctx.destination);
    windSrc.start();

    this.windFilter = windFilter;
    this.windGain = windGain;

    // 2. Rain Patter Layer (monsoon & cold rain, muffled metallic resonance indoors)
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buffer;
    rainSrc.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1200;

    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this.ctx.destination);
    rainSrc.start();

    this.rainFilter = rainFilter;
    this.rainGain = rainGain;

    // 3. Soft 12V Fridge Compressor Hum (audible indoors when cooling)
    const fridgeOsc = this.ctx.createOscillator();
    fridgeOsc.type = 'sine';
    fridgeOsc.frequency.value = 108;

    const fridgeGain = this.ctx.createGain();
    fridgeGain.gain.value = 0;

    fridgeOsc.connect(fridgeGain);
    fridgeGain.connect(this.ctx.destination);
    fridgeOsc.start();
    this.fridgeGain = fridgeGain;

    // 4. Night Desert Cricket Shimmer (ultra-subtle LFO-modulated high tone)
    const cricketOsc = this.ctx.createOscillator();
    cricketOsc.type = 'sine';
    cricketOsc.frequency.value = 3950;

    const cricketLfo = this.ctx.createOscillator();
    cricketLfo.type = 'sine';
    cricketLfo.frequency.value = 4.2;
    const cricketLfoDepth = this.ctx.createGain();
    cricketLfoDepth.gain.value = 0.004;

    const cricketGain = this.ctx.createGain();
    cricketGain.gain.value = 0;

    cricketLfo.connect(cricketLfoDepth);
    cricketLfoDepth.connect(cricketGain.gain);
    cricketOsc.connect(cricketGain);
    cricketGain.connect(this.ctx.destination);
    cricketOsc.start();
    cricketLfo.start();
    this.cricketGain = cricketGain;
  }

  public updateAmbience(
    windSpeedMph: number,
    weather: WeatherType,
    isPlaying: boolean,
    minuteOfDay = 480,
    scene: HomesteadScene = 'OUTSIDE',
    fridgeActive = false
  ): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    const isDustStorm = weather === 'WIND_DUST';
    const isRain = weather === 'MONSOON_RAIN' || weather === 'COLD_RAIN';
    const isNight = minuteOfDay >= 19 * 60 || minuteOfDay < 5.5 * 60;
    const indoorAtten = scene === 'INSIDE_RV' ? 0.35 : 1.0;

    if (this.muted || !isPlaying) {
      this.windGain.gain.setTargetAtTime(0, now, 0.25);
      if (this.rainGain) this.rainGain.gain.setTargetAtTime(0, now, 0.25);
      if (this.fridgeGain) this.fridgeGain.gain.setTargetAtTime(0, now, 0.25);
      if (this.cricketGain) this.cricketGain.gain.setTargetAtTime(0, now, 0.25);
      return;
    }

    const normWind = Math.min(1, Math.max(0, windSpeedMph / 30));
    const targetWindGain = (0.012 + normWind * (isDustStorm ? 0.072 : 0.036)) * indoorAtten;
    const targetWindFreq = (250 + normWind * (isDustStorm ? 600 : 320)) * (scene === 'INSIDE_RV' ? 0.72 : 1);
    this.windGain.gain.setTargetAtTime(targetWindGain, now, 0.35);
    this.windFilter.frequency.setTargetAtTime(targetWindFreq, now, 0.35);

    if (this.rainGain && this.rainFilter) {
      const targetRainGain = isRain ? (scene === 'INSIDE_RV' ? 0.026 : 0.038) : 0;
      const targetRainFreq = scene === 'INSIDE_RV' ? 680 : 1450;
      this.rainGain.gain.setTargetAtTime(targetRainGain, now, 0.3);
      this.rainFilter.frequency.setTargetAtTime(targetRainFreq, now, 0.3);
    }

    if (this.fridgeGain) {
      const targetFridge = scene === 'INSIDE_RV' && fridgeActive ? 0.008 : 0;
      this.fridgeGain.gain.setTargetAtTime(targetFridge, now, 0.3);
    }

    if (this.cricketGain) {
      const targetCricket = scene === 'OUTSIDE' && isNight && !isRain && !isDustStorm ? 0.0045 : 0;
      this.cricketGain.gain.setTargetAtTime(targetCricket, now, 0.5);
    }
  }

  public playFootstep(surface: FootstepSurface): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const buf = this.getOrCreateNoiseBuffer();
    if (surface === 'sand' && buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 920 + Math.random() * 180;
      filter.Q.value = 1.6;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, Math.random() * 1.5, 0.09);
    } else if (surface === 'wood') {
      this.tone(175 + Math.random() * 25, 92, 0.055, 'triangle', 0.032, now);
    } else {
      this.tone(420 + Math.random() * 35, 220, 0.045, 'triangle', 0.024, now);
    }
  }

  public play(hint: SoundHint): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (hint === 'click') {
      this.tone(520, 380, 0.045, 'triangle', 0.06, now);
    } else if (hint === 'success') {
      this.tone(523.25, 659.25, 0.12, 'sine', 0.08, now);
      this.tone(659.25, 783.99, 0.14, 'sine', 0.07, now + 0.08);
    } else if (hint === 'dawn') {
      this.tone(293.66, 293.66, 0.3, 'sine', 0.065, now);
      this.tone(369.99, 369.99, 0.34, 'sine', 0.06, now + 0.12);
      this.tone(440, 440, 0.42, 'sine', 0.065, now + 0.24);
      this.tone(587.33, 587.33, 0.5, 'triangle', 0.05, now + 0.36);
    } else if (hint === 'cash') {
      this.tone(659.25, 659.25, 0.08, 'triangle', 0.08, now);
      this.tone(880, 1046.5, 0.16, 'sine', 0.09, now + 0.07);
    } else if (hint === 'water') {
      this.tone(360, 620, 0.14, 'sine', 0.07, now);
      this.tone(480, 740, 0.11, 'sine', 0.05, now + 0.07);
    } else if (hint === 'harvest') {
      this.tone(440, 660, 0.07, 'triangle', 0.07, now);
      this.tone(587.33, 880, 0.09, 'sine', 0.06, now + 0.06);
    } else if (hint === 'guitar') {
      this.tone(196, 195, 0.35, 'triangle', 0.08, now);
      this.tone(293.66, 292, 0.35, 'triangle', 0.07, now + 0.09);
      this.tone(369.99, 368, 0.42, 'sine', 0.07, now + 0.18);
      this.tone(440, 438, 0.45, 'sine', 0.06, now + 0.27);
    } else if (hint === 'engine') {
      this.tone(95, 72, 0.25, 'sawtooth', 0.055, now);
      this.tone(110, 145, 0.22, 'triangle', 0.05, now + 0.15);
    } else if (hint === 'ebike') {
      this.tone(240, 420, 0.2, 'sine', 0.04, now);
      this.tone(1046.5, 1046.5, 0.14, 'triangle', 0.05, now + 0.08);
    } else if (hint === 'warn') {
      this.tone(330, 260, 0.14, 'triangle', 0.09, now);
    } else if (hint === 'trip') {
      this.tone(220, 140, 0.18, 'sawtooth', 0.11, now);
      this.tone(440, 280, 0.22, 'square', 0.08, now + 0.12);
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}

export const soundEngine = new SoundEngine();
