// Grab the Mic - Grego Edition: per-deck colors, fonts and SVG art.
// No behavior here. app.js calls getTheme(deckName) and sets the CSS variables.
// Art is generated from small helpers so every SVG is deterministic.
// Faces keep x 70-530, y 85-325 empty (the word and microphones live there).

const RND = (v) => Math.round(v * 100) / 100;
const rad = (deg) => (deg * Math.PI) / 180;
const polar = (cx, cy, r, deg) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
const fmt = (list) => list.map(([x, y]) => `${RND(x)},${RND(y)}`).join(' ');

function rep(count, fn) {
  let out = '';
  for (let i = 0; i < count; i++) out += fn(i);
  return out;
}

function poly(list, fill, extra = '') {
  return `<polygon points="${fmt(list)}" fill="${fill}"${extra}/>`;
}

function circ(cx, cy, r, fill, extra = '') {
  return `<circle cx="${RND(cx)}" cy="${RND(cy)}" r="${RND(r)}" fill="${fill}"${extra}/>`;
}

function ring(cx, cy, r, stroke, w) {
  return `<circle cx="${RND(cx)}" cy="${RND(cy)}" r="${RND(r)}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
}

function rect(x, y, w, h, fill, extra = '') {
  return `<rect x="${RND(x)}" y="${RND(y)}" width="${RND(w)}" height="${RND(h)}" fill="${fill}"${extra}/>`;
}

function ell(cx, cy, rx, ry, fill, rot = 0) {
  const t = rot ? ` transform="rotate(${RND(rot)} ${RND(cx)} ${RND(cy)})"` : '';
  return `<ellipse cx="${RND(cx)}" cy="${RND(cy)}" rx="${RND(rx)}" ry="${RND(ry)}" fill="${fill}"${t}/>`;
}

// Open polyline with round joins, used for squiggles, bolts and stems.
function line(list, stroke, w) {
  return `<polyline points="${fmt(list)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// Horizontal and vertical squiggles as point lists.
function hwave(x0, x1, y, amp, periods, n = 48) {
  const list = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    list.push([x0 + (x1 - x0) * t, y + amp * Math.sin(2 * Math.PI * periods * t)]);
  }
  return list;
}

function vwave(x, y0, y1, amp, periods, n = 60) {
  const list = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    list.push([x + amp * Math.sin(2 * Math.PI * periods * t), y0 + (y1 - y0) * t]);
  }
  return list;
}

// Star with `points` tips, first tip at angle rot (degrees, -90 = straight up).
function star(cx, cy, ro, ri, points, fill, rot = -90) {
  const list = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? ri : ro;
    list.push(polar(cx, cy, r, rot + (i * 180) / points));
  }
  return poly(list, fill);
}

// Pie wedge from the center, between angles a1 and a2 (degrees).
function wedge(cx, cy, r, a1, a2, fill, steps = 4) {
  const list = [[cx, cy]];
  for (let i = 0; i <= steps; i++) list.push(polar(cx, cy, r, a1 + ((a2 - a1) * i) / steps));
  return poly(list, fill);
}

// Ring sector (rainbow band) between radii r1 and r2.
function band(cx, cy, r1, r2, a1, a2, fill) {
  const outer = [];
  const inner = [];
  for (let i = 0; i <= 8; i++) {
    const a = a1 + ((a2 - a1) * i) / 8;
    outer.push(polar(cx, cy, r2, a));
    inner.unshift(polar(cx, cy, r1, a));
  }
  return poly(outer.concat(inner), fill);
}

// Half disc, flat edge at y = cy, bulging downward.
function halfDisc(cx, cy, r, fill) {
  const list = [];
  for (let i = 0; i <= 60; i++) list.push(polar(cx, cy, r, (i * 180) / 60));
  return poly(list, fill);
}

// Heart with its point at the bottom. k is the scale (about 1 unit = 1 px at k=1).
function heart(cx, cy, k, fill) {
  const list = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * 2 * Math.PI;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    list.push([cx + k * x, cy - k * y]);
  }
  return poly(list, fill);
}

// Palm frond: an arching spine from (ox, oy) that bends by `bend` degrees,
// with leaflet notches along both edges. w is the half-width at the widest point.
function frond(ox, oy, deg, len, bend, w, fill) {
  const N = 16;
  const spine = [[ox, oy]];
  const normals = [];
  for (let i = 0; i <= N; i++) {
    const a = rad(deg + bend * (i / N));
    normals.push([Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2)]);
    if (i < N) {
      const [px, py] = spine[i];
      spine.push([px + Math.cos(a) * (len / N), py + Math.sin(a) * (len / N)]);
    }
  }
  const half = (i) => w * Math.sin(Math.PI * (0.1 + 0.85 * (i / N)));
  const left = [];
  const right = [];
  for (let i = 0; i <= N; i++) {
    const [px, py] = spine[i];
    const [nx, ny] = normals[i];
    const k = i % 2 ? 0.45 : 1; // odd points notch inward, giving leaflets
    left.push([px + nx * half(i) * k, py + ny * half(i) * k]);
    right.push([px - nx * half(i) * k, py - ny * half(i) * k]);
  }
  return poly(left.concat(right.reverse()), fill);
}

