import { getTheme } from './themes.js';

const KEY = 'gtm-grego-v1';
const MIC = '<svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const $ = (id) => document.getElementById(id);
const carousel = $('carousel'), pile = $('pile'), deck = $('deck'), card = $('card');
const front = $('front'), word = $('word'), mics = $('mics'), hint = $('hint');
const frontArt = $('front-art'), backArt = $('back-art'), underArt = $('under-art');
const btn = $('flip'), count = $('count'), live = $('live'), error = $('error');
const menuBtn = $('menu-btn'), menu = $('menu'), scrim = $('scrim');
const menuHint = $('menu-hint'), hintWhy = $('hint-why'), menuReplay = $('menu-replay');
const menuFull = $('menu-full'), fullLabel = $('full-label'), fullWhy = $('full-why');
const replay = $('replay'), resetDeckBtn = $('reset-deck'), resetAllBtn = $('reset-all');
const step1 = $('step-1'), step2 = $('step-2'), confirmText = $('confirm-text');
const resetConfirm = $('reset-confirm'), resetBack = $('reset-back');
const resetDeckSub = $('reset-deck-sub'), resetAllSub = $('reset-all-sub'), resetCancel = $('reset-cancel');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let decks = [], levels = {}, hints = new Map();
let S = { deck: '', faceUp: false, decks: {} };
let token = 0, busy = false, awake = false, autoFull = false;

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
const hintFor = (c) => (c ? hints.get(c.word.toLowerCase()) : undefined);

function parse(data) {
  levels = data.difficulty_key;
  const order = Object.keys(levels);
  const cats = data.categories.map((c) => ({
    id: c.name,
    name: c.name,
    cards: order.flatMap((lv) => (c[lv] || []).map((word) => ({ word, level: lv }))),
  }));
  if (!cats.length) throw new Error('no decks');
  const all = new Map();
  for (const { word, level } of cats.flatMap((d) => d.cards)) {
    const k = word.toLowerCase();
    const prev = all.get(k);
    if (!prev) all.set(k, { word, level });
    else if (levels[level].microphones < levels[prev.level].microphones) prev.level = level;
  }
  hints = new Map(Object.entries(data.hints || {})
    .filter(([, v]) => typeof v === 'string' && v.trim())
    .map(([k, v]) => [k.toLowerCase(), v.trim()]));
  return [{ id: '*', name: 'Everything', cards: [...all.values()] }, ...cats];
}

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ }
}

function cur() {
  const d = decks.find((x) => x.id === S.deck) || decks[0];
  S.deck = d.id;
  let st = S.decks[d.id];
  if (!st || !Array.isArray(st.order) || !Number.isInteger(st.pos) ||
      st.pos < 0 || st.pos > st.order.length || !sameCards(st.order, d.cards)) {
    st = S.decks[d.id] = { order: shuffle(d.cards), pos: 0 };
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
    b.dataset.id = d.id;
    const mini = document.createElement('span');
    mini.className = 'mini';
    mini.innerHTML = getTheme(d.name).back;
    const label = document.createElement('span');
    label.textContent = d.name;
    b.append(mini, label);
    b.addEventListener('click', () => switchDeck(d.id));
    return b;
  }));
}

function highlight(behavior = 'smooth') {
  for (const b of carousel.children) {
    const on = b.dataset.id === S.deck;
    b.setAttribute('aria-pressed', String(on));
    // The carousel is a row, or a column on phones. Only one axis can scroll.
    if (on) {
      carousel.scrollTo({
        left: b.offsetLeft - (carousel.clientWidth - b.offsetWidth) / 2,
        top: b.offsetTop - (carousel.clientHeight - b.offsetHeight) / 2,
        behavior,
      });
    }
  }
}

function fitText(el, max, start) {
  let size = start;
  el.style.fontSize = `${size}px`;
  for (let i = 0; i < 12 && el.offsetWidth > max; i++) {
    size *= (max / el.offsetWidth) * 0.97;
    el.style.fontSize = `${size}px`;
  }
}

function fit() {
  if (word.textContent) fitText(word, front.clientWidth * 0.8, pile.clientHeight * 0.3);
  fitHint();
}

function fitHint() {
  if (!hint.hidden) fitText(hint, front.clientWidth * 0.75, pile.clientHeight * 0.075);
}

function showHint(text) {
  hint.textContent = `Hint: ${text}`;
  hint.hidden = false;
  fitHint();
  live.textContent = hint.textContent;
}

