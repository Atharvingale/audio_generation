// Procedural Web Audio API soundscape generator for cabin fireplace crackle and frozen wind.
// Zero external audio URLs; runs entirely in-browser.

export class CabinAmbienceEngine {
  private ctx: AudioContext | null = null;
  private fireGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private fireNode: AudioNode | null = null;
  private windNode: AudioNode | null = null;
  private crackleTimer: number | null = null;
  private running = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public start(fireLevel: number, windLevel: number) {
    const ctx = this.ensureContext();
    if (this.running) {
      this.setLevels(fireLevel, windLevel);
      return;
    }

    this.running = true;

    // 1. Fireplace Warm Rumble (low-passed brown/pink noise)
    const bufferSize = ctx.sampleRate * 4;
    const rumbleBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const rumbleData = rumbleBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      rumbleData[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = rumbleData[i];
      rumbleData[i] *= 3.2;
    }

    const fireSource = ctx.createBufferSource();
    fireSource.buffer = rumbleBuffer;
    fireSource.loop = true;

    const fireFilter = ctx.createBiquadFilter();
    fireFilter.type = "lowpass";
    fireFilter.frequency.value = 340;

    this.fireGain = ctx.createGain();
    this.fireGain.gain.value = fireLevel * 0.28;

    fireSource.connect(fireFilter);
    fireFilter.connect(this.fireGain);
    this.fireGain.connect(ctx.destination);
    fireSource.start();
    this.fireNode = fireSource;

    // Periodic gentle wood crackles
    this.crackleTimer = window.setInterval(() => {
      if (!this.running || !this.ctx || !this.fireGain) return;
      if (this.fireGain.gain.value < 0.005) return;
      if (Math.random() > 0.45) return;

      const popDur = 0.018 + Math.random() * 0.025;
      const popBuf = this.ctx.createBuffer(
        1,
        Math.floor(this.ctx.sampleRate * popDur),
        this.ctx.sampleRate
      );
      const ch = popBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        const env = Math.pow(1 - i / ch.length, 3);
        ch[i] = (Math.random() * 2 - 1) * env * 0.65;
      }

      const popSrc = this.ctx.createBufferSource();
      popSrc.buffer = popBuf;

      const popFilter = this.ctx.createBiquadFilter();
      popFilter.type = "bandpass";
      popFilter.frequency.value = 1400 + Math.random() * 2400;
      popFilter.Q.value = 1.8;

      const popGain = this.ctx.createGain();
      popGain.gain.value = 0.35 + Math.random() * 0.4;

      popSrc.connect(popFilter);
      popFilter.connect(popGain);
      popGain.connect(this.fireGain);
      popSrc.start();
    }, 190);

    // 2. Frozen Forest Wind (slowly modulated bandpass noise)
    const windBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const windData = windBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      windData[i] = Math.random() * 2 - 1;
    }

    const windSource = ctx.createBufferSource();
    windSource.buffer = windBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 420;
    windFilter.Q.value = 3.6;

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    lfo.start();

    this.windGain = ctx.createGain();
    this.windGain.gain.value = windLevel * 0.14;

    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(ctx.destination);
    windSource.start();
    this.windNode = windSource;
  }

  public setLevels(fireLevel: number, windLevel: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.fireGain) {
      this.fireGain.gain.setTargetAtTime(fireLevel * 0.28, now, 0.08);
    }
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(windLevel * 0.14, now, 0.08);
    }
  }

  public stop() {
    this.running = false;
    if (this.crackleTimer !== null) {
      clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    try {
      if (this.fireNode && "stop" in this.fireNode) {
        (this.fireNode as AudioBufferSourceNode).stop();
      }
      if (this.windNode && "stop" in this.windNode) {
        (this.windNode as AudioBufferSourceNode).stop();
      }
    } catch {
      // Ignore already stopped nodes
    }
    this.fireNode = null;
    this.windNode = null;
    this.fireGain = null;
    this.windGain = null;
  }
}
