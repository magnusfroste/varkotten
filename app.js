// The engine (from Skolappar's grund starter): rounds, feedback, rising difficulty, sound, recorded
// speech, reward and progress kept on the device. Extended for this app: scenes drawn as SVG, picture
// cards to tap ("find Kotten") and a ball to drag or place ("put the ball"). The content is tasks.js.
import { APP, SCENES, BG, makeTask } from './tasks.js';

const $ = (id) => document.getElementById(id);
const screens = ['start', 'task', 'done'];
const show = (name) => screens.forEach((s) => { $(s).hidden = s !== name; });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- progress, on this device only (no account, nothing leaves the device) ----
const store = {
  read() {
    try { return JSON.parse(localStorage.getItem(APP.storageKey)) || {}; } catch { return {}; }
  },
  write(patch) {
    try { localStorage.setItem(APP.storageKey, JSON.stringify({ ...this.read(), ...patch })); } catch { /* private mode: play without saving */ }
  },
};

// ---- what the maker learns: anonymous counts through skolappar's snippet (kotten.js), if it is loaded ----
const report = (name, value) => window.skolappar?.event(name, value);

// ---- the revision: from skolappar:version and skolappar:updated in <head>, shown on the start screen ----
(() => {
  const meta = (name) => document.querySelector(`meta[name="skolappar:${name}"]`)?.content?.trim();
  const at = $('version');
  if (at && meta('version')) at.textContent = `Version ${meta('version')}${meta('updated') ? ` · uppdaterad ${meta('updated')}` : ''}`;
})();

// ---- sound effects: made in the browser, so there are no files to load or license ----
let soundOn = store.read().sound !== false;
let audio;
function tone(notes) {
  if (!soundOn) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    let at = audio.currentTime;
    for (const [hz, seconds] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.12, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + seconds);
      at += seconds * 0.8;
    }
  } catch { /* no sound on this device: the app works without it */ }
}
const sounds = {
  right: () => tone([[660, 0.12], [880, 0.2]]),
  wrong: () => tone([[300, 0.18], [260, 0.22]]),
  drop: () => tone([[520, 0.08]]),
  done: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
};
function paintSound() {
  $('sound').textContent = soundOn ? '🔊' : '🔇';
  $('sound').setAttribute('aria-pressed', String(soundOn));
  $('sound').setAttribute('aria-label', soundOn ? 'Ljud på' : 'Ljud av');
}

// ---- speech: recorded lines (ljud/<id>.mp3), the same voice on every device and offline too. No browser
// speech, not even as a fallback: a line without a file is simply not read aloud. speak() resolves when
// the line has ended (or could not play), so lines never talk over each other. ----
let playing = null;
function hush() {
  if (playing) { playing.audio.pause(); playing.done(); playing = null; }
}
function speak(sound) {
  hush();
  if (!soundOn || !sound) return wait(350);
  return new Promise((resolve) => {
    const line = new Audio(`ljud/${sound}.mp3`);
    const me = { audio: line, done: resolve };
    playing = me;
    const end = () => { if (playing === me) playing = null; resolve(); };
    line.addEventListener('ended', end);
    line.addEventListener('error', end);
    setTimeout(end, 9000); // never wait for ever
    line.play().catch(end);
  });
}