function setCard(c, up = !!c) {
  hint.hidden = true;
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

function faceDown() {
  token += 1;
  busy = false;
  stopAll();
  S.faceUp = false;
  save();
  render();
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

// iPhone Safari has no fullscreen for pages; there the menu points to Add to Home Screen.
const root = document.documentElement;
const canFull = () => !!(document.fullscreenEnabled && root.requestFullscreen);
const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 500;
const isApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

async function goFull() {
  try {
    await root.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation?.lock?.('landscape');
  } catch { /* refused, or no orientation lock: the CSS turn still applies */ }
}

function fullState() {
  const iphone = /iPhone|iPod/.test(navigator.userAgent);
  menuFull.hidden = isApp() || !(canFull() || iphone);
  menuFull.disabled = !canFull();
  fullWhy.hidden = canFull();
  fullLabel.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
}

async function press() {
  if (busy) return;
  // Needs a tap, so the first flip does it. Once per load, so leaving it sticks.
  if (!autoFull) {
    autoFull = true;
    if (isPhone() && canFull() && !isApp() && !document.fullscreenElement) goFull();
  }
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

function switchDeck(id) {
  if (id === S.deck) return;
  S.deck = id;
  applyTheme(cur().d.name);
  highlight();
  faceDown();
}

function resetDeck() {
  const { d } = cur();
  S.decks[d.id] = { order: shuffle(d.cards), pos: 0 };
  faceDown();
}

function resetAll() {
  for (const d of decks) S.decks[d.id] = { order: shuffle(d.cards), pos: 0 };
  faceDown();
}

function menuState() {
  const { st } = cur();
  if (!S.faceUp || busy) return 'Flip a card first';
  if (!hints.size) return 'No hints yet';
  if (!hintFor(st.order[st.pos - 1])) return 'No hint for this card';
  return '';
}

function openMenu() {
  const why = menuState();
  menuHint.disabled = !!why;
  hintWhy.textContent = why;
  hintWhy.hidden = !why;
  fullState();
  menu.hidden = scrim.hidden = false;
  menuBtn.setAttribute('aria-expanded', 'true');
}

function closeMenu() {
  menu.hidden = scrim.hidden = true;
  menuBtn.setAttribute('aria-expanded', 'false');
}

function showStep(n) {
  step1.hidden = n !== 1;
  step2.hidden = n !== 2;
  replay.setAttribute('aria-labelledby', n === 1 ? 'replay-title' : 'confirm-title');
}

function openReplay() {
  const { d, st } = cur();
  resetDeckSub.textContent = `${d.name}, ${st.pos} of ${st.order.length}`;
  resetAllSub.textContent = `All ${decks.length} decks go back to 0`;
  showStep(1);
  replay.showModal();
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
  const { d, st } = cur();
  if (st.pos === 0) S.faceUp = false;
  applyTheme(d.name);
  buildCarousel();
  highlight();
  render();
  save();
  btn.addEventListener('click', press);
  pile.addEventListener('click', press);
  menuBtn.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  scrim.addEventListener('click', closeMenu);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) closeMenu(); });
  menuHint.addEventListener('click', () => {
    if (menuState()) return;
    closeMenu();
    showHint(hintFor(cur().st.order[cur().st.pos - 1]));
  });
  menuReplay.addEventListener('click', () => { closeMenu(); openReplay(); });
  menuFull.addEventListener('click', () => {
    closeMenu();
    autoFull = true;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else goFull();
  });
  resetDeckBtn.addEventListener('click', () => { replay.close(); resetDeck(); });
  resetAllBtn.addEventListener('click', () => {
    confirmText.textContent = `This resets all ${decks.length} decks. You can't undo it.`;
    showStep(2);
    resetBack.focus();
  });
  resetBack.addEventListener('click', () => { showStep(1); resetAllBtn.focus(); });
  resetConfirm.addEventListener('click', () => { replay.close(); resetAll(); });
  resetCancel.addEventListener('click', () => replay.close());
  replay.addEventListener('close', () => showStep(1));
  replay.addEventListener('click', (e) => { if (e.target === replay) replay.close(); });
  new ResizeObserver(fit).observe(pile);
  new ResizeObserver(() => highlight('instant')).observe(carousel);
  document.addEventListener('visibilitychange', () => {
    if (awake && !document.hidden) keepAwake();
  });
}

init();
