/* ==========================================================================
   AVENGERS: ENDGAME — Minimal New Year's Dashboard Logic
   Start Movie: 9:29:30 PM -> Midnight Snap: 02:30:30
   ========================================================================== */

(() => {
  const SNAP_SECONDS = 2 * 3600 + 30 * 60 + 30; // 02:30:30 -> 9:29:30 PM start
  const MOVIE_END_SECONDS = 3 * 3600 + 1 * 60 + 12;

  const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

  function formatHMS(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(s % 60)}`;
  }

  function formatCountdown(ms, countUp = false) {
    const totalSec = Math.max(0, countUp ? Math.floor(ms / 1000) : Math.ceil(ms / 1000));
    return formatHMS(totalSec);
  }

  function formatClock12(date) {
    const h = date.getHours() % 12 || 12;
    const ampm = date.getHours() >= 12 ? 'PM' : 'AM';
    return `${h}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())} ${ampm}`;
  }

  const dom = {
    body: document.body,
    canvas: document.getElementById('fx-canvas'),
    snapFlash: document.getElementById('snap-flash'),

    overlay: document.getElementById('cinematic-overlay'),
    overlayLabel: document.getElementById('cinematic-label'),
    overlayNumber: document.getElementById('cinematic-number'),
    overlaySub: document.getElementById('cinematic-sub'),

    banner: document.getElementById('midnight-banner'),
    bannerYear: document.getElementById('banner-year'),
    btnReplay: document.getElementById('btn-replay-snap'),
    btnDismiss: document.getElementById('btn-dismiss-banner'),

    heroLabel: document.getElementById('hero-label'),
    heroClock: document.getElementById('hero-clock'),
    lineFill: document.getElementById('line-fill'),
    stones: Array.from(document.querySelectorAll('.stone')),

    syncLabel: document.getElementById('sync-label'),
    syncClock: document.getElementById('sync-clock'),
    syncNote: document.getElementById('sync-note'),

    localClock: document.getElementById('local-clock'),
    btnLive: document.getElementById('btn-live'),
    btnPreview: document.getElementById('btn-preview'),
    btnAudio: document.getElementById('btn-audio'),
    btnFullscreen: document.getElementById('btn-fullscreen')
  };

  const audio = new window.EndgameAudio();
  const fx = new window.EndgameFX(dom.canvas, audio);

  const state = {
    simulating: false,
    simBaseMs: 0,
    simStartedPerf: 0,

    lastPrePlaySec: null,
    lastMidnightSec: null,
    launchFlashUntilPerf: 0,
    midnightTriggered: false,
    bannerDismissed: false,
    bannerTimeoutId: null
  };

  function getAnchors() {
    const real = new Date();
    const midnightDate = (real.getMonth() === 0 && real.getDate() === 1 && real.getHours() < 2)
      ? new Date(real.getFullYear(), 0, 1, 0, 0, 0, 0)
      : new Date(real.getFullYear() + 1, 0, 1, 0, 0, 0, 0);

    const midnightMs = midnightDate.getTime();
    const startMs = midnightMs - SNAP_SECONDS * 1000;
    return {
      midnightMs,
      startMs,
      oldYear: midnightDate.getFullYear() - 1,
      newYear: midnightDate.getFullYear()
    };
  }

  function getNowMs() {
    return state.simulating
      ? state.simBaseMs + (performance.now() - state.simStartedPerf)
      : Date.now();
  }

  function triggerMidnight(anchors) {
    state.midnightTriggered = true;
    state.bannerDismissed = false;
    dom.bannerYear.textContent = String(anchors.newYear);
    dom.overlay.classList.add('hidden');

    dom.snapFlash.classList.remove('flash-active');
    void dom.snapFlash.offsetWidth;
    dom.snapFlash.classList.add('flash-active');

    audio.playMidnightSnap();
    fx.triggerMidnightSnap(String(anchors.oldYear));

    clearTimeout(state.bannerTimeoutId);
    dom.banner.classList.add('hidden');
    state.bannerTimeoutId = setTimeout(() => {
      if (state.midnightTriggered && !state.bannerDismissed) {
        dom.banner.classList.remove('hidden');
      }
    }, 2400);
  }

  function clearCelebration() {
    state.midnightTriggered = false;
    state.bannerDismissed = false;
    state.lastMidnightSec = null;
    state.lastPrePlaySec = null;
    state.launchFlashUntilPerf = 0;
    clearTimeout(state.bannerTimeoutId);
    dom.banner.classList.add('hidden');
    dom.overlay.classList.add('hidden');
    dom.snapFlash.classList.remove('flash-active');
    fx.stopCelebration();
  }

  function startPreviewMidnight() {
    const anchors = getAnchors();
    clearCelebration();
    state.simulating = true;
    state.simBaseMs = anchors.midnightMs - 12000;
    state.simStartedPerf = performance.now();
    dom.btnLive.classList.remove('hidden');
  }

  function returnToLive() {
    clearCelebration();
    state.simulating = false;
    dom.btnLive.classList.add('hidden');
  }

  function tick() {
    const anchors = getAnchors();
    const nowMs = getNowMs();
    const perfNow = performance.now();

    const msToStart = anchors.startMs - nowMs;
    const msToMidnight = anchors.midnightMs - nowMs;
    const movieMs = nowMs - anchors.startMs;
    const movieSec = movieMs / 1000;

    dom.localClock.textContent = (state.simulating ? 'PREVIEW · ' : '') + formatClock12(new Date(nowMs));

    let phase = 'pre-show';
    if (msToStart > 0) phase = 'pre-show';
    else if (msToMidnight > 60000) phase = 'movie';
    else if (msToMidnight > 0) phase = 'final-minute';
    else phase = 'post-midnight';
    dom.body.dataset.phase = phase;

    if (phase === 'pre-show') {
      fx.setIntensity(0);
      dom.heroLabel.textContent = `COUNTDOWN TO ${anchors.newYear}`;
      dom.heroClock.textContent = formatCountdown(msToMidnight);

      dom.syncLabel.textContent = 'START MOVIE IN';
      dom.syncClock.textContent = formatCountdown(msToStart);
      dom.syncNote.textContent = 'Press Play at 9:29:30 PM · Snap hits midnight at 02:30:30';

      if (msToStart <= 10000 && msToStart > 0) {
        const secLeft = Math.ceil(msToStart / 1000);
        dom.overlay.classList.remove('hidden');
        dom.overlayNumber.classList.remove('snap-quote');
        dom.overlayLabel.textContent = 'PRESS PLAY AT 9:29:30 PM';
        dom.overlayNumber.textContent = String(secLeft);
        dom.overlaySub.textContent = 'START AT 00:00:00';
        if (state.lastPrePlaySec !== secLeft) {
          state.lastPrePlaySec = secLeft;
          audio.playBeep(secLeft <= 3 ? 980 : 720, 0.12, 0.2);
        }
      } else {
        dom.overlay.classList.add('hidden');
        state.lastPrePlaySec = null;
      }
    } else if (phase === 'movie' || phase === 'final-minute') {
      if (state.lastPrePlaySec !== null && movieMs >= 0 && movieMs < 2500) {
        state.lastPrePlaySec = null;
        state.launchFlashUntilPerf = perfNow + 2200;
        audio.playLaunchGo();
        fx.triggerLaunchPulse();
      }

      if (perfNow < state.launchFlashUntilPerf) {
        dom.overlay.classList.remove('hidden');
        dom.overlayNumber.classList.add('snap-quote');
        dom.overlayLabel.textContent = '9:29:30 PM';
        dom.overlayNumber.textContent = 'PRESS PLAY';
        dom.overlaySub.textContent = 'WHATEVER IT TAKES';
      } else if (msToMidnight > 10000) {
        dom.overlay.classList.add('hidden');
      }

      fx.setIntensity(phase === 'final-minute' ? Math.max(0, Math.min(1, 1 - msToMidnight / 60000)) : 0);

      dom.heroLabel.textContent = `COUNTDOWN TO ${anchors.newYear}`;
      dom.heroClock.textContent = formatCountdown(msToMidnight);

      dom.syncLabel.textContent = 'MOVIE TIME';
      dom.syncClock.textContent = formatHMS(movieSec);
      dom.syncNote.textContent = 'Sync your player to this timestamp · Snap at 02:30:30';

      if (msToMidnight <= 10000 && msToMidnight > 0) {
        const secLeft = Math.ceil(msToMidnight / 1000);
        dom.overlay.classList.remove('hidden');

        if (secLeft > 3) {
          dom.overlayNumber.classList.remove('snap-quote');
          dom.overlayLabel.textContent = `NEW YEAR ${anchors.newYear}`;
          dom.overlayNumber.textContent = String(secLeft);
          dom.overlaySub.textContent = '';
        } else if (secLeft === 3) {
          dom.overlayNumber.classList.add('snap-quote');
          dom.overlayLabel.textContent = '';
          dom.overlayNumber.textContent = 'AND I...';
          dom.overlaySub.textContent = '3';
        } else if (secLeft === 2) {
          dom.overlayNumber.classList.add('snap-quote');
          dom.overlayLabel.textContent = '';
          dom.overlayNumber.textContent = 'AM...';
          dom.overlaySub.textContent = '2';
        } else {
          dom.overlayNumber.classList.add('snap-quote');
          dom.overlayLabel.textContent = '';
          dom.overlayNumber.textContent = 'IRON MAN.';
          dom.overlaySub.textContent = '1';
        }

        if (state.lastMidnightSec !== secLeft) {
          state.lastMidnightSec = secLeft;
          audio.playSurgeTick(secLeft);
        }
      }
    } else {
      if (!state.midnightTriggered) {
        if (msToMidnight > -20000) {
          triggerMidnight(anchors);
        } else {
          state.midnightTriggered = true;
          state.bannerDismissed = true;
        }
      }

      dom.heroLabel.textContent = `HAPPY NEW YEAR ${anchors.newYear}`;
      dom.heroClock.textContent = formatCountdown(Math.abs(msToMidnight), true);

      dom.syncLabel.textContent = 'MOVIE TIME';
      if (movieSec <= MOVIE_END_SECONDS) {
        dom.syncClock.textContent = formatHMS(movieSec);
        dom.syncNote.textContent = 'Post-snap epilogue · Credits at ~03:01:12';
      } else {
        dom.syncClock.textContent = formatHMS(MOVIE_END_SECONDS);
        dom.syncNote.textContent = 'Endgame complete';
      }
    }

    // Infinity Stone progress line
    const pct = Math.max(0, Math.min(100, (movieSec / SNAP_SECONDS) * 100));
    dom.lineFill.style.width = `${pct.toFixed(2)}%`;
    dom.stones.forEach((stone) => {
      stone.classList.toggle('lit', movieSec >= 0 && pct >= Number(stone.dataset.pct));
    });

    requestAnimationFrame(tick);
  }

  dom.btnAudio.addEventListener('click', () => {
    const on = audio.toggle();
    dom.btnAudio.setAttribute('aria-pressed', String(on));
    dom.btnAudio.textContent = on ? '🔊' : '🔇';
  });

  dom.btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  dom.btnPreview.addEventListener('click', startPreviewMidnight);
  dom.btnReplay.addEventListener('click', startPreviewMidnight);
  dom.btnLive.addEventListener('click', returnToLive);
  dom.btnDismiss.addEventListener('click', () => {
    state.bannerDismissed = true;
    dom.banner.classList.add('hidden');
  });

  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'm') dom.btnAudio.click();
    if (e.key.toLowerCase() === 'f') dom.btnFullscreen.click();
  });

  requestAnimationFrame(tick);
})();
