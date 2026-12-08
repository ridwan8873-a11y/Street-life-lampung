// Synthesized Web Audio API engine for Street Life: Lampung
// Zero external audio dependencies; safe under browser autoplay policies.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  private enabled = true;
  private volume = 0.6;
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

      // Continuous engine oscillator (muted until driving)
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 260;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.engineOsc.start();

      // Continuous siren oscillator (muted until police chase nearby)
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
      // Ignore audio failures on restricted devices
    }
  }

  public setConfig(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public updateContinuous(params: {
    driving: boolean;
    speedRatio: number;
    isMotor: boolean;
    isTruck: boolean;
    sirenActive: boolean;
    raining: boolean;
    timeSec: number;
  }) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.engineGain && this.engineOsc) {
      if (params.driving && this.enabled) {
        const baseFreq = params.isMotor ? 78 : params.isTruck ? 40 : 54;
        const maxBoost = params.isMotor ? 130 : params.isTruck ? 65 : 95;
        const targetFreq = baseFreq + Math.min(1.2, Math.abs(params.speedRatio)) * maxBoost;
        this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
        this.engineGain.gain.setTargetAtTime(
          0.045 + Math.min(1, Math.abs(params.speedRatio)) * 0.055,
          now,
          0.06
        );
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    if (this.sirenGain && this.sirenOsc) {
      if (params.sirenActive && this.enabled) {
        const sweep = 620 + Math.sin(params.timeSec * 7.5) * 240;
        this.sirenOsc.frequency.setTargetAtTime(sweep, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(0.045, now, 0.06);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.1);
      }
    }

    if (this.rainGain) {
      const targetRain = params.raining && this.enabled ? 0.055 : 0;
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.25);
    }
  }

  public playTone(freq: number, duration: number, type: OscillatorType = 'square', gainVal = 0.08, endFreq?: number) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playClick() {
    this.playTone(540, 0.05, 'triangle', 0.06, 720);
  }

  public playHorn(isTruck = false) {
    if (isTruck) {
      this.playTone(175, 0.28, 'sawtooth', 0.12, 165);
      this.playTone(220, 0.28, 'sawtooth', 0.09, 210);
    } else {
      this.playTone(390, 0.16, 'sawtooth', 0.1);
      this.playTone(495, 0.16, 'triangle', 0.08);
    }
  }

  public playCash() {
    this.playTone(880, 0.08, 'sine', 0.09);
    setTimeout(() => this.playTone(1318, 0.16, 'sine', 0.1), 70);
  }

  public playPickup() {
    this.playTone(520, 0.07, 'triangle', 0.08, 780);
  }

  public playCrash(intensity = 0.6) {
    const vol = Math.min(0.18, 0.05 + intensity * 0.12);
    this.playTone(120, 0.18, 'sawtooth', vol, 38);
  }

  public playMissionComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.22, 'triangle', 0.1), idx * 95);
    });
  }
}

export const soundEngine = new SoundEngine();
