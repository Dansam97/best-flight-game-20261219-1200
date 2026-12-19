"use strict";
/* Saffron Sky Courier sound: every noise is synthesized with WebAudio.
   A puttering radial engine, slipstream wind, lantern chimes and soft
   wooden thuds. Nothing is loaded, so the game plays fully offline. */
window.Sky = window.Sky || {};

Sky.audio = (function () {
  var ctx = null, master = null, engineOsc = null, engineSub = null;
  var engineGain = null, windGain = null, windFilter = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);

    var engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass"; engineFilter.frequency.value = 520; engineFilter.Q.value = 2.2;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc = ctx.createOscillator(); engineOsc.type = "sawtooth"; engineOsc.frequency.value = 62;
    engineSub = ctx.createOscillator(); engineSub.type = "square"; engineSub.frequency.value = 31;
    var subGain = ctx.createGain(); subGain.gain.value = 0.55;
    engineOsc.connect(engineFilter); engineSub.connect(subGain); subGain.connect(engineFilter);
    engineFilter.connect(engineGain); engineGain.connect(master);
    engineOsc.start(); engineSub.start();

    var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; data[i] = last * 3.2; }
    var wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
    windFilter = ctx.createBiquadFilter(); windFilter.type = "bandpass";
    windFilter.frequency.value = 700; windFilter.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    wind.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
    wind.start();
    return true;
  }

  function tone(freq, at, dur, type, vol, glideTo) {
    if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.16, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }

  function noiseBurst(dur, vol, freq) {
    if (!ctx) return;
    var len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq || 420;
    var g = ctx.createGain(); g.gain.value = vol || 0.3;
    src.connect(f); f.connect(g); g.connect(master); src.start();
  }

  return {
    unlock: ensure,
    setMuted: function (m) { muted = m; if (master) master.gain.value = m ? 0 : 0.8; return muted; },
    isMuted: function () { return muted; },
    /* Called every frame while flying: engine note follows the throttle,
       wind follows airspeed, so speed is something you can hear. */
    flight: function (throttle, speedKt, flying) {
      if (!ctx) return;
      var t = ctx.currentTime, rpm = 46 + throttle * 88 + speedKt * 0.12;
      engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
      engineSub.frequency.setTargetAtTime(rpm / 2, t, 0.08);
      engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.075 : 0, t, 0.12);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.16, speedKt / 900) : 0, t, 0.15);
      windFilter.frequency.setTargetAtTime(420 + speedKt * 5.2, t, 0.2);
    },
    ring: function (streak) { var base = 660 + Math.min(streak, 8) * 55; tone(base, 0, 0.5, "sine", 0.2); tone(base * 1.5, 0.07, 0.55, "sine", 0.15); tone(base * 2, 0.14, 0.6, "triangle", 0.1); },
    miss: function () { tone(220, 0, 0.35, "triangle", 0.14, 164); },
    scrape: function () { noiseBurst(0.28, 0.22, 900); tone(96, 0, 0.3, "sine", 0.2, 58); },
    crash: function () { noiseBurst(0.9, 0.5, 300); tone(70, 0, 1.0, "sine", 0.34, 34); },
    touchdown: function () { noiseBurst(0.22, 0.18, 520); tone(196, 0.02, 0.4, "triangle", 0.14); },
    fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.13, 0.65, "triangle", 0.18); }); },
    stall: function () { tone(880, 0, 0.14, "square", 0.05); tone(880, 0.19, 0.14, "square", 0.05); },
    click: function () { tone(740, 0, 0.09, "triangle", 0.1); }
  };
})();