// ---- drawing a scene: one SVG, 400 × 300, Kotten (or the ball) between the object's layers ----
let uid = 0;
const KOTTEN = 'bilder/kotten/hej-utan.svg';
function figure(place, what) {
  if (what === 'ball') {
    const at = place.ball || place;
    const r = 22;
    const cy = at.by - r;
    return `<g class="ball-in-scene"><circle cx="${at.cx}" cy="${cy}" r="${r}" fill="#e8503a" stroke="#3d2b1f"/>
      <path d="M${at.cx - r} ${cy} q${r} -14 ${2 * r} 0" fill="none" stroke="#ffd45c" stroke-width="7"/>
      <path d="M${at.cx - r + 2} ${cy} q${r - 2} -14 ${2 * r - 4} 0" fill="none" stroke="#3d2b1f" stroke-width="2"/>
      <circle cx="${at.cx - 8}" cy="${cy - 10}" r="4" fill="#fff" opacity="0.8"/></g>`;
  }
  const { cx, by, s } = place;
  const jump = place.jump ? `<path d="M${cx - 18} ${by + 8}v10M${cx} ${by + 10}v12M${cx + 18} ${by + 8}v10" stroke="#3d2b1f" stroke-width="3" stroke-linecap="round"/>` : '';
  return `<image href="${KOTTEN}" x="${cx - s / 2}" y="${by - s * 0.97}" width="${s}" height="${s}"/>${jump}`;
}
function sceneSVG(sceneId, placeId, what = 'kotten', label = '') {
  const def = SCENES[sceneId];
  const place = placeId ? def.places[placeId] : null;
  const fig = place ? figure(place, what) : '';
  const at = (layer) => (place && place.layer === layer ? fig : '');
  uid += 1;
  return `<svg class="scene-svg" viewBox="0 0 400 300" role="img" aria-label="${label}" id="s${uid}"
    xmlns="http://www.w3.org/2000/svg" stroke-width="4" preserveAspectRatio="xMidYMid meet">
    ${BG[def.bg]}${at('behind')}${def.back}${at('mid')}${def.front}${at('top')}</svg>`;
}

// ---- laying out cards: as big as the space allows, 4:3, in the best number of columns ----
function fit(n, W, H, gap) {
  let best = { cols: 1, w: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const w = Math.min((W - gap * (cols - 1)) / cols, ((H - gap * (rows - 1)) / rows) * (4 / 3));
    if (w > best.w) best = { cols, w };
  }
  return best;
}

// ---- a round ----
let level = Math.min(store.read().level || 1, APP.maxLevel);
let round; // { done, firstTry, task, tries, locked }
let greeted = false;

function paintProgress() {
  const bar = $('progress');
  bar.replaceChildren();
  for (let i = 0; i < APP.roundLength; i++) {
    const dot = document.createElement('span');
    dot.className = i < round.done ? 'pip full' : 'pip';
    bar.append(dot);
  }
  bar.setAttribute('aria-valuenow', String(round.done));
  bar.setAttribute('aria-valuemax', String(APP.roundLength));
}

function layout() {
  const task = round?.task;
  if (!task || $('task').hidden) return;
  const stage = $('stage');
  const W = stage.clientWidth, H = stage.clientHeight;
  const gap = Math.max(10, Math.min(W, H) * 0.025);
  if (task.kind === 'find') {
    const { cols, w } = fit(task.places.length, W, H, gap);
    stage.style.setProperty('--cols', cols);
    stage.style.setProperty('--card', `${Math.floor(w)}px`);
    stage.style.setProperty('--gap', `${gap}px`);
  } else {
    // the scene and a tray for the ball: beside it when there is room, under it otherwise
    const tray = Math.max(110, Math.min(W, H) * 0.24);
    const wide = (W - tray - gap) / H > 4 / 3 * 0.92 && W > H;
    const w = wide ? Math.min(W - tray - gap, H * 4 / 3) : Math.min(W, (H - tray - gap) * 4 / 3);
    stage.classList.toggle('wide', wide);
    stage.style.setProperty('--scene', `${Math.floor(w)}px`);
    stage.style.setProperty('--tray', `${Math.floor(tray)}px`);
    stage.style.setProperty('--gap', `${gap}px`);
  }
}
addEventListener('resize', layout);

async function nextTask() {
  const index = round.done;
  // a Kluring (right and left) only at the top level, at most once a round, as the third picture task
  const kluring = level >= APP.maxLevel && index === 2 && Math.random() < 0.5;
  const task = makeTask(level, index, kluring);
  round.task = task;
  round.tries = 0;
  round.missed = false;
  round.locked = false;
  round.done_task = false;
  $('prompt').textContent = task.prompt;
  $('task').classList.toggle('kluring', !!task.kluring);
  paintProgress();
  const stage = $('stage');
  stage.replaceChildren();
  stage.className = `stage ${task.kind}`;
  if (task.kind === 'find') buildFind(stage, task); else buildPut(stage, task);
  layout();
  // the child may answer while Kotten is still talking: answer() stops the line
  if (task.kind === 'put' && index === 3) await speak('din-tur');
  if (round.task === task && !round.missed && !round.done_task) speak(task.sound);
}

