// THE CONTENT OF THE APP: the scenes (a table, a box, a tree, a bed, a car), where Kotten and the ball
// can be in each, and makeTask(level, index) that builds one task of a round. app.js draws and plays it.
//
// A scene is drawn in a 400 × 300 box. Each object has a `back` and a `front` layer (SVG), so that Kotten
// can be IN a box (between the layers) or BEHIND it (before both). A place is
//   { cx, by, s, layer }   cx = centre x, by = where the feet are (bottom), s = Kotten's size,
//                          layer = 'behind' | 'mid' | 'top'
// and may have `ball: {cx, by}` when the ball lies elsewhere than Kotten would stand.

export const APP = {
  title: 'Var är Kotten?',
  storageKey: 'varkotten',
  roundLength: 5,     // tasks per round: three "find Kotten", then two "put the ball"
  maxLevel: 3,        // level 1: two pictures to choose from, level 2: three, level 3: four (+ a Kluring)
};

// ---- the words (for the adult's text on screen and the hints) ----
export const WORDS = {
  pa: 'på', under: 'under', over: 'över', i: 'i', bakom: 'bakom', framfor: 'framför',
  bredvid: 'bredvid', mellan: 'mellan', hoger: 'till höger om', vanster: 'till vänster om',
};

// ---- drawing ----
// the outline colour; its width (4) is set once on the whole scene (app.js) and inherited
const INK = 'stroke="#3d2b1f" stroke-linejoin="round" stroke-linecap="round"';
const g = (dx, sc, body) => `<g transform="translate(${dx} 0) scale(${sc} ${sc})" stroke-width="${(4 / sc).toFixed(1)}">${body}</g>`;

export const BG = {
  inne: `<rect width="400" height="300" fill="#fff4dc"/>
    <rect x="300" y="34" width="70" height="62" rx="6" fill="#d9eefb" ${INK} stroke-width="3"/>
    <path d="M335 34v62M300 65h70" ${INK} stroke-width="3" fill="none"/>
    <rect y="250" width="400" height="50" fill="#ecd3a6"/><path d="M0 250h400" ${INK} stroke-width="3"/>`,
  ute: `<rect width="400" height="300" fill="#dff0fb"/>
    <circle cx="352" cy="44" r="22" fill="#ffd45c" ${INK} stroke-width="3"/>
    <path d="M40 60q14-14 30 0q14-10 26 4q-28 6-56-4z" fill="#fff" ${INK} stroke-width="3"/>
    <rect y="262" width="400" height="38" fill="#bfe3a0"/><path d="M0 262h400" ${INK} stroke-width="3"/>`,
};

const TABLE = {
  back: '',
  front: `<rect x="122" y="160" width="14" height="90" rx="3" fill="#b9773d" ${INK}/>
    <rect x="264" y="160" width="14" height="90" rx="3" fill="#b9773d" ${INK}/>
    <rect x="104" y="146" width="192" height="18" rx="5" fill="#d99a57" ${INK}/>`,
};
const BOX = (x0, w) => {
  const x1 = x0 + w, top = 160, rim = 142;
  return {
    back: `<path d="M${x0} ${top} L${x0 - 22} ${rim - 30} L${x0 + 18} ${rim}Z" fill="#e3b06d" ${INK}/>
      <path d="M${x1} ${top} L${x1 + 22} ${rim - 30} L${x1 - 18} ${rim}Z" fill="#e3b06d" ${INK}/>
      <path d="M${x0} ${top} L${x0 + 18} ${rim} L${x1 - 18} ${rim} L${x1} ${top}Z" fill="#7a4e25" ${INK}/>`,
    front: `<rect x="${x0}" y="${top}" width="${w}" height="${250 - top}" rx="4" fill="#d8a15e" ${INK}/>
      <path d="M${x0 + w * 0.5} ${top + 8}v24" stroke="#a8743a" stroke-width="5" stroke-linecap="round"/>`,
  };
};
const TREE = (cx, sc) => g(cx - 200 * sc, sc, `
  <path d="M172 262 L178 150 L222 150 L228 262Z" fill="#9a6232" ${INK}/>
  <path d="M200 192 l-26 -26M200 178 l22 -22" ${INK} fill="none"/>
  <circle cx="150" cy="118" r="52" fill="#5fae55" ${INK}/>
  <circle cx="250" cy="118" r="52" fill="#5fae55" ${INK}/>
  <circle cx="200" cy="84" r="66" fill="#6dbd5f" ${INK}/>
  <circle cx="168" cy="110" r="6" fill="#e8503a"/><circle cx="236" cy="92" r="6" fill="#e8503a"/><circle cx="212" cy="140" r="6" fill="#e8503a"/>`);
