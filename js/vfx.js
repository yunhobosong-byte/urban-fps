// =====================================================================
// 시각 효과 모음
//  · 총구 화염 텍스처 (절차적 캔버스 · 가산 합성)
//  · 총구 연기 / 연사 후 총열에서 피어오르는 열기 연기
//  · 건물 전투 손상 (그을음 · 균열 · 포탄 구멍 · 탄흔) + 잔해 더미
//  · 불타는 지점 (불꽃 · 불씨 · 연기 기둥 · 깜빡이는 조명)
//  · 폭발 자국 (지면 그을음)
// =====================================================================
window.UrbanFPS = window.UrbanFPS || {};

(function () {
  const V3 = THREE.Vector3;

  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }
  function canvasTex(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.needsUpdate = true;
    return t;
  }

  // ------------------------------------------------------------------
  // 총구 화염 텍스처
  // ------------------------------------------------------------------
  const FLASH = {};
  function flashTextures() {
    if (FLASH.ready) return FLASH;
    // 정면 별 모양 (꽃잎 5~7개, 중심은 흰색)
    FLASH.stars = [0, 1, 2, 3].map((v) => canvasTex(256, 256, (ctx, W) => {
      const r = rng(31 + v * 977);
      const c = W / 2;
      ctx.globalCompositeOperation = 'lighter';
      const petals = 5 + ((r() * 3) | 0);
      const rot = r() * Math.PI;
      for (let i = 0; i < petals; i++) {
        const a = rot + (i / petals) * Math.PI * 2 + (r() - 0.5) * 0.5;
        const len = W * (0.26 + r() * 0.22);
        const wid = W * (0.035 + r() * 0.04);
        ctx.save();
        ctx.translate(c, c);
        ctx.rotate(a);
        const g = ctx.createLinearGradient(0, 0, len, 0);
        g.addColorStop(0, 'rgba(255,250,225,0.95)');
        g.addColorStop(0.25, 'rgba(255,210,110,0.85)');
        g.addColorStop(0.6, 'rgba(255,130,30,0.55)');
        g.addColorStop(1, 'rgba(220,60,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -wid);
        ctx.quadraticCurveTo(len * 0.45, -wid * 1.3, len, 0);
        ctx.quadraticCurveTo(len * 0.45, wid * 1.3, 0, wid);
        ctx.closePath();
        ctx.fill();
        // 작은 갈래 불꽃
        if (r() < 0.6) {
          ctx.rotate((r() - 0.5) * 0.7);
          ctx.beginPath();
          ctx.moveTo(len * 0.3, -wid * 0.4);
          ctx.quadraticCurveTo(len * 0.6, -wid * 0.6, len * 0.75, 0);
          ctx.quadraticCurveTo(len * 0.6, wid * 0.6, len * 0.3, wid * 0.4);
          ctx.fill();
        }
        ctx.restore();
      }
      const core = ctx.createRadialGradient(c, c, 0, c, c, W * 0.22);
      core.addColorStop(0, 'rgba(255,255,245,1)');
      core.addColorStop(0.35, 'rgba(255,235,170,0.9)');
      core.addColorStop(0.7, 'rgba(255,150,40,0.4)');
      core.addColorStop(1, 'rgba(255,90,0,0)');
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, W, W);
      // 불티
      for (let i = 0; i < 14; i++) {
        const a = r() * Math.PI * 2;
        const d = W * (0.15 + r() * 0.3);
        ctx.fillStyle = `rgba(255,${190 + (r() * 60) | 0},120,${0.5 + r() * 0.5})`;
        ctx.beginPath();
        ctx.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, 1 + r() * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }));
    // 측면 불꽃 (왼쪽 = 총구, 오른쪽으로 뻗음) + 충격파 다이아몬드
    FLASH.sides = [0, 1, 2].map((v) => canvasTex(256, 64, (ctx, W, H) => {
      const r = rng(71 + v * 331);
      const cy = H / 2;
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) {
        const len = W * (0.55 + r() * 0.45);
        const wid = H * (0.18 + r() * 0.2);
        const off = (r() - 0.5) * H * 0.12;
        const g = ctx.createLinearGradient(0, 0, len, 0);
        g.addColorStop(0, 'rgba(255,245,210,0.9)');
        g.addColorStop(0.3, 'rgba(255,190,80,0.7)');
        g.addColorStop(0.75, 'rgba(255,100,20,0.35)');
        g.addColorStop(1, 'rgba(200,40,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, cy + off - wid * 0.4);
        ctx.bezierCurveTo(len * 0.3, cy + off - wid * 1.1, len * 0.7, cy + off - wid * 0.5, len, cy + off);
        ctx.bezierCurveTo(len * 0.7, cy + off + wid * 0.5, len * 0.3, cy + off + wid * 1.1, 0, cy + off + wid * 0.4);
        ctx.closePath();
        ctx.fill();
      }
      // 충격파 다이아몬드 (밝은 마디)
      for (let i = 0; i < 3; i++) {
        const x = W * (0.16 + i * 0.17 + r() * 0.04);
        const g = ctx.createRadialGradient(x, cy, 0, x, cy, H * 0.32);
        g.addColorStop(0, `rgba(255,255,235,${0.85 - i * 0.2})`);
        g.addColorStop(1, 'rgba(255,200,100,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, cy, H * 0.34, H * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }));
    FLASH.glow = canvasTex(128, 128, (ctx, W) => {
      const g = ctx.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
      g.addColorStop(0, 'rgba(255,230,170,0.9)');
      g.addColorStop(0.3, 'rgba(255,170,70,0.45)');
      g.addColorStop(1, 'rgba(255,90,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, W);
    });
    FLASH.ready = true;
    return FLASH;
  }
  window.UrbanFPS.flashTextures = flashTextures;

  // ------------------------------------------------------------------
  // 공용 텍스처: 연기 / 불꽃
  // ------------------------------------------------------------------
  let SMOKE_TEX = null;
  let FIRE_TEX = null;
  let EMBER_TEX = null;
  function smokeTex() {
    if (SMOKE_TEX) return SMOKE_TEX;
    SMOKE_TEX = canvasTex(128, 128, (ctx, W) => {
      const r = rng(9001);
      for (let i = 0; i < 26; i++) {
        const x = W * (0.3 + r() * 0.4);
        const y = W * (0.3 + r() * 0.4);
        const rad = W * (0.12 + r() * 0.2);
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        const a = 0.12 + r() * 0.14;
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
      }
      // 가장자리 부드럽게
      ctx.globalCompositeOperation = 'destination-in';
      const m = ctx.createRadialGradient(W / 2, W / 2, W * 0.15, W / 2, W / 2, W / 2);
      m.addColorStop(0, 'rgba(0,0,0,1)');
      m.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = m;
      ctx.fillRect(0, 0, W, W);
    });
    return SMOKE_TEX;
  }
  function fireTex() {
    if (FIRE_TEX) return FIRE_TEX;
    FIRE_TEX = canvasTex(128, 256, (ctx, W, H) => {
      ctx.globalCompositeOperation = 'lighter';
      const r = rng(4242);
      for (let k = 0; k < 7; k++) {
        const cx = W / 2 + (r() - 0.5) * W * 0.3;
        const top = H * (0.05 + r() * 0.35);
        const wid = W * (0.18 + r() * 0.16);
        const g = ctx.createLinearGradient(0, H, 0, top);
        g.addColorStop(0, 'rgba(255,240,190,0.55)');
        g.addColorStop(0.3, 'rgba(255,170,50,0.5)');
        g.addColorStop(0.7, 'rgba(240,80,10,0.3)');
        g.addColorStop(1, 'rgba(160,20,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx - wid, H * 0.95);
        ctx.bezierCurveTo(cx - wid * 1.1, H * 0.6, cx - wid * 0.3, H * 0.45, cx + (r() - 0.5) * wid, top);
        ctx.bezierCurveTo(cx + wid * 0.3, H * 0.45, cx + wid * 1.1, H * 0.6, cx + wid, H * 0.95);
        ctx.closePath();
        ctx.fill();
      }
      const base = ctx.createRadialGradient(W / 2, H * 0.9, 0, W / 2, H * 0.9, W * 0.45);
      base.addColorStop(0, 'rgba(255,250,220,0.8)');
      base.addColorStop(1, 'rgba(255,140,20,0)');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, W, H);
    });
    return FIRE_TEX;
  }
  function emberTex() {
    if (EMBER_TEX) return EMBER_TEX;
    EMBER_TEX = canvasTex(32, 32, (ctx, W) => {
      const g = ctx.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
      g.addColorStop(0, 'rgba(255,240,180,1)');
      g.addColorStop(0.4, 'rgba(255,140,40,0.7)');
      g.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, W);
    });
    return EMBER_TEX;
  }

  // ------------------------------------------------------------------
  // 건물 손상 텍스처 아틀라스 (4×4: 행 = 그을음 / 균열 / 포탄 구멍 / 탄흔)
  // ------------------------------------------------------------------
  function damageAtlas() {
    return canvasTex(1024, 1024, (ctx) => {
      const C = 256;
      for (let row = 0; row < 4; row++) {
        for (let v = 0; v < 4; v++) {
          const r = rng(1000 + row * 97 + v * 13);
          const ox = v * C;
          const oy = row * C;
          const cx = ox + C / 2;
          const cy = oy + C / 2;
          ctx.save();
          ctx.beginPath();
          ctx.rect(ox, oy, C, C);
          ctx.clip();
          if (row === 0) {
            // 그을음: 위로 번지는 검댕
            for (let i = 0; i < 40; i++) {
              const x = cx + (r() - 0.5) * C * 0.5;
              const y = cy + C * 0.15 - r() * C * 0.5;
              const rad = C * (0.08 + r() * 0.18);
              const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
              g.addColorStop(0, `rgba(12,10,8,${0.16 + r() * 0.14})`);
              g.addColorStop(1, 'rgba(12,10,8,0)');
              ctx.fillStyle = g;
              ctx.fillRect(ox, oy, C, C);
            }
          } else if (row === 1) {
            // 균열: 갈라지는 선
            ctx.strokeStyle = 'rgba(20,18,16,0.85)';
            ctx.lineCap = 'round';
            const branch = (x, y, a, len, w, depth) => {
              let px = x;
              let py = y;
              const n = 6;
              for (let k = 0; k < n; k++) {
                const nx = px + Math.cos(a) * len / n;
                const ny = py + Math.sin(a) * len / n;
                ctx.lineWidth = w * (1 - k / n * 0.7);
                ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
                px = nx; py = ny;
                a += (r() - 0.5) * 0.7;
                if (depth > 0 && r() < 0.28) branch(px, py, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * 0.5, w * 0.6, depth - 1);
              }
            };
            const arms = 3 + ((r() * 3) | 0);
            for (let i = 0; i < arms; i++) branch(cx, cy, r() * Math.PI * 2, C * (0.3 + r() * 0.2), 3.2, 2);
            ctx.fillStyle = 'rgba(25,22,20,0.6)';
            ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
          } else if (row === 2) {
            // 포탄 구멍: 깨진 가장자리 + 어두운 구멍 + 철근
            const pts = [];
            const n = 18;
            for (let k = 0; k < n; k++) {
              const a = (k / n) * Math.PI * 2;
              pts.push([cx + Math.cos(a) * C * (0.3 + r() * 0.15), cy + Math.sin(a) * C * (0.3 + r() * 0.15)]);
            }
            // 벗겨진 바깥 테두리 (밝은 콘크리트)
            ctx.fillStyle = 'rgba(150,145,135,0.9)';
            ctx.beginPath();
            pts.forEach((p, k) => { const q = [cx + (p[0] - cx) * 1.25, cy + (p[1] - cy) * 1.25]; if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
            ctx.closePath(); ctx.fill();
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, C * 0.42);
            g.addColorStop(0, 'rgba(8,7,6,1)');
            g.addColorStop(0.7, 'rgba(30,27,24,1)');
            g.addColorStop(1, 'rgba(70,64,58,1)');
            ctx.fillStyle = g;
            ctx.beginPath();
            pts.forEach((p, k) => { if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(95,60,40,0.95)';
            ctx.lineWidth = 3;
            for (let k = 0; k < 4; k++) {
              const y = cy + (k - 1.5) * C * 0.13;
              ctx.beginPath();
              ctx.moveTo(cx - C * 0.32, y);
              ctx.quadraticCurveTo(cx, y + (r() - 0.5) * 30, cx + C * 0.3, y + (r() - 0.5) * 20);
              ctx.stroke();
            }
            // 주변 그을음
            ctx.globalCompositeOperation = 'destination-over';
            const sg = ctx.createRadialGradient(cx, cy, C * 0.3, cx, cy, C * 0.5);
            sg.addColorStop(0, 'rgba(20,18,15,0.6)');
            sg.addColorStop(1, 'rgba(20,18,15,0)');
            ctx.fillStyle = sg;
            ctx.fillRect(ox, oy, C, C);
            ctx.globalCompositeOperation = 'source-over';
          } else {
            // 탄흔 무리
            const nHoles = 14 + ((r() * 16) | 0);
            for (let i = 0; i < nHoles; i++) {
              const x = cx + (r() - 0.5) * C * 0.8;
              const y = cy + (r() - 0.5) * C * 0.6;
              const rad = 3 + r() * 6;
              ctx.fillStyle = 'rgba(160,152,140,0.8)';
              ctx.beginPath(); ctx.arc(x, y, rad * 1.8, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = 'rgba(20,18,16,0.95)';
              ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
        }
      }
    });
  }

  let SCORCH_TEX = null;
  function scorchTex() {
    if (SCORCH_TEX) return SCORCH_TEX;
    SCORCH_TEX = canvasTex(256, 256, (ctx, W) => {
      const r = rng(777);
      for (let i = 0; i < 36; i++) {
        const a = r() * Math.PI * 2;
        const d = r() * W * 0.22;
        const x = W / 2 + Math.cos(a) * d;
        const y = W / 2 + Math.sin(a) * d;
        const rad = W * (0.1 + r() * 0.22);
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, `rgba(10,8,6,${0.25 + r() * 0.2})`);
        g.addColorStop(1, 'rgba(10,8,6,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
      }
      // 방사형 파편 자국
      ctx.strokeStyle = 'rgba(15,12,10,0.5)';
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2;
        ctx.lineWidth = 1 + r() * 2.5;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * W * 0.12, W / 2 + Math.sin(a) * W * 0.12);
        ctx.lineTo(W / 2 + Math.cos(a) * W * (0.3 + r() * 0.18), W / 2 + Math.sin(a) * W * (0.3 + r() * 0.18));
        ctx.stroke();
      }
    });
    return SCORCH_TEX;
  }

  // ==================================================================
  window.UrbanFPS.VFX = class VFX {
    constructor(scene, map) {
      this.scene = scene;
      this.map = map;
      this.smoke = [];      // 총구 연기 / 열기
      this.fires = [];
      this.columns = [];
      this.scorches = [];
      this.heat = 0;
      this.wispT = 0;
      this.lastShotT = 0;
      this.time = 0;
      this.static = [];
      // 총구 연기 풀
      this.smokePool = [];
      for (let i = 0; i < 90; i++) {
        const m = new THREE.SpriteMaterial({ map: smokeTex(), color: 0xd6d3cf, transparent: true, opacity: 0, depthWrite: false });
        const s = new THREE.Sprite(m);
        s.visible = false;
        s.renderOrder = 3;
        scene.add(s);
        this.smokePool.push({ s, life: 0, max: 1, vel: new V3(), s0: 0.1, s1: 0.5, op: 0.2 });
      }
      // 불 조명 (가까운 불 3개에 배정)
      this.fireLights = [];
      for (let i = 0; i < 3; i++) {
        const l = new THREE.PointLight(0xff8a3a, 0, 16, 1.6);
        scene.add(l);
        this.fireLights.push(l);
      }
      this.lightT = 0;
    }

    // ---------------- 총구 연기 ----------------
    _emitPuff(pos, vel, life, s0, s1, op, color) {
      let p = this.smokePool.find((q) => q.life <= 0);
      if (!p) p = this.smokePool[(Math.random() * this.smokePool.length) | 0];
      p.s.position.copy(pos);
      p.vel.copy(vel);
      p.life = life;
      p.max = life;
      p.s0 = s0;
      p.s1 = s1;
      p.op = op;
      p.s.material.color.setHex(color || 0xd6d3cf);
      p.s.material.rotation = Math.random() * Math.PI * 2;
      p.spin = (Math.random() - 0.5) * 0.8;
      p.s.visible = true;
      p.s.scale.setScalar(s0);
      p.s.material.opacity = 0;
    }

    // 발사 1회: 총구 앞에 연기 뭉치 + 열기 누적
    muzzleSmoke(pos, dir, strength = 1, suppressed = false) {
      this.heat = Math.min(4, this.heat + 0.18 * strength);
      this.lastShotT = this.time;
      const n = suppressed ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const fwd = 0.08 + i * 0.12 + Math.random() * 0.06;
        const p = pos.clone().addScaledVector(dir, fwd);
        const v = dir.clone().multiplyScalar((0.9 + Math.random() * 0.8) * (i ? 0.6 : 1));
        v.x += (Math.random() - 0.5) * 0.35;
        v.y += 0.18 + Math.random() * 0.25;
        v.z += (Math.random() - 0.5) * 0.35;
        this._emitPuff(p, v, 0.9 + Math.random() * 0.6, 0.06 * strength, (0.42 + Math.random() * 0.25) * strength, (suppressed ? 0.12 : 0.2) * Math.min(1.4, strength), 0xd8d5d0);
      }
    }

    // 매 프레임: 연사가 끝난 총열에서 가늘게 피어오르는 연기
    barrelWisps(dt, muzzlePos) {
      if (!muzzlePos) return;
      this.heat = Math.max(0, this.heat - dt * 0.35);
      if (this.heat < 0.45 || this.time - this.lastShotT < 0.18) return;
      this.wispT -= dt;
      if (this.wispT > 0) return;
      this.wispT = 0.05 + Math.random() * 0.04;
      const v = new V3((Math.random() - 0.5) * 0.08, 0.35 + Math.random() * 0.25, (Math.random() - 0.5) * 0.08);
      this._emitPuff(muzzlePos.clone(), v, 1.4 + Math.random() * 0.8, 0.025, 0.18 + Math.random() * 0.1, 0.1 * Math.min(1, this.heat / 2), 0xcfccc8);
    }

    // ---------------- 폭발 자국 ----------------
    addScorch(pos, size = 4) {
      const gy = this.map.getGroundHeightAt(pos.x, pos.z, pos.y + 0.5);
      if (pos.y - gy > 2.5) return;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
        map: scorchTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
      }));
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = Math.random() * Math.PI * 2;
      m.position.set(pos.x, gy + 0.03, pos.z);
      m.renderOrder = 1;
      this.scene.add(m);
      this.scorches.push(m);
      if (this.scorches.length > 40) {
        const old = this.scorches.shift();
        this.scene.remove(old);
        old.geometry.dispose();
        old.material.dispose();
      }
    }

    // ---------------- 건물 손상 + 불 + 연기 (맵 생성 후 1회) ----------------
    decorateMap(seed = 1) {
      const r = rng(seed * 7 + 3);
      const buildings = this.map.buildings || [];
      const pos = [];
      const nor = [];
      const uv = [];
      const idx = [];
      const rubble = { pos: [], nor: [], col: [] };
      const atlasUV = (row, v) => ({ u0: v / 4, v0: 1 - (row + 1) / 4, u1: (v + 1) / 4, v1: 1 - row / 4 });
      const quad = (c, n, right, w, h, cell) => {
        const up = new V3().crossVectors(right, n).normalize();
        const base = pos.length / 3;
        const corners = [[-1, -1, cell.u0, cell.v0], [1, -1, cell.u1, cell.v0], [1, 1, cell.u1, cell.v1], [-1, 1, cell.u0, cell.v1]];
        for (const [sx, sy, u, v] of corners) {
          const p = c.clone().addScaledVector(right, sx * w / 2).addScaledVector(up, sy * h / 2);
          pos.push(p.x, p.y, p.z);
          nor.push(n.x, n.y, n.z);
          uv.push(u, v);
        }
        // 바깥(법선 방향)에서 보이도록 감기 순서 지정
        idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      };
      const rubbleBox = (x, y, z, s, ry, shade) => {
        const g = new THREE.BoxGeometry(s * (0.6 + r() * 0.8), s * (0.4 + r() * 0.5), s * (0.6 + r() * 0.8)).toNonIndexed();
        g.rotateX((r() - 0.5) * 0.8);
        g.rotateY(ry);
        g.rotateZ((r() - 0.5) * 0.8);
        g.translate(x, y, z);
        const pa = g.attributes.position.array;
        const na = g.attributes.normal.array;
        for (let i = 0; i < pa.length; i += 3) {
          rubble.pos.push(pa[i], pa[i + 1], pa[i + 2]);
          rubble.nor.push(na[i], na[i + 1], na[i + 2]);
          rubble.col.push(shade, shade * 0.97, shade * 0.92);
        }
        g.dispose();
      };
      const faces = (b) => [
        { n: new V3(0, 0, -1), c: (u) => new V3(b.cx + u * b.w / 2, 0, b.cz - b.d / 2 - 0.07), len: b.w },
        { n: new V3(0, 0, 1), c: (u) => new V3(b.cx + u * b.w / 2, 0, b.cz + b.d / 2 + 0.07), len: b.w },
        { n: new V3(-1, 0, 0), c: (u) => new V3(b.cx - b.w / 2 - 0.07, 0, b.cz + u * b.d / 2), len: b.d },
        { n: new V3(1, 0, 0), c: (u) => new V3(b.cx + b.w / 2 + 0.07, 0, b.cz + u * b.d / 2), len: b.d }
      ];
      const firePlan = [];
      let k = 0;
      for (const b of buildings) {
        if (!b.roofY || b.w < 6 || b.d < 6 || b.noDamageDecor) continue; // 노르망디 MG42 벙커: 총안구가 가려지지 않게
        const by = this.map.terrainY ? this.map.terrainY(b.cx, b.cz) : 0; // 지형 높이 (노르망디 고지대)
        const F = faces(b);
        const count = 3 + ((r() * 6) | 0);
        for (let i = 0; i < count; i++) {
          const f = F[(r() * 4) | 0];
          const right = new V3(-f.n.z, 0, f.n.x);
          const u = (r() * 2 - 1) * Math.max(0, 1 - 4 / f.len);
          const c = f.c(u);
          const t = r();
          const off = 0.004 * (k++ % 9);
          c.addScaledVector(f.n, off);
          if (t < 0.3) {
            // 그을음: 1층~중간층 벽에 위로 번진 검댕
            const s = 3 + r() * 5;
            c.y = Math.min(b.roofY - s / 2, s * 0.45 + r() * b.roofY * 0.5) + by;
            quad(c, f.n, right, s, s * 1.3, atlasUV(0, (r() * 4) | 0));
          } else if (t < 0.55) {
            const s = 1.5 + r() * 2.5;
            c.y = 1 + r() * (b.roofY - 2) + by;
            quad(c, f.n, right, s, s, atlasUV(1, (r() * 4) | 0));
          } else if (t < 0.75) {
            // 포탄 구멍 + 아래 잔해 더미
            const s = 1.2 + r() * 1.6;
            c.y = Math.max(1.4, Math.min(b.roofY - 1, 1.5 + r() * b.roofY * 0.6)) + by;
            quad(c, f.n, right, s, s, atlasUV(2, (r() * 4) | 0));
            const gx = c.x + f.n.x * 1.0;
            const gz = c.z + f.n.z * 1.0;
            const gy = this.map.getGroundHeightAt(gx, gz, 0.5);
            const pieces = 6 + ((r() * 8) | 0);
            for (let q = 0; q < pieces; q++) {
              const rr = r() * 1.2;
              const a = r() * Math.PI * 2;
              rubbleBox(gx + Math.cos(a) * rr + f.n.x * 0.3, gy + 0.08, gz + Math.sin(a) * rr + f.n.z * 0.3, 0.18 + r() * 0.3, r() * 3, 0.42 + r() * 0.25);
            }
          } else {
            const s = 2 + r() * 2;
            c.y = 0.8 + r() * Math.min(10, b.roofY - 1.5) + by;
            quad(c, f.n, right, s * 1.3, s, atlasUV(3, (r() * 4) | 0));
          }
        }
        // 일부 건물은 불타는 중 (창문 불 / 지붕 연기)
        const roll = r();
        if (roll < 0.16) {
          const f = F[(r() * 4) | 0];
          const c = f.c((r() * 2 - 1) * 0.6);
          const fl = Math.max(1, Math.min((b.floors || 3) - 1, 1 + ((r() * 3) | 0)));
          c.y = fl * (b.floorH || 3.2) + 0.9 + by;
          c.addScaledVector(f.n, 0.35);
          firePlan.push({ x: c.x, y: c.y, z: c.z, size: 1.1 + r() * 0.6, smoke: true, dark: true });
          // 불 위로 번진 그을음
          const right = new V3(-f.n.z, 0, f.n.x);
          const sc = c.clone().addScaledVector(f.n, -0.3);
          sc.y += 2.2;
          quad(sc, f.n, right, 3.2, 5, atlasUV(0, (r() * 4) | 0));
        } else if (roll < 0.26) {
          firePlan.push({ x: b.cx + (r() - 0.5) * b.w * 0.5, y: b.roofY + 0.2 + by, z: b.cz + (r() - 0.5) * b.d * 0.5, size: 0.9 + r() * 0.8, smoke: true, dark: true, roof: true });
        }
      }
      // 거리의 불타는 잔해 (건물 사이 빈 땅)
      const half = this.map.mapHalfSize - 10;
      let tries = 0;
      let street = 0;
      while (street < 9 && tries < 300) {
        tries++;
        const x = (r() * 2 - 1) * half;
        const z = (r() * 2 - 1) * half;
        if (this.map.isNavFree && !this.map.isNavFree(x, z)) continue;
        if (this.map.getGroundHeightAt(x, z, 0.5) > 0.2) continue;
        if (firePlan.some((f) => Math.hypot(f.x - x, f.z - z) < 25)) continue;
        firePlan.push({ x, y: 0, z, size: 0.9 + r() * 0.7, smoke: true, ground: true });
        street++;
      }

      if (pos.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        const mat = new THREE.MeshStandardMaterial({
          map: damageAtlas(), transparent: true, depthWrite: false, roughness: 1, metalness: 0,
          polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.renderOrder = 1;
        this.scene.add(mesh);
        this.static.push(mesh);
      }
      if (rubble.pos.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(rubble.pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(rubble.nor, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(rubble.col, 3));
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.static.push(mesh);
      }
      for (const f of firePlan) this._addFire(f);
      this.decorated = { decals: idx.length / 6, fires: this.fires.length, rubble: rubble.pos.length / 108 };
      return this.decorated;
    }

    _addFire(f) {
      const group = new THREE.Group();
      group.position.set(f.x, f.y, f.z);
      const flames = [];
      const n = f.ground ? 5 : 4;
      for (let i = 0; i < n; i++) {
        const m = new THREE.SpriteMaterial({ map: fireTex(), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 });
        const s = new THREE.Sprite(m);
        const ox = (Math.random() - 0.5) * f.size * 0.9;
        const oz = (Math.random() - 0.5) * f.size * 0.9;
        s.position.set(ox, f.size * 0.6, oz);
        s.userData = { ox, oz, ph: Math.random() * 10, sp: 7 + Math.random() * 6, w: f.size * (0.7 + Math.random() * 0.5), h: f.size * (1.3 + Math.random() * 0.9) };
        group.add(s);
        flames.push(s);
      }
      // 불씨
      const ec = 18;
      const eg = new THREE.BufferGeometry();
      const ep = new Float32Array(ec * 3);
      eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
      const embers = new THREE.Points(eg, new THREE.PointsMaterial({ map: emberTex(), size: 0.12, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffb060 }));
      const emberState = [];
      for (let i = 0; i < ec; i++) emberState.push({ t: Math.random() * 2, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
      group.add(embers);
      // 바닥 숯 더미 (거리 불)
      if (f.ground) {
        const charMat = new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 1 });
        for (let i = 0; i < 6; i++) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.5 + Math.random() * 0.6, 0.12 + Math.random() * 0.15, 0.15 + Math.random() * 0.2), charMat);
          b.position.set((Math.random() - 0.5) * f.size, 0.08, (Math.random() - 0.5) * f.size);
          b.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * 3, (Math.random() - 0.5) * 0.4);
          group.add(b);
        }
        this.addScorch(new V3(f.x, 0, f.z), f.size * 3.2);
      }
      this.scene.add(group);
      const fire = { group, flames, embers, emberState, size: f.size, x: f.x, y: f.y, z: f.z };
      this.fires.push(fire);
      if (f.smoke) this._addColumn(f.x, f.y + f.size * 1.4, f.z, f.size, f.dark);
      return fire;
    }

    // 일정 시간 뒤 꺼지는 불 (드럼통 폭발 후 연료 화재, 총알 구멍에서 새는 불)
    addTempFire(pos, size, life, smoke = true) {
      const f = this._addFire({ x: pos.x, y: pos.y, z: pos.z, size, smoke, dark: true, ground: pos.y < 0.3 && size > 0.6 });
      f.life = life;
      f.maxLife = life;
      if (smoke) {
        f.column = this.columns[this.columns.length - 1];
        // 새 연기 기둥은 바닥부터 차례로 피어오르게
        f.column.parts.forEach((p, i) => { p.t = -i * 0.4; });
      }
      return f;
    }

    _removeFire(f) {
      this.scene.remove(f.group);
      f.group.traverse((o) => { if (o.material) o.material.dispose(); if (o.geometry && o.isPoints) o.geometry.dispose(); });
      const i = this.fires.indexOf(f);
      if (i >= 0) this.fires.splice(i, 1);
      if (f.column) {
        f.column.dying = true; // 남은 연기는 자연스럽게 흩어진 뒤 제거
      }
    }

    _addColumn(x, y, z, size, dark) {
      const parts = [];
      const N = 22;
      for (let i = 0; i < N; i++) {
        const m = new THREE.SpriteMaterial({ map: smokeTex(), color: dark ? 0x2d2a28 : 0x6b6763, transparent: true, depthWrite: false, opacity: 0 });
        const s = new THREE.Sprite(m);
        this.scene.add(s);
        parts.push({ s, t: (i / N) * 11, life: 10 + Math.random() * 3, dx: 0, dz: 0, rot: Math.random() * 6 });
      }
      this.columns.push({ x, y, z, size, parts });
    }

    // ---------------- 매 프레임 ----------------
    update(dt, camPos) {
      this.time += dt;
      // 총구 연기
      for (const p of this.smokePool) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) { p.s.visible = false; continue; }
        const k = 1 - p.life / p.max;
        p.vel.multiplyScalar(Math.max(0, 1 - dt * 2.2));
        p.vel.y += dt * 0.25;
        p.s.position.addScaledVector(p.vel, dt);
        p.s.scale.setScalar(p.s0 + (p.s1 - p.s0) * Math.sqrt(k));
        p.s.material.opacity = p.op * (k < 0.08 ? k / 0.08 : 1 - (k - 0.08) / 0.92);
        p.s.material.rotation += p.spin * dt;
      }
      const wind = { x: 0.55, z: 0.25 };
      // 불꽃
      for (let fi = this.fires.length - 1; fi >= 0; fi--) {
        const f = this.fires[fi];
        let fade = 1;
        if (f.life != null) {
          f.life -= dt;
          if (f.life <= 0) { this._removeFire(f); continue; }
          // 처음엔 확 타오르고 끝에서 사그라듦
          const age = f.maxLife - f.life;
          fade = Math.min(1, f.life / 3) * (age < 0.6 ? 1 + (0.6 - age) * 1.5 : 1);
        }
        const far = camPos && Math.hypot(camPos.x - f.x, camPos.z - f.z) > 220;
        f.group.visible = !far;
        if (far) continue;
        for (const s of f.flames) {
          const u = s.userData;
          const fl = (0.75 + 0.25 * Math.sin(this.time * u.sp + u.ph) + 0.12 * Math.sin(this.time * u.sp * 2.3 + u.ph * 2)) * fade;
          s.scale.set(u.w * (0.9 + 0.15 * Math.sin(this.time * 5 + u.ph)), u.h * fl, 1);
          s.position.set(u.ox + Math.sin(this.time * 3 + u.ph) * 0.05, u.h * fl * 0.42, u.oz);
          s.material.opacity = 0.6 + 0.3 * fl;
        }
        const pa = f.embers.geometry.attributes.position.array;
        f.emberState.forEach((e, i) => {
          e.t -= dt;
          if (e.t <= 0) {
            e.t = 1.2 + Math.random() * 1.6;
            e.x = (Math.random() - 0.5) * f.size; e.y = f.size * 0.3; e.z = (Math.random() - 0.5) * f.size;
            e.vx = (Math.random() - 0.5) * 0.6 + wind.x * 0.4; e.vy = 1.6 + Math.random() * 1.8; e.vz = (Math.random() - 0.5) * 0.6 + wind.z * 0.4;
          }
          e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
          e.vx += (Math.random() - 0.5) * dt * 2;
          pa[i * 3] = e.x; pa[i * 3 + 1] = e.y; pa[i * 3 + 2] = e.z;
        });
        f.embers.geometry.attributes.position.needsUpdate = true;
      }
      // 연기 기둥
      for (let ci = this.columns.length - 1; ci >= 0; ci--) {
        const c = this.columns[ci];
        const far = camPos && Math.hypot(camPos.x - c.x, camPos.z - c.z) > 320;
        if (c.dying && c.parts.every((p) => p.done)) {
          for (const p of c.parts) { this.scene.remove(p.s); p.s.material.dispose(); }
          this.columns.splice(ci, 1);
          continue;
        }
        for (const p of c.parts) {
          if (p.done) continue;
          p.t += dt;
          if (p.t < 0) { p.s.visible = false; continue; }
          if (p.t >= p.life) {
            if (c.dying) { p.done = true; p.s.visible = false; continue; }
            p.t = 0; p.life = 10 + Math.random() * 3; p.dx = (Math.random() - 0.5) * c.size; p.dz = (Math.random() - 0.5) * c.size;
          }
          if (far) { p.s.visible = false; continue; }
          p.s.visible = true;
          const k = p.t / p.life;
          const h = p.t * (1.5 + c.size * 0.4);
          p.s.position.set(c.x + p.dx + wind.x * h * 0.55, c.y + h, c.z + p.dz + wind.z * h * 0.55);
          p.s.scale.setScalar(c.size * (1.8 + k * 10));
          p.s.material.opacity = (k < 0.08 ? k / 0.08 : 1 - (k - 0.08) / 0.92) * 0.72;
          p.s.material.rotation = p.rot + p.t * 0.12;
        }
      }
      // 가까운 불에 조명 배정
      this.lightT -= dt;
      if (camPos && this.lightT <= 0) {
        this.lightT = 0.5;
        const near = this.fires.slice().sort((a, b) => Math.hypot(a.x - camPos.x, a.z - camPos.z) - Math.hypot(b.x - camPos.x, b.z - camPos.z));
        this.fireLights.forEach((l, i) => {
          const f = near[i];
          l.userData.fire = f && Math.hypot(f.x - camPos.x, f.z - camPos.z) < 70 ? f : null;
          if (l.userData.fire) l.position.set(f.x, f.y + f.size * 0.9, f.z);
        });
      }
      for (const l of this.fireLights) {
        const f = l.userData.fire;
        l.intensity = f ? (1.5 + Math.sin(this.time * 13 + f.x) * 0.35 + Math.random() * 0.3) * Math.min(1.5, f.size) : 0;
      }
    }
  };
})();