// "find Kotten": 2–4 pictures, the child taps the one that fits the words
function buildFind(stage, task) {
  task.places.forEach((place, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.dataset.place = place;
    card.setAttribute('aria-label', `Bild ${i + 1}`);
    card.innerHTML = sceneSVG(task.scene, place, 'kotten', `Kotten ${place}`) + '<span class="mark" aria-hidden="true"></span>';
    card.addEventListener('click', () => answer(card, place));
    stage.append(card);
  });
  if (task.kluring) {
    const arrow = document.createElement('div');
    arrow.className = 'arrow';
    arrow.setAttribute('aria-hidden', 'true');
    stage.append(arrow);
  }
}

// "put the ball": one big scene with 2–4 places, the ball in a tray; drag the ball or tap a place
function buildPut(stage, task) {
  const scene = document.createElement('div');
  scene.className = 'scene';
  scene.id = 'scene';
  scene.innerHTML = sceneSVG(task.scene, null, null, `Scen med ${SCENES[task.scene].name}`);
  task.places.forEach((place, i) => {
    const def = SCENES[task.scene].places[place];
    const at = def.ball || def;
    const spot = document.createElement('button');
    spot.type = 'button';
    spot.className = 'spot';
    spot.dataset.place = place;
    spot.setAttribute('aria-label', `Plats ${i + 1}`);
    spot.style.left = `${(at.cx / 400) * 100}%`;
    spot.style.top = `${((at.by - 22) / 300) * 100}%`;
    spot.addEventListener('click', () => answer(spot, place));
    scene.append(spot);
  });
  const tray = document.createElement('div');
  tray.className = 'tray';
  tray.innerHTML = `<img class="helper" src="bilder/kotten/vantar-utan.svg" alt="">`;
  const ball = document.createElement('div');
  ball.className = 'ball';
  ball.id = 'ball';
  ball.setAttribute('role', 'img');
  ball.setAttribute('aria-label', 'Bollen – dra den dit Kotten säger');
  tray.append(ball);
  stage.append(scene, tray);
  dragBall(ball);
}

// the ball follows the finger (or the mouse); let go over a place to put it there
function dragBall(ball) {
  let drag = null;
  ball.addEventListener('pointerdown', (e) => {
    if (round.locked) return;
    e.preventDefault();
    ball.setPointerCapture(e.pointerId);
    const r = ball.getBoundingClientRect();
    drag = { id: e.pointerId, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2), x0: e.clientX, y0: e.clientY };
    ball.classList.add('dragging');
  });
  ball.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    ball.style.transform = `translate(${e.clientX - drag.x0}px, ${e.clientY - drag.y0}px) scale(1.1)`;
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const x = e.clientX - drag.dx, y = e.clientY - drag.dy;
    drag = null;
    ball.classList.remove('dragging');
    ball.style.transform = '';
    // the nearest place within reach of where the ball was let go
    let best = null, bestD = Infinity;
    for (const spot of document.querySelectorAll('.spot')) {
      const r = spot.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      if (d < bestD) { best = spot; bestD = d; }
    }
    if (best && bestD < best.getBoundingClientRect().width * 1.1) answer(best, best.dataset.place);
    else document.querySelectorAll('.spot').forEach((s) => s.classList.add('nudge'));
    setTimeout(() => document.querySelectorAll('.spot').forEach((s) => s.classList.remove('nudge')), 700);
  };
  ball.addEventListener('pointerup', end);
  ball.addEventListener('pointercancel', end);
}

// the ball lies where it was put: draw the scene again with the ball in it (in the right layer)
function placeBall(place) {
  const svg = $('scene').querySelector('svg');
  svg.outerHTML = sceneSVG(round.task.scene, place, 'ball', `Bollen ${place}`);
  $('ball').classList.add('gone');
}
function takeBallBack() {
  const svg = $('scene').querySelector('svg');
  svg.outerHTML = sceneSVG(round.task.scene, null);
  $('ball').classList.remove('gone');
}