const BED = {
  back: '',
  front: `<rect x="66" y="104" width="22" height="148" rx="6" fill="#7aa0d6" ${INK}/>
    <rect x="316" y="132" width="20" height="120" rx="6" fill="#7aa0d6" ${INK}/>
    <rect x="86" y="160" width="232" height="26" rx="6" fill="#f2f2f2" ${INK}/>
    <rect x="94" y="140" width="60" height="22" rx="10" fill="#ffffff" ${INK}/>
    <path d="M150 156 h168 v40 q-84 10 -168 0z" fill="#4f8fd8" ${INK}/>
    <path d="M176 170 h40M236 176 h50" stroke="#87b6ea" stroke-width="5" stroke-linecap="round"/>`,
};
const CAR = {
  back: `<path d="M118 172 L138 116 Q142 108 152 108 L262 108 Q272 108 276 116 L294 172Z" fill="#cfe9fb" ${INK}/>`,
  front: `<path d="M118 172 L138 116 Q142 108 152 108 L262 108 Q272 108 276 116 L294 172Z" fill="none" ${INK}/>
    <path d="M207 110 V172" ${INK} stroke-width="7"/>
    <path d="M70 176 Q70 164 84 164 L320 164 Q336 166 338 182 L338 222 Q338 236 324 236 L80 236 Q66 236 66 222Z" fill="#e2473b" ${INK}/>
    <path d="M152 186 h28M232 186 h28" ${INK} stroke-width="5"/>
    <rect x="322" y="180" width="16" height="12" rx="3" fill="#ffe27a" ${INK} stroke-width="3"/>
    <circle cx="124" cy="238" r="27" fill="#333" ${INK}/><circle cx="124" cy="238" r="10" fill="#bbb"/>
    <circle cx="282" cy="238" r="27" fill="#333" ${INK}/><circle cx="282" cy="238" r="10" fill="#bbb"/>`,
};

// ---- the scenes and the places in each ----
export const SCENES = {
  bord: {
    name: 'bordet', bg: 'inne', back: TABLE.back, front: TABLE.front,
    places: {
      pa:      { cx: 200, by: 147, s: 84, layer: 'top' },
      under:   { cx: 200, by: 251, s: 82, layer: 'top' },
      over:    { cx: 200, by: 80,  s: 70, layer: 'top', jump: true },
      bredvid: { cx: 338, by: 252, s: 82, layer: 'top' },
      framfor: { cx: 236, by: 268, s: 118, layer: 'top' },
    },
    targets: ['pa', 'under', 'over', 'bredvid', 'framfor'],
    balls: ['under', 'pa', 'bredvid'],
  },
  lada: {
    name: 'lådan', bg: 'inne', ...BOX(130, 140),
    places: {
      i:       { cx: 200, by: 170, s: 80, layer: 'mid', ball: { cx: 200, by: 168 } },
      bredvid: { cx: 332, by: 252, s: 82, layer: 'top' },
      bakom:   { cx: 272, by: 238, s: 82, layer: 'behind' },
      framfor: { cx: 196, by: 270, s: 110, layer: 'top', ball: { cx: 200, by: 272 } },
    },
    targets: ['i', 'bredvid', 'bakom', 'framfor'],
    balls: ['i', 'bredvid', 'framfor'],
  },
  trad: {
    name: 'trädet', bg: 'ute', back: '', front: TREE(200, 1),
    places: {
      i:       { cx: 196, by: 112, s: 62, layer: 'top' },
      under:   { cx: 136, by: 264, s: 62, layer: 'top' },
      bakom:   { cx: 236, by: 250, s: 66, layer: 'behind' },
      bredvid: { cx: 350, by: 264, s: 66, layer: 'top' },
      vanster: { cx: 50,  by: 264, s: 66, layer: 'top' },
      hoger:   { cx: 350, by: 264, s: 66, layer: 'top' },
    },
    targets: ['i', 'under', 'bakom', 'bredvid'],
    balls: [],
  },
  sang: {
    name: 'sängen', bg: 'inne', back: BED.back, front: BED.front,
    places: {
      pa:      { cx: 236, by: 160, s: 68, layer: 'top' },
      under:   { cx: 202, by: 251, s: 58, layer: 'top' },
      over:    { cx: 236, by: 74,  s: 58, layer: 'top', jump: true },
      bredvid: { cx: 366, by: 252, s: 56, layer: 'top', ball: { cx: 358, by: 252 } },
    },
    targets: ['pa', 'under'],
    balls: ['pa', 'under', 'bredvid'],
  },
  bil: {
    name: 'bilen', bg: 'ute', back: CAR.back, front: CAR.front,
    places: {
      i:       { cx: 244, by: 178, s: 70, layer: 'mid' },
      bredvid: { cx: 370, by: 264, s: 56, layer: 'top' },
      pa:      { cx: 206, by: 110, s: 62, layer: 'top' },
      bakom:   { cx: 74,  by: 214, s: 70, layer: 'behind' },
    },
    targets: ['i', 'bredvid'],
    balls: [],
  },
  lador: {
    name: 'lådorna', bg: 'inne',
    back: BOX(36, 92).back + BOX(230, 92).back, front: BOX(36, 92).front + BOX(230, 92).front,
    places: {
      mellan:  { cx: 176, by: 252, s: 72, layer: 'top' },
      i:       { cx: 82,  by: 170, s: 66, layer: 'mid', ball: { cx: 82, by: 168 } },
      bredvid: { cx: 360, by: 252, s: 62, layer: 'top' },
      framfor: { cx: 276, by: 272, s: 96, layer: 'top', ball: { cx: 276, by: 272 } },
    },
    targets: ['mellan'],
    balls: ['mellan', 'i', 'framfor', 'bredvid'],
  },
  tradn: {
    name: 'träden', bg: 'ute', back: '', front: TREE(96, 0.62) + TREE(304, 0.62),
    places: {
      mellan:  { cx: 200, by: 264, s: 62, layer: 'top' },
      i:       { cx: 96,  by: 70,  s: 46, layer: 'top' },
      under:   { cx: 336, by: 264, s: 50, layer: 'top' },
    },
    targets: ['mellan'],
    balls: [],
  },
};

