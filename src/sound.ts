// A deep, slowly breathing drone for the aquarium. It swells and whooshes with
// the vortex, beats softly between the ears, and answers each feeding with a
// little falling bloop that echoes away.

export type Soundscape = {
  context: AudioContext;
  gain: GainNode;
  update(time: number, vortex: number): void;
  bloop(): void;
  surge(): void;
};

export function createSoundscape(): Soundscape {
  const context = new AudioContext();
  const now = context.currentTime;
  const gain = context.createGain(); gain.gain.value = 0;
  const compressor = context.createDynamicsCompressor();
  gain.connect(compressor); compressor.connect(context.destination);

  // Long echo with a darkening feedback loop: a cheap cave of reverb.
  const echoIn = context.createGain(); echoIn.gain.value = .5;
  const delay = context.createDelay(2); delay.delayTime.value = .43;
  const feedback = context.createGain(); feedback.gain.value = .58;
  const damp = context.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 1800;
  echoIn.connect(delay); delay.connect(damp); damp.connect(feedback); feedback.connect(delay); damp.connect(gain);

  // Resonant filter over the drone; a slow LFO and the vortex both sweep it.
  const filter = context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420; filter.Q.value = 7;
  const filterLfo = context.createOscillator(); filterLfo.frequency.value = .045;
  const filterDepth = context.createGain(); filterDepth.gain.value = 260;
  filterLfo.connect(filterDepth); filterDepth.connect(filter.frequency); filterLfo.start(now);
  filter.connect(gain); filter.connect(echoIn);

  const voice = (type: OscillatorType, frequency: number, level: number, destination: AudioNode, wobble = 0) => {
    const osc = context.createOscillator(); osc.type = type; osc.frequency.value = frequency;
    const amp = context.createGain(); amp.gain.value = level;
    if (wobble) {
      const lfo = context.createOscillator(); lfo.frequency.value = wobble;
      const depth = context.createGain(); depth.gain.value = level * .8;
      lfo.connect(depth); depth.connect(amp.gain); lfo.start(now);
    }
    osc.connect(amp); amp.connect(destination); osc.start(now);
    return osc;
  };
  // Detuned saws for the low body, a fifth above, and a sine sub.
  const body = [voice('sawtooth', 55, .07, filter), voice('sawtooth', 55.35, .07, filter), voice('sawtooth', 82.6, .04, filter, .06)];
  voice('sine', 41.2, .22, gain);
  // Airy chord that fades in and out on its own clock.
  [220, 277.18, 329.63, 415.3].forEach((frequency, i) => voice('triangle', frequency, .025, filter, .05 + i * .021));
  // Binaural pair: 110 Hz left, 114 Hz right, a slow beat between the ears.
  for (const [frequency, side] of [[110, -1], [114, 1]] as const) {
    const pan = context.createStereoPanner(); pan.pan.value = side; pan.connect(gain);
    voice('sine', frequency, .06, pan);
  }
  // Glassy shimmer that only lives in the echo.
  voice('sine', 1318.5, .012, echoIn, .11); voice('sine', 1975.5, .008, echoIn, .07);

  // Filtered noise for the rushing water of the vortex.
  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource(); source.buffer = noise; source.loop = true;
  const band = context.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 3; band.frequency.value = 500;
  const rush = context.createGain(); rush.gain.value = .006;
  source.connect(band); band.connect(rush); rush.connect(gain); rush.connect(echoIn); source.start(now);

  return {
    context, gain,
    update(time, vortex) {
      const t = context.currentTime, v = Math.min(vortex, 3) / 3;
      filter.frequency.setTargetAtTime(420 + v * 1100, t, .25);
      rush.gain.setTargetAtTime(.006 + v * .16, t, .2);
      band.frequency.setTargetAtTime(380 + (Math.sin(time * 1.7) * .5 + .5) * (300 + v * 1800), t, .1);
      const bend = 1 + v * .06 * Math.sin(time * 2.3);
      body.forEach((osc, i) => osc.detune.setTargetAtTime((bend - 1) * 1200 + i * 3, t, .2));
    },
    bloop() {
      const t = context.currentTime;
      const osc = context.createOscillator(); osc.type = 'sine';
      osc.frequency.setValueAtTime(760 + Math.random() * 300, t);
      osc.frequency.exponentialRampToValueAtTime(150, t + .45);
      const amp = context.createGain(); amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(.18, t + .02); amp.gain.exponentialRampToValueAtTime(.001, t + .6);
      osc.connect(amp); amp.connect(gain); amp.connect(echoIn); osc.start(t); osc.stop(t + .7);
    },
    surge() {
      const t = context.currentTime;
      const osc = context.createOscillator(); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(40, t); osc.frequency.exponentialRampToValueAtTime(220, t + 2.4);
      const sweep = context.createBiquadFilter(); sweep.type = 'lowpass'; sweep.Q.value = 10;
      sweep.frequency.setValueAtTime(120, t); sweep.frequency.exponentialRampToValueAtTime(2400, t + 2.4);
      const amp = context.createGain(); amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(.09, t + .6); amp.gain.exponentialRampToValueAtTime(.001, t + 3.2);
      osc.connect(sweep); sweep.connect(amp); amp.connect(gain); amp.connect(echoIn); osc.start(t); osc.stop(t + 3.3);
    },
  };
}
