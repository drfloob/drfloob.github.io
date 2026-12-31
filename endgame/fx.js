/* ==========================================================================
   EndgameFX — 60fps Canvas 2D Cinematic Engine
   - Cosmic Starfield + Quantum Dust
   - Final-Minute Converging Infinity Stones
   - Midnight Snap Shockwave + "2026" Blip Dust Disintegration
   - Doctor Strange Sling-Ring Portals + Infinity-Stone Fireworks
   ========================================================================== */

const STONE_COLORS = [
  '#b845ff', // Power
  '#2e90ff', // Space
  '#ff2e4c', // Reality
  '#ff8c1a', // Soul
  '#1ee678', // Time
  '#ffe138'  // Mind
];

class EndgameFX {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;

    this.width = 0;
    this.height = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.stars = [];
    this.quantumDust = [];
    this.shockwaves = [];
    this.blipParticles = [];
    this.portals = [];
    this.portalSparks = [];
    this.fireworks = [];
    this.fireworkSparks = [];

    this.intensity = 0; // 0 = calm, 0..1 = final 60s buildup
    this.celebrating = false;
    this.celebrationElapsed = 0;
    this.nextFireworkTimer = 0;
    this.orbitAngle = 0;

    this._lastFrame = performance.now();
    this._resize();
    window.addEventListener('resize', () => this._resize());
    this._seedAmbient();
    this._loop(performance.now());
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _seedAmbient() {
    this.stars = [];
    for (let i = 0; i < 150; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 1.5 + 0.3,
        alpha: Math.random() * 0.65 + 0.2,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 1.4 + 0.4
      });
    }

    this.quantumDust = [];
    for (let i = 0; i < 42; i++) {
      this.quantumDust.push({
        x: Math.random() * (this.width || 1200),
        y: Math.random() * (this.height || 800),
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 12 - 4,
        r: Math.random() * 2.4 + 0.9,
        color: STONE_COLORS[i % STONE_COLORS.length],
        alpha: Math.random() * 0.35 + 0.12
      });
    }
  }

  setIntensity(val) {
    this.intensity = Math.max(0, Math.min(1, val));
  }

  triggerLaunchPulse() {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    this.shockwaves.push({
      x: cx,
      y: cy,
      r: 20,
      maxR: Math.max(this.width, this.height) * 0.75,
      color: '#57d6ff',
      alpha: 0.9,
      lineWidth: 5,
      speed: 780
    });
  }

  triggerMidnightSnap(oldYearText = '2026') {
    this.celebrating = true;
    this.celebrationElapsed = 0;
    this.nextFireworkTimer = 1.9;
    this.intensity = 0;
    this.portals = [];
    this.blipParticles = [];

    const cx = this.width * 0.5;
    const cy = this.height * 0.48;

    // 1. Multi-ring Infinity Shockwave
    const ringColors = ['#ffffff', '#ffe69a', '#b845ff', '#2e90ff', '#ff8c1a'];
    ringColors.forEach((color, idx) => {
      this.shockwaves.push({
        x: cx,
        y: cy,
        r: 12,
        maxR: Math.hypot(this.width, this.height) * 0.9,
        color,
        alpha: 0.95,
        lineWidth: 8 - idx,
        speed: 980 - idx * 120,
        delay: idx * 0.08
      });
    });

    // 2. Sample old year ("2026") pixels for THE BLIP Dust Disintegration!
    this._spawnBlipYear(String(oldYearText));

    // 3. Open Doctor Strange Sling-Ring Portals
    const minDim = Math.min(this.width, this.height);
    const portalRadius = Math.max(68, Math.min(140, minDim * 0.16));
    this.portals = [
      {
        x: this.width * 0.18,
        y: this.height * 0.52,
        targetR: portalRadius,
        r: 4,
        angle: 0,
        delay: 1.1,
        life: 0,
        maxLife: 11
      },
      {
        x: this.width * 0.82,
        y: this.height * 0.52,
        targetR: portalRadius,
        r: 4,
        angle: Math.PI,
        delay: 1.35,
        life: 0,
        maxLife: 11
      },
      {
        x: this.width * 0.5,
        y: this.height * 0.2,
        targetR: portalRadius * 0.78,
        r: 4,
        angle: Math.PI * 0.5,
        delay: 1.65,
        life: 0,
        maxLife: 10
      }
    ];
  }

  stopCelebration() {
    this.celebrating = false;
    this.celebrationElapsed = 0;
    this.portals = [];
    this.blipParticles = [];
    this.fireworks = [];
    this.fireworkSparks = [];
  }

  _spawnBlipYear(yearStr) {
    const off = document.createElement('canvas');
    const ow = Math.min(900, Math.floor(this.width * 0.85));
    const oh = 260;
    off.width = ow;
    off.height = oh;
    const octx = off.getContext('2d');

    const fontSize = Math.min(200, Math.floor(ow / 3.2));
    octx.font = `900 ${fontSize}px Cinzel, Orbitron, Georgia, serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillStyle = '#ffffff';
    octx.fillText(yearStr, ow / 2, oh / 2);

    const img = octx.getImageData(0, 0, ow, oh).data;
    const step = this.width < 640 ? 5 : 4;
    const startX = (this.width - ow) / 2;
    const startY = this.height * 0.48 - oh / 2;

    for (let y = 0; y < oh; y += step) {
      for (let x = 0; x < ow; x += step) {
        const alpha = img[(y * ow + x) * 4 + 3];
        if (alpha > 120) {
          const normX = x / ow; // 0 left .. 1 right
          // Peel from right-to-left with organic noise, just like Thanos/Tony Blip!
          const detachDelay = 0.25 + (1 - normX) * 1.45 + Math.random() * 0.35;
          const isEmber = Math.random() < 0.28;
          this.blipParticles.push({
            x: startX + x,
            y: startY + y,
            vx: 38 + Math.random() * 95,
            vy: -25 - Math.random() * 70,
            size: Math.random() * 2.5 + 1.3,
            detachDelay,
            age: 0,
            detachedAge: 0,
            maxDetachedLife: 1.8 + Math.random() * 1.4,
            color: isEmber ? '#ffae42' : '#d6c8b4',
            seed: Math.random() * 10
          });
        }
      }
    }
  }

  _spawnFirework() {
    const color = STONE_COLORS[Math.floor(Math.random() * STONE_COLORS.length)];
    const x = this.width * (0.14 + Math.random() * 0.72);
    const targetY = this.height * (0.14 + Math.random() * 0.36);
    this.fireworks.push({
      x,
      y: this.height + 12,
      vx: (Math.random() - 0.5) * 45,
      vy: -(Math.sqrt(2 * 380 * (this.height - targetY)) + 20),
      targetY,
      color
    });
  }

  _burstFirework(fw) {
    if (this.audio) this.audio.playFireworkPop();
    const count = 52;
    const secondary = STONE_COLORS[Math.floor(Math.random() * STONE_COLORS.length)];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed = 75 + Math.random() * 220;
      this.fireworkSparks.push({
        x: fw.x,
        y: fw.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.85,
        color: i % 4 === 0 ? '#fff2be' : (i % 3 === 0 ? secondary : fw.color),
        size: Math.random() * 2.4 + 1.2
      });
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this._lastFrame) / 1000);
    this._lastFrame = now;

    this._update(dt, now / 1000);
    this._render(now / 1000);

    requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt, t) {
    this.orbitAngle += dt * (0.55 + this.intensity * 3.8);

    // Update Quantum Dust
    for (const d of this.quantumDust) {
      d.x += d.vx * dt * (1 + this.intensity * 3);
      d.y += d.vy * dt * (1 + this.intensity * 3);
      if (d.y < -10) {
        d.y = this.height + 10;
        d.x = Math.random() * this.width;
      }
      if (d.x < -10) d.x = this.width + 10;
      if (d.x > this.width + 10) d.x = -10;
    }

    // Update Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      if (s.delay && s.delay > 0) {
        s.delay -= dt;
        continue;
      }
      s.r += s.speed * dt;
      s.alpha = Math.max(0, 1 - s.r / s.maxR);
      if (s.r >= s.maxR) {
        this.shockwaves.splice(i, 1);
      }
    }

    // Update Blip Dust Particles
    for (let i = this.blipParticles.length - 1; i >= 0; i--) {
      const p = this.blipParticles[i];
      p.age += dt;
      if (p.age >= p.detachDelay) {
        p.detachedAge += dt;
        const wind = Math.sin(t * 3.2 + p.seed + p.y * 0.02) * 32;
        p.x += (p.vx + wind) * dt;
        p.y += p.vy * dt;
        p.vx *= 1.008;
        p.vy -= 8 * dt;
        if (p.detachedAge >= p.maxDetachedLife) {
          this.blipParticles.splice(i, 1);
        }
      }
    }

    // Update Doctor Strange Sling-Ring Portals
    for (let i = this.portals.length - 1; i >= 0; i--) {
      const p = this.portals[i];
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      p.life += dt;
      const openFactor = Math.min(1, p.life / 0.85);
      const closeFactor = p.life > p.maxLife - 1.2 ? Math.max(0, (p.maxLife - p.life) / 1.2) : 1;
      p.r = p.targetR * openFactor * closeFactor;
      p.angle += dt * 7.5;

      // Emit fiery tangent sparks along the spinning rim
      if (p.r > 12 && closeFactor > 0.1) {
        const sparkCount = 4;
        for (let s = 0; s < sparkCount; s++) {
          const a = p.angle + (Math.PI * 2 * s) / sparkCount + Math.random() * 0.5;
          const sx = p.x + Math.cos(a) * p.r;
          const sy = p.y + Math.sin(a) * p.r;
          const speed = 75 + Math.random() * 145;
          // Tangent direction (-sin, cos) + slight outward push
          const tx = -Math.sin(a) * speed + Math.cos(a) * 28;
          const ty = Math.cos(a) * speed + Math.sin(a) * 28;
          this.portalSparks.push({
            x: sx,
            y: sy,
            vx: tx,
            vy: ty,
            life: 0,
            maxLife: 0.35 + Math.random() * 0.45,
            size: Math.random() * 2.2 + 1.1
          });
        }
      }

      if (p.life >= p.maxLife) {
        this.portals.splice(i, 1);
      }
    }

    // Update Portal Sparks
    for (let i = this.portalSparks.length - 1; i >= 0; i--) {
      const sp = this.portalSparks[i];
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 190 * dt; // Gravity droop on Doctor Strange sparks!
      sp.vx *= 0.985;
      if (sp.life >= sp.maxLife) {
        this.portalSparks.splice(i, 1);
      }
    }

    // Celebration Fireworks Scheduler
    if (this.celebrating) {
      this.celebrationElapsed += dt;
      this.nextFireworkTimer -= dt;
      if (this.nextFireworkTimer <= 0) {
        this._spawnFirework();
        if (Math.random() < 0.45) this._spawnFirework();
        this.nextFireworkTimer = 0.55 + Math.random() * 0.75;
      }
    }

    // Update Rising Fireworks
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.x += fw.vx * dt;
      fw.y += fw.vy * dt;
      fw.vy += 380 * dt;
      if (fw.vy >= -30 || fw.y <= fw.targetY) {
        this._burstFirework(fw);
        this.fireworks.splice(i, 1);
      }
    }

    // Update Firework Sparks
    for (let i = this.fireworkSparks.length - 1; i >= 0; i--) {
      const sp = this.fireworkSparks[i];
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.97;
      sp.vy = sp.vy * 0.97 + 120 * dt;
      if (sp.life >= sp.maxLife) {
        this.fireworkSparks.splice(i, 1);
      }
    }
  }

  _render(t) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Starfield
    for (const s of this.stars) {
      const tw = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
      ctx.fillStyle = `rgba(218, 232, 255, ${(s.alpha * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * this.width, s.y * this.height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Quantum Dust
    for (const d of this.quantumDust) {
      ctx.globalAlpha = d.alpha * (0.7 + this.intensity * 0.6);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Converging Infinity Stones during Final Minute Escalation
    if (this.intensity > 0.01) {
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const maxOrbit = Math.min(this.width, this.height) * 0.42;
      const radius = maxOrbit * (1 - this.intensity * 0.82);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      STONE_COLORS.forEach((color, idx) => {
        const angle = this.orbitAngle + (Math.PI * 2 * idx) / 6;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        const orbR = 14 + this.intensity * 26;

        // Energy tether toward center
        ctx.strokeStyle = color;
        ctx.globalAlpha = this.intensity * 0.28;
        ctx.lineWidth = 1.5 + this.intensity * 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();

        // Glowing Infinity Stone flare
        const grad = ctx.createRadialGradient(x, y, 1, x, y, orbR * 2.2);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.3, color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.35 + this.intensity * 0.65;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, orbR * 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    // 4. Doctor Strange Sling-Ring Portals
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.portals) {
      if (p.delay > 0 || p.r < 4) continue;
      const grad = ctx.createRadialGradient(p.x, p.y, p.r * 0.72, p.x, p.y, p.r * 1.18);
      grad.addColorStop(0, 'rgba(255, 140, 20, 0)');
      grad.addColorStop(0.68, 'rgba(255, 145, 25, 0.75)');
      grad.addColorStop(0.84, 'rgba(255, 232, 130, 0.95)');
      grad.addColorStop(1, 'rgba(255, 90, 0, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Inner dark cosmic center
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(6, 7, 18, 0.55)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
    }

    // Portal Sparks
    for (const sp of this.portalSparks) {
      const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
      ctx.strokeStyle = `rgba(255, ${Math.floor(165 + alpha * 80)}, 55, ${alpha.toFixed(3)})`;
      ctx.lineWidth = sp.size;
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x - sp.vx * 0.035, sp.y - sp.vy * 0.035);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Blip Disintegration Particles ("2026" turning to dust)
    for (const p of this.blipParticles) {
      let alpha = 1;
      if (p.age >= p.detachDelay) {
        alpha = Math.max(0, 1 - p.detachedAge / p.maxDetachedLife);
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.age >= p.detachDelay ? p.color : '#f2ede2';
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 6. Shockwaves
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.shockwaves) {
      if (s.delay && s.delay > 0) continue;
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = s.alpha;
      ctx.lineWidth = s.lineWidth;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 7. Rising Fireworks & Bursts
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const fw of this.fireworks) {
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(fw.x, fw.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const sp of this.fireworkSparks) {
      const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

window.EndgameFX = EndgameFX;