async function answer(el, place) {
  const { task } = round;
  if (round.locked || el.disabled) return;
  round.locked = true;
  hush();
  if (task.kind === 'put') { placeBall(place); sounds.drop(); }
  if (place !== task.answer) {
    // wrong: kindly, a spoken hint, the target wiggles – nothing is lost
    round.missed = true;
    round.tries += 1;
    report('hint');
    el.classList.add('wrong');
    sounds.wrong();
    const arrow = document.querySelector('.arrow');
    if (arrow) arrow.dataset.way = task.answer === 'hoger' ? 'right' : 'left';
    // the hint is spoken at once; the wrong picture fades (or the ball comes back) soon after, so the child
    // can try again while it is spoken: a new tap stops the line
    const me = (round.seq = (round.seq || 0) + 1);
    const hint = speak(task.hintSound);
    await wait(task.kind === 'put' ? 1100 : 500);
    el.classList.remove('wrong');
    if (task.kind === 'put') takeBallBack();
    else { el.disabled = true; el.classList.add('tried'); }
    // after two tries Kotten shows the answer; the child taps it to go on
    const showing = round.tries >= 2;
    if (showing) document.querySelector(`[data-place="${task.answer}"]`).classList.add('show');
    round.locked = false;
    await hint;
    if (showing && round.seq === me && round.task === task && !round.done_task) speak('visa');
    return;
  }
  round.done_task = true;
  el.classList.add('right');
  document.querySelectorAll('.show').forEach((s) => s.classList.remove('show'));
  sounds.right();
  round.done += 1;
  if (!round.missed) round.firstTry += 1;
  paintProgress();
  await speak(task.kind === 'put' ? 'ratt-boll' : `ratt-${1 + Math.floor(Math.random() * 3)}`);
  await wait(250);
  if (round.done >= APP.roundLength) finish(); else nextTask();
}

function stars(n) {
  const got = n >= APP.roundLength - 1 ? 3 : n >= 2 ? 2 : 1;
  return '★'.repeat(got) + '☆'.repeat(3 - got);
}

function finish() {
  const before = level;
  // difficulty: more pictures to choose from after a good round, fewer after a hard one
  if (round.firstTry >= APP.roundLength - 1 && level < APP.maxLevel) level += 1;
  else if (round.firstTry <= 2 && level > 1) level -= 1;
  if (level !== before) report('level', level);
  const best = Math.max(store.read().best || 0, round.firstTry);
  store.write({ level, best });
  report('round_done', Math.round((round.firstTry / APP.roundLength) * 100));
  $('result').textContent = stars(round.firstTry);
  $('result').setAttribute('aria-label', `${round.firstTry} av ${APP.roundLength} på första försöket`);
  const reward = $('reward');
  reward.replaceChildren();
  ['⭐', '🎈', '✨', '🌟', '🎈', '⭐', '✨', '🌟'].forEach((symbol, i, all) => {
    const span = document.createElement('span');
    const angle = (i / all.length) * Math.PI * 2;
    span.textContent = symbol;
    span.style.setProperty('--dx', `${Math.cos(angle) * 5}em`);
    span.style.setProperty('--dy', `${Math.sin(angle) * 4}em`);
    reward.append(span);
  });
  show('done');
  sounds.done();
  setTimeout(() => speak('klart'), 500);
}

async function start() {
  round = { done: 0, firstTry: 0, missed: false, task: null, tries: 0, locked: true };
  show('task');
  report('round_start');
  report('level', level);
  if (!greeted) {
    greeted = true;
    $('prompt').textContent = 'Hej! Jag är Kotten. Kan du hitta mig?';
    paintProgress();
    $('stage').replaceChildren();
    $('stage').className = 'stage hello';
    $('stage').innerHTML = '<img class="hello-kotten" src="bilder/kotten/hej.svg" alt="Kotten vinkar">';
    await speak('hej');
  }
  nextTask();
}

// ---- wiring ----
{
  document.title = 'Var är Kotten? – över, under, bakom';
  const saved = store.read();
  if (saved.best) $('best').textContent = `Ditt bästa: ${stars(saved.best)}`;
  paintSound();
  $('play').addEventListener('click', start);
  $('again').addEventListener('click', start);
  $('speak').addEventListener('click', () => { if (round?.task) speak(round.task.sound); });
  $('sound').addEventListener('click', () => {
    soundOn = !soundOn;
    store.write({ sound: soundOn });
    if (!soundOn) { hush(); report('sound_off'); }
    paintSound();
  });
}