// Bat with a small body, two pointed ears and wide wings with a scalloped
// lower edge. s scales everything; d = -1 (left wing) or 1 (right wing).
function bat(x, y, s, fill) {
  const P = (d, u, v) => [x + d * u * s, y + v * s];
  const wing = (d) =>
    poly(
      [
        P(d, 4, -3), P(d, 12, -10), P(d, 22, -13), P(d, 27, -11),
        P(d, 23, -6), P(d, 26, -3), P(d, 22, 0), P(d, 24, 3),
        P(d, 18, 4), P(d, 15, 7), P(d, 10, 5), P(d, 6, 5), P(d, 4, 1),
      ],
      fill
    );
  const ear = (d) => poly([P(d, 2, -6), P(d, 4, -14), P(d, 0, -8)], fill);
  return wing(-1) + wing(1) + ear(-1) + ear(1) + ell(x, y, 6 * s, 8 * s, fill);
}

// Pine tree: two tiers and a trunk. Tip at base - h.
function pine(x, base, h, fill, trunk) {
  const t = base - h;
  return (
    poly([[x, t], [x - h * 0.3, t + h * 0.5], [x + h * 0.3, t + h * 0.5]], fill) +
    poly([[x, t + h * 0.25], [x - h * 0.4, t + h * 0.75], [x + h * 0.4, t + h * 0.75]], fill) +
    rect(x - 4, t + h * 0.75, 8, base - (t + h * 0.75), trunk)
  );
}

// Snowflake: three lines through the center.
function flake(cx, cy, r, stroke) {
  return rep(3, (k) => line([polar(cx, cy, r, k * 60), polar(cx, cy, r, k * 60 + 180)], stroke, 3));
}

// Repeats body for the opposite side of the 600-wide canvas.
function mirror(body) {
  return `<g transform="translate(600 0) scale(-1 1)">${body}</g>`;
}

