// =====================================================================
// 메인 메뉴 배경: 해 질 녘 시가전 (절차적 캔버스 애니메이션)
//  · 노을 하늘 · 원경/중경 고층 빌딩 실루엣(불 켜진 창 · 부서진 꼭대기)
//  · 불타는 지점에서 피어오르는 연기 · 불씨 · 먼 예광탄 · 폭발 섬광
//  · 탐조등을 비추며 지나가는 헬기 · 잔해 위 분대원 실루엣
//  · 마우스에 따라 층별로 살짝 움직이는 시차(패럴랙스)
//  시작 화면이 숨겨지면 그리지 않음
// =====================================================================
window.UrbanFPS = window.UrbanFPS || {};

window.UrbanFPS.MenuBackground = class MenuBackground {
  constructor(canvas, host) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.host = host;
    this.t = 0;
    this.last = performance.now();
    this.mx = 0; this.my = 0; this.px = 0; this.py = 0;
    this.smoke = [];
    this.embers = [];
    this.tracers = [];
    this.flashes = [];
    this.heli = { x: -0.2, dir: 1, t: 0 };
    this._seed = 7;
    window.addEventListener('resize', () => this._resize());
    window.addEventListener('mousemove', (e) => {
      this.mx = (e.clientX / window.innerWidth) * 2 - 1;
      this.my = (e.clientY / window.innerHeight) * 2 - 1;
    });
    this._resize();
    requestAnimationFrame((t) => this._frame(t));
  }

  _rnd() { // 고정 시드 난수 (리사이즈해도 같은 도시 모양)
    this._seed = (this._seed * 16807) % 2147483647;
    return (this._seed - 1) / 2147483646;
  }

  _resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.W = Math.max(320, window.innerWidth);
    this.H = Math.max(240, window.innerHeight);
    this.cv.width = Math.round(this.W * dpr);
    this.cv.height = Math.round(this.H * dpr);
    this.dpr = dpr;
    this.horizon = this.H * 0.66;
    this._seed = 7;
    this.sky = this._layer((c, W, H) => this._drawSky(c, W, H));
    this.far = this._layer((c, W, H) => this._drawSkyline(c, W, H, 0.5, '#3a3442', '#4a3f4c', 0.25, 34), 1.08);
    this.mid = this._layer((c, W, H) => this._drawSkyline(c, W, H, 0.62, '#1b1a22', '#24222b', 0.55, 22), 1.1);
    this.near = this._layer((c, W, H) => this._drawForeground(c, W, H), 1.12);
    // 불타는 지점 (중경 건물 사이)
    this.fires = [
      { x: 0.07, y: 0.7, s: 0.9 }, { x: 0.5, y: 0.67, s: 1.4 }, { x: 0.91, y: 0.69, s: 1.1 }
    ];
  }

  // 시차용으로 조금 넓게 그린 정적 레이어
  _layer(fn, over = 1.0) {
    const c = document.createElement('canvas');
    const W = Math.round(this.W * over), H = Math.round(this.H * (over > 1 ? 1.04 : 1));
    c.width = Math.round(W * this.dpr); c.height = Math.round(H * this.dpr);
    const x = c.getContext('2d');
    x.scale(this.dpr, this.dpr);
    fn(x, W, H);
    return { c, W, H };
  }

  _drawSky(c, W, H) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1020');
    g.addColorStop(0.32, '#1d1b33');
    g.addColorStop(0.52, '#4a2a3a');
    g.addColorStop(0.64, '#a4462c');
    g.addColorStop(0.7, '#e0782f');
    g.addColorStop(0.78, '#3a2420');
    g.addColorStop(1, '#0c0a0c');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 낮게 걸린 해 + 번짐
    const sx = W * 0.68, sy = H * 0.66;
    let r = c.createRadialGradient(sx, sy, 0, sx, sy, H * 0.55);
    r.addColorStop(0, 'rgba(255,190,110,0.85)');
    r.addColorStop(0.08, 'rgba(255,140,60,0.45)');
    r.addColorStop(0.4, 'rgba(160,60,40,0.12)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = r; c.fillRect(0, 0, W, H);
    // 별 몇 개 (위쪽)
    for (let i = 0; i < 90; i++) {
      const x = this._rnd() * W, y = this._rnd() * H * 0.3;
      c.fillStyle = `rgba(220,230,255,${0.15 + this._rnd() * 0.5})`;
      c.fillRect(x, y, 1.2, 1.2);
    }
    // 길게 깔린 구름 띠
    for (let i = 0; i < 9; i++) {
      const y = H * (0.36 + this._rnd() * 0.24), w = W * (0.3 + this._rnd() * 0.5), x = this._rnd() * W - w * 0.3;
      const cg = c.createLinearGradient(0, y - 8, 0, y + 10);
      cg.addColorStop(0, 'rgba(60,30,50,0)');
      cg.addColorStop(0.5, `rgba(${90 + this._rnd() * 60},${40 + this._rnd() * 30},50,0.35)`);
      cg.addColorStop(1, 'rgba(60,30,50,0)');
      c.fillStyle = cg;
      c.beginPath(); c.ellipse(x + w / 2, y, w / 2, 6 + this._rnd() * 8, 0, 0, Math.PI * 2); c.fill();
    }
  }

  // 빌딩 실루엣: base = 지평선 비율, 창 불빛 확률 lit
  _drawSkyline(c, W, H, base, col, edge, lit, avgW) {
    const by = H * (base + 0.2);
    let x = -10;
    while (x < W + 10) {
      const w = avgW * (0.6 + this._rnd() * 1.1);
      const h = H * (0.08 + Math.pow(this._rnd(), 1.6) * 0.34) * (base > 0.55 ? 0.85 : 1);
      const top = by - h;
      c.fillStyle = col;
      c.beginPath();
      // 부서진 꼭대기 (일부)
      if (this._rnd() < 0.22) {
        c.moveTo(x, by); c.lineTo(x, top + 6);
        const n = 4 + Math.floor(this._rnd() * 4);
        for (let k = 1; k <= n; k++) c.lineTo(x + (w * k) / n, top + this._rnd() * h * 0.25);
        c.lineTo(x + w, by);
      } else {
        c.rect(x, top, w, h + 2);
        if (this._rnd() < 0.35) c.rect(x + w * 0.4, top - h * 0.12, 1.5, h * 0.12); // 안테나
        if (this._rnd() < 0.3) c.rect(x + w * 0.15, top - 6, w * 0.4, 6); // 옥상 구조물
      }
      c.fill();
      // 해 쪽 모서리 빛
      c.fillStyle = edge;
      c.fillRect(x + w - 2, top + 4, 2, h - 4);
      // 창 불빛
      for (let wy = top + 6; wy < by - 6; wy += 7) {
        for (let wx = x + 3; wx < x + w - 4; wx += 6) {
          if (this._rnd() < lit * 0.18) {
            const warm = this._rnd() < 0.8;
            c.fillStyle = warm ? `rgba(255,${170 + this._rnd() * 60},90,${0.5 + this._rnd() * 0.4})` : 'rgba(170,200,255,0.5)';
            c.fillRect(wx, wy, 2.2, 3);
          }
        }
      }
      x += w + (this._rnd() < 0.2 ? 6 + this._rnd() * 18 : 0);
    }
    c.fillStyle = col;
    c.fillRect(0, by, W, H - by);
  }

  // 근경: 잔해 언덕 · 부서진 차 · 분대원 실루엣
  _drawForeground(c, W, H) {
    const gy = H * 0.86;
    c.fillStyle = '#07070a';
    c.beginPath();
    c.moveTo(0, H);
    c.lineTo(0, gy + 10);
    for (let x = 0; x <= W; x += 18) c.lineTo(x, gy + Math.sin(x * 0.012) * 10 - (x < W * 0.22 ? 30 * Math.sin(Math.min(1, x / (W * 0.22)) * Math.PI) : 0) + this._rnd() * 5);
    c.lineTo(W, H);
    c.fill();
    // 콘크리트 덩어리 · 철근
    for (let i = 0; i < 26; i++) {
      const x = this._rnd() * W, y = gy - 4 + this._rnd() * 16, s = 6 + this._rnd() * 18;
      c.save(); c.translate(x, y); c.rotate((this._rnd() - 0.5) * 0.8);
      c.fillRect(-s / 2, -s / 3, s, s * 0.6);
      c.restore();
      if (this._rnd() < 0.4) { c.strokeStyle = '#07070a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (this._rnd() - 0.5) * 20, y - 10 - this._rnd() * 18); c.stroke(); }
    }
    // 뒤집힌 차 (오른쪽)
    const cx = W * 0.925, cy = gy - 6;
    c.beginPath();
    c.moveTo(cx - 70, cy + 6); c.lineTo(cx - 64, cy - 18); c.lineTo(cx - 30, cy - 22); c.lineTo(cx - 14, cy - 40);
    c.lineTo(cx + 34, cy - 40); c.lineTo(cx + 52, cy - 22); c.lineTo(cx + 74, cy - 18); c.lineTo(cx + 76, cy + 6);
    c.fill();
    for (const wx of [cx - 40, cx + 46]) { c.beginPath(); c.arc(wx, cy + 4, 13, 0, Math.PI * 2); c.fill(); }
    // 분대원 실루엣 (서 있는 지휘관 · 앉아 쏴 · 엄호 · 무전병)
    const sol = (x, y, s, pose, flip = 1) => this._soldier(c, x, y, s, pose, flip);
    sol(W * 0.085, gy - 30, 1.2, 'stand');
    sol(W * 0.125, gy - 22, 1.05, 'kneel');
    sol(W * 0.04, gy - 18, 1.0, 'aim');
    sol(W * 0.165, gy - 8, 0.95, 'walk');
    sol(W * 0.862, gy - 2, 1.0, 'aim', -1);
  }

  _soldier(c, x, y, s, pose, flip) {
    c.save();
    c.translate(x, y);
    c.scale(s * flip, s);
    c.fillStyle = '#050507';
    c.strokeStyle = '#050507';
    c.lineCap = 'round';
    const limb = (x0, y0, x1, y1, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    if (pose === 'kneel') c.translate(0, 18);
    // 다리
    if (pose === 'kneel') { limb(0, 0, 12, 10, 7); limb(12, 10, 12, 26, 6); limb(-2, 0, -14, 22, 7); limb(-14, 22, -24, 24, 5); }
    else if (pose === 'walk') { limb(0, 0, 9, 22, 7); limb(9, 22, 12, 42, 6); limb(-1, 0, -8, 22, 7); limb(-8, 22, -14, 40, 6); }
    else { limb(1, 0, 5, 22, 7.5); limb(5, 22, 6, 42, 6.5); limb(-2, 0, -6, 22, 7.5); limb(-6, 22, -9, 42, 6.5); }
    // 몸통 · 배낭 · 조끼
    c.beginPath(); c.moveTo(-8, 2); c.lineTo(-10, -30); c.lineTo(9, -32); c.lineTo(8, 2); c.fill();
    c.fillRect(-17, -30, 8, 20); // 배낭
    if (pose === 'stand') { limb(-14, -30, -18, -52, 1.6); } // 무전기 안테나
    // 머리 · 헬멧
    c.beginPath(); c.arc(0, -38, 6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(0, -41, 9, 6, 0, Math.PI, 0); c.fill();
    c.fillRect(-9, -42, 18, 2.5);
    // 팔 · 소총
    if (pose === 'aim' || pose === 'kneel') {
      limb(6, -26, 20, -30, 5.5); limb(-2, -26, 10, -24, 5.5);
      c.lineWidth = 3.2; c.beginPath(); c.moveTo(4, -30); c.lineTo(42, -34); c.stroke();
      c.fillRect(8, -30, 5, 9); // 탄창
      c.fillRect(-2, -33, 9, 5); // 개머리판
    } else if (pose === 'walk') {
      limb(6, -26, 16, -14, 5.5); limb(-4, -26, 6, -12, 5.5);
      c.lineWidth = 3; c.beginPath(); c.moveTo(-6, -8); c.lineTo(30, -22); c.stroke();
    } else {
      // 지휘관: 소총을 아래로 들고 한 팔은 앞을 가리킴
      limb(6, -27, 30, -34, 5); limb(-6, -26, -4, -6, 5.5);
      c.lineWidth = 3; c.beginPath(); c.moveTo(-10, 4); c.lineTo(4, -18); c.stroke();
    }
    c.restore();
  }

  _spawn(dt) {
    const W = this.W, H = this.H;
    for (const f of this.fires) {
      f.acc = (f.acc || 0) + dt * 14 * f.s;
      while (f.acc > 1) {
        f.acc -= 1;
        this.smoke.push({ x: f.x * W + (Math.random() - 0.5) * 14, y: f.y * H, r: 8 + Math.random() * 10, vx: 6 + Math.random() * 8, vy: -(16 + Math.random() * 14) * f.s, life: 0, max: 7 + Math.random() * 5, s: f.s });
        if (Math.random() < 0.6) this.embers.push({ x: f.x * W + (Math.random() - 0.5) * 20, y: f.y * H, vx: (Math.random() - 0.3) * 20, vy: -(30 + Math.random() * 50), life: 0, max: 2 + Math.random() * 3 });
      }
    }
    if (Math.random() < dt * 1.4) {
      const y = H * (0.5 + Math.random() * 0.15), x = W * Math.random();
      const green = Math.random() < 0.4;
      const n = 3 + Math.floor(Math.random() * 6);
      for (let k = 0; k < n; k++) this.tracers.push({ x: x + k * 10, y: y + k * 2, vx: (Math.random() < 0.5 ? -1 : 1) * (380 + Math.random() * 200), vy: -40 - Math.random() * 60, life: -k * 0.07, max: 0.9, green });
    }
    if (Math.random() < dt * 0.35) this.flashes.push({ x: W * (0.05 + Math.random() * 0.9), y: H * (0.6 + Math.random() * 0.08), life: 0, max: 0.9 + Math.random() * 0.6, s: 0.6 + Math.random() });
  }

  _frame(now) {
    requestAnimationFrame((t) => this._frame(t));
    const visible = this.host && !this.host.classList.contains('hidden') && !document.hidden;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    if (!visible) { this.last = now; return; }
    if (now - this.last < 1000 / 40) return; // 40fps 제한
    this.last = now;
    this.t += dt;
    this._spawn(dt);
    this.px += (this.mx - this.px) * Math.min(1, dt * 2.5);
    this.py += (this.my - this.py) * Math.min(1, dt * 2.5);
    const c = this.ctx, W = this.W, H = this.H;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const lay = (L, depth) => {
      const ox = -(L.W - W) / 2 - this.px * depth * 18;
      const oy = -(L.H - H) / 2 - this.py * depth * 6;
      c.drawImage(L.c, ox, oy, L.W, L.H);
    };
    lay(this.sky, 0.2);

    // 폭발 섬광: 지평선을 밝힘
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.life += dt;
      const k = f.life / f.max;
      if (k >= 1) { this.flashes.splice(i, 1); continue; }
      const a = (k < 0.08 ? k / 0.08 : 1 - (k - 0.08) / 0.92) * 0.55 * f.s;
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, 160 * f.s);
      g.addColorStop(0, `rgba(255,200,120,${a})`);
      g.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = g; c.fillRect(f.x - 170 * f.s, f.y - 170 * f.s, 340 * f.s, 340 * f.s);
    }
    lay(this.far, 0.45);

    // 헬기 (원경과 중경 사이) + 탐조등
    const hl = this.heli;
    hl.t += dt;
    hl.x += hl.dir * dt * 0.018;
    if (hl.x > 1.2 || hl.x < -0.2) { hl.dir *= -1; }
    const hx = hl.x * W - this.px * 10, hy = H * 0.3 + Math.sin(hl.t * 0.7) * 6;
    const beamX = hx + Math.sin(hl.t * 0.4) * 140;
    const bg = c.createLinearGradient(hx, hy, beamX, H * 0.75);
    bg.addColorStop(0, 'rgba(255,250,220,0.22)');
    bg.addColorStop(1, 'rgba(255,250,220,0)');
    c.fillStyle = bg;
    c.beginPath(); c.moveTo(hx - 2, hy + 4); c.lineTo(beamX - 60, H * 0.78); c.lineTo(beamX + 60, H * 0.78); c.lineTo(hx + 2, hy + 4); c.fill();
    c.save(); c.translate(hx, hy); c.scale(hl.dir, 1);
    c.fillStyle = '#0a0a10';
    c.beginPath(); c.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2); c.fill();
    c.fillRect(-48, -3, 30, 3.5); c.fillRect(-50, -9, 4, 9);
    c.fillRect(-6, -11, 3, 5);
    c.fillRect(-12, 9, 26, 1.6); c.fillRect(-8, 6, 1.6, 4); c.fillRect(8, 6, 1.6, 4);
    const blade = Math.sin(hl.t * 40) * 34;
    c.fillRect(-4 - Math.abs(blade), -12, Math.abs(blade) * 2 + 8, 1.6);
    c.restore();
    if (Math.sin(hl.t * 6) > 0.85) { c.fillStyle = 'rgba(255,60,60,0.95)'; c.fillRect(hx - hl.dir * 48, hy - 10, 3, 3); }

    // 예광탄
    c.lineCap = 'round';
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life += dt;
      if (tr.life < 0) continue;
      if (tr.life > tr.max) { this.tracers.splice(i, 1); continue; }
      tr.x += tr.vx * dt; tr.y += tr.vy * dt; tr.vy += 30 * dt;
      c.strokeStyle = tr.green ? 'rgba(140,255,140,0.9)' : 'rgba(255,170,90,0.95)';
      c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(tr.x, tr.y); c.lineTo(tr.x - tr.vx * 0.03, tr.y - tr.vy * 0.03); c.stroke();
    }
    lay(this.mid, 0.7);

    // 불길 (중경 건물 사이) + 연기
    for (const f of this.fires) {
      const fx = f.x * W - this.px * 12, fy = f.y * H;
      const fl = 0.75 + Math.sin(this.t * 13 + f.x * 20) * 0.12 + Math.random() * 0.13;
      const g = c.createRadialGradient(fx, fy, 0, fx, fy, 60 * f.s);
      g.addColorStop(0, `rgba(255,210,120,${0.9 * fl})`);
      g.addColorStop(0.3, `rgba(255,110,30,${0.55 * fl})`);
      g.addColorStop(1, 'rgba(120,30,0,0)');
      c.fillStyle = g; c.fillRect(fx - 70 * f.s, fy - 70 * f.s, 140 * f.s, 140 * f.s);
    }
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const p = this.smoke[i];
      p.life += dt;
      if (p.life > p.max) { this.smoke.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 0.995; p.r += dt * 9 * p.s;
      const k = p.life / p.max;
      const a = (k < 0.1 ? k / 0.1 : 1 - k) * 0.42;
      // 가장자리가 부드럽게 퍼지는 연기 덩어리 (아래쪽은 불빛에 물든 갈색)
      const col = k < 0.25 ? '70,45,35' : '38,34,38';
      const sx = p.x - this.px * 12;
      const sg = c.createRadialGradient(sx, p.y, 0, sx, p.y, p.r);
      sg.addColorStop(0, `rgba(${col},${a})`);
      sg.addColorStop(0.6, `rgba(${col},${a * 0.6})`);
      sg.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = sg;
      c.fillRect(sx - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.life += dt;
      if (e.life > e.max) { this.embers.splice(i, 1); continue; }
      e.x += e.vx * dt + Math.sin(this.t * 3 + i) * 0.4; e.y += e.vy * dt;
      const a = 1 - e.life / e.max;
      c.fillStyle = `rgba(255,${150 + Math.random() * 80},60,${a})`;
      c.fillRect(e.x - this.px * 14, e.y, 1.8, 1.8);
    }
    lay(this.near, 1.0);

    // 바닥 안개 · 비네트 · 그레인
    const fog = c.createLinearGradient(0, H * 0.72, 0, H);
    fog.addColorStop(0, 'rgba(40,24,22,0)');
    fog.addColorStop(1, 'rgba(10,8,10,0.55)');
    c.fillStyle = fog; c.fillRect(0, H * 0.72, W, H * 0.28);
    const v = c.createRadialGradient(W / 2, H * 0.55, H * 0.25, W / 2, H * 0.55, Math.max(W, H) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.7)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 60; i++) c.fillRect(Math.random() * W, Math.random() * H, 1, 1);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  const host = document.getElementById('start-screen');
  const cv = document.getElementById('menu-bg');
  if (host && cv) window.UrbanFPS.menuBg = new window.UrbanFPS.MenuBackground(cv, host);
});
