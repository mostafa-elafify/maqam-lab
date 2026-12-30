/* Maqam Lab — interface
 *
 * The wheel, the trace, the improvisation generator and the ear-training game.
 * No frameworks, no build step: everything here runs straight from the file.
 */
(function () {
  'use strict';

  var MAQAMAT = window.MAQAMAT;
  var NOTE_RING = window.NOTE_RING_24;
  var audio = new window.MaqamAudio();

  var state = {
    maqam: MAQAMAT[0],
    seed: 7,
    tempo: 1,
    drone: false,
    notes: [],
    startedAt: 0,
    raf: null,
    userSeq: [],
    lastUserAt: 0,
    quiz: null
  };

  /* ---------- helpers ---------- */

  function $(sel) { return document.querySelector(sel); }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* cents of degree `deg` (can leave the octave: 7 = octave, -1 = below tonic) */
  function pitchOf(m, deg) {
    var oct = Math.floor(deg / 7);
    var i = ((deg % 7) + 7) % 7;
    return m.root + m.degrees[i] + 1200 * oct;
  }

  function noteName(m, deg) {
    var i = ((deg % 7) + 7) % 7;
    return m.labels[i];
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- the wheel ---------- */

  var CX = 240, CY = 240;

  function polar(r, cents) {
    var a = (cents / 1200) * Math.PI * 2 - Math.PI / 2;
    return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  }

  function sectorPath(r1, r2, a0, a1) {
    var p0 = polar(r2, a0), p1 = polar(r2, a1);
    var p2 = polar(r1, a1), p3 = polar(r1, a0);
    var large = a1 - a0 > 600 ? 1 : 0;
    return 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) +
      ' A' + r2 + ' ' + r2 + ' 0 ' + large + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) +
      ' L' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2) +
      ' A' + r1 + ' ' + r1 + ' 0 ' + large + ' 0 ' + p3[0].toFixed(2) + ' ' + p3[1].toFixed(2) + ' Z';
  }

  function buildWheel() {
    var m = state.maqam;
    var svg = [];
    svg.push('<svg id="wheel-svg" viewBox="0 0 480 480" role="img" aria-label="The octave as 24 quarter tones, with the notes of ' + m.en + ' highlighted">');

    // 24 quarter-tone sectors
    for (var i = 0; i < 24; i++) {
      var a0 = i * 50, a1 = a0 + 50;
      var isDegree = m.degrees.indexOf(i * 50) !== -1;
      var isTonic = (i * 50) === m.degrees[0];
      var cls = 'ring-seg' + (isDegree ? ' deg' : '') + (isTonic ? ' tonic' : '');
      svg.push('<path class="' + cls + '" data-cents="' + (i * 50) + '" d="' + sectorPath(150, 196, a0, a1) + '"></path>');
    }

    // hairline separators every quarter tone, longer every semitone
    for (var j = 0; j < 24; j++) {
      var p1 = polar(150, j * 50), p2 = polar(j % 2 === 0 ? 200 : 190, j * 50);
      svg.push('<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" class="tick"></line>');
    }

    // names: the 12 semitones outside, the maqam degrees in gold inside
    for (var k = 0; k < 24; k += 2) {
      var lp = polar(215, k * 50);
      svg.push('<text class="ring-label" x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 4).toFixed(1) + '">' + NOTE_RING[k] + '</text>');
    }

    m.degrees.forEach(function (c, idx) {
      if (idx === 7) return;
      var lp2 = polar(172, c);
      svg.push('<text class="deg-label" x="' + lp2[0].toFixed(1) + '" y="' + (lp2[1] + 4).toFixed(1) + '">' + m.labels[idx] + '</text>');
    });

    // needle
    svg.push('<g id="needle"><line x1="' + CX + '" y1="' + CY + '" x2="' + CX + '" y2="' + (CY - 146) + '" class="needle-line"></line>' +
      '<circle cx="' + CX + '" cy="' + (CY - 146) + '" r="5" class="needle-dot"></circle></g>');

    // centre
    svg.push('<circle cx="' + CX + '" cy="' + CY + '" r="120" class="hub"></circle>');
    svg.push('<text id="hub-ar" class="hub-ar" x="' + CX + '" y="' + (CY - 6) + '">' + m.ar + '</text>');
    svg.push('<text id="hub-en" class="hub-en" x="' + CX + '" y="' + (CY + 18) + '">' + m.en.toUpperCase() + '</text>');
    svg.push('<text id="hub-note" class="hub-note" x="' + CX + '" y="' + (CY + 52) + '"></text>');
    svg.push('</svg>');

    var stage = $('#wheel-stage');
    stage.innerHTML = svg.join('');

    // clicking a sector plays that pitch (a way to hear the quarter tones themselves)
    stage.querySelectorAll('.ring-seg').forEach(function (node) {
      node.addEventListener('click', function () {
        var cents = parseInt(node.getAttribute('data-cents'), 10);
        audio.note(cents, 1.0, 0.7);
        flashNote(cents);
      });
    });
  }

  function flashNote(cents) {
    var hub = $('#hub-note');
    if (!hub) return;
    hub.textContent = NOTE_RING[(Math.round(cents / 50) % 24 + 24) % 24] + '  ' + Math.round(cents) + '¢';
  }

  function setNeedle(cents, label) {
    var g = $('#needle');
    if (!g) return;
    var deg = (cents / 1200) * 360;
    g.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' ' + CX + ' ' + CY + ')');
    var hub = $('#hub-note');
    if (hub && label) hub.textContent = label;
  }

  /* ---------- the trace ---------- */

  var canvas = null, ctx2d = null;

  function sizeCanvas() {
    canvas = $('#trace');
    if (!canvas) return;
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx2d = canvas.getContext('2d');
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawTrace(notes, elapsed) {
    if (!ctx2d) return;
    var w = canvas.clientWidth, h = canvas.clientHeight;
    ctx2d.clearRect(0, 0, w, h);
    if (!notes || !notes.length) {
      ctx2d.fillStyle = 'rgba(168,155,181,0.55)';
      ctx2d.font = '13px "Segoe UI", system-ui, sans-serif';
      ctx2d.fillText('اضغط «سمّع السلم» أو «ولّد تقسيم» عشان تشوف نغمة السلم على الرسم.  Press play to draw the phrase.', 16, h / 2);
      return;
    }
    var tMax = 0, lo = Infinity, hi = -Infinity;
    notes.forEach(function (n) {
      tMax = Math.max(tMax, n.t + n.dur);
      lo = Math.min(lo, n.cents);
      hi = Math.max(hi, n.cents);
    });
    var pad = 70;
    lo -= pad; hi += pad;
    var left = 34, right = 12, top = 14, bottom = 22;
    var x = function (t) { return left + (t / tMax) * (w - left - right); };
    var y = function (c) { return top + (1 - (c - lo) / (hi - lo)) * (h - top - bottom); };

    // octave guides
    var m = state.maqam;
    ctx2d.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx2d.lineWidth = 1;
    [0, 1, 2, 3, 4, 5, 6].forEach(function (d) {
      var c = pitchOf(m, d);
      if (c < lo || c > hi) return;
      ctx2d.beginPath();
      ctx2d.moveTo(left, y(c));
      ctx2d.lineTo(w - right, y(c));
      ctx2d.stroke();
      ctx2d.fillStyle = 'rgba(168,155,181,0.5)';
      ctx2d.font = '10px "Segoe UI", system-ui, sans-serif';
      ctx2d.fillText(noteName(m, d), 6, y(c) + 3);
    });

    // phrase
    notes.forEach(function (n) {
      var x0 = x(n.t), x1 = x(n.t + n.dur * 0.92);
      var yy = y(n.cents);
      var done = elapsed > n.t;
      ctx2d.strokeStyle = done ? 'rgba(227,176,75,0.95)' : 'rgba(227,176,75,0.35)';
      ctx2d.lineWidth = 3;
      ctx2d.lineCap = 'round';
      ctx2d.beginPath();
      ctx2d.moveTo(x0, yy);
      ctx2d.lineTo(x1, yy);
      ctx2d.stroke();
    });

    // playhead
    if (elapsed >= 0 && elapsed <= tMax) {
      var px = x(elapsed);
      ctx2d.strokeStyle = 'rgba(79,179,165,0.85)';
      ctx2d.lineWidth = 1.5;
      ctx2d.beginPath();
      ctx2d.moveTo(px, top);
      ctx2d.lineTo(px, h - bottom);
      ctx2d.stroke();
    }
  }

  /* ---------- phrase builders ---------- */

  function scaleNotes(m, tempo) {
    var notes = [];
    var t = 0;
    var step = 0.6 / tempo;
    var up = [0, 1, 2, 3, 4, 5, 6, 7];
    var down = [6, 5, 4, 3, 2, 1, 0];
    up.forEach(function (d) {
      notes.push({ t: t, cents: pitchOf(m, d), dur: step * 1.5, vel: 0.72, deg: d });
      t += step;
    });
    down.forEach(function (d) {
      notes.push({ t: t, cents: pitchOf(m, d), dur: step * 1.7, vel: 0.66, deg: d });
      t += step;
    });
    notes.push({ t: t, cents: pitchOf(m, 0), dur: 1.8, vel: 0.85, deg: 0 });
    return notes;
  }

  /* A short taqsim: settle on the tonic, climb to the ghammaz, dwell there,
   * come back down through the same ajnas, and land on the tonic.
   * The "sayr" (the way a maqam is allowed to move) is the point. */
  function taqsimNotes(m, seed, tempo) {
    var rnd = mulberry32(seed);
    var notes = [];
    var t = 0;
    var beat = 0.42 / tempo;

    function add(deg, dur, vel, grace) {
      if (grace && deg > 0) {
        notes.push({ t: Math.max(0, t - 0.07), cents: pitchOf(m, deg - 1), dur: 0.16, vel: 0.32, deg: deg - 1, grace: true });
      }
      notes.push({ t: t, cents: pitchOf(m, deg), dur: dur, vel: vel, deg: deg });
      t += dur;
    }

    // opening: settle on the tonic
    add(0, beat * 2.2, 0.82);
    add(1, beat * 0.8, 0.5);
    add(0, beat * 1.4, 0.62);
    add(2, beat * 0.7, 0.5);

    // climb to the ghammaz (fifth degree)
    var ghammaz = 4;
    var d = 2;
    while (d < ghammaz) {
      d = Math.min(ghammaz, d + (rnd() < 0.72 ? 1 : 2));
      add(d, beat * (0.7 + rnd() * 0.7), 0.55 + rnd() * 0.25, rnd() < 0.3);
    }

    // dwell on the ghammaz
    var dwell = 2 + Math.floor(rnd() * 3);
    for (var i = 0; i < dwell; i++) {
      add(ghammaz + (rnd() < 0.5 ? -1 : 1), beat * 0.5, 0.45 + rnd() * 0.15);
      add(ghammaz, beat * (0.8 + rnd() * 0.5), 0.6 + rnd() * 0.2);
    }

    // descend
    while (d > 0) {
      d = Math.max(0, d - (rnd() < 0.7 ? 1 : 2));
      add(d, beat * (0.6 + rnd() * 0.7), 0.5 + rnd() * 0.25, rnd() < 0.35);
    }

    // cadence
    add(1, beat * 0.6, 0.45);
    add(0, beat * 3.2, 0.88);
    return notes;
  }

  /* The answer to a phrase the visitor played: same contour, turned around,
   * resolved on the tonic. This is the "sawal wa jawab" (question and answer)
   * habit of Arabic improvisation, done with arithmetic instead of taste. */
  function answerNotes(m, userSeq, seed, tempo) {
    var rnd = mulberry32(seed);
    var notes = [];
    var t = 0;
    var beat = 0.4 / tempo;
    var contour = [];
    for (var i = 1; i < userSeq.length; i++) contour.push(userSeq[i] - userSeq[i - 1]);
    var d = userSeq.length ? userSeq[userSeq.length - 1] : 0;

    notes.push({ t: t, cents: pitchOf(m, d), dur: beat * 1.3, vel: 0.6, deg: d });
    t += beat * 1.4;

    contour.slice().reverse().forEach(function (iv) {
      d = Math.max(0, Math.min(7, d - iv));
      notes.push({ t: t, cents: pitchOf(m, d), dur: beat * 0.95, vel: 0.55, deg: d });
      t += beat;
      if (rnd() < 0.28 && d > 0) {
        notes.push({ t: t - 0.05, cents: pitchOf(m, d - 1), dur: 0.14, vel: 0.3, deg: d - 1, grace: true });
      }
    });

    notes.push({ t: t, cents: pitchOf(m, 0), dur: beat * 2.8, vel: 0.82, deg: 0 });
    return notes;
  }

  /* ---------- playback ---------- */

  function stop() {
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = null;
    state.notes = [];
    audio.stopAll();
    drawTrace([], 0);
    var hub = $('#hub-note');
    if (hub) hub.textContent = '';
  }

  function play(notes) {
    if (!notes.length) return;
    if (state.raf) cancelAnimationFrame(state.raf);
    state.notes = notes;
    var t0 = audio.play(notes, 0.15);
    state.startedAt = t0;

    var total = 0;
    notes.forEach(function (n) { total = Math.max(total, n.t + n.dur); });

    function frame() {
      var elapsed = audio.elapsed();
      drawTrace(notes, elapsed);
      var cur = null;
      for (var i = 0; i < notes.length; i++) {
        if (notes[i].t <= elapsed) cur = notes[i]; else break;
      }
      if (cur) setNeedle(cur.cents, noteName(state.maqam, cur.deg) + '  ' + Math.round(cur.cents - state.maqam.root) + '¢');
      highlightDegree(cur ? cur.deg : null);
      if (elapsed < total + 0.6) {
        state.raf = requestAnimationFrame(frame);
      } else {
        state.raf = null;
        highlightDegree(null);
      }
    }
    state.raf = requestAnimationFrame(frame);
  }

  function highlightDegree(deg) {
    var strip = $('#scale-strip');
    if (!strip) return;
    Array.prototype.forEach.call(strip.children, function (node, i) {
      node.classList.toggle('on', deg !== null && i === (((deg % 7) + 7) % 7));
    });
  }

  /* ---------- info panel ---------- */

  function renderInfo() {
    var m = state.maqam;
    $('#info-ar').textContent = m.ar;
    $('#info-en').textContent = m.en + ' · ' + m.family.en;
    $('#info-mood').innerHTML = m.mood.ar + ' <span>' + m.mood.en + '</span>';
    $('#info-note').textContent = m.note.ar + ' ' + m.note.en;
    $('#info-example').textContent = 'مثال مسموع: ' + m.example;

    var strip = $('#scale-strip');
    strip.innerHTML = '';
    for (var i = 0; i < 7; i++) {
      (function (idx) {
        var cents = m.degrees[idx];
        var node = el('button', { 'class': 'degree' + (idx === 0 ? ' tonic' : ''), type: 'button' });
        node.innerHTML = m.labels[idx] + '<span class="cents">+' + cents + '¢</span>';
        node.addEventListener('click', function () {
          playDegree(idx);
        });
        strip.appendChild(node);
      })(i);
    }
  }

  /* play a degree by hand, and remember it for the call-and-response */
  function playDegree(deg) {
    var m = state.maqam;
    audio.note(pitchOf(m, deg), 1.0, 0.75);
    setNeedle(pitchOf(m, deg), noteName(m, deg) + '  +' + m.degrees[deg] + '¢');
    highlightDegree(deg);
    var now = performance.now();
    if (now - state.lastUserAt > 1500) state.userSeq = [];
    state.lastUserAt = now;
    state.userSeq.push(deg);
    if (state.userSeq.length > 12) state.userSeq.shift();
    var btn = $('#btn-answer');
    if (btn) btn.disabled = state.userSeq.length < 2;
    setTimeout(function () { highlightDegree(null); }, 380);
  }

  function selectMaqam(m) {
    state.maqam = m;
    state.userSeq = [];
    var btn = $('#btn-answer');
    if (btn) btn.disabled = true;
    stop();
    Array.prototype.forEach.call($('#maqam-list').children, function (node) {
      node.setAttribute('aria-pressed', node.getAttribute('data-id') === m.id ? 'true' : 'false');
    });
    buildWheel();
    renderInfo();
    drawTrace([], 0);
    if (state.drone) audio.setDrone(pitchOf(m, 0), true);
    if (history.replaceState) history.replaceState(null, '', '#' + m.id);
  }

  /* ---------- quiz ---------- */

  function startQuiz() {
    var rnd = Math.random;
    var pick = MAQAMAT[Math.floor(rnd() * MAQAMAT.length)];
    var options = [pick];
    while (options.length < 4) {
      var cand = MAQAMAT[Math.floor(rnd() * MAQAMAT.length)];
      if (options.indexOf(cand) === -1) options.push(cand);
    }
    options.sort(function () { return rnd() - 0.5; });
    state.quiz = { answer: pick, options: options, answered: false, score: (state.quiz ? state.quiz.score : 0), total: (state.quiz ? state.quiz.total : 0) };
    renderQuiz();
    play(scaleNotes(pick, 1));
    $('#quiz-feedback').textContent = 'استمع للسلم، وبعدين اختار المقام. Listen, then pick the maqam.';
    $('#quiz-feedback').className = 'quiz-feedback';
  }

  function renderQuiz() {
    var box = $('#quiz-options');
    box.innerHTML = '';
    state.quiz.options.forEach(function (m) {
      var b = el('button', { 'class': 'btn', type: 'button' }, m.ar + ' · ' + m.en);
      b.addEventListener('click', function () {
        if (state.quiz.answered) return;
        state.quiz.answered = true;
        state.quiz.total += 1;
        var fb = $('#quiz-feedback');
        if (m === state.quiz.answer) {
          state.quiz.score += 1;
          fb.textContent = 'صح. ده ' + m.ar + ' (' + m.en + '). ' + m.mood.ar;
          fb.className = 'quiz-feedback good';
        } else {
          fb.textContent = 'لأ، ده ' + state.quiz.answer.ar + ' (' + state.quiz.answer.en + '). ' + state.quiz.answer.note.ar;
          fb.className = 'quiz-feedback bad';
        }
        $('#quiz-score').textContent = state.quiz.score + ' / ' + state.quiz.total;
        Array.prototype.forEach.call(box.children, function (node) {
          node.disabled = true;
          if (node.textContent.indexOf(state.quiz.answer.ar) === 0) node.classList.add('primary');
        });
      });
      box.appendChild(b);
    });
    var scoreEl = $('#quiz-score');
    if (scoreEl && state.quiz) scoreEl.textContent = state.quiz.score + ' / ' + state.quiz.total;
  }

  /* ---------- wiring ---------- */

  function buildMaqamList() {
    var list = $('#maqam-list');
    MAQAMAT.forEach(function (m) {
      var b = el('button', { 'class': 'maqam-chip', type: 'button', 'data-id': m.id, 'aria-pressed': m === state.maqam ? 'true' : 'false' });
      b.innerHTML = m.ar + '<span class="en">' + m.en + '</span>';
      b.addEventListener('click', function () { selectMaqam(m); });
      list.appendChild(b);
    });
  }

  function shareLink() {
    var url = location.origin + location.pathname + '#' + state.maqam.id;
    var btn = $('#btn-share');
    function done() {
      btn.textContent = 'اتنسخ الرابط ✓';
      setTimeout(function () { btn.textContent = 'انسخ رابط المقام'; }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { window.prompt('الرابط:', url); });
    } else {
      window.prompt('الرابط:', url);
    }
  }

  function exportWav() {
    var btn = $('#btn-wav');
    var notes = state.notes && state.notes.length ? state.notes : taqsimNotes(state.maqam, state.seed, state.tempo);
    btn.disabled = true;
    btn.textContent = 'بيسجل...';
    audio.toWav(notes).then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'maqam-' + state.maqam.id + '-taqsim.wav';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      btn.textContent = 'نزّل WAV';
      btn.disabled = false;
    }).catch(function (err) {
      btn.textContent = 'نزّل WAV';
      btn.disabled = false;
      console.error(err);
    });
  }

  function init() {
    buildMaqamList();
    var hash = (location.hash || '').replace('#', '');
    var initial = MAQAMAT.filter(function (m) { return m.id === hash; })[0] || MAQAMAT[0];
    state.maqam = initial;
    buildWheel();
    renderInfo();
    sizeCanvas();
    drawTrace([], 0);

    $('#btn-scale').addEventListener('click', function () {
      play(scaleNotes(state.maqam, state.tempo));
    });
    $('#btn-taqsim').addEventListener('click', function () {
      state.seed = Math.floor(Math.random() * 99999);
      play(taqsimNotes(state.maqam, state.seed, state.tempo));
    });
    $('#btn-answer').addEventListener('click', function () {
      if (state.userSeq.length < 2) return;
      play(answerNotes(state.maqam, state.userSeq, Math.floor(Math.random() * 9999), state.tempo));
      state.userSeq = [];
      $('#btn-answer').disabled = true;
    });
    $('#btn-stop').addEventListener('click', stop);
    $('#btn-wav').addEventListener('click', exportWav);
    $('#btn-share').addEventListener('click', shareLink);
    $('#btn-quiz').addEventListener('click', startQuiz);

    var droneBox = $('#drone');
    droneBox.addEventListener('change', function () {
      state.drone = droneBox.checked;
      audio.setDrone(pitchOf(state.maqam, 0), state.drone);
    });

    var tempo = $('#tempo');
    tempo.addEventListener('input', function () {
      state.tempo = parseFloat(tempo.value);
      $('#tempo-value').textContent = state.tempo.toFixed(2) + '×';
    });

    window.addEventListener('keydown', function (e) {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= 7) { e.preventDefault(); playDegree(n - 1); }
      if (e.key === '0') { e.preventDefault(); playDegree(0); }
      if (e.key === ' ') { e.preventDefault(); $('#btn-taqsim').click(); }
    });

    window.addEventListener('resize', function () {
      sizeCanvas();
      drawTrace(state.notes, audio.elapsed());
    });

    // first gesture unlocks audio on mobile browsers
    document.addEventListener('pointerdown', function once() {
      audio.ensure();
      document.removeEventListener('pointerdown', once);
    }, { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
