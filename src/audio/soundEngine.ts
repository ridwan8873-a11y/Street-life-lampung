// Synthesized Web Audio API engine for Street Life: Lampung v2.0.0 (RAFKA STUDIOS)
// Zero external audio dependencies; high performance and safe under browser autoplay policies.

import { RadioStation } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private radioGain: GainNode | null = null;

  // Engine audio nodes
  private engineOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Siren audio nodes
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  // Rain noise nodes
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  // Radio synthesizer nodes
  private radioInterval: number | null = null;
  private currentStation: RadioStation = 'OFF';
  private radioStep = 0;

  private enabled = true;
  private volume = 0.65;
  private radioVolume = 0.55;
  private initialized = false;

  public unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume : 0;
      this.masterGain.connect(this.ctx.destination);

      // Dedicated radio channel gain
      this.radioGain = this.ctx.createGain();
      this.radioGain.gain.value = this.enabled ? this.radioVolume : 0;
      this.radioGain.connect(this.masterGain);

      // Continuous engine oscillator
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 52;
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 280;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.engineOsc.start();

      // Continuous siren oscillator
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'triangle';
      this.sirenOsc.frequency.value = 650;
      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0;
      this.sirenOsc.connect(this.sirenGain);
      this.sirenGain.connect(this.masterGain);
      this.sirenOsc.start();

      // Rain white-noise loop
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      this.rainNode = this.ctx.createBufferSource();
      this.rainNode.buffer = noiseBuffer;
      this.rainNode.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1100;
      rainFilter.Q.value = 0.7;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0;
      this.rainNode.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.masterGain);
      this.rainNode.start();

      this.initialized = true;
    } catch {
      // Ignore audio failures on unsupported web environments
    }
  }

  public setConfig(enabled: boolean, volume: number, radioVol = 0.55) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    this.radioVolume = Math.max(0, Math.min(1, radioVol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.ctx.currentTime,
        0.04
      );
    }
    if (this.radioGain && this.ctx) {
      this.radioGain.gain.setTargetAtTime(
        this.enabled ? this.radioVolume : 0,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  // Multi-vehicle engine audio processing
  public updateContinuous(params: {
    driving: boolean;
    speedRatio: number;
    vehicleClass: string;
    hasTurbo: boolean;
    sirenActive: boolean;
    raining: boolean;
    timeSec: number;
  }) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.engineGain && this.engineOsc && this.engineFilter) {
      if (params.driving && this.enabled) {
        let baseFreq = 50;
        let maxBoost = 90;
        let filterFreq = 300;
        let oscType: OscillatorType = 'sawtooth';

        switch (params.vehicleClass) {
          case 'MOTOR':
            baseFreq = 85;
            maxBoost = 145;
            filterFreq = 750;
            oscType = 'triangle';
            break;
          case 'SPORT':
            baseFreq = 58;
            maxBoost = 175;
            filterFreq = 950;
            oscType = 'sawtooth';
            break;
          case 'TRUK':
          case 'PIKAP':
            baseFreq = 36;
            maxBoost = 55;
            filterFreq = 220;
            oscType = 'square';
            break;
          default: // KELUARGA / SEDAN
            baseFreq = 52;
            maxBoost = 100;
            filterFreq = 420;
            oscType = 'sawtooth';
            break;
        }

        if (this.engineOsc.type !== oscType) {
          try {
            this.engineOsc.type = oscType;
          } catch {
            // ignore
          }
        }

        const absSpeed = Math.min(1.3, Math.abs(params.speedRatio));
        const targetFreq = baseFreq + absSpeed * maxBoost;
        this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
        this.engineFilter.frequency.setTargetAtTime(filterFreq + absSpeed * 350, now, 0.06);
        this.engineGain.gain.setTargetAtTime(0.045 + absSpeed * 0.06, now, 0.05);
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    if (this.sirenGain && this.sirenOsc) {
      if (params.sirenActive && this.enabled) {
        const sweep = 650 + Math.sin(params.timeSec * 7.5) * 260;
        this.sirenOsc.frequency.setTargetAtTime(sweep, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(0.055, now, 0.05);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    if (this.rainGain) {
      const targetRain = params.raining && this.enabled ? 0.06 : 0;
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.25);
    }
  }

  // In-Vehicle Radio Synthesizer
  public setRadioStation(station: RadioStation) {
    if (this.currentStation === station) return;
    this.currentStation = station;

    if (this.radioInterval !== null) {
      window.clearInterval(this.radioInterval);
      this.radioInterval = null;
    }

    if (station === 'OFF' || !this.enabled) {
      return;
    }

    this.radioStep = 0;
    // Station ticker loop
    const stepTime = station === 'DANGDUT_KOPLO' ? 175 : station === 'RETRO_WAVE' ? 240 : 220;
    this.radioInterval = window.setInterval(() => {
      this.tickRadioBeat();
    }, stepTime);

    // Initial station switch click/beep
    this.playTone(440, 'triangle', 0.06, 0.05);
  }

  private tickRadioBeat() {
    if (!this.ctx || !this.radioGain || this.currentStation === 'OFF' || !this.enabled) return;
    this.radioStep = (this.radioStep + 1) % 16;
    const s = this.radioStep;

    switch (this.currentStation) {
      case 'DANGDUT_KOPLO': {
        // Bass kick on beats 0, 4, 8, 12
        if (s % 4 === 0) {
          this.playRadioBass(65, 0.12);
        }
        // Gendang/Koplo slap syncopation on beats 2, 6, 10, 14
        if (s % 2 === 1) {
          this.playRadioPluck(280 + (s % 4) * 40, 'triangle', 0.05, 0.06);
        }
        // Melodic synth run
        const dangdutNotes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0];
        if (s % 2 === 0) {
          const note = dangdutNotes[(s / 2) % dangdutNotes.length];
          this.playRadioMelody(note, 'sine', 0.14, 0.05);
        }
        break;
      }
      case 'RETRO_WAVE': {
        // Heavy bass arpeggio
        const bassNotes = [55, 55, 65.4, 73.4, 82.4, 82.4, 73.4, 65.4];
        this.playRadioBass(bassNotes[s % bassNotes.length], 0.18);
        // Chords on bar quarters
        if (s % 4 === 0) {
          this.playRadioChords([220, 277.18, 329.63]);
        }
        break;
      }
      case 'POP_MELAYU': {
        // Gentle acoustic arpeggio
        const popNotes = [196, 246.94, 293.66, 392.0, 329.63, 293.66, 246.94, 196];
        this.playRadioPluck(popNotes[s % popNotes.length], 'sine', 0.22, 0.05);
        if (s === 0 || s === 8) {
          this.playRadioBass(98, 0.25);
        }
        break;
      }
      case 'BERITA_KOTA': {
        // Radio jingle and talk chatter static
        if (s === 0) {
          this.playRadioMelody(587.33, 'triangle', 0.08, 0.05);
        } else if (s === 2) {
          this.playRadioMelody(783.99, 'triangle', 0.1, 0.05);
        } else if (s % 3 === 0) {
          this.playRadioStaticBlip();
        }
        break;
      }
    }
  }

  private playRadioBass(freq: number, duration: number) {
    if (!this.ctx || !this.radioGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.75, this.ctx.currentTime + duration);

      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 160;

      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(f);
      f.connect(gain);
      gain.connect(this.radioGain);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // ignore
    }
  }

  private playRadioMelody(freq: number, type: OscillatorType, duration: number, vol = 0.06) {
    if (!this.ctx || !this.radioGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.radioGain);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // ignore
    }
  }

  private playRadioPluck(freq: number, type: OscillatorType, duration: number, vol = 0.05) {
    if (!this.ctx || !this.radioGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.radioGain);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // ignore
    }
  }

  private playRadioChords(freqs: number[]) {
    if (!this.ctx || !this.radioGain) return;
    try {
      freqs.forEach((f) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.025, this.ctx!.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx!.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(this.radioGain!);
        osc.start();
        osc.stop(this.ctx!.currentTime + 0.35);
      });
    } catch {
      // ignore
    }
  }

  private playRadioStaticBlip() {
    if (!this.ctx || !this.radioGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 350 + Math.random() * 200;
      gain.gain.setValueAtTime(0.015, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(this.radioGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.04);
    } catch {
      // ignore
    }
  }

  // Interactive Game SFX
  public playHonk(isMotor = false) {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isMotor ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(isMotor ? 480 : 320, now);
      if (!isMotor) {
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.22);
      }
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isMotor ? 0.16 : 0.24));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + (isMotor ? 0.16 : 0.24));
    } catch {
      // ignore
    }
  }

  public playCrash() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      // White noise crash crunch
      const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.25, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.3));
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
    } catch {
      // ignore
    }
  }

  public playTireSkid() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1100, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.14);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.14);
    } catch {
      // ignore
    }
  }

  public playRefuel() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      // Liquid pouring sound
      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400 + i * 120 + Math.random() * 80, now + i * 0.08);
        gain.gain.setValueAtTime(0.04, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.1);
      }
    } catch {
      // ignore
    }
  }

  public playJobSuccess() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.18);
      });
    } catch {
      // ignore
    }
  }

  public playDoor() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.linearRampToValueAtTime(540, now + 0.12);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // ignore
    }
  }

  public playClick() {
    this.playTone(520, 'sine', 0.04, 0.04);
  }

  public playPickup() {
    this.playTone(880, 'triangle', 0.08, 0.07);
  }

  public playBuy() {
    this.playJobSuccess();
  }

  public playCash() {
    this.playBuy();
  }

  public playVehicleDoor() {
    this.playTone(180, 'square', 0.12, 0.05);
  }

  private playTone(freq: number, type: OscillatorType, duration: number, vol = 0.05) {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // ignore
    }
  }
}

export const soundEngine = new SoundEngine();
