import { AudioSettings } from './types';

/**
 * Spiritual ambient sound synthesizer built purely with Web Audio API.
 * Uses warm Hijaz / serene minor-modal intervals so the app ships with
 * immediate reflective background music without external broken audio files.
 */
export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;
  private customAudioSource: MediaElementAudioSourceNode | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private isPlaying = false;
  private loopTimer: number | null = null;
  private activeOscs: Set<OscillatorNode> = new Set();

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.4;
      this.masterGain.connect(this.ctx.destination);
      this.mediaDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.mediaDest);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getStreamTrack(): MediaStreamTrack | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.mediaDest) return null;
    return this.mediaDest.stream.getAudioTracks()[0] ?? null;
  }

  setVolume(volume: number) {
    if (this.masterGain && this.ctx) {
      const clamped = Math.max(0, Math.min(1, volume));
      this.masterGain.gain.setTargetAtTime(clamped * 0.65, this.ctx.currentTime, 0.08);
    }
    if (this.customAudioEl) {
      this.customAudioEl.volume = Math.max(0, Math.min(1, volume));
    }
  }

  private getScale(mood: AudioSettings['ambientMood']): number[] {
    if (mood === 'hening') {
      // Calm D Dorian / airy fifths
      return [146.83, 220.0, 261.63, 293.66, 329.63, 440.0];
    }
    if (mood === 'senja') {
      // Warm Hijaz-flavored meditative tones (D, Eb, F#, G, A, Bb)
      return [146.83, 220.0, 293.66, 311.13, 369.99, 392.0, 440.0];
    }
    // 'syahdu': soft emotive Middle-Eastern inspired minor pentatonic/Hijaz
    return [164.81, 220.0, 246.94, 261.63, 329.63, 349.23, 415.3, 440.0];
  }

  private triggerPadChord(mood: AudioSettings['ambientMood']) {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const scale = this.getScale(mood);

    // Warm drone layer (filtered sine/triangle blend)
    const roots = [scale[0], scale[1]];
    roots.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.2 : 0.08, now + 1.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.6);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      this.activeOscs.add(osc);
      osc.start(now);
      osc.stop(now + 5.8);
      osc.onended = () => this.activeOscs.delete(osc);
    });

    // Gentle reflective melody notes (like distant soft oud/violin pluck)
    const melodyCount = 3;
    for (let i = 0; i < melodyCount; i++) {
      const noteFreq = scale[Math.floor(2 + Math.random() * (scale.length - 2))];
      const delay = 0.5 + i * 1.45 + Math.random() * 0.2;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(noteFreq, now + delay);
      // subtle expressive vibrato pitch settle
      osc.frequency.exponentialRampToValueAtTime(noteFreq * 1.003, now + delay + 0.35);
      osc.frequency.exponentialRampToValueAtTime(noteFreq, now + delay + 0.9);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now + delay);

      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(0.085, now + delay + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 2.4);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      this.activeOscs.add(osc);
      osc.start(now + delay);
      osc.stop(now + delay + 2.6);
      osc.onended = () => this.activeOscs.delete(osc);
    }
  }

  startAmbient(settings: AudioSettings) {
    if (settings.mode !== 'ambient') return;
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.setVolume(settings.volume);
    this.isPlaying = true;
    this.triggerPadChord(settings.ambientMood);

    this.loopTimer = window.setInterval(() => {
      if (this.isPlaying) {
        this.triggerPadChord(settings.ambientMood);
      }
    }, 4600);
  }

  startCustomAudio(url: string, volume: number) {
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (!this.customAudioEl) {
      this.customAudioEl = new Audio();
      this.customAudioEl.loop = true;
      this.customAudioEl.crossOrigin = 'anonymous';
    }
    this.customAudioEl.src = url;
    this.customAudioEl.currentTime = 0;
    this.customAudioEl.volume = Math.max(0, Math.min(1, volume));

    if (!this.customAudioSource) {
      this.customAudioSource = ctx.createMediaElementSource(this.customAudioEl);
      this.customAudioSource.connect(this.masterGain);
    }

    this.isPlaying = true;
    this.customAudioEl.play().catch(() => {});
  }

  stop() {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.activeOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    });
    this.activeOscs.clear();

    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.currentTime = 0;
    }
  }

  dispose() {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.mediaDest = null;
      this.customAudioSource = null;
      this.customAudioEl = null;
    }
  }
}

function getAmbientScale(mood: AudioSettings['ambientMood']): number[] {
  if (mood === 'hening') {
    return [146.83, 220.0, 261.63, 293.66, 329.63, 440.0];
  }
  if (mood === 'senja') {
    return [146.83, 220.0, 293.66, 311.13, 369.99, 392.0, 440.0];
  }
  return [164.81, 220.0, 246.94, 261.63, 329.63, 349.23, 415.3, 440.0];
}

function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export async function renderAmbientWavBlob(
  mood: AudioSettings['ambientMood'],
  volume: number,
  durationSec: number
): Promise<Blob | null> {
  if (typeof window === 'undefined' || typeof OfflineAudioContext === 'undefined') {
    return null;
  }
  try {
    const safeDur = Math.max(4, Math.min(60, durationSec));
    const sampleRate = 44100;
    const offline = new OfflineAudioContext(2, Math.ceil(safeDur * sampleRate), sampleRate);
    const master = offline.createGain();
    master.gain.value = Math.max(0, Math.min(1, volume)) * 0.65;
    master.connect(offline.destination);

    const scale = getAmbientScale(mood);
    const chordStep = 4.6;
    for (let t = 0; t < safeDur; t += chordStep) {
      [scale[0], scale[1]].forEach((freq, idx) => {
        const osc = offline.createOscillator();
        const filter = offline.createBiquadFilter();
        const gain = offline.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.2 : 0.08, t + 1.4);
        gain.gain.exponentialRampToValueAtTime(0.0001, Math.min(safeDur, t + 5.6));
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(Math.min(safeDur, t + 5.8));
      });

      for (let i = 0; i < 3; i++) {
        const idx = 2 + ((Math.floor(t) + i * 2) % (scale.length - 2));
        const noteFreq = scale[idx];
        const delay = t + 0.5 + i * 1.45;
        if (delay >= safeDur) break;
        const osc = offline.createOscillator();
        const filter = offline.createBiquadFilter();
        const gain = offline.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, delay);
        osc.frequency.exponentialRampToValueAtTime(noteFreq * 1.003, Math.min(safeDur, delay + 0.35));
        osc.frequency.exponentialRampToValueAtTime(noteFreq, Math.min(safeDur, delay + 0.9));
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, delay);
        gain.gain.setValueAtTime(0.0001, delay);
        gain.gain.linearRampToValueAtTime(0.085, Math.min(safeDur, delay + 0.16));
        gain.gain.exponentialRampToValueAtTime(0.0001, Math.min(safeDur, delay + 2.4));
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        osc.start(delay);
        osc.stop(Math.min(safeDur, delay + 2.6));
      }
    }

    const rendered = await offline.startRendering();
    return encodeAudioBufferToWav(rendered);
  } catch {
    return null;
  }
}
