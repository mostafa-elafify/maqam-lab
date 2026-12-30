/* Maqam Lab — audio engine
 *
 * Everything you hear is synthesised in the browser with the Web Audio API:
 * no samples, no audio files, no libraries. A plucked-string voice stands in
 * for the oud (a bright attack, a fast decay, a soft vibrato), and the drone
 * holds the tonic underneath the improvisation the way a qanun or an oud
 * player would hold a "buq" for a singer.
 *
 * Pitches are computed from cents, not from piano keys, so the quarter tones
 * of the maqam are played exactly where the wheel shows them.
 */
(function () {
  'use strict';

  var C4 = 261.6255653005986; // frequency of middle C, Hz

  function hz(cents) {
    return C4 * Math.pow(2, cents / 1200);
  }

  // A soft, slightly hollow spectrum for a plucked string.
  var waveCache = new WeakMap();

  function pluckWave(ctx) {
    var cached = waveCache.get(ctx);
    if (cached) return cached;
    var n = 14;
    var real = new Float32Array(n);
    var imag = new Float32Array(n);
    for (var i = 1; i < n; i++) {
      // odd harmonics a little stronger: closer to a plucked string than a saw
      var tilt = i % 2 === 1 ? 1 : 0.55;
      imag[i] = tilt / Math.pow(i, 1.25);
    }
    var w = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    waveCache.set(ctx, w);
    return w;
  }

  /* Schedule one plucked note on any AudioContext (live or offline). */
  function renderPluck(ctx, dest, cents, when, dur, vel) {
    var f = hz(cents);
    dur = Math.max(0.12, dur);
    vel = Math.max(0.02, Math.min(1, vel === undefined ? 0.8 : vel));

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.exponentialRampToValueAtTime(vel * 0.9, when + 0.006);
    env.gain.exponentialRampToValueAtTime(vel * 0.34, when + Math.min(0.22, dur * 0.4));
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.25);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.9;
    lp.frequency.setValueAtTime(Math.min(7200, f * 9), when);
    lp.frequency.exponentialRampToValueAtTime(Math.max(320, f * 2.1), when + Math.min(0.9, dur));

    var body = ctx.createOscillator();
    body.setPeriodicWave(pluckWave(ctx));
    body.frequency.setValueAtTime(f, when);

    var string = ctx.createOscillator();
    string.type = 'triangle';
    string.frequency.setValueAtTime(f, when);
    var stringGain = ctx.createGain();
    stringGain.gain.value = 0.35;

    // gentle vibrato, entering after the attack like a real pluck settles
    var vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    var vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, when);
    vibGain.gain.linearRampToValueAtTime(f * 0.0045, when + 0.25);

    vib.connect(vibGain);
    vibGain.connect(body.frequency);
    vibGain.connect(string.frequency);

    body.connect(lp);
    string.connect(stringGain);
    stringGain.connect(lp);
    lp.connect(env);
    env.connect(dest);

    var stop = when + dur + 0.32;
    body.start(when); string.start(when); vib.start(when);
    body.stop(stop); string.stop(stop); vib.stop(stop);
  }

  /* Karplus-ish "tick" used for the metronome-free rhythmic feel. */
  function renderNoise(ctx, dest, when, dur, vel) {
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var g = ctx.createGain();
    g.gain.value = vel;
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 0.8;
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(when);
  }

  function MaqamAudio() {
    this.ctx = null;
    this.master = null;
    this.drone = null;
    this.live = [];
    this.startAt = 0;
    this.timer = null;
  }

  MaqamAudio.prototype.ensure = function () {
    if (!this.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      var comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 3;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  };

  MaqamAudio.prototype.now = function () {
    return this.ensure().currentTime;
  };

  /* one note, right now (used by the wheel and the keyboard) */
  MaqamAudio.prototype.note = function (cents, dur, vel) {
    var ctx = this.ensure();
    var t = ctx.currentTime + 0.02;
    renderPluck(ctx, this.master, cents, t, dur || 0.9, vel === undefined ? 0.75 : vel);
  };

  /* play a list of {t, cents, dur, vel} with absolute offsets from `delay` */
  MaqamAudio.prototype.play = function (notes, delay) {
    var ctx = this.ensure();
    this.stopAll();
    var t0 = ctx.currentTime + (delay === undefined ? 0.12 : delay);
    this.startAt = t0;
    var self = this;
    notes.forEach(function (n) {
      renderPluck(ctx, self.master, n.cents, t0 + n.t, n.dur, n.vel);
    });
    this.notes = notes;
    this.length = notes.length ? notes[notes.length - 1].t + notes[notes.length - 1].dur : 0;
    return t0;
  };

  /* elapsed seconds since the last play() started (negative before it begins) */
  MaqamAudio.prototype.elapsed = function () {
    if (!this.ctx) return 0;
    return this.ctx.currentTime - this.startAt;
  };

  MaqamAudio.prototype.stopAll = function () {
    // nodes are short-lived and self-stopping; cutting the master would clip
    // the drone too, so we simply drop the schedule and let tails ring out.
    this.notes = [];
    this.length = 0;
  };

  MaqamAudio.prototype.setDrone = function (cents, on) {
    var ctx = this.ensure();
    if (this.drone) {
      var old = this.drone;
      old.gain.gain.cancelScheduledValues(ctx.currentTime);
      old.gain.gain.setValueAtTime(old.gain.gain.value, ctx.currentTime);
      old.gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      setTimeout(function () {
        try { old.osc1.stop(); old.osc2.stop(); } catch (e) {}
      }, 600);
      this.drone = null;
    }
    if (!on) return;

    var gain = ctx.createGain();
    gain.gain.value = 0.0001;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    var osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = hz(cents - 1200);
    var osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.value = hz(cents - 1200 + 700);
    var g2 = ctx.createGain();
    g2.gain.value = 0.6;
    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.18;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    osc1.connect(lp);
    osc2.connect(g2); g2.connect(lp);
    lp.connect(gain);
    gain.connect(this.master);
    osc1.start(); osc2.start(); lfo.start();
    gain.gain.linearRampToValueAtTime(0.075, ctx.currentTime + 1.2);
    this.drone = { gain: gain, osc1: osc1, osc2: osc2, lfo: lfo };
  };

  MaqamAudio.prototype.isDroneOn = function () {
    return !!this.drone;
  };

  /* Render a note list to a 16-bit mono WAV Blob, offline, for download. */
  MaqamAudio.prototype.toWav = function (notes, tail) {
    var seconds = 0;
    notes.forEach(function (n) { seconds = Math.max(seconds, n.t + n.dur); });
    seconds += tail === undefined ? 1.6 : tail;
    var sr = 44100;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var off = new OAC(1, Math.ceil(seconds * sr), sr);
    var bus = off.createGain();
    bus.gain.value = 0.85;
    bus.connect(off.destination);
    notes.forEach(function (n) {
      renderPluck(off, bus, n.cents, n.t + 0.05, n.dur, n.vel);
    });
    return off.startRendering().then(function (buffer) {
      return encodeWav(buffer);
    });
  };

  function encodeWav(buffer) {
    var data = buffer.getChannelData(0);
    var len = data.length;
    var bytes = new ArrayBuffer(44 + len * 2);
    var view = new DataView(bytes);
    function str(off, s) {
      for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    }
    str(0, 'RIFF');
    view.setUint32(4, 36 + len * 2, true);
    str(8, 'WAVE');
    str(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, buffer.sampleRate, true);
    view.setUint32(28, buffer.sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    str(36, 'data');
    view.setUint32(40, len * 2, true);
    var off = 44;
    for (var i = 0; i < len; i++) {
      var s = Math.max(-1, Math.min(1, data[i]));
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
    return new Blob([view], { type: 'audio/wav' });
  }

  window.MaqamAudio = MaqamAudio;
  window.maqamHz = hz;
  window.renderPluck = renderPluck;
  window.renderNoise = renderNoise;
})();