// which places may not be choices in the same task (they look too alike for the youngest)
const APART = [['pa', 'over']];

// ---- making tasks ----
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const fits = (chosen, p) => !APART.some(([a, b]) => (chosen.includes(a) && p === b) || (chosen.includes(b) && p === a));

function choices(target, pool, count) {
  const chosen = [target];
  for (const p of shuffle(pool.filter((x) => x !== target))) {
    if (chosen.length >= count) break;
    if (fits(chosen, p)) chosen.push(p);
  }
  return shuffle(chosen);
}

// the "find Kotten" tasks the app has a recorded line for
const FIND = Object.entries(SCENES).flatMap(([scene, def]) => def.targets.map((place) => ({ scene, place })));
// the "put the ball" tasks
const PUT = [
  ['bord', 'under'], ['bord', 'pa'], ['lada', 'i'], ['lada', 'bredvid'], ['lada', 'framfor'],
  ['sang', 'pa'], ['sang', 'under'], ['lador', 'mellan'],
].map(([scene, place]) => ({ scene, place }));

// recently used tasks are not asked again at once
const recent = [];
function fresh(list, key) {
  const left = list.filter((t) => !recent.includes(key(t)));
  const task = pick(left.length ? left : list);
  recent.push(key(task));
  if (recent.length > 8) recent.shift();
  return task;
}

export function makeTask(level, index, kluring) {
  const count = Math.min(level + 1, 4);
  if (index >= 3) {
    // put the ball: drag it (or tap the place)
    const pool = level === 1 ? PUT.filter((t) => t.scene !== 'lador') : PUT;
    const { scene, place } = fresh(pool, (t) => `boll-${t.place}-${t.scene}`);
    return {
      kind: 'put', scene, answer: place, word: place,
      places: choices(place, SCENES[scene].balls, count),
      prompt: `Lägg bollen ${WORDS[place]} ${SCENES[scene].name}.`,
      sound: `boll-${place}-${scene}`,
      hintSound: `nastan-${place}`,
    };
  }
  if (kluring) {
    // a gentle Kluring for the oldest: right and left of the tree, two pictures
    const place = pick(['hoger', 'vanster']);
    return {
      kind: 'find', scene: 'trad', answer: place, word: place, kluring: true,
      places: shuffle(['hoger', 'vanster']),
      prompt: `Kluring! Var är Kotten ${WORDS[place]} trädet?`,
      sound: `kluring-${place}`,
      hintSound: `nastan-${place}`,
    };
  }
  const pool = level < 3 ? FIND.filter((t) => t.place !== 'mellan') : FIND;
  const { scene, place } = fresh(pool, (t) => `hitta-${t.place}-${t.scene}`);
  const def = SCENES[scene];
  return {
    kind: 'find', scene, answer: place, word: place,
    places: choices(place, Object.keys(def.places).filter((p) => p !== 'hoger' && p !== 'vanster'), count),
    prompt: `Var är Kotten ${WORDS[place]} ${def.name}?`,
    sound: `hitta-${place}-${scene}`,
    hintSound: `nastan-${place}`,
  };
}
