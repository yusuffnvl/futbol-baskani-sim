/* ==========================================================================
   KULÜP BAŞKANI 26/27 — HİBRİT SES MOTORU (MP3 + WEB AUDIO API YEDEK)
   ========================================================================== */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'kb_sfx_muted';
  var muted = false;
  try {
    muted = localStorage.getItem(STORAGE_KEY) === '1';
  } catch (e) {}

  var ctx = null;
  var crowdNode = null;
  var crowdAudio = null;
  var crowdActive = false;

  // audio/ klasöründeki MP3 dosya eşleşmeleri
  var MP3_MAP = {
    crowd:   { src: 'audio/crowd.mp3',   vol: 0.26, loop: true },
    goal:    { src: 'audio/goal.mp3',    vol: 0.82 },
    whistle: { src: 'audio/whistle.mp3', vol: 0.65 },
    ohhh:    { src: 'audio/ohhh.mp3',    vol: 0.65 },
    post:    { src: 'audio/post.mp3',    vol: 0.78 },
    var:     { src: 'audio/var.mp3',     vol: 0.65 },
    cash:    { src: 'audio/cash.mp3',    vol: 0.68 },
    shutter: { src: 'audio/shutter.mp3', vol: 0.52 }
  };

  var ALIASES = {
    flash: 'shutter'
  };

  var mp3Cache = {};
  var mp3Ready = {};
  var mp3Failed = {};

  function resolveKey(key) {
    return ALIASES[key] || key;
  }

  function initMp3Preload() {
    Object.keys(MP3_MAP).forEach(function (key) {
      var cfg = MP3_MAP[key];
      var a = new Audio();
      a.preload = 'auto';
      a.loop = !!cfg.loop;
      a.volume = cfg.vol;
      a.addEventListener('canplaythrough', function () {
        mp3Ready[key] = true;
      }, { once: true });
      a.addEventListener('error', function () {
        mp3Failed[key] = true;
      }, { once: true });
      a.src = cfg.src;
      mp3Cache[key] = a;
    });
  }

  function getCtx() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx, durationSec) {
    var sr = audioCtx.sampleRate;
    var len = Math.floor(sr * durationSec);
    var buf = audioCtx.createBuffer(1, len, sr);
    var data = buf.getChannelData(0);
    var lastOut = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      data[i] = (lastOut + (0.04 * white)) / 1.04;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    return buf;
  }

  // ==========================================================================
  // WEB AUDIO API SENTEZLEYİCİLER (MP3 YOKSA OTOMATİK DEVREYE GİRER)
  // ==========================================================================
  var SYNTH = {
    // 1. Hakem Düdüğü
    whistle: function (c, vol) {
      var now = c.currentTime;
      var osc1 = c.createOscillator();
      var osc2 = c.createOscillator();
      var lfo = c.createOscillator();
      var lfoGain = c.createGain();
      var gain = c.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(2850, now);
      osc2.frequency.setValueAtTime(3020, now);

      lfo.frequency.setValueAtTime(34, now);
      lfoGain.gain.setValueAtTime(110, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22 * vol, now + 0.03);
      gain.gain.setValueAtTime(0.20 * vol, now + 0.34);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(c.destination);

      osc1.start(now); osc2.start(now); lfo.start(now);
      osc1.stop(now + 0.48); osc2.stop(now + 0.48); lfo.stop(now + 0.48);
    },

    // 2. Direk Çarpması
    post: function (c, vol) {
      var now = c.currentTime;
      [290, 645, 1190].forEach(function (freq, idx) {
        var osc = c.createOscillator();
        var g = c.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.45);
        g.gain.setValueAtTime((idx === 0 ? 0.35 : 0.16) * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (idx === 0 ? 0.45 : 0.32));
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.48);
      });
    },

    // 3. VAR Uyarısı
    var: function (c, vol) {
      var now = c.currentTime;
      [659.25, 987.77].forEach(function (freq, idx) {
        var start = now + idx * 0.14;
        var osc = c.createOscillator();
        var g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.22 * vol, start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    },

    // 4. Kamera Deklanşör / Flaş Sesi
    shutter: function (c, vol) {
      var now = c.currentTime;
      var src = c.createBufferSource();
      src.buffer = createNoiseBuffer(c, 0.08);
      var filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2200, now);
      var g = c.createGain();
      g.gain.setValueAtTime(0.32 * vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      src.connect(filter);
      filter.connect(g);
      g.connect(c.destination);
      src.start(now);
      src.stop(now + 0.075);
    },

    // 5. Para / Prim / Transfer Sesi
    cash: function (c, vol) {
      var now = c.currentTime;
      [1567.98, 2093.0, 2637.02].forEach(function (freq, idx) {
        var start = now + idx * 0.075;
        var osc = c.createOscillator();
        var g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.20 * vol, start + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(start);
        osc.stop(start + 0.35);
      });
    },

    // 6. Kaçan Pozisyon / Kurtarış Tribün Tepkisi ("Ohhh")
    ohhh: function (c, vol) {
      var now = c.currentTime;
      var src = c.createBufferSource();
      src.buffer = createNoiseBuffer(c, 1.1);
      var filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(760, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.95);
      filter.Q.value = 1.6;

      var g = c.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.34 * vol, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

      src.connect(filter);
      filter.connect(g);
      g.connect(c.destination);
      src.start(now);
      src.stop(now + 1.1);
    },

    // 7. Gol Sevinci
    goal: function (c, vol) {
      var now = c.currentTime;
      var src = c.createBufferSource();
      src.buffer = createNoiseBuffer(c, 1.8);
      var filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.linearRampToValueAtTime(1150, now + 0.35);
      filter.frequency.linearRampToValueAtTime(680, now + 1.6);
      filter.Q.value = 0.8;

      var g = c.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.45 * vol, now + 0.16);
      g.gain.setValueAtTime(0.38 * vol, now + 0.9);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.75);

      src.connect(filter);
      filter.connect(g);
      g.connect(c.destination);
      src.start(now);
      src.stop(now + 1.8);

      [523.25, 659.25, 783.99].forEach(function (freq) {
        var osc = c.createOscillator();
        var og = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        og.gain.setValueAtTime(0.001, now);
        og.gain.linearRampToValueAtTime(0.09 * vol, now + 0.05);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        osc.connect(og);
        og.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.9);
      });
    }
  };

  function play(rawKey, volMult) {
    if (muted) return;
    var key = resolveKey(rawKey);
    var mult = typeof volMult === 'number' ? volMult : 1.0;

    if (mp3Ready[key] && !mp3Failed[key] && mp3Cache[key]) {
      try {
        var clone = mp3Cache[key].cloneNode();
        clone.volume = Math.max(0, Math.min(1, (MP3_MAP[key].vol || 0.7) * mult));
        var p = clone.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function () { playSynth(key, mult); });
        }
        return;
      } catch (e) {}
    }

    playSynth(key, mult);
  }

  function playSynth(key, mult) {
    var fn = SYNTH[key];
    if (!fn) return;
    var c = getCtx();
    if (!c) return;
    try {
      fn(c, mult || 1.0);
    } catch (e) {}
  }

  // ==========================================================================
  // STADYUM UĞULTUSU (MAÇ BOYU ARKA PLANDA DÖNER)
  // ==========================================================================
  function startCrowd(isDerby) {
    stopCrowd();
    crowdActive = true;
    if (muted) return;

    var vol = isDerby ? 0.36 : 0.22;

    if (mp3Ready.crowd && !mp3Failed.crowd && mp3Cache.crowd) {
      try {
        crowdAudio = mp3Cache.crowd;
        crowdAudio.currentTime = 0;
        crowdAudio.loop = true;
        crowdAudio.volume = vol;
        crowdAudio.play().catch(function () { startSynthCrowd(isDerby); });
        return;
      } catch (e) {}
    }
    startSynthCrowd(isDerby);
  }

  function startSynthCrowd(isDerby) {
    var c = getCtx();
    if (!c) return;
    try {
      var src = c.createBufferSource();
      src.buffer = createNoiseBuffer(c, 4.0);
      src.loop = true;

      var filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = isDerby ? 560 : 440;
      filter.Q.value = 0.9;

      var gain = c.createGain();
      gain.gain.value = isDerby ? 0.11 : 0.07;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start();
      crowdNode = { src: src, gain: gain };
    } catch (e) {}
  }

  function stopCrowd() {
    crowdActive = false;
    if (crowdAudio) {
      try { crowdAudio.pause(); crowdAudio.currentTime = 0; } catch (e) {}
      crowdAudio = null;
    }
    if (crowdNode) {
      try { crowdNode.src.stop(); } catch (e) {}
      crowdNode = null;
    }
  }

  // Maç içi olayları otomatik sese çevir
  function playMatchEvent(ev) {
    if (!ev || muted) return;
    if (ev.type === 'goal') {
      play('goal');
    } else if (ev.type === 'woodwork') {
      play('post');
    } else if (ev.type === 'save' || ev.type === 'chance' || ev.type === 'penalty') {
      play('ohhh', ev.type === 'chance' ? 0.75 : 1.0);
    } else if (ev.type === 'var') {
      play('var');
    } else if (ev.type === 'yellow' || ev.type === 'red') {
      play('whistle', 0.85);
    } else if (ev.label === "0'" || ev.label === 'İY' || ev.label === 'MS') {
      play('whistle', 1.0);
    }
  }

  function isMuted() {
    return muted;
  }

  function setMuted(val) {
    muted = !!val;
    try { localStorage.setItem(STORAGE_KEY, muted ? '1' : '0'); } catch (e) {}
    if (muted) {
      if (crowdAudio) try { crowdAudio.pause(); } catch (e) {}
      if (crowdNode) try { crowdNode.src.stop(); crowdNode = null; } catch (e) {}
    } else if (crowdActive) {
      startCrowd(false);
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  initMp3Preload();

  global.GAME_SFX = {
    play: play,
    startCrowd: startCrowd,
    stopCrowd: stopCrowd,
    playMatchEvent: playMatchEvent,
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute
  };
})(window);