function svg(body) {
  return `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
}

// ---------------------------------------------------------------------------
// Broadway Musicals: red curtains and a gold valance; wine back with a bulb ring.

function broadwayFace() {
  const RED = '#9b1b2a';
  const DARK = '#6e0f1c';
  const GOLD = '#d99a2b';
  const curtain = `${poly(
    [[0, 0], [62, 0], [44, 80], [60, 160], [42, 240], [62, 320], [46, 400], [0, 400]],
    RED
  )}${line([[22, 0], [34, 80], [18, 160], [32, 240], [20, 320], [30, 400]], DARK, 4)}${circ(24, 190, 9, GOLD)}`;
  const valance = rect(0, 0, 600, 34, RED) + rep(13, (i) => circ(i * 50, 34, 22, RED));
  return svg(mirror(curtain) + curtain + valance);
}

function broadwayBack() {
  const WINE = '#3b0a14';
  const RED = '#9b1b2a';
  const RED2 = '#7a1322';
  const GOLD = '#f2b84b';
  return svg(
    rect(0, 0, 600, 400, WINE) +
      rep(12, (i) => rect(i * 50, 0, 50, 400, i % 2 ? RED2 : RED)) +
      circ(300, 200, 150, WINE) +
      rep(16, (i) => {
        const [x, y] = polar(300, 200, 128, i * 22.5);
        return circ(x, y, 9, GOLD);
      }) +
      star(300, 200, 78, 34, 5, GOLD)
  );
}

// ---------------------------------------------------------------------------
// 90s-2000s: squiggles, triangles and dots in the corners; CD on hot pink.

function nineties() {
  const PINK = '#e0218a';
  const CYAN = '#00b8d9';
  const YELLOW = '#ffd23f';
  const side =
    line(vwave(22, 96, 314, 8, 5), CYAN, 6) +
    poly([[40, 150], [58, 150], [49, 168]], PINK) +
    poly([[40, 236], [58, 236], [49, 254]], YELLOW) +
    poly([[16, 8], [38, 8], [27, 28]], YELLOW) +
    line(hwave(90, 210, 28, 6, 3), PINK, 6) +
    circ(150, 14, 6, CYAN) +
    circ(172, 60, 4, CYAN) +
    circ(122, 62, 5, YELLOW) +
    poly([[16, 372], [38, 372], [27, 392]], CYAN) +
    line(hwave(90, 210, 372, 6, 3), CYAN, 6) +
    circ(150, 386, 6, PINK) +
    circ(176, 346, 4, PINK);
  return svg(side + mirror(side) + poly([[290, 14], [310, 14], [300, 32]], YELLOW) + circ(250, 50, 4, PINK) + circ(350, 50, 4, CYAN));
}

function ninetiesBack() {
  const PINK = '#e0218a';
  const PASTELS = ['#ffe066', '#7ee8fa', '#c3a6ff', '#9dffb0'];
  return svg(
    rect(0, 0, 600, 400, PINK) +
      rep(12, (i) => wedge(300, 200, 150, i * 30, i * 30 + 30, PASTELS[i % 4], 4)) +
      wedge(300, 200, 150, -62, -36, '#ffffff', 4) +
      ring(300, 200, 86, '#ffffff', 3) +
      circ(300, 200, 18, PINK)
  );
}

// ---------------------------------------------------------------------------
// Throwbacks (60s-80s): rainbow bands in two opposite corners; vinyl on mustard.

function throwbacksFace() {
  const ORANGE = '#d2521a';
  const MUSTARD = '#e0a526';
  const BROWN = '#7a3b1b';
  const bands = [
    [98, 88, ORANGE],
    [85, 75, MUSTARD],
    [72, 62, BROWN],
    [59, 49, ORANGE],
    [46, 36, MUSTARD],
  ];
  const corner = bands.map(([r2, r1, c]) => band(0, 0, r1, r2, 0, 90, c)).join('');
  return svg(corner + `<g transform="translate(600 400) rotate(180)">${corner}</g>`);
}

function throwbacksBack() {
  const MUSTARD = '#e0a526';
  const ORANGE = '#d2521a';
  const GROOVE = '#4a2412';
  return svg(
    rect(0, 0, 600, 400, MUSTARD) +
      circ(300, 200, 150, '#2a1608') +
      rep(7, (i) => ring(300, 200, 130 - i * 11, GROOVE, 3)) +
      circ(300, 200, 56, ORANGE) +
      ring(300, 200, 40, MUSTARD, 3) +
      circ(300, 200, 9, MUSTARD)
  );
}

// ---------------------------------------------------------------------------
// 2010s: low-poly triangles on both edges; chevrons and headphones.

function twentyTensFace() {
  const MINT = '#7fd6c2';
  const CORAL = '#e8574a';
  const NAVY = '#12343b';
  const colors = [MINT, CORAL, NAVY, MINT, NAVY, CORAL, MINT, CORAL, NAVY];
  const L = (j) => [0, j * 45];
  const B = (j) => [30 + 26 * Math.abs(Math.sin(j * 2.1)), j * 45 + 22.5];
  let side = '';
  for (let j = 0; j < 9; j++) {
    side += poly([L(j), B(j), L(j + 1)], colors[j]);
    side += poly([B(j), B(j + 1), L(j + 1)], colors[(j + 1) % colors.length]);
  }
  return svg(side + mirror(side));
}

function twentyTensBack() {
  const NAVY = '#12343b';
  const CORAL = '#e8574a';
  const MINT = '#7fd6c2';
  const CHEV = '#1d4a53';
  const chevrons = rep(4, (r) =>
    rep(5, (c) => {
      const x = -20 + c * 130;
      const y = 10 + r * 100;
      return line([[x, y + 40], [x + 60, y], [x + 120, y + 40]], CHEV, 16);
    })
  );
  return svg(
    rect(0, 0, 600, 400, NAVY) +
      chevrons +
      `<path d="M145 225 A155 155 0 0 1 455 225" fill="none" stroke="${CORAL}" stroke-width="26" stroke-linecap="round"/>` +
      rect(118, 205, 46, 112, CORAL, ' rx="14"') +
      rect(436, 205, 46, 112, CORAL, ' rx="14"') +
      rect(128, 225, 26, 70, MINT, ' rx="8"') +
      rect(446, 225, 26, 70, MINT, ' rx="8"')
  );
}

// ---------------------------------------------------------------------------
// Christmas: snowbanks and pines along the bottom, snowflakes on top; wrapped gift.

function christmasFace() {
  const ICE = '#b9dcef';
  const GREEN = '#0d3b2a';
  const GREEN2 = '#1f6b4a';
  const FLAKE = '#5aa7cc';
  const snow = rep(11, (i) => circ(i * 60, 400, 36, ICE));
  const trees =
    pine(50, 398, 62, GREEN, GREEN) +
    pine(140, 398, 56, GREEN2, GREEN) +
    pine(460, 398, 58, GREEN2, GREEN) +
    pine(550, 398, 62, GREEN, GREEN);
  const flakes = [
    [34, 34, 13], [110, 22, 12], [190, 50, 13], [260, 18, 11], [340, 20, 11], [420, 50, 13],
    [500, 22, 12], [566, 34, 13], [34, 150, 12], [30, 250, 12], [566, 150, 12], [570, 250, 12],
  ]
    .map(([x, y, r]) => flake(x, y, r, FLAKE))
    .join('');
  return svg(snow + trees + flakes);
}

function christmasBack() {
  const RED = '#c9242f';
  const DARK_RED = '#a81c26';
  const GOLD = '#e9b43c';
  const EDGE = '#8a5a10';
  const dots = rep(48, (i) => circ(37.5 + (i % 8) * 75, 37.5 + Math.floor(i / 8) * 75, 7, DARK_RED));
  const bow =
    `<g transform="translate(300 176) scale(2.3)">` +
    `<ellipse cx="-46" cy="-22" rx="42" ry="24" fill="${GOLD}" stroke="${EDGE}" stroke-width="2.5" transform="rotate(-20 -46 -22)"/>` +
    `<ellipse cx="46" cy="-22" rx="42" ry="24" fill="${GOLD}" stroke="${EDGE}" stroke-width="2.5" transform="rotate(20 46 -22)"/>` +
    poly([[-4, 4], [-30, 68], [-16, 70], [0, 12]], GOLD, ` stroke="${EDGE}" stroke-width="2.5"`) +
    poly([[4, 4], [30, 68], [16, 70], [0, 12]], GOLD, ` stroke="${EDGE}" stroke-width="2.5"`) +
    circ(0, -4, 14, GOLD, ` stroke="${EDGE}" stroke-width="2.5"`) +
    `</g>`;
  return svg(
    rect(0, 0, 600, 400, RED) +
      dots +
      rect(282, 0, 36, 400, GOLD) +
      rect(0, 186, 600, 28, GOLD) +
      bow
  );
}

// ---------------------------------------------------------------------------
// Halloween: hills, gravestones, a bare tree and bats; jack-o'-lantern on purple.

function halloweenFace() {
  const BLACK = '#1b1026';
  const hill = [];
  for (let x = 0; x <= 600; x += 20) hill.push([x, 352 + 12 * Math.sin(x / 70)]);
  hill.push([600, 400], [0, 400]);
  // Rounded slabs, rising from the hill (tops all at y >= 336).
  const stones =
    rect(22, 336, 30, 60, BLACK, ' rx="15"') +
    rect(60, 350, 28, 46, BLACK, ' rx="14"') +
    rect(468, 344, 30, 54, BLACK, ' rx="15"') +
    rect(506, 356, 26, 40, BLACK, ' rx="13"');
  // Bare tree on the far right edge: tapered trunk, forked branches, top near y 180.
  const tree =
    line([[556, 400], [556, 250], [560, 190]], BLACK, 12) +
    line([[558, 236], [586, 198], [596, 174]], BLACK, 7) +
    line([[558, 226], [540, 192], [544, 170]], BLACK, 6) +
    line([[586, 198], [592, 180]], BLACK, 4);
  const bats =
    bat(110, 44, 1.6, BLACK) +
    bat(300, 30, 1.3, BLACK) +
    bat(490, 44, 1.6, BLACK) +
    bat(32, 210, 1.1, BLACK);
  return svg(poly(hill, BLACK) + stones + tree + bats);
}

function halloweenBack() {
  const PURPLE = '#4b1f6b';
  const BODY = '#f58a1f';
  const RIB = '#c75f0b';
  const GLOW = '#ffc53d';
  const FACE = '#1b1026';
  const pumpkin =
    ell(300, 205, 128, 118, BODY) +
    `<ellipse cx="300" cy="205" rx="64" ry="118" fill="none" stroke="${RIB}" stroke-width="6"/>` +
    rect(288, 58, 24, 44, '#2d5a1f', ' rx="6"') +
    ell(300, 205, 92, 84, GLOW) +
    poly([[236, 172], [276, 172], [256, 212]], FACE) +
    poly([[324, 172], [364, 172], [344, 212]], FACE) +
    poly([[290, 226], [310, 226], [300, 246]], FACE) +
    poly(
      [[228, 250], [372, 250], [354, 282], [336, 260], [316, 290], [300, 266], [284, 290], [264, 260], [246, 282]],
      FACE
    );
  return svg(rect(0, 0, 600, 400, PURPLE) + circ(300, 200, 190, '#5e2d85') + circ(300, 200, 164, '#72399f') + pumpkin);
}

// ---------------------------------------------------------------------------
// Girl Power & Power Ballads: rays from the bottom corners; heart with a bolt.

function girlPowerFace() {
  const ACC = '#e8298f';
  const INK = '#5b0f4d';
  const rays = rep(9, (i) => {
    const a = -80 + i * 9;
    return wedge(0, 400, 95, a - 2.5, a + 2.5, ACC, 3);
  });
  return svg(
    rays +
      mirror(rays) +
      heart(110, 44, 1.2, ACC) +
      heart(300, 30, 1.2, ACC) +
      heart(490, 44, 1.2, ACC) +
      heart(34, 150, 1.1, ACC) +
      heart(566, 150, 1.1, ACC) +
      star(200, 42, 16, 7, 5, INK) +
      star(400, 42, 16, 7, 5, INK) +
      star(34, 240, 14, 6, 5, INK) +
      star(566, 240, 14, 6, 5, INK)
  );
}

function girlPowerBack() {
  const PLUM = '#5b0f4d';
  const ACC = '#e8298f';
  const MAG = '#7d1466';
  return svg(
    rect(0, 0, 600, 400, PLUM) +
      rep(16, (i) => wedge(300, 200, 420, i * 22.5, i * 22.5 + 11.25, i % 2 ? ACC : MAG, 3)) +
      heart(300, 176, 9.5, '#ffe3f1') +
      poly([[316, 140], [262, 206], [292, 206], [276, 262], [340, 190], [308, 190], [332, 140]], PLUM)
  );
}

// ---------------------------------------------------------------------------
// Rock: lightning and studs on the edges; speaker cabinet on dark gray.

function rockFace() {
  const BOLT = '#ff3b2f';
  const STUD = '#9e9e9e';
  const bolt = line([[44, 0], [18, 120], [44, 120], [16, 250], [46, 250], [24, 400]], BOLT, 9);
  const studs = rep(11, (i) => circ(100 + i * 40, 20, 5, STUD) + circ(100 + i * 40, 380, 5, STUD));
  return svg(bolt + mirror(bolt) + studs);
}

function rockBack() {

  const CAB = '#ff3b2f';
  const DARK = '#141414';
  const STUD = '#9e9e9e';
  return svg(
    rect(0, 0, 600, 400, '#1f1f1f') +
      rect(120, 40, 360, 320, CAB) +
      rep(11, (i) => circ(150 + i * 30, 72, 6, DARK) + circ(150 + i * 30, 328, 6, DARK)) +
      circ(300, 200, 105, '#1f1f1f') +
      ring(300, 200, 84, STUD, 6) +
      circ(300, 200, 24, STUD) +
      circ(138, 58, 10, STUD) +
      circ(462, 58, 10, STUD) +
      circ(138, 342, 10, STUD) +
      circ(462, 342, 10, STUD)
  );
}

// ---------------------------------------------------------------------------
// Pop Anthems: halftone dots shrinking in from the corners, thick black border;
// comic burst on halftone blue.

function popFace() {
  const INK = '#101010';
  let dots = '';
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    for (let ix = 0; ix < 5; ix++) {
      for (let iy = 0; iy < 5; iy++) {
        const dx = ix * 26 + 4;
        const dy = iy * 26 + 4;
        const r = 9 * (1 - Math.hypot(dx, dy) / 105);
        if (r > 1.2) dots += circ(sx ? 600 - dx : dx, sy ? 400 - dy : dy, r, INK);
      }
    }
  }
  return svg(rect(6, 6, 588, 388, 'none', ` stroke="${INK}" stroke-width="12"`) + dots);
}

function popBack() {
  const BLUE = '#0b4fd6';
  const DOT = '#0a3fae';
  let dots = '';
  for (let x = 25; x < 600; x += 50) {
    for (let y = 25; y < 400; y += 50) {
      const d = Math.hypot(x - 300, y - 200);
      if (d < 175) continue;
      dots += circ(x, y, Math.min(9, 1 + d / 40), DOT);
    }
  }
  return svg(
    rect(0, 0, 600, 400, BLUE) +
      dots +
      star(300, 200, 160, 118, 16, '#d81e2c') +
      star(300, 200, 142, 104, 16, '#ffffff') +
      star(300, 200, 110, 80, 16, '#ffe11a')
  );
}

// ---------------------------------------------------------------------------
// Movie Soundtracks: film strips top and bottom; clapperboard on theater red.

function moviesFace() {
  const INK = '#20242c';
  const CARD = '#f3ead7';
  const top = rect(0, 0, 600, 38, INK) + rep(20, (i) => rect(12 + i * 30, 9, 18, 20, CARD, ' rx="4"'));
  const bottom = rect(0, 362, 600, 38, INK) + rep(20, (i) => rect(12 + i * 30, 371, 18, 20, CARD, ' rx="4"'));
  return svg(top + bottom);
}

function moviesBack() {
  const RED = '#b3261e';
  const INK = '#20242c';
  const CREAM = '#f3ead7';
  const stripes = rep(5, (i) => {
    const a = 126 + i * 74;
    return poly([[a, 80], [a + 37, 80], [a + 27, 142], [a - 10, 142]], INK);
  });
  return svg(
    rect(0, 0, 600, 400, RED) +
      rect(120, 150, 360, 190, INK, ' rx="10"') +
      rect(146, 178, 308, 118, CREAM) +
      rect(170, 198, 150, 12, INK) +
      rect(170, 224, 220, 10, INK) +
      rect(170, 246, 110, 10, INK) +
      `<g transform="rotate(-10 300 150)">${rect(116, 80, 368, 62, CREAM)}${stripes}</g>`
  );
}

// ---------------------------------------------------------------------------
// Summer Hits: layered waves, sun and palm fronds in the top corners; watermelon.

function summerFace() {
  const SEA = ['#4fb8b0', '#00a2a8', '#006d77'];
  const wave = (base, phase, fill) => {
    const list = [];
    for (let x = 0; x <= 600; x += 10) list.push([x, base + 8 * Math.sin(x / 45 + phase)]);
    list.push([600, 400], [0, 400]);
    return poly(list, fill);
  };
  const sun =
    circ(566, 36, 26, '#ff9f1c') +
    rep(8, (i) => {
      const [x1, y1] = polar(566, 36, 34, i * 45);
      const [x2, y2] = polar(566, 36, 44, i * 45);
      return line([[x1, y1], [x2, y2]], '#ff9f1c', 5);
    });
  // Five arching fronds from the top-left corner, in greens distinct from the teal stage.
  const palm = rep(5, (i) => frond(0, 0, -4 + i * 17, 96, 24, 9, i % 2 ? '#2f7a34' : '#4f9d3a'));
  return svg(wave(338, 0, SEA[0]) + wave(352, 1.5, SEA[1]) + wave(368, 3, SEA[2]) + sun + palm);
}

function summerBack() {
  const TURQ = '#19b5b0';
  const DARK_GREEN = '#0b6b3a';
  const WHITE = '#e9f7d0';
  const FLESH = '#ff5a6e';
  const SEED = '#1d1d1d';
  const dots = rep(24, (i) => {
    const x = 25 + (i % 12) * 50;
    const y = i < 12 ? 18 : 382;
    return circ(x, y, 4, '#3fcbc6');
  });
  const seeds = rep(8, (i) => {
    const a = 20 + i * 20;
    return circ(...polar(300, 60, 110, a), 6, SEED) + circ(...polar(300, 60, 170, a), 6, SEED);
  });
  return svg(
    rect(0, 0, 600, 400, TURQ) +
      dots +
      halfDisc(300, 60, 260, DARK_GREEN) +
      halfDisc(300, 60, 240, WHITE) +
      halfDisc(300, 60, 224, FLESH) +
      seeds
  );
}

// ---------------------------------------------------------------------------
// Bailey's Playlist 2026: leafy sprigs curling in from two opposite corners;
// cassette on dusty rose.

// A curved sprig hugging the top-left corner: a quadratic stem (about 180 units
// long) with eight pairs of leaves in two greens. It runs along the top band
// and down the left strip, so it stays outside the clear zone.
function playlistFace() {
  const STEM = '#3f5a44';
  const LEAF_A = '#8fb07f';
  const LEAF_B = '#4f7f55';
  const P0 = [120, 10];
  const C = [14, 18];
  const P2 = [6, 120];
  const q = (t) => [
    (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * C[0] + t * t * P2[0],
    (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * C[1] + t * t * P2[1],
  ];
  const stem = [];
  for (let i = 0; i <= 30; i++) stem.push(q(i / 30));
  let leaves = '';
  for (let k = 0; k < 8; k++) {
    const t = 0.1 + k * 0.11;
    const [px, py] = q(t);
    const [qx, qy] = q(t + 0.01);
    const ang = (Math.atan2(qy - py, qx - px) * 180) / Math.PI;
    const side = k % 2 ? 1 : -1;
    const nx = -Math.sin(rad(ang));
    const ny = Math.cos(rad(ang));
    const cx = px + nx * side * 9;
    const cy = py + ny * side * 9;
    leaves += ell(cx, cy, 13, 5.5, k % 2 ? LEAF_A : LEAF_B, ang + side * 50);
  }
  const sprig = line(stem, STEM, 4) + leaves;
  return svg(sprig + `<g transform="translate(600 400) rotate(180)">${sprig}</g>`);
}

function playlistBack() {
  const ROSE = '#d8a7a0';
  const BODY = '#3c4a3e';
  const CREAM = '#f7f1e8';
  const TAPE = '#b4553a';
  const LEAF = '#6f8f6a';
  const WINDOW = '#2b342c';
  return svg(
    rect(0, 0, 600, 400, ROSE) +
      rect(110, 80, 380, 260, BODY, ' rx="16"') +
      rect(140, 100, 320, 90, CREAM, ' rx="6"') +
      rect(164, 122, 170, 12, TAPE) +
      rect(164, 146, 120, 10, LEAF) +
      rect(190, 200, 220, 100, WINDOW, ' rx="8"') +
      circ(236, 250, 34, CREAM) +
      circ(364, 250, 34, CREAM) +
      circ(236, 250, 12, BODY) +
      circ(364, 250, 12, BODY) +
      rect(236, 280, 128, 12, TAPE) +
      circ(180, 320, 10, ROSE) +
      circ(420, 320, 10, ROSE) +
      ell(74, 60, 26, 11, LEAF, -35) +
      ell(530, 344, 26, 11, LEAF, -35) +
      ell(106, 44, 18, 8, '#4a5a4c', -70)
  );
}

// ---------------------------------------------------------------------------
// Everything (built-in deck): kaleidoscope of cut-glass shards.
// A 30-degree wedge is tiled by 17 triangles that share edges with no gaps.
// The wedge is mirrored across its 30-degree edge (true reflection, same colors),
// and the 60-degree pair is rotated six times. Shards that touch a mirror line
// join their reflections into larger diamonds, arrowheads and star points.

const KAL_PAL = ['#c2137a', '#5b2bb8', '#2456e0', '#14a8a0', '#0f8a52', '#ff6f59', '#ffc233', '#ffd1e6', '#bff5ee'];
const KAL_LIGHT = new Set(['#ffc233', '#ffd1e6', '#bff5ee']);

// Zipper triangulation of two polylines (A inner, B outer) that are monotone in
// key() and share their first and last key values. Returns index triples.
function zipper(A, B, key) {
  const tris = [];
  let i = 0;
  let j = 0;
  while (i < A.length - 1 || j < B.length - 1) {
    const canA = i < A.length - 1;
    const canB = j < B.length - 1;
    if (canB && (!canA || key(B[j + 1]) <= key(A[i + 1]))) {
      tris.push([A[i], B[j], B[j + 1]]);
      j++;
    } else {
      tris.push([A[i], A[i + 1], B[j]]);
      i++;
    }
  }
  return tris;
}

// Index of each triangle's mirror image, given a vertex mirror map mv.
function mirrorTris(tris, mv) {
  const key = (t) => [...t].sort((a, b) => a - b).join(',');
  const idx = new Map(tris.map((t, i) => [key(t), i]));
  return tris.map((t) => {
    const m = idx.get(key(t.map(mv)));
    if (m === undefined) throw new Error('mirror shard missing');
    return m;
  });
}

// Greedy coloring: shards that share an edge differ, and two light colors never
// touch. If mirrorOf is given, each shard and its mirror get the same color.
function colorShards(tris, mirrorOf = null) {
  const edges = new Map();
  tris.forEach((t, ti) => {
    for (let e = 0; e < 3; e++) {
      const a = t[e];
      const b = t[(e + 1) % 3];
      const k = Math.min(a, b) + ',' + Math.max(a, b);
      if (!edges.has(k)) edges.set(k, []);
      edges.get(k).push(ti);
    }
  });
  const nb = tris.map(() => new Set());
  for (const list of edges.values()) {
    for (const x of list) for (const y of list) if (x !== y) nb[x].add(y);
  }
  const col = new Array(tris.length).fill(null);
  const clash = (a, b) => a === b || (KAL_LIGHT.has(a) && KAL_LIGHT.has(b));
  const fits = (ti, c) => [...nb[ti]].every((n) => col[n] === null || !clash(col[n], c));
  for (let ti = 0; ti < tris.length; ti++) {
    if (col[ti] !== null) continue;
    const mi = mirrorOf ? mirrorOf[ti] : ti;
    if (mi !== ti && nb[ti].has(mi)) throw new Error('mirror pair is adjacent');
    // Start each shard's search at a different palette index so all colors get used.
    const start = ti % KAL_PAL.length;
    const order = KAL_PAL.slice(start).concat(KAL_PAL.slice(0, start));
    const c = order.find((p) => fits(ti, p) && (mi === ti || (col[mi] === null && fits(mi, p))));
    if (!c) throw new Error('no color for shard ' + ti);
    col[ti] = c;
    if (mi !== ti) col[mi] = c;
  }
  return col;
}

function kalSub(pts) {
  return 'M' + pts.map(([x, y]) => `${RND(x)} ${RND(y)}`).join('L') + 'Z';
}

// Wedge vertices as [radius, degrees] from the center (300,200).
// Layers: center, L1 (r~90-120), L2 (r~190-262), L3 (r~414-452, beyond the corners).
// Endpoints of each layer sit on the two wedge edges at 0 and 30 degrees, at uneven radii.
const KAL_WEDGE_PTS = [
  [0, 0],
  [92, 0], [120, 10], [86, 20], [112, 30],
  [214, 0], [244, 8], [190, 17], [232, 24], [262, 30],
  [414, 0], [446, 11], [428, 19], [452, 30],
];
const KAL_WEDGE_TRIS = [
  [0, 1, 2], [0, 2, 3], [0, 3, 4],
  ...zipper([1, 2, 3, 4], [5, 6, 7, 8, 9], (v) => KAL_WEDGE_PTS[v][1]),
  ...zipper([5, 6, 7, 8, 9], [10, 11, 12, 13], (v) => KAL_WEDGE_PTS[v][1]),
];
const KAL_WEDGE_COLS = colorShards(KAL_WEDGE_TRIS, null);

function kaleidoscopeBack() {
  const cx = 300;
  const cy = 200;
  const toXY = (r, deg) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
  const paths = new Map();
  KAL_WEDGE_TRIS.forEach((t, ti) => {
    const c = KAL_WEDGE_COLS[ti];
    for (let m = 0; m < 2; m++) {
      for (let k = 0; k < 6; k++) {
        const xy = t.map((v) => {
          const [r, deg] = KAL_WEDGE_PTS[v];
          return toXY(r, (m ? 60 - deg : deg) + 60 * k);
        });
        paths.set(c, (paths.get(c) || '') + kalSub(xy));
      }
    }
  });
  const body = [...paths].map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join('');
  return svg(body);
}

// Face border: a continuous band of shards on each edge, bleeding off the card.
// Top band: bleed line at y=-20 against a zigzag at y=34/52 (about 50 deep).
// Left band: bleed line at x=-20 against a zigzag at x=25/45 (about 45 deep).
// Top and left bands are drawn once; bottom and right come from mirror transforms.
// Both bands are symmetric about their own mid-line, and their colors are paired.
const KAL_TOP_PTS = [
  ...[-30, 45, 135, 225, 300, 375, 465, 555, 630].map((x) => [x, -20]),
  ...Array.from({ length: 15 }, (_, i) => [-30 + (660 / 14) * i, i % 2 === 0 ? 34 : 52]),
];
const KAL_TOP_MV = (v) => (v <= 8 ? 8 - v : 32 - v);
// Left half zipped; the centre shard is its own mirror (apex on the axis); right half mirrors the left.
const KAL_TOP_LEFT = zipper([9, 10, 11, 12, 13, 14, 15], [0, 1, 2, 3, 4], (v) => KAL_TOP_PTS[v][0]);
const KAL_TOP_TRIS = [...KAL_TOP_LEFT, [4, 15, 17], ...KAL_TOP_LEFT.map((t) => t.map(KAL_TOP_MV))];
const KAL_TOP_COLS = colorShards(KAL_TOP_TRIS, mirrorTris(KAL_TOP_TRIS, KAL_TOP_MV));

const KAL_LEFT_PTS = [
  ...Array.from({ length: 9 }, (_, i) => [-20, 200 + 42.5 * (i - 4)]),
  ...Array.from({ length: 17 }, (_, i) => [i % 2 === 0 ? 25 : 45, 30 + 21.25 * i]),
];
const KAL_LEFT_MV = (v) => (v <= 8 ? 8 - v : 34 - v);
// Upper half zipped; the centre shard is its own mirror (apex on the axis); lower half mirrors the upper.
const KAL_LEFT_UP = zipper([9, 10, 11, 12, 13, 14, 15, 16], [0, 1, 2, 3, 4], (v) => KAL_LEFT_PTS[v][1]);
const KAL_LEFT_TRIS = [...KAL_LEFT_UP, [4, 16, 18], ...KAL_LEFT_UP.map((t) => t.map(KAL_LEFT_MV))];
const KAL_LEFT_COLS = colorShards(KAL_LEFT_TRIS, mirrorTris(KAL_LEFT_TRIS, KAL_LEFT_MV));

function kaleidoscopeFace() {
  const bandPaths = (pts, tris, cols) => {
    const m = new Map();
    tris.forEach((t, ti) => {
      const c = cols[ti];
      m.set(c, (m.get(c) || '') + kalSub(t.map((v) => pts[v])));
    });
    return [...m].map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join('');
  };
  const top = bandPaths(KAL_TOP_PTS, KAL_TOP_TRIS, KAL_TOP_COLS);
  const left = bandPaths(KAL_LEFT_PTS, KAL_LEFT_TRIS, KAL_LEFT_COLS);
  return svg(
    top +
      `<g transform="translate(0 400) scale(1 -1)">${top}</g>` +
      left +
      `<g transform="translate(600 0) scale(-1 1)">${left}</g>`
  );
}

// ---------------------------------------------------------------------------
// Default for decks not listed here.

const DEFAULT_THEME = {
  stage: '#222222',
  stageInk: '#ffffff',
  card: '#ffffff',
  ink: '#111111',
  accent: '#2f6fe0',
  button: '#2f6fe0',
  buttonInk: '#ffffff',
  font: "system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif",
  weight: 700,
  transform: 'none',
  face: svg(
    star(40, 40, 22, 9, 5, '#2f6fe0') +
      star(560, 40, 22, 9, 5, '#2f6fe0') +
      star(40, 360, 22, 9, 5, '#2f6fe0') +
      star(560, 360, 22, 9, 5, '#2f6fe0')
  ),
  back: svg(rect(0, 0, 600, 400, '#222222') + star(300, 200, 150, 64, 5, '#2f6fe0')),
};

const THEMES = {
  'Broadway Musicals': {
    stage: '#3b0a14',
    stageInk: '#fff4dc',
    stageAccent: '#e0a030',
    card: '#fff4dc',
    ink: '#5a0f1c',
    accent: '#a86c00',
    button: '#c8860d',
    buttonInk: '#3b0a14',
    font: "Didot, 'Bodoni 72', 'Playfair Display', Georgia, serif",
    weight: 700,
    transform: 'none',
    face: broadwayFace(),
    back: broadwayBack(),
  },
  '90s-2000s': {
    stage: '#1f1b5c',
    stageInk: '#e6f4ff',
    card: '#e6f4ff',
    ink: '#1f1b5c',
    accent: '#e0218a',
    button: '#e6f4ff',
    buttonInk: '#1f1b5c',
    font: "Futura, 'Century Gothic', 'Trebuchet MS', sans-serif",
    weight: 700,
    transform: 'none',
    face: nineties(),
    back: ninetiesBack(),
  },
  'Throwbacks (60s-80s)': {
    stage: '#4a2412',
    stageInk: '#fbe8c4',
    card: '#fbe8c4',
    ink: '#4a2412',
    accent: '#d2521a',
    button: '#e0a526',
    buttonInk: '#4a2412',
    font: "Rockwell, 'Roboto Slab', Georgia, serif",
    weight: 700,
    transform: 'none',
    face: throwbacksFace(),
    back: throwbacksBack(),
  },
  '2010s': {
    stage: '#12343b',
    stageInk: '#f4f7f5',
    card: '#f4f7f5',
    ink: '#12343b',
    accent: '#e8574a',
    button: '#7fd6c2',
    buttonInk: '#12343b',
    font: "'Avenir Next', 'Segoe UI', Helvetica, Arial, sans-serif",
    weight: 900,
    transform: 'none',
    face: twentyTensFace(),
    back: twentyTensBack(),
  },
  Christmas: {
    stage: '#0d3b2a',
    stageInk: '#fbfdfb',
    stageAccent: '#ff6b6b',
    card: '#fbfdfb',
    ink: '#0d3b2a',
    accent: '#c9242f',
    button: '#fbfdfb',
    buttonInk: '#0d3b2a',
    font: "Cochin, Georgia, 'Times New Roman', serif",
    weight: 700,
    transform: 'none',
    face: christmasFace(),
    back: christmasBack(),
  },
  Halloween: {
    stage: '#1b1026',
    stageInk: '#f58a1f',
    stageAccent: '#f58a1f',
    card: '#f58a1f',
    ink: '#1b1026',
    accent: '#1b1026',
    button: '#f58a1f',
    buttonInk: '#1b1026',
    font: "Chalkduster, 'Marker Felt', 'Comic Sans MS', cursive",
    weight: 700,
    transform: 'none',
    face: halloweenFace(),
    back: halloweenBack(),
  },
  'Girl Power & Power Ballads': {
    stage: '#5b0f4d',
    stageInk: '#ffe3f1',
    card: '#ffe3f1',
    ink: '#5b0f4d',
    accent: '#e8298f',
    button: '#ffe3f1',
    buttonInk: '#5b0f4d',
    font: "'Avenir Next Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif",
    weight: 900,
    transform: 'uppercase',
    face: girlPowerFace(),
    back: girlPowerBack(),
  },
  Rock: {
    stage: '#141414',
    stageInk: '#ffffff',
    card: '#1f1f1f',
    ink: '#ffffff',
    accent: '#ff3b2f',
    button: '#ff3b2f',
    buttonInk: '#141414',
    font: "'HelveticaNeue-CondensedBlack', 'Helvetica Neue', 'Arial Narrow', Impact, sans-serif",
    weight: 900,
    transform: 'uppercase',
    face: rockFace(),
    back: rockBack(),
  },
  'Pop Anthems': {
    stage: '#0b4fd6',
    stageInk: '#ffffff',
    stageAccent: '#ffe11a',
    card: '#ffe11a',
    ink: '#101010',
    accent: '#d81e2c',
    button: '#ffe11a',
    buttonInk: '#101010',
    font: "'Arial Rounded MT Bold', 'Arial Rounded MT', Arial, sans-serif",
    weight: 700,
    transform: 'none',
    face: popFace(),
    back: popBack(),
  },
  'Movie Soundtracks': {
    stage: '#20242c',
    stageInk: '#f3ead7',
    stageAccent: '#ff6b5e',
    card: '#f3ead7',
    ink: '#20242c',
    accent: '#b3261e',
    button: '#b3261e',
    buttonInk: '#f3ead7',
    font: "'American Typewriter', 'Courier New', Courier, monospace",
    weight: 700,
    transform: 'none',
    face: moviesFace(),
    back: moviesBack(),
  },
  'Summer Hits': {
    stage: '#006d77',
    stageInk: '#fff7e0',
    stageAccent: '#ffd166',
    card: '#fff7e0',
    ink: '#075057',
    accent: '#e4572e',
    button: '#ffd166',
    buttonInk: '#075057',
    font: "'Marker Felt', 'Comic Sans MS', cursive",
    weight: 700,
    transform: 'none',
    face: summerFace(),
    back: summerBack(),
  },
  "Bailey's Playlist 2026": {
    stage: '#4a5a4c',
    stageInk: '#f7f1e8',
    stageAccent: '#f2a58a',
    card: '#f7f1e8',
    ink: '#3c4a3e',
    accent: '#b4553a',
    button: '#f7f1e8',
    buttonInk: '#3c4a3e',
    font: "Noteworthy, 'Bradley Hand', 'Segoe Print', cursive",
    weight: 700,
    transform: 'none',
    face: playlistFace(),
    back: playlistBack(),
  },
  Everything: {
    stage: '#1a1040',
    stageInk: '#ffffff',
    stageAccent: '#ff6fbf',
    card: '#ffffff',
    ink: '#1a1040',
    accent: '#c2187a',
    button: '#c2187a',
    buttonInk: '#ffffff',
    font: "'Avenir Next', 'Segoe UI', Helvetica, Arial, sans-serif",
    weight: 900,
    transform: 'none',
    face: kaleidoscopeFace(),
    back: kaleidoscopeBack(),
  },
};

export function getTheme(deckName) {
  return Object.prototype.hasOwnProperty.call(THEMES, deckName) ? THEMES[deckName] : DEFAULT_THEME;
}
