import { getTheme } from './themes.js';

const KEY = 'gtm-grego-v1';
const MIC = '<svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const $ = (id) => document.getElementById(id);
const carousel = $('carousel'), pile = $('pile'), deck = $('deck'), card = $('card');
const front = $('front'), word = $('word'), mics = $('mics');
const frontArt = $('front-art'), backArt = $('back-art'), underArt = $('under-art');
const btn = $('flip'), count = $('count'), live = $('live'), error = $('error');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let decks = [], levels = {}, S = { deck: '', faceUp: false, decks: {} };
let token = 0, busy = false, awake = false;

const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const key = (c) => `${c.word}\t${c.level}`;
const sameCards = (a, b) => [...a].map(key).sort().join('\n') === [...b].map(key).sort().join('\n');
const done = (a) => a.finished.then(() => true, () => false);
const stopAll = () => pile.getAnimations({ subtree: true }).forEach((a) => a.cancel());

function parse(data) {
  levels = data.difficulty_key;
  const out = data.categories.map((c) => ({
    name: c.name,
    cards: Object.keys(levels).flatMap((lv) => (c[lv] || []).map((word) => ({ word, level: lv }))),
  }));
  if (!out.length) throw new Error('no decks');
  return out;
}

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ }
}

function cur() {
  const d = decks.find((x) => x.name === S.deck) || decks[0];
  S.deck = d.name;
  let st = S.decks[d.name];
  if (!st || !Array.isArray(st.order) || !Number.isInteger(st.pos) ||
      st.pos < 0 || st.pos > st.order.length || !sameCards(st.order, d.cards)) {
    st = S.decks[d.name] = { order: shuffle(d.cards), pos: 0 };
  }
  return { d, st };
}

function applyTheme(name) {
  const t = getTheme(name);
  const s = document.documentElement.style;
  const vars = {
    stage: t.stage, 'stage-ink': t.stageInk, card: t.card, ink: t.ink, accent: t.accent,
    'stage-accent': t.stageAccent || t.accent, button: t.button, 'button-ink': t.buttonInk,
    'word-font': t.font, 'word-weight': t.weight, 'word-transform': t.transform,
  };
  for (const [k, v] of Object.entries(vars)) s.setProperty(`--${k}`, v);
  document.querySelector('meta[name="theme-color"]').content = t.stage;
  frontArt.innerHTML = t.face;
  backArt.innerHTML = t.back;
  underArt.innerHTML = t.back;
}

function buildCarousel() {
  carousel.replaceChildren(...decks.map((d) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'deck-item';
    b.dataset.name = d.name;
    const mini = document.createElement('span');
    mini.className = 'mini';
    mini.innerHTML = getTheme(d.name).back;
    const label = document.createElement('span');
    label.textContent = d.name;
    b.append(mini, label);
    b.addEventListener('click', () => switchDeck(d.name));
    return b;
  }));
}

function highlight() {
  for (const b of carousel.children) {
    const on = b.dataset.name === S.deck;
    b.setAttribute('aria-pressed', String(on));
    if (on) carousel.scrollLeft = b.offsetLeft - (carousel.clientWidth - b.offsetWidth) / 2;
  }
}

function fit() {
  if (!word.textContent) return;
  const max = front.clientWidth * 0.8;
  let size = pile.clientHeight * 0.3;
  word.style.fontSize = `${size}px`;
  for (let i = 0; i < 12 && word.offsetWidth > max; i++) {
    size *= (max / word.offsetWidth) * 0.97;
    word.style.fontSize = `${size}px`;
  }
}

function setCard(c, up = !!c) {
  card.classList.toggle('is-down', !up);
  word.textContent = c ? c.word : '';
  mics.innerHTML = c ? MIC.repeat(levels[c.level].microphones) : '';
  fit();
}

function paint() {
  const { st } = cur();
  const total = st.order.length;
  count.textContent = st.pos ? `${st.pos} of ${total}` : `${total} cards`;
  btn.textContent = !S.faceUp ? 'Flip a card' : st.pos < total ? 'Next card' : 'Shuffle and start again';
}

function render() {
  const { st } = cur();
  setCard(S.faceUp ? st.order[st.pos - 1] : null);
  paint();
}

function slideOff() {
  const anims = reduced()
    ? [deck.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' })]
    : [
        card.animate([{ transform: 'translateX(0) rotate(0deg)' }, { transform: 'translateX(75%) rotate(12deg)' }],
          { duration: 280, easing: 'ease-in', fill: 'forwards' }),
        deck.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease-in', fill: 'forwards' }),
      ];
  return Promise.all(anims.map(done)).then((r) => r.every(Boolean));
}

function flipUp() {
  if (reduced()) {
    card.classList.remove('is-down');
    return done(deck.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: 'forwards' }));
  }
  return done(card.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0deg)' }],
    { duration: 600, easing: 'ease-in-out', fill: 'forwards' }));
}

function keepAwake() {
  navigator.wakeLock?.request('screen').catch(() => {});
}

async function press() {
  if (busy) return;
  busy = true;
  const run = ++token;
  if (!awake) { awake = true; keepAwake(); }
  try {
    const { d, st } = cur();
    if (S.faceUp && st.pos === st.order.length) {
      const ok = await slideOff();
      if (!ok || run !== token) return;
      stopAll();
      Object.assign(st, { order: shuffle(d.cards), pos: 0 });
      S.faceUp = false;
      save();
      setCard(null, false);
      paint();
      return;
    }
    if (st.pos >= st.order.length) Object.assign(st, { order: shuffle(d.cards), pos: 0 });
    const was = S.faceUp;
    const c = st.order[st.pos];
    st.pos += 1;
    S.faceUp = true;
    save();
    if (was) {
      const ok = await slideOff();
      if (!ok || run !== token) return;
    }
    stopAll();
    setCard(c, false);
    const ok = await flipUp();
    if (!ok || run !== token) return;
    card.classList.remove('is-down');
    stopAll();
    paint();
    const n = levels[c.level].microphones;
    live.textContent = `${c.word}, ${n} ${n === 1 ? 'microphone' : 'microphones'}`;
  } finally {
    if (run === token) busy = false;
  }
}

function switchDeck(name) {
  if (name === S.deck) return;
  token += 1;
  busy = false;
  stopAll();
  S.deck = name;
  S.faceUp = false;
  save();
  applyTheme(name);
  highlight();
  render();
}

async function init() {
  try {
    const res = await fetch('decks.json');
    if (!res.ok) throw new Error(String(res.status));
    decks = parse(await res.json());
  } catch {
    pile.hidden = btn.hidden = count.hidden = carousel.hidden = true;
    error.hidden = false;
    return;
  }
  const saved = load();
  S = {
    deck: typeof saved.deck === 'string' ? saved.deck : '',
    faceUp: saved.faceUp === true,
    decks: saved.decks && typeof saved.decks === 'object' ? saved.decks : {},
  };
  const { st } = cur();
  if (st.pos === 0) S.faceUp = false;
  applyTheme(S.deck);
  buildCarousel();
  highlight();
  render();
  save();
  btn.addEventListener('click', press);
  pile.addEventListener('click', press);
  new ResizeObserver(() => fit()).observe(pile);
  document.addEventListener('visibilitychange', () => {
    if (awake && !document.hidden) keepAwake();
  });
}

init();
