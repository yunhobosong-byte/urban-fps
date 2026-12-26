window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 백룸 모드 — 2200m × 2200m 의 거대한 층 (40m 청크를 플레이어 주변에만 만들어 그림)
//  레벨 0 로비(누런 사무실 미로) · 1 지하 주차장 · 2 배관 통로 · 3 타일 철창 복도 · 4 밤의 빈 사무실
//  · 엔티티는 죽지 않음 (총에 맞으면 잠깐 멈칫) · 닿으면 즉사
//  · 층 어딘가(드물게)에 있는 EXIT 문을 찾으면 다음 레벨 · 레벨 4 를 빠져나가면 탈출
//  · 지도 없음 · 형광등은 꺼지지 않음 · 화질 나쁜 캠코더 화면 · 플레이어는 노란 방호복
// =====================================================================
(function () {
  const U = window.UrbanFPS;
  const UM = U.UrbanMap;
  const HALF = 1100;           // 맵 반지름 (기존 220m × 220m 의 100배 넓이)
  const CS = 40;               // 청크 크기
  const NCH = (HALF * 2) / CS; // 55 × 55 청크
  const KEY = 'urbanops-backrooms';
  U.BACKROOMS_HALF = HALF;

  const R = Math.random;
  function loadState() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { level: 0 }; } catch (e) { return { level: 0 }; }
  }
  function saveState(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 저장 불가 */ } }
  const LEVEL = Math.max(0, Math.min(4, loadState().level | 0));
  U.backroomsLevel = () => LEVEL;

  function mulberry(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (a, b, c, d) => { let h = 2166136261 ^ (d | 0); for (const v of [a, b, c]) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; } return h >>> 0; };

  // ---------------------------------------------------------------- 레벨 정의
  const LDEF = [
    { name: '로비', ceil: 3.0, light: 0xfff2cc, lightI: 0.9, lightD: 9, ent: 'wire', count: 1, exitP: 1 / 26,
      pal: { sky: 0x8f8048, fog: 0.032, hemi: 1.0, hemiCol: 0xfff0b0, ground: 0x6a5a30 } },
    { name: '지하 주차장', ceil: 3.0, light: 0xe8f2ff, lightI: 1.3, lightD: 12, ent: 'smiler', count: 1, exitP: 1 / 26, blackout: true,
      pal: { sky: 0x2e3236, fog: 0.03, hemi: 0.55, hemiCol: 0xdde6f0, ground: 0x3a3a38 } },
    { name: '배관 통로', ceil: 2.7, light: 0xffe0a8, lightI: 1.0, lightD: 8, ent: 'crawler', count: 1, exitP: 1 / 24,
      pal: { sky: 0x17130e, fog: 0.055, hemi: 0.3, hemiCol: 0xe0c898, ground: 0x2a2218 } },
    { name: '철창 복도', ceil: 2.8, light: 0xfff0d0, lightI: 1.0, lightD: 8, ent: 'smiler', count: 1, exitP: 1 / 24,
      pal: { sky: 0x120e09, fog: 0.06, hemi: 0.2, hemiCol: 0xd8b888, ground: 0x2a2014 } },
    { name: '버려진 사무실', ceil: 3.0, light: 0xdfe8ff, lightI: 0.7, lightD: 9, ent: 'longlimb', count: 1, exitP: 1 / 26,
      pal: { sky: 0x0b0e13, fog: 0.042, hemi: 0.2, hemiCol: 0x9aa8c8, ground: 0x141820 } }
  ];
  const L = LDEF[LEVEL];
  const P0 = L.pal;
  U.PALETTE_BACKROOMS = {
    day: { sky: P0.sky, fog: P0.fog, hemi: P0.hemi, hemiCol: P0.hemiCol, sun: 0.05, sunCol: 0xffffff, sunPos: [4, 200, 3] },
    dusk: { sky: P0.sky, fog: P0.fog, hemi: P0.hemi, hemiCol: P0.hemiCol, sun: 0.05, sunCol: 0xffffff, sunPos: [4, 200, 3] },
    night: { sky: P0.sky, fog: P0.fog, hemi: P0.hemi, hemiCol: P0.hemiCol, sun: 0.05, sunCol: 0xffffff, sunPos: [4, 200, 3] }
  };

  // ---------------------------------------------------------------- 텍스처
  function canvasTex(size, draw, h) {
    const c = document.createElement('canvas');
    c.width = size; c.height = h || size;
    draw(c.getContext('2d'), size, h || size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  }
  function speckle(x, S, n, cols, a, sz = 2) {
    for (let i = 0; i < n; i++) {
      x.globalAlpha = a * (0.3 + Math.random() * 0.7);
      x.fillStyle = cols[(Math.random() * cols.length) | 0];
      x.fillRect(Math.random() * S, Math.random() * S, 1 + Math.random() * sz, 1 + Math.random() * sz);
    }
    x.globalAlpha = 1;
  }
  function stains(x, S, n, col, rmax) {
    for (let i = 0; i < n; i++) {
      const cx = Math.random() * S, cy = Math.random() * S, r = 8 + Math.random() * rmax;
      const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, col.replace('A', '0.2'));
      gr.addColorStop(0.7, col.replace('A', '0.07'));
      gr.addColorStop(1, col.replace('A', '0'));
      x.fillStyle = gr;
      x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }
  const M = (o, uvm = 1) => { const m = new THREE.MeshStandardMaterial(o); m.userData.uvm = uvm; return m; };
  const B = (c) => new THREE.MeshBasicMaterial({ color: c });

  function textTex(lines, o = {}) {
    const W = o.w || 512, H = o.h || 256;
    return canvasTex(W, (x) => {
      x.clearRect(0, 0, W, H);
      if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, W, H); }
      if (o.border) { x.strokeStyle = o.border; x.lineWidth = 8; x.strokeRect(6, 6, W - 12, H - 12); }
      x.fillStyle = o.col || '#222';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const fs = o.fs || 72;
      x.font = `${o.bold === false ? '' : 'bold '}${fs}px ${o.font || 'Arial'}`;
      lines.forEach((ln, i) => {
        x.save();
        x.translate(W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.15);
        if (o.wobble) x.rotate((Math.random() - 0.5) * 0.12);
        x.fillText(ln, 0, 0);
        x.restore();
      });
      if (o.drip) for (let i = 0; i < 10; i++) { x.fillRect(W * 0.15 + Math.random() * W * 0.7, H * 0.55, 3, 20 + Math.random() * 60); }
    }, H);
  }

  // 낙서 · 간판 (모두 원본 문구)
  function decalMats() {
    const mk = (t, op = 1) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: op, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); };
    const spray = (lines, col, fs) => mk(textTex(lines, { col, fs: fs || 80, font: 'Comic Sans MS, cursive', wobble: true, drip: true }), 0.85);
    const graffiti = [
      spray(['돌아가지 마'], '#3a1a10'), spray(['여기 아니야'], '#1a1a1a'), spray(['출구 없음'], '#5a0a0a'),
      spray(['→'], '#2a2a2a', 200), spray(['←'], '#5a0a0a', 200), spray(['?'], '#1a1a1a', 220),
      spray(['IIII IIII III'], '#222', 70), spray(['나 여기 있었어', '— 3일째'], '#3a2a10', 56),
      spray(['소리 내지 마'], '#1a1a1a'), spray(['보지 마'], '#5a0a0a', 110)
    ];
    const sign = (lines, bg, col, fs) => mk(textTex(lines, { bg, col, fs: fs || 64, border: col }));
    const signs = [
      sign(['비상구 →'], '#0d3a1a', '#5dff8a'), sign(['관계자 외', '출입금지'], '#f4f0e0', '#b01010', 58),
      sign(['OUT OF', 'BOUNDS'], '#151515', '#f2b81e', 70), sign(['B2'], '#e8e8e8', '#1a3a8a', 150),
      sign(['DANGER', '고압'], '#f4f0e0', '#c01010', 64), sign(['정숙'], '#e8e4d8', '#222', 120)
    ];
    return { graffiti, signs };
  }

  function makeMats(lv) {
    const S = {};
    S.panel = B(0xfff6d8);
    S.dark = B(0x060504);
    S.decals = decalMats();
    const exitTex = canvasTex(256, (x, W) => {
      x.fillStyle = '#0d3a1a'; x.fillRect(0, 0, W, 128);
      x.fillStyle = '#5dff8a'; x.font = 'bold 84px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('EXIT', W / 2, 66);
    }, 128);
    exitTex.wrapS = exitTex.wrapT = THREE.ClampToEdgeWrapping;
    S.exit = new THREE.MeshBasicMaterial({ map: exitTex });
    S.frame = M({ color: 0xbfb9a8, roughness: 0.55, metalness: 0.2 });
    S.door = M({ color: 0x5a6068, roughness: 0.5, metalness: 0.5 });
    S.wood = M({ color: 0x7a5434, roughness: 0.8 });
    S.metal = M({ color: 0x8a8e92, roughness: 0.45, metalness: 0.6 });
    S.fabric = M({ color: 0x3a4a5a, roughness: 0.95 });
    if (lv === 0) {
      S.wall = M({ map: canvasTex(512, (x, Z) => {
        x.fillStyle = '#cbb56a'; x.fillRect(0, 0, Z, Z);
        for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(120,95,30,0.04)' : 'rgba(255,240,170,0.04)'; x.fillRect((i * Z) / 16, 0, Z / 16, Z); }
        x.strokeStyle = 'rgba(110,85,25,0.16)'; x.lineWidth = 1.5;
        for (let i = 0; i < 16; i++) for (let j = 0; j < 12; j++) {
          const cx = (i + 0.5) * (Z / 16), cy = (j + (i % 2) * 0.5) * (Z / 12);
          x.beginPath(); x.moveTo(cx, cy - 6); x.lineTo(cx + 5, cy); x.lineTo(cx, cy + 6); x.lineTo(cx - 5, cy); x.closePath(); x.stroke();
        }
        speckle(x, Z, 4000, ['#8f7a3a', '#e0cf88', '#a89048'], 0.2);
        stains(x, Z, 2, 'rgba(95,70,20,A)', 40); // 물자국은 아주 조금만
      }), roughness: 0.92 }, 2.4);
      S.base = M({ color: 0x6e5a2c, roughness: 0.8 });
      S.floor = M({ map: canvasTex(512, (x, Z) => {
        x.fillStyle = '#8e7c43'; x.fillRect(0, 0, Z, Z);
        speckle(x, Z, 26000, ['#6e5e30', '#a69256', '#7c6a38', '#b3a066'], 0.5);
        stains(x, Z, 3, 'rgba(50,40,15,A)', 50);
      }), roughness: 1 }, 3.2);
      S.ceil = M({ map: canvasTex(256, (x, Z) => {
        x.fillStyle = '#d6cda4'; x.fillRect(0, 0, Z, Z);
        speckle(x, Z, 2500, ['#b4aa80', '#e8e0bc', '#a89e74'], 0.5);
        x.fillStyle = '#9c9270';
        x.fillRect(0, 0, Z, 3); x.fillRect(0, Z / 2 - 1, Z, 3); x.fillRect(0, 0, 3, Z); x.fillRect(Z / 2 - 1, 0, 3, Z);
      }), roughness: 0.95 }, 1.2);
    } else if (lv === 1) {
      S.floor = M({ map: canvasTex(512, (x, Z) => {
        x.fillStyle = '#6c6c68'; x.fillRect(0, 0, Z, Z);
        speckle(x, Z, 20000, ['#5a5a56', '#7e7e78', '#4c4c48'], 0.45);
        stains(x, Z, 12, 'rgba(25,25,25,A)', 70);
        x.strokeStyle = 'rgba(20,20,20,0.25)'; x.lineWidth = 14;
        for (let i = 0; i < 3; i++) { x.beginPath(); const y = Math.random() * Z; x.moveTo(0, y); x.bezierCurveTo(Z * 0.3, y + 60, Z * 0.7, y - 60, Z, y); x.stroke(); }
      }), roughness: 0.55, metalness: 0.15 }, 6);
      S.wall = M({ map: canvasTex(256, (x, Z) => {
        x.fillStyle = '#b8b6b0'; x.fillRect(0, 0, Z, Z);
        speckle(x, Z, 9000, ['#9a9892', '#cfcdc6', '#8a8882'], 0.45);
        stains(x, Z, 6, 'rgba(60,55,45,A)', 50);
        x.fillStyle = 'rgba(90,85,75,0.25)'; x.fillRect(0, Z * 0.9, Z, Z * 0.1);
      }), roughness: 0.9 }, 2.5);
      S.ceil = M({ map: canvasTex(256, (x, Z) => { x.fillStyle = '#a4a6a6'; x.fillRect(0, 0, Z, Z); speckle(x, Z, 6000, ['#8e9090', '#b8baba'], 0.4); stains(x, Z, 4, 'rgba(60,60,60,A)', 60); }), roughness: 0.95 }, 4);
      S.pipe = M({ color: 0xd8dcdc, roughness: 0.5, metalness: 0.3 });
      S.red = M({ color: 0xc01818, roughness: 0.5 });
      S.tube = B(0xf4f8ff);
      S.sheet = M({ map: canvasTex(128, (x, Z) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#c8ccd0' : '#9aa0a6'; x.fillRect(i * 8, 0, 8, Z); } }), roughness: 0.4, metalness: 0.5 }, 1);
      S.puddle = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.02, metalness: 0.6, transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
      S.yellow = M({ color: 0xd8b020, roughness: 0.6 });
    } else if (lv === 2) {
      S.wall = M({ map: canvasTex(512, (x, Z) => {
        x.fillStyle = '#c8c0ae'; x.fillRect(0, 0, Z, Z);
        speckle(x, Z, 16000, ['#a89e8a', '#ddd6c6', '#8a806c', '#6a5a48'], 0.45, 3);
        stains(x, Z, 14, 'rgba(70,50,30,A)', 80);
        for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(60,50,40,0.3)'; x.fillRect(Math.random() * Z, Math.random() * Z, 20 + Math.random() * 60, 8 + Math.random() * 30); }
      }), roughness: 0.95 }, 3);
      S.floor = M({ map: canvasTex(256, (x, Z) => { x.fillStyle = '#5c5a56'; x.fillRect(0, 0, Z, Z); speckle(x, Z, 9000, ['#4a4844', '#6e6c66'], 0.5); stains(x, Z, 5, 'rgba(20,18,14,A)', 50); }), roughness: 0.8 }, 3);
      S.ceil = M({ color: 0x3a3630, roughness: 1 }, 2);
      S.ins = M({ map: canvasTex(128, (x, Z) => { x.fillStyle = '#e2dccb'; x.fillRect(0, 0, Z, Z); speckle(x, Z, 2500, ['#c8bea6', '#b8a888', '#f0ecdf'], 0.5); stains(x, Z, 3, 'rgba(160,120,60,A)', 30); }), roughness: 1 }, 1.2);
      S.steel = M({ color: 0x9a9c98, roughness: 0.4, metalness: 0.7 });
      S.rust = M({ color: 0x6a3020, roughness: 0.7, metalness: 0.4 });
      S.bulb = B(0xffe6b0);
      S.danger = M({ color: 0xc01818, roughness: 0.6 });
    } else if (lv === 3) {
      S.wall = M({ map: canvasTex(512, (x, Z) => {
        const tw = Z / 8, th = Z / 12;
        x.fillStyle = '#d8c8a8'; x.fillRect(0, 0, Z, Z);
        for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) {
          const v = 0.8 + Math.random() * 0.25;
          x.fillStyle = `rgb(${(110 * v) | 0},${(70 * v) | 0},${(32 * v) | 0})`;
          x.fillRect(i * tw + 3, j * th + 3, tw - 6, th - 6);
          x.fillStyle = 'rgba(255,230,190,0.18)'; x.fillRect(i * tw + 5, j * th + 5, tw - 10, 4);
        }
        speckle(x, Z, 3000, ['#3a2410', '#c8a070'], 0.3);
      }), roughness: 0.25, metalness: 0.1 }, 2.2);
      S.floor = M({ map: canvasTex(256, (x, Z) => {
        x.fillStyle = '#585a58'; x.fillRect(0, 0, Z, Z);
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 0.85 + Math.random() * 0.2; x.fillStyle = `rgb(${(130 * v) | 0},${(132 * v) | 0},${(128 * v) | 0})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
        speckle(x, Z, 3000, ['#4a4a48', '#9a9a96'], 0.35);
      }), roughness: 0.3, metalness: 0.1 }, 2);
      S.ceil = M({ map: canvasTex(256, (x, Z) => {
        x.fillStyle = '#4a4640'; x.fillRect(0, 0, Z, Z);
        for (let i = 0; i < 40; i++) { x.fillStyle = Math.random() < 0.5 ? '#6a665e' : '#5a5650'; x.beginPath(); x.ellipse(Math.random() * Z, Math.random() * Z, 6 + Math.random() * 26, 4 + Math.random() * 16, Math.random() * 3, 0, 7); x.fill(); }
      }), roughness: 1 }, 3);
      S.bars = M({ color: 0xc8c8c0, roughness: 0.6, metalness: 0.35 });
      S.bulb = B(0xfff2d8);
      S.box = M({ color: 0xd8d8d0, roughness: 0.6 });
    } else {
      S.wall = M({ map: canvasTex(256, (x, Z) => { x.fillStyle = '#9ea0a2'; x.fillRect(0, 0, Z, Z); speckle(x, Z, 5000, ['#8a8c8e', '#b2b4b6'], 0.3); stains(x, Z, 3, 'rgba(40,40,40,A)', 50); }), roughness: 0.95 }, 2.5);
      S.floor = M({ map: canvasTex(256, (x, Z) => { x.fillStyle = '#4e5054'; x.fillRect(0, 0, Z, Z); speckle(x, Z, 20000, ['#3e4044', '#5e6064', '#46484c'], 0.5); }), roughness: 1 }, 3);
      S.ceil = M({ map: canvasTex(256, (x, Z) => {
        x.fillStyle = '#b8b8b4'; x.fillRect(0, 0, Z, Z); speckle(x, Z, 3000, ['#a0a09c', '#cacac6'], 0.4);
        x.fillStyle = '#80807c'; x.fillRect(0, 0, Z, 3); x.fillRect(0, Z / 2 - 1, Z, 3); x.fillRect(0, 0, 3, Z); x.fillRect(Z / 2 - 1, 0, 3, Z);
      }), roughness: 0.95 }, 1.2);
      // 밤하늘 · 비 내리는 창밖
      S.sky = new THREE.MeshBasicMaterial({ map: canvasTex(256, (x, Z) => {
        const gr = x.createLinearGradient(0, 0, 0, Z); gr.addColorStop(0, '#2a3446'); gr.addColorStop(1, '#4a5468');
        x.fillStyle = gr; x.fillRect(0, 0, Z, Z);
        for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(150,160,180,0.12)'; x.beginPath(); x.ellipse(Math.random() * Z, Math.random() * Z * 0.7, 40 + Math.random() * 60, 14 + Math.random() * 20, 0, 0, 7); x.fill(); }
        x.strokeStyle = 'rgba(220,230,255,0.35)'; x.lineWidth = 1;
        for (let i = 0; i < 160; i++) { const sx = Math.random() * Z, sy = Math.random() * Z; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - 2, sy + 6 + Math.random() * 8); x.stroke(); }
      }) });
      S.mull = M({ color: 0x8a8e92, roughness: 0.5, metalness: 0.4 });
      S.panelDim = B(0xc8d0e0);
    }
    return S;
  }

  // ---------------------------------------------------------------- 청크 지오메트리 모음
  class GB {
    constructor() { this.b = new Map(); this._v = new THREE.Vector3(); this._n = new THREE.Vector3(); this._m3 = new THREE.Matrix3(); }
    _k(mat) { let k = this.b.get(mat); if (!k) { k = { p: [], n: [], u: [], i: [] }; this.b.set(mat, k); } return k; }
    // 상자: 세계 좌표로 UV 를 잡아 텍스처가 이어짐
    box(x, y, z, w, h, d, mat) {
      const s = (mat.userData && mat.userData.uvm) || 1, K = this._k(mat);
      const F = [
        [[1, 0, 0], [0, 0, -1], [0, 1, 0], w / 2, d / 2, h / 2],
        [[-1, 0, 0], [0, 0, 1], [0, 1, 0], w / 2, d / 2, h / 2],
        [[0, 1, 0], [1, 0, 0], [0, 0, -1], h / 2, w / 2, d / 2],
        [[0, -1, 0], [1, 0, 0], [0, 0, 1], h / 2, w / 2, d / 2],
        [[0, 0, 1], [1, 0, 0], [0, 1, 0], d / 2, w / 2, h / 2],
        [[0, 0, -1], [-1, 0, 0], [0, 1, 0], d / 2, w / 2, h / 2]
      ];
      for (const [n, u, v, hn, hu, hv] of F) {
        const o = K.p.length / 3;
        for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const px = x + n[0] * hn + u[0] * hu * su + v[0] * hv * sv;
          const py = y + n[1] * hn + u[1] * hu * su + v[1] * hv * sv;
          const pz = z + n[2] * hn + u[2] * hu * su + v[2] * hv * sv;
          K.p.push(px, py, pz); K.n.push(n[0], n[1], n[2]);
          K.u.push((px * u[0] + py * u[1] + pz * u[2]) / s, (px * v[0] + py * v[1] + pz * v[2]) / s);
        }
        K.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    }
    geo(g, m4, mat) {
      const K = this._k(mat), P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
      const o = K.p.length / 3;
      this._m3.getNormalMatrix(m4);
      for (let i = 0; i < P.count; i++) {
        this._v.fromBufferAttribute(P, i).applyMatrix4(m4); K.p.push(this._v.x, this._v.y, this._v.z);
        if (N) { this._n.fromBufferAttribute(N, i).applyMatrix3(this._m3).normalize(); K.n.push(this._n.x, this._n.y, this._n.z); } else K.n.push(0, 1, 0);
        if (UV) K.u.push(UV.getX(i), UV.getY(i)); else K.u.push(0, 0);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) K.i.push(o + g.index.getX(i));
      else for (let i = 0; i < P.count; i++) K.i.push(o + i);
    }
    build() {
      const grp = new THREE.Group();
      for (const [mat, K] of this.b) {
        if (!K.i.length) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(K.p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(K.n, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(K.u, 2));
        g.setIndex(K.i);
        g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mat);
        m.matrixAutoUpdate = false;
        m.renderOrder = mat.transparent ? 1 : 0;
        grp.add(m);
      }
      return grp;
    }
  }

  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const mat4 = (x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) => _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  const G = {
    cylC: new THREE.CylinderGeometry(1, 1, 1, 10),
    plane: new THREE.PlaneGeometry(1, 1),
    circ: new THREE.CircleGeometry(1, 18),
    sph: new THREE.SphereGeometry(1, 10, 8),
    box: new THREE.BoxGeometry(1, 1, 1)
  };

  // 칸 미로 (청크 안에서만 연결 · 경계선은 따로 정함)
  function chunkMaze(rng, n, straight, loopP, doorP, roomP) {
    const hW = new Uint8Array(n * n).fill(1), vW = new Uint8Array(n * n).fill(1);
    const seen = new Uint8Array(n * n);
    const st = [[(rng() * n) | 0, (rng() * n) | 0, -1]];
    seen[st[0][1] * n + st[0][0]] = 1;
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (st.length) {
      const top = st[st.length - 1], [i, j, last] = top;
      const nb = [];
      for (let k = 0; k < 4; k++) { const ni = i + D[k][0], nj = j + D[k][1]; if (ni >= 0 && nj >= 0 && ni < n && nj < n && !seen[nj * n + ni]) nb.push(k); }
      if (!nb.length) { st.pop(); continue; }
      const k = nb.includes(last) && rng() < straight ? last : nb[(rng() * nb.length) | 0];
      const ni = i + D[k][0], nj = j + D[k][1];
      if (k === 0) vW[j * n + i] = 0; else if (k === 1) vW[j * n + ni] = 0; else if (k === 2) hW[j * n + i] = 0; else hW[nj * n + i] = 0;
      seen[nj * n + ni] = 1;
      st.push([ni, nj, k]);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (i < n - 1 && vW[j * n + i] === 1) { const r = rng(); if (r < loopP) vW[j * n + i] = 0; else if (r < loopP + doorP) vW[j * n + i] = 2; }
      if (j < n - 1 && hW[j * n + i] === 1) { const r = rng(); if (r < loopP) hW[j * n + i] = 0; else if (r < loopP + doorP) hW[j * n + i] = 2; }
    }
    if (rng() < roomP) {
      const w = 2 + ((rng() * 3) | 0), d = 2 + ((rng() * 3) | 0), i0 = (rng() * (n - w)) | 0, j0 = (rng() * (n - d)) | 0;
      for (let j = j0; j < j0 + d; j++) for (let i = i0; i < i0 + w; i++) { if (i < i0 + w - 1) vW[j * n + i] = 0; if (j < j0 + d - 1) hW[j * n + i] = 0; }
    }
    return { hW, vW };
  }
  // 경계선: 2~3곳은 뚫림 (모든 청크가 이어지도록)
  function borderLine(seed, n, edge) {
    const a = new Uint8Array(n).fill(1);
    if (edge) return a;
    const r = mulberry(seed);
    const k = 2 + ((r() * 2) | 0);
    for (let t = 0; t < k; t++) a[(r() * n) | 0] = r() < 0.7 ? 0 : 2;
    for (let i = 0; i < n; i++) if (a[i] === 1 && r() < 0.12) a[i] = 0;
    return a;
  }

  if (UM) {
    const P = UM.prototype;

    P._buildBackroomsMap = function () {
      this.zContainers = [];
      this.supplyDropZones = [];
      this.grassRects = [];
      this.nmRegionLabels = [];
      this.hemiLight.groundColor.setHex(P0.ground);
      this.sunLight.castShadow = false; // 천장 아래라 해 그림자 없음
      this.navBounds = { minX: -30, maxX: 30, minZ: -30, maxZ: 30 }; // 길찾기는 백룸 전용(지역 격자)으로 따로 함
      this.brLevel = LEVEL;
      this.brDef = L;
      this.brM = makeMats(LEVEL);
      this.brSeed = (this.rng() * 4294967296) >>> 0;
      this.brChunks = new Map();
      this.brPicked = new Set();
      this.brExits = [];
      this.brItems = [];
      // 시작점: 가운데 청크 안의 빈 자리
      const cx0 = (NCH / 2) | 0, x0 = -HALF + cx0 * CS;
      const sp = LEVEL === 1 || LEVEL === 4 ? x0 + 24 : LEVEL === 0 ? x0 + 2.5 + 5 * 4 : x0 + 2 + 4 * 5;
      this.brSpawnChunk = cx0;
      U.PLAYER_SPAWN = { x: sp, z: sp, y: 0 };
      this._brUpdate(sp, sp, true);
    };
    // 이 청크에 출구가 있나 (청크를 만들지 않아도 알 수 있음)
    P._brHasExit = function (i, j) {
      if (i === this.brSpawnChunk && j === this.brSpawnChunk) return false;
      if (Math.hypot(i - this.brSpawnChunk, j - this.brSpawnChunk) < 3) return false;
      return mulberry(hash(i, j, 90 + LEVEL, this.brSeed))() < L.exitP;
    };

    // 플레이어 주변 5×5 청크만 그리고, 멀어진 청크는 지움 (벽 충돌은 한번 만들면 남겨 둠)
    P._brUpdate = function (px, pz, all) {
      const ci = Math.floor((px + HALF) / CS), cj = Math.floor((pz + HALF) / CS);
      let built = 0;
      for (let r = 0; r <= 2; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= NCH || j >= NCH) continue;
        const k = i + ',' + j;
        let c = this.brChunks.get(k);
        if (c && c.mesh) continue;
        if (!all && built >= 2) continue; // 한 프레임에 너무 많이 만들지 않게
        if (!c) { c = { i, j, col: false, mesh: null }; this.brChunks.set(k, c); }
        this._brBuildChunk(c);
        built++;
      }
      for (const c of this.brChunks.values()) {
        if (!c.mesh) continue;
        if (Math.max(Math.abs(c.i - ci), Math.abs(c.j - cj)) > 3) {
          this.scene.remove(c.mesh);
          c.mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
          c.mesh = null;
          this.brItems = this.brItems.filter((it) => { if (it.chunk === c) { this.scene.remove(it.mesh); return false; } return true; });
        }
      }
    };

    P._brBuildChunk = function (c) {
      const gb = new GB();
      const S = this.brM, lv = LEVEL, H = L.ceil;
      const x0 = -HALF + c.i * CS, z0 = -HALF + c.j * CS;
      const rng = mulberry(hash(c.i, c.j, lv, this.brSeed));
      const cols = [];
      const lights = [];
      const items = [];
      const isSpawn = c.i === this.brSpawnChunk && c.j === this.brSpawnChunk;
      const solid = (x, y, z, w, h, d, mat, o = {}) => {
        gb.box(x, y, z, w, h, d, mat);
        if (o.col !== false) cols.push([x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2, o.ray !== false]);
      };
      const deco = (x, y, z, w, h, d, mat) => gb.box(x, y, z, w, h, d, mat);
      // 벽면에 붙는 판 (낙서 · 간판): nx,nz = 벽면 바깥 방향
      const plate = (x, y, z, nx, nz, w, h, mat) => {
        gb.geo(G.plane, mat4(x + nx * 0.01, y, z + nz * 0.01, 0, Math.atan2(nx, nz), 0, w, h, 1), mat);
      };
      // 바닥 · 천장
      gb.box(x0 + CS / 2, -0.05, z0 + CS / 2, CS, 0.1, CS, S.floor);
      gb.box(x0 + CS / 2, H + 0.1, z0 + CS / 2, CS, 0.2, CS, S.ceil);
      cols.push([x0, x0 + CS, -0.2, 0, z0, z0 + CS, true, true]); // 바닥 (총알 판정만 · 충돌 아님)
      cols.push([x0, x0 + CS, H, H + 0.2, z0, z0 + CS, true, true]);

      const edgeW = c.i === 0, edgeN = c.j === 0, edgeE = c.i === NCH - 1, edgeS = c.j === NCH - 1;
      // ---- 드문 소품: 벽에 박힌 가구 · 바닥에 파묻힌 의자 등 ----
      const oddProp = (x, z, ry) => {
        const k = (rng() * 5) | 0;
        if (k === 0) { // 벽을 뚫고 나온 책상
          solid(x, 0.74, z, 1.4, 0.05, 0.7, S.wood); deco(x - 0.62, 0.36, z, 0.05, 0.72, 0.65, S.wood); deco(x + 0.62, 0.36, z, 0.05, 0.72, 0.65, S.wood);
        } else if (k === 1) { // 바닥에 반쯤 묻힌 사무용 의자
          gb.geo(G.cylC, mat4(x, 0.18, z, 0.5, ry, 0.3, 0.26, 0.08, 0.26), S.fabric);
          gb.geo(G.cylC, mat4(x + 0.1, 0.45, z - 0.12, 0.9, ry, 0.3, 0.22, 0.06, 0.25), S.fabric);
        } else if (k === 2) { // 바닥에서 솟은 서류함
          solid(x, 0.35, z, 0.5, 0.7, 0.6, S.metal); deco(x, 0.5, z + 0.31, 0.3, 0.04, 0.02, S.frame);
        } else if (k === 3) { // 아무 데로도 안 가는 문
          deco(x, 1.05, z, 0.95, 2.1, 0.06, S.door); deco(x + 0.35, 1.0, z + 0.05, 0.08, 0.03, 0.05, S.frame);
        } else { // 천장에서 내려온 사다리 (닿지 않음)
          for (const s of [-1, 1]) deco(x + s * 0.22, H - 0.7, z, 0.05, 1.4, 0.05, S.metal);
          for (let t = 0; t < 5; t++) deco(x, H - 0.15 - t * 0.28, z, 0.44, 0.04, 0.04, S.metal);
        }
      };
      const maybeDecal = (x, y, z, nx, nz) => {
        const r = rng();
        if (r < 0.035) plate(x, y, z, nx, nz, 1.2, 0.6, S.decals.graffiti[(rng() * S.decals.graffiti.length) | 0]);
        else if (r < 0.05) plate(x, y + 0.4, z, nx, nz, 0.7, 0.35, S.decals.signs[(rng() * S.decals.signs.length) | 0]);
      };

      if (lv === 0 || lv === 2 || lv === 3) {
        // ================= 미로형 레벨 =================
        const cell = lv === 0 ? 5 : 4, n = CS / cell;
        const thick = lv === 2 ? () => 2.0 : lv === 3 ? () => 1.4 : () => { const r = rng(); return r < 0.6 ? 0.25 : r < 0.88 ? 0.5 + rng() * 0.5 : 1.4 + rng() * 0.8; };
        const mz = chunkMaze(rng, n, lv === 0 ? 0.7 : 0.82, lv === 0 ? 0.13 : 0.08, lv === 0 ? 0.12 : lv === 3 ? 0.14 : 0.04, lv === 0 ? 0.35 : 0.1);
        const W = borderLine(hash(c.i, c.j, 11, this.brSeed), n, edgeW);
        const N = borderLine(hash(c.i, c.j, 13, this.brSeed), n, edgeN);
        const cc = (k) => (k + 0.5) * cell;
        const runs = [];
        // 선 하나(값 배열)를 벽으로: alongX = x 방향으로 뻗는 벽, fix = 고정 좌표
        const drawLine = (vals, fix, alongX) => {
          let run = -1;
          for (let k = 0; k <= n; k++) {
            const v = k < n ? vals[k] : 0;
            if (v === 1 && run < 0) run = k;
            if (v !== 1 && run >= 0) {
              const a = run * cell, b = k * cell, t = thick();
              const len = b - a + (lv === 0 ? t : 0);
              const mid = (a + b) / 2;
              const x = alongX ? x0 + mid : fix, z = alongX ? fix : z0 + mid;
              // 철창 벽 (레벨 3): 짧은 벽 일부는 쇠창살 — 보이고 총알은 지나가지만 못 지나감
              if (lv === 3 && k - run === 1 && rng() < 0.18) {
                const nb = Math.floor(len / 0.14);
                for (let q = 0; q <= nb; q++) { const o = -len / 2 + q * (len / nb); deco(alongX ? x + o : x, H / 2, alongX ? z : z + o, 0.035, H, 0.035, S.bars); }
                for (const hy of [0.15, 1.2, H - 0.2]) deco(x, hy, z, alongX ? len : 0.06, 0.06, alongX ? 0.06 : len, S.bars);
                cols.push([x - (alongX ? len / 2 : 0.08), x + (alongX ? len / 2 : 0.08), 0, H, z - (alongX ? 0.08 : len / 2), z + (alongX ? 0.08 : len / 2), false]);
              } else {
                solid(x, H / 2, z, alongX ? len : t, H, alongX ? t : len, S.wall);
                if (lv === 0) deco(x, 0.06, z, alongX ? len : t + 0.03, 0.12, alongX ? t + 0.03 : len, S.base);
                runs.push({ x, z, len, t, alongX });
              }
              run = -1;
            }
            if (v === 2) {
              const g = lv === 0 ? 1.4 : 1.6, side = (cell - g) / 2, t = thick(), mid = k * cell + cell / 2;
              const x = alongX ? x0 + mid : fix, z = alongX ? fix : z0 + mid;
              for (const s of [-1, 1]) {
                const o = s * (g / 2 + side / 2);
                solid(alongX ? x + o : x, H / 2, alongX ? z : z + o, alongX ? side : t, H, alongX ? t : side, S.wall);
              }
              const lh = H - 2.2;
              solid(x, 2.2 + lh / 2, z, alongX ? g : t, lh, alongX ? t : g, S.wall);
              if (lv === 3) { // 열린 철창문
                const hx = alongX ? x - g / 2 : x, hz = alongX ? z : z - g / 2;
                for (let q = 0; q < 8; q++) { const o = 0.1 + q * 0.19; deco(alongX ? hx : hx + o * 0.7, 1.1, alongX ? hz + o * 0.7 : hz, 0.035, 2.1, 0.035, S.bars); }
              }
            }
          }
        };
        // 가로선 (z 고정)
        drawLine(N, z0, true);
        for (let j = 0; j < n - 1; j++) drawLine(Array.from({ length: n }, (_, i) => mz.hW[j * n + i]), z0 + (j + 1) * cell, true);
        if (edgeS) drawLine(new Uint8Array(n).fill(1), z0 + CS, true);
        // 세로선 (x 고정)
        drawLine(W, x0, false);
        for (let i = 0; i < n - 1; i++) drawLine(Array.from({ length: n }, (_, j) => mz.vW[j * n + i]), x0 + (i + 1) * cell, false);
        if (edgeE) drawLine(new Uint8Array(n).fill(1), x0 + CS, false);
        // 두꺼운 벽 레벨: 모서리 기둥으로 틈을 메움
        const posts = [];
        if (lv !== 0) {
          const t = lv === 2 ? 2.0 : 1.4;
          for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
            if ((i === n && !edgeE) || (j === n && !edgeS)) continue;
            const x = x0 + i * cell, z = z0 + j * cell;
            solid(x, H / 2, z, t, H, t, S.wall);
            posts.push({ x, z, i, j, t });
          }
        }
        // 벽면 장식: 배관(레벨 2) · 낙서/간판 · 박힌 가구
        for (const r of runs) {
          for (const s of [-1, 1]) {
            const nx = r.alongX ? 0 : s, nz = r.alongX ? s : 0;
            const fx = r.x + nx * r.t / 2, fz = r.z + nz * r.t / 2;
            if (lv === 2) {
              const np = 1 + ((rng() * 3) | 0);
              for (let q = 0; q < np; q++) {
                const big = rng() < 0.3, rad = big ? 0.16 : 0.04 + rng() * 0.05, hy = big ? 0.35 + rng() * 0.3 : 1.3 + rng() * 1.1;
                gb.geo(G.cylC, mat4(fx + nx * (rad + 0.03), hy, fz + nz * (rad + 0.03), r.alongX ? 0 : Math.PI / 2, 0, r.alongX ? Math.PI / 2 : 0, rad, r.len, rad), big ? S.ins : rng() < 0.3 ? S.rust : S.steel);
              }
              if (rng() < 0.15) plate(fx, 1.4, fz, nx, nz, 0.4, 0.22, S.decals.signs[4]);
            }
            const along = (rng() - 0.5) * Math.max(0, r.len - 1.5);
            maybeDecal(r.alongX ? r.x + along : fx, 1.3 + rng() * 0.6, r.alongX ? fz : r.z + along, nx, nz);
            if (rng() < 0.012 && !isSpawn) oddProp(r.alongX ? r.x + along : fx + nx * 0.2, r.alongX ? fz + nz * 0.2 : r.z + along, r.alongX ? 0 : Math.PI / 2);
          }
        }
        // 천장 조명
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const x = x0 + cc(i), z = z0 + cc(j);
          if (lv === 0) {
            if (rng() < 0.75) { gb.geo(G.plane, mat4(x, H - 0.005, z, Math.PI / 2, 0, 0, 1.2, 0.6, 1), S.panel); lights.push([x, z]); }
          } else if (rng() < (lv === 2 ? 0.32 : 0.28)) {
            deco(x, H - 0.06, z, 0.05, 0.12, 0.05, S.metal);
            gb.geo(G.sph, mat4(x, H - 0.16, z, 0, 0, 0, 0.07, 0.09, 0.07), S.bulb);
            lights.push([x, z]);
          }
          if (lv === 2 && rng() < 0.5) gb.geo(G.cylC, mat4(x, H - 0.25, z, (rng() < 0.5 ? 0 : 1) * Math.PI / 2, 0, Math.PI / 2, 0.07, cell, 0.07), S.steel);
          if (lv === 0 && rng() < 0.006 && !isSpawn) oddProp(x + (rng() - 0.5) * 2, z + (rng() - 0.5) * 2, rng() * 6);
        }
        // 출구
        if (this._brHasExit(c.i, c.j)) {
          if (lv === 0) {
            const x = x0 + cc((rng() * n) | 0), z = z0 + cc((rng() * n) | 0);
            this._brExitBlock(gb, solid, x, z, rng() < 0.5 ? 0 : Math.PI / 2);
          } else {
            // 모서리 기둥의 면 중 옆이 뚫린 쪽에 문을 붙임
            for (let tries = 0; tries < 30; tries++) {
              const p = posts[(rng() * posts.length) | 0];
              if (!p || p.i >= n - 1 || p.j >= n || p.i < 0 || p.j < 1) continue;
              // 기둥 오른쪽(+x)으로 이어지는 가로선 칸이 뚫려 있으면 그 면에
              if (mz.hW[(p.j - 1) * n + p.i] === 0) { this._brExitFace(gb, p.x + p.t / 2, p.z, 1, 0); break; }
            }
          }
        }
        for (let q = 0; q < 2; q++) items.push([x0 + cc((rng() * n) | 0) + (rng() - 0.5) * 0.8, z0 + cc((rng() * n) | 0) + (rng() - 0.5) * 0.8]);
      } else if (lv === 1) {
        // ================= 지하 주차장 =================
        for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
          const x = x0 + 4 + i * 8, z = z0 + 4 + j * 8;
          solid(x, H / 2, z, 1.0, H, 1.0, S.wall);
          deco(x, 0.5, z, 1.02, 0.08, 1.02, S.yellow);
          if (rng() < 0.15) plate(x, 1.7, z + 0.5, 0, 1, 0.5, 0.5, S.decals.signs[3]);
          else if (rng() < 0.03) plate(x + 0.5, 1.5, z, 1, 0, 0.9, 0.45, S.decals.graffiti[(rng() * S.decals.graffiti.length) | 0]);
        }
        // 긴 벽 · 낮은 난간 · 골함석 벽
        const nw = (rng() * 3) | 0;
        for (let k = 0; k < nw; k++) {
          const alongX = rng() < 0.5, line = 4 + ((rng() * 5) | 0) * 8, a = (rng() * 3) | 0, len = (1 + ((rng() * (4 - a)) | 0)) * 8;
          const kind = rng();
          const h = kind < 0.4 ? 1.1 : H;
          const mid = 4 + a * 8 + len / 2;
          const x = alongX ? x0 + mid : x0 + line, z = alongX ? z0 + line : z0 + mid;
          solid(x, h / 2, z, alongX ? len : 0.3, h, alongX ? 0.3 : len, kind > 0.8 ? S.sheet : S.wall);
          if (h > 2) for (const s of [-1, 1]) maybeDecal(x + (alongX ? (rng() - 0.5) * (len - 2) : s * 0.16), 1.4, z + (alongX ? s * 0.16 : (rng() - 0.5) * (len - 2)), alongX ? 0 : s, alongX ? s : 0);
        }
        // 천장 배관 · 스프링클러 · 형광등
        for (let k = 0; k < 4; k++) {
          const z = z0 + 2 + k * 10 + rng() * 2;
          gb.geo(G.cylC, mat4(x0 + CS / 2, H - 0.28 - k * 0.04, z, 0, 0, Math.PI / 2, 0.05, CS, 0.05), S.pipe);
          for (let q = 0; q < 4; q++) gb.geo(G.cylC, mat4(x0 + 5 + q * 10, H - 0.36, z, 0, 0, 0, 0.03, 0.08, 0.03), S.red);
        }
        if (rng() < 0.5) gb.geo(G.cylC, mat4(x0 + 6 + rng() * 28, H - 0.4, z0 + CS / 2, Math.PI / 2, 0, 0, 0.09, CS, 0.09), S.pipe);
        for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
          if (rng() > 0.6) continue;
          const x = x0 + 4 + i * 8, z = z0 + j * 8 + 8;
          deco(x, H - 0.12, z, 1.3, 0.05, 0.16, S.pipe);
          deco(x, H - 0.16, z, 1.2, 0.04, 0.08, S.tube);
          lights.push([x, z]);
        }
        // 물웅덩이
        for (let k = 0; k < 4; k++) gb.geo(G.circ, mat4(x0 + rng() * CS, 0.006, z0 + rng() * CS, -Math.PI / 2, 0, rng() * 3, 0.8 + rng() * 2.4, 0.5 + rng() * 1.4, 1), S.puddle);
        if (rng() < 0.03 && !isSpawn) oddProp(x0 + 8 * (1 + ((rng() * 4) | 0)), z0 + 8 * (1 + ((rng() * 4) | 0)), rng() * 6);
        if (this._brHasExit(c.i, c.j)) this._brExitBlock(gb, solid, x0 + 8 * (1 + ((rng() * 4) | 0)), z0 + 8 * (1 + ((rng() * 4) | 0)), 0);
        for (let q = 0; q < 2; q++) items.push([x0 + 8 * (1 + ((rng() * 4) | 0)) + (rng() - 0.5) * 3, z0 + 8 * (1 + ((rng() * 4) | 0)) + (rng() - 0.5) * 3]);
      } else {
        // ================= 밤의 빈 사무실 =================
        for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) solid(x0 + 4 + i * 8, H / 2, z0 + 4 + j * 8, 1.2, H, 1.2, S.wall);
        // 창문 벽: 아래 턱 · 위 벽 · 창틀 · 비 오는 밤하늘
        if (rng() < 0.3) {
          const alongX = rng() < 0.5, line = 4 + ((rng() * 5) | 0) * 8;
          const fx = alongX ? x0 + CS / 2 : x0 + line, fz = alongX ? z0 + line : z0 + CS / 2;
          solid(fx, 0.45, fz, alongX ? CS : 0.3, 0.9, alongX ? 0.3 : CS, S.wall);
          solid(fx, H - 0.3, fz, alongX ? CS : 0.3, 0.6, alongX ? 0.3 : CS, S.wall);
          cols.push([fx - (alongX ? CS / 2 : 0.15), fx + (alongX ? CS / 2 : 0.15), 0.9, H - 0.6, fz - (alongX ? 0.15 : CS / 2), fz + (alongX ? 0.15 : CS / 2), false]);
          for (let q = 0; q <= 20; q++) { const o = -CS / 2 + q * 2; deco(alongX ? fx + o : fx, 1.65, alongX ? fz : fz + o, alongX ? 0.08 : 0.2, 1.5, alongX ? 0.2 : 0.08, S.mull); }
          for (const s of [-1, 1]) gb.geo(G.plane, mat4(fx + (alongX ? 0 : s * 0.02), 1.65, fz + (alongX ? s * 0.02 : 0), 0, alongX ? (s > 0 ? 0 : Math.PI) : (s > 0 ? Math.PI / 2 : -Math.PI / 2), 0, CS, 1.5, 1), S.sky);
        }
        // 칸막이 벽
        const nw = (rng() * 3) | 0;
        for (let k = 0; k < nw; k++) {
          const alongX = rng() < 0.5, line = 4 + ((rng() * 5) | 0) * 8, a = (rng() * 3) | 0, len = (1 + ((rng() * (4 - a)) | 0)) * 8, mid = 4 + a * 8 + len / 2;
          const x = alongX ? x0 + mid : x0 + line, z = alongX ? z0 + line : z0 + mid;
          solid(x, H / 2, z, alongX ? len : 0.2, H, alongX ? 0.2 : len, S.wall);
          for (const s of [-1, 1]) maybeDecal(x + (alongX ? (rng() - 0.5) * (len - 2) : s * 0.11), 1.4, z + (alongX ? s * 0.11 : (rng() - 0.5) * (len - 2)), alongX ? 0 : s, alongX ? s : 0);
        }
        // 천장: 빠진 텍스 · 드문 조명
        for (let k = 0; k < 14; k++) gb.geo(G.plane, mat4(x0 + 0.6 + ((rng() * 33) | 0) * 1.2, H - 0.004, z0 + 0.6 + ((rng() * 33) | 0) * 1.2, Math.PI / 2, 0, 0, 1.18, 1.18, 1), S.dark);
        for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (rng() < 0.22) { const x = x0 + 4 + i * 8, z = z0 + j * 8 + 8; gb.geo(G.plane, mat4(x, H - 0.005, z, Math.PI / 2, 0, 0, 1.2, 0.6, 1), S.panelDim); lights.push([x, z]); }
        if (rng() < 0.08 && !isSpawn) oddProp(x0 + 8 * (1 + ((rng() * 4) | 0)), z0 + 8 * (1 + ((rng() * 4) | 0)), rng() * 6);
        if (this._brHasExit(c.i, c.j)) this._brExitBlock(gb, solid, x0 + 8 * (1 + ((rng() * 4) | 0)), z0 + 8 * (1 + ((rng() * 4) | 0)), rng() < 0.5 ? 0 : Math.PI / 2);
        for (let q = 0; q < 2; q++) items.push([x0 + 8 * (1 + ((rng() * 4) | 0)) + (rng() - 0.5) * 3, z0 + 8 * (1 + ((rng() * 4) | 0)) + (rng() - 0.5) * 3]);
      }
      // 바깥 경계(맵 끝) 벽 — 열린 레벨
      if (lv === 1 || lv === 4) {
        if (edgeW) solid(x0, H / 2, z0 + CS / 2, 0.4, H, CS, S.wall);
        if (edgeE) solid(x0 + CS, H / 2, z0 + CS / 2, 0.4, H, CS, S.wall);
        if (edgeN) solid(x0 + CS / 2, H / 2, z0, CS, H, 0.4, S.wall);
        if (edgeS) solid(x0 + CS / 2, H / 2, z0 + CS, CS, H, 0.4, S.wall);
      }

      c.mesh = gb.build();
      this.scene.add(c.mesh);
      c.lights = lights;
      c.walls = cols.filter((b) => !b[7] && b[3] - b[2] > 0.8).map((b) => [b[0], b[1], b[4], b[5]]); // 개발자 지도용
      // 충돌 · 총알 판정 상자는 처음 한 번만 등록
      if (!c.col) {
        c.col = true;
        const keep = this._liftOn; this._liftOn = false;
        for (const b of cols) {
          if (b[7]) { this._addRayAABB(b[0], b[1], b[2], b[3], b[4], b[5]); continue; }
          this._addCollider(b[0], b[1], b[2], b[3], b[4], b[5], 'wall');
          if (b[6]) this._addRayAABB(b[0], b[1], b[2], b[3], b[4], b[5]);
        }
        this._liftOn = keep;
      }
      // 물건 (드물게): 아몬드 워터 · 건전지 · 9mm
      items.forEach((pos, q) => {
        const key = c.i + ',' + c.j + ',' + q;
        const r = rng();
        if (this.brPicked.has(key) || isSpawn) return;
        const kind = r < 0.16 ? 'water' : r < 0.3 ? 'battery' : r < 0.38 ? 'ammo' : null;
        if (!kind) return;
        const m = itemMesh(kind);
        m.position.set(pos[0], 0, pos[1]);
        m.rotation.y = rng() * 6;
        this.scene.add(m);
        this.brItems.push({ kind, mesh: m, key, chunk: c });
      });
    };

    // 출구: 가운데 놓인 짧은 벽 + 양쪽 면에 문
    P._brExitBlock = function (gb, solid, x, z, ry) {
      const S = this.brM, alongX = Math.abs(Math.sin(ry)) < 0.5;
      solid(x, 1.25, z, alongX ? 1.8 : 0.5, 2.5, alongX ? 0.5 : 1.8, S.wall || S.frame);
      for (const s of [-1, 1]) this._brExitFace(gb, x + (alongX ? 0 : s * 0.25), z + (alongX ? s * 0.25 : 0), alongX ? 0 : s, alongX ? s : 0);
    };
    P._brExitFace = function (gb, x, z, nx, nz) {
      const S = this.brM, ry = Math.atan2(nx, nz), cr = Math.cos(ry), sr = Math.sin(ry);
      const put = (lx, ly, w, h, d, mat) => gb.geo(G.box, mat4(x + nx * d / 2 + cr * lx, ly, z + nz * d / 2 - sr * lx, 0, ry, 0, w, h, d), mat);
      put(-0.55, 1.08, 0.1, 2.16, 0.1, S.frame); put(0.55, 1.08, 0.1, 2.16, 0.1, S.frame); put(0, 2.18, 1.2, 0.1, 0.1, S.frame);
      put(0, 1.05, 1.0, 2.1, 0.05, S.door); put(0, 1.0, 0.7, 0.05, 0.1, S.frame);
      gb.geo(G.plane, mat4(x + nx * 0.12, 2.42, z + nz * 0.12, 0, ry, 0, 0.6, 0.3, 1), S.exit);
      if (!this.brExits.some((e) => Math.hypot(e.x - (x + nx * 0.5), e.z - (z + nz * 0.5)) < 0.3)) this.brExits.push({ x: x + nx * 0.5, z: z + nz * 0.5, lx: x + nx * 0.9, lz: z + nz * 0.9 });
    };
  }

  // ---------------------------------------------------------------- 물건 모형
  function itemMesh(kind) {
    const grp = new THREE.Group();
    if (kind === 'water') {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0xf4ecd0, roughness: 0.15, transparent: true, opacity: 0.75 }));
      b.position.y = 0.11; grp.add(b);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), new THREE.MeshStandardMaterial({ color: 0x2a6ad8 })); cap.position.y = 0.235; grp.add(cap);
      const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.07, 10), new THREE.MeshStandardMaterial({ color: 0xc8a050 })); lab.position.y = 0.1; grp.add(lab);
    } else if (kind === 'ammo') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.13), new THREE.MeshStandardMaterial({ color: 0x4a5a32, roughness: 0.7 })); b.position.y = 0.045; grp.add(b);
    } else {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.4 })); b.rotation.z = Math.PI / 2; b.position.y = 0.03; grp.add(b);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.035, 8), new THREE.MeshStandardMaterial({ color: 0xd8a020, metalness: 0.4 })); t.rotation.z = Math.PI / 2; t.position.set(0.05, 0.03, 0); grp.add(t);
    }
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.24, 16), new THREE.MeshBasicMaterial({ color: kind === 'water' ? 0x9fd4ff : kind === 'ammo' ? 0xd8e0a0 : 0xffd060, transparent: true, opacity: 0.35, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.012; grp.add(halo);
    return grp;
  }

  // ---------------------------------------------------------------- 엔티티 모형
  function tube(grp, a, b, r, mat) {
    const d = new THREE.Vector3().subVectors(b, a), L2 = d.length();
    const m = new THREE.Mesh(G.cylC, mat);
    m.scale.set(r, L2, r);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    grp.add(m);
    return m;
  }
  // 꼬불꼬불한 철사 팔다리: 피벗에서 아래로
  function wireLimb(mat, len, segs, wob) {
    const piv = new THREE.Group();
    const V = THREE.Vector3;
    let a = new V(0, 0, 0);
    for (let s = 1; s <= segs; s++) {
      const b = new V((Math.random() - 0.5) * wob, -len * (s / segs), (Math.random() - 0.5) * wob);
      tube(piv, a, b, 0.022, mat);
      if (Math.random() < 0.6) { const k = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 5, 10), mat); k.position.copy(b); k.rotation.x = Math.PI / 2; piv.add(k); }
      a = b;
    }
    return piv;
  }
  function entWire() {
    const g = new THREE.Group(), V = THREE.Vector3;
    const mat = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.4, metalness: 0.35 });
    const body = new THREE.Group(); g.add(body);
    const hip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 5, 14), mat); hip.position.y = 1.15; hip.rotation.x = Math.PI / 2; hip.scale.set(1.3, 0.7, 1); body.add(hip);
    const sh = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 5, 14), mat); sh.position.y = 1.95; sh.rotation.x = Math.PI / 2; sh.scale.set(1.5, 0.6, 1); body.add(sh);
    let a = new V(0, 1.15, 0);
    for (let s = 1; s <= 5; s++) { const b = new V((s % 2 ? 0.07 : -0.07), 1.15 + s * 0.16, 0); tube(body, a, b, 0.02, mat); tube(body, a.clone().add(new V(0.03, 0, 0)), b.clone().add(new V(-0.04, 0, 0.02)), 0.015, mat); a = b; }
    tube(body, new V(0, 1.95, 0), new V(0.02, 2.12, 0), 0.025, mat);
    const head = new THREE.Group(); head.position.set(0, 2.2, -0.02); body.add(head);
    const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 1), new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.25, metalness: 0.4, flatShading: true }));
    blob.scale.set(1.15, 0.85, 1.0); blob.rotation.z = 0.3; head.add(blob);
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 5, 14), mat); brim.rotation.x = Math.PI / 2 - 0.2; brim.position.set(-0.05, -0.08, 0.04); head.add(brim);
    const armL = wireLimb(mat, 1.35, 4, 0.16); armL.position.set(-0.33, 1.95, 0); body.add(armL);
    const armR = wireLimb(mat, 1.25, 4, 0.16); armR.position.set(0.33, 1.95, 0); body.add(armR);
    const legL = wireLimb(mat, 1.15, 3, 0.12); legL.position.set(-0.17, 1.15, 0); body.add(legL);
    const legR = wireLimb(mat, 1.15, 3, 0.12); legR.position.set(0.17, 1.15, 0); body.add(legR);
    g.userData = { body, head, armL, armR, legL, legR, kind: 'wire' };
    return g;
  }
  function entCrawler() {
    const g = new THREE.Group();
    const skinTex = canvasTex(256, (x, Z) => {
      x.fillStyle = '#d6c4c0'; x.fillRect(0, 0, Z, Z);
      speckle(x, Z, 4000, ['#c0a8a4', '#e6d8d4', '#b09090'], 0.4);
      x.strokeStyle = 'rgba(120,90,100,0.25)'; x.lineWidth = 2;
      for (let i = 0; i < 30; i++) { x.beginPath(); const sx = Math.random() * Z, sy = Math.random() * Z; x.moveTo(sx, sy); x.quadraticCurveTo(sx + 20, sy + 10, sx + 40, sy - 5); x.stroke(); }
    });
    const skin = new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.75 });
    const faceTex = canvasTex(256, (x, Z) => {
      x.fillStyle = '#d8c8c4'; x.fillRect(0, 0, Z, Z);
      for (const s of [-1, 1]) { const gr = x.createRadialGradient(Z / 2 + s * 50, 110, 2, Z / 2 + s * 50, 110, 30); gr.addColorStop(0, '#200808'); gr.addColorStop(0.4, '#5a3030'); gr.addColorStop(1, 'rgba(120,80,80,0)'); x.fillStyle = gr; x.fillRect(0, 60, Z, 100); }
      x.fillStyle = '#7a2020'; x.beginPath(); x.ellipse(Z / 2, 190, 40, 16, 0, 0, 7); x.fill();
      x.fillStyle = '#e8e0d0'; for (let i = 0; i < 8; i++) x.fillRect(Z / 2 - 34 + i * 9, 178, 6, 9);
    });
    faceTex.wrapS = faceTex.wrapT = THREE.ClampToEdgeWrapping;
    const body = new THREE.Group(); g.add(body);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), skin); torso.scale.set(0.85, 0.7, 1.9); torso.position.set(0, 0.85, 0.05); body.add(torso);
    for (let i = 0; i < 5; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 5, 12, Math.PI), skin); rib.position.set(0, 0.88, -0.25 + i * 0.13); rib.rotation.y = Math.PI / 2; rib.rotation.z = Math.PI; body.add(rib); }
    const head = new THREE.Group(); head.position.set(0, 0.92, -0.72); body.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), skin); skull.scale.set(0.95, 1.1, 1.05); head.add(skull);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.8 })); face.position.set(0, -0.02, -0.165); face.rotation.y = Math.PI; head.add(face);
    const hairM = [new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.9, side: THREE.DoubleSide })];
    for (let i = 0; i < 14; i++) { const h = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.4 + Math.random() * 0.25), hairM[i % 3 === 0 ? 1 : 0]); const a = -1.4 + (i / 13) * 2.8; h.position.set(Math.sin(a) * 0.15, -0.12, Math.cos(a) * 0.12); h.rotation.y = a; head.add(h); }
    const limb = (x, z, len, fore) => {
      const piv = new THREE.Group(); piv.position.set(x, 0.92, z); body.add(piv);
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, len * 0.5, 8), skin); up.position.y = -len * 0.25; piv.add(up);
      const knee = new THREE.Group(); knee.position.y = -len * 0.5; piv.add(knee);
      const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, len * 0.5, 8), skin); lo.position.y = -len * 0.25; knee.add(lo);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, fore ? 0.18 : 0.2), skin); hand.position.set(0, -len * 0.5, -0.05); knee.add(hand);
      knee.rotation.x = fore ? 0.25 : -0.25;
      return piv;
    };
    const armL = limb(-0.2, -0.5, 1.05, true), armR = limb(0.2, -0.5, 1.05, true), legL = limb(-0.18, 0.55, 1.0, false), legR = limb(0.18, 0.55, 1.0, false);
    g.userData = { body, head, armL, armR, legL, legR, kind: 'crawler' };
    return g;
  }
  // 웃는 얼굴: 번진 흰 눈 두 개 + 들쭉날쭉한 이빨이 가득한 초승달 입 · 가장자리는 무지개빛 번짐
  function drawSmile(x, Z) {
    const k = Z / 512;
    x.clearRect(0, 0, Z, Z);
    x.save(); x.scale(k, k);
    const eye = (cx, cy) => {
      x.filter = 'blur(7px)';
      for (const [dx, dy, col, r] of [[-10, 2, 'rgba(255,60,20,0.95)', 46], [10, -2, 'rgba(40,110,255,0.95)', 46], [0, 0, 'rgba(255,255,255,1)', 36]]) {
        x.fillStyle = col; x.beginPath(); x.arc(cx + dx, cy + dy, r, 0, 7); x.fill();
      }
      x.filter = 'blur(3px)'; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 2, cy + 4, 22, 0, 7); x.fill();
    };
    eye(150, 175); eye(362, 170);
    // 입: 위 입술(U) · 아래 입술(Lo) — 양 끝이 위로 올라간 초승달
    const U = (t) => [52 + 410 * t, 228 + 118 * Math.sin(Math.PI * t) - 52 * t];
    const Lo = (t) => { const u = U(t); return [u[0], u[1] + 6 + 96 * Math.pow(Math.sin(Math.PI * t), 0.9)]; };
    const N = 22;
    // 이빨 (위에서 아래로 · 아래에서 위로 뾰족하게)
    x.filter = 'blur(1.6px)';
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N, tm = (t0 + t1) / 2;
      const a = U(t0), b = U(t1), m = U(tm), lo = Lo(tm), gap = lo[1] - m[1];
      const gr = x.createLinearGradient(0, m[1], 0, lo[1]);
      gr.addColorStop(0, '#fffef6'); gr.addColorStop(1, '#cfc8b8');
      x.fillStyle = gr;
      x.beginPath(); x.moveTo(a[0] + 1.5, a[1]); x.lineTo(b[0] - 1.5, b[1]); x.lineTo(m[0] + (i % 3 - 1) * 2, m[1] + gap * (0.5 + (i % 2) * 0.12)); x.closePath(); x.fill();
      const la = Lo(t0), lb = Lo(t1);
      x.fillStyle = '#e8e2d2';
      x.beginPath(); x.moveTo(la[0] + 2, la[1]); x.lineTo(lb[0] - 2, lb[1]); x.lineTo(lo[0], lo[1] - gap * (0.42 + ((i + 1) % 2) * 0.1)); x.closePath(); x.fill();
    }
    // 이빨 사이 검은 틈
    x.filter = 'none'; x.strokeStyle = 'rgba(0,0,0,0.85)'; x.lineWidth = 2;
    for (let i = 1; i < N; i++) { const t = i / N, a = U(t), b = Lo(t); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[0] + (b[0] - a[0]) * 0.5, a[1] + (b[1] - a[1]) * 0.5); x.stroke(); }
    // 무지개 번짐 테두리 (빨강 · 노랑 · 초록 · 파랑이 조금씩 어긋남)
    const edge = (f, dy, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 40; i++) { const p = f(i / 40); const j = (i % 2 ? 5 : -3); if (i) x.lineTo(p[0], p[1] + dy + j); else x.moveTo(p[0], p[1] + dy); } x.stroke(); };
    x.filter = 'blur(4px)';
    for (const [dy, col] of [[9, 'rgba(255,30,20,0.9)'], [4, 'rgba(255,210,30,0.7)'], [-2, 'rgba(40,255,120,0.6)'], [-8, 'rgba(40,90,255,0.9)']]) { edge(U, -dy, col, 7); edge(Lo, dy, col, 7); }
    // 아래로 흐르는 송곳니 자국
    x.filter = 'blur(2px)'; x.fillStyle = 'rgba(255,240,230,0.9)';
    for (const t of [0.42, 0.55, 0.63]) { const p = Lo(t); x.beginPath(); x.moveTo(p[0] - 5, p[1] - 6); x.lineTo(p[0] + 5, p[1] - 6); x.lineTo(p[0] + 1, p[1] + 26); x.closePath(); x.fill(); }
    x.restore(); x.filter = 'none';
  }
  let SMILE_CANVAS = null;
  function smileCanvas() {
    if (!SMILE_CANVAS) { SMILE_CANVAS = document.createElement('canvas'); SMILE_CANVAS.width = SMILE_CANVAS.height = 512; drawSmile(SMILE_CANVAS.getContext('2d'), 512); }
    return SMILE_CANVAS;
  }
  function entSmiler() {
    const g = new THREE.Group();
    const tex = new THREE.CanvasTexture(smileCanvas());
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    sp.scale.set(1.5, 1.5, 1); sp.position.y = 1.75; g.add(sp);
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.85, depthWrite: false }));
    shade.renderOrder = 1; sp.renderOrder = 2; // 얼굴이 검은 그림자 구 안에 가려지지 않게
    shade.position.y = 1.72; shade.scale.set(1, 1.1, 0.6); g.add(shade);
    g.userData = { sprite: sp, shade, kind: 'smiler' };
    return g;
  }
  function entLonglimb() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x5a4a44, roughness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a201c, roughness: 0.9, side: THREE.DoubleSide });
    const body = new THREE.Group(); body.position.y = 2.45; g.add(body);
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat); sack.scale.set(0.8, 1.3, 0.8); body.add(sack);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), mat); neck.position.y = -0.45; body.add(neck);
    const head = new THREE.Group(); head.position.y = -0.75; body.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat); skull.scale.set(0.9, 1.2, 0.95); head.add(skull);
    const hair = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 10, 1, true), dark); hair.position.y = -0.12; hair.rotation.x = Math.PI; head.add(hair);
    const legs = [];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2;
      const piv = new THREE.Group(); piv.rotation.y = a; body.add(piv);
      const up = new THREE.Group(); up.rotation.z = -1.2; piv.add(up);
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.9, 6), mat); s1.position.y = 0.45; up.add(s1);
      const kn = new THREE.Group(); kn.position.y = 0.9; up.add(kn);
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.012, 2.8, 6), mat); s2.position.y = -1.4; kn.add(s2);
      kn.rotation.z = 1.52;
      legs.push({ piv, up, kn, a });
    }
    g.userData = { body, head, legs, kind: 'longlimb' };
    return g;
  }
  const ENT = {
    wire: { make: entWire, wander: 1.6, chase: 7.0, see: 20, catchR: 1.0, sq: [1, 1.25, 1], tag: '철사 형체' },
    crawler: { make: entCrawler, wander: 1.8, chase: 7.8, see: 16, catchR: 1.1, sq: [1.1, 0.55, 1.4], tag: '창백한 것' },
    smiler: { make: entSmiler, wander: 1.0, chase: 6.6, see: 26, catchR: 0.95, sq: [0.9, 1, 0.9], tag: '웃는 얼굴' },
    longlimb: { make: entLonglimb, wander: 1.4, chase: 7.3, see: 22, catchR: 1.3, sq: [1, 1.3, 1], tag: '긴 팔다리' }
  };

  function animateEnt(e, dt, t) {
    const m = e.brMesh, u = m.userData, ph = e.brPhase, mv = Math.min(1, e.brSpd / 3);
    if (u.kind === 'wire') {
      const sw = Math.sin(ph) * 0.55 * mv;
      u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
      u.armL.rotation.x = -sw * 0.6 + Math.sin(t * 13) * 0.05; u.armR.rotation.x = sw * 0.6;
      u.armL.rotation.z = -0.12; u.armR.rotation.z = 0.15 + Math.sin(t * 7) * 0.05;
      u.body.rotation.z = Math.sin(ph * 0.5) * 0.06 + (Math.random() < 0.02 ? (Math.random() - 0.5) * 0.3 : 0);
      u.head.rotation.z = 0.35 + Math.sin(t * 2.3) * 0.15; u.head.rotation.x = e.brChase ? 0.3 : 0;
      u.body.position.y = Math.abs(Math.sin(ph)) * 0.05 * mv;
    } else if (u.kind === 'crawler') {
      const sw = Math.sin(ph) * 0.5 * mv;
      u.armL.rotation.x = sw; u.armR.rotation.x = -sw; u.legL.rotation.x = -sw; u.legR.rotation.x = sw;
      u.head.rotation.y = Math.sin(t * 1.7) * 0.4; u.head.rotation.z = Math.sin(t * 5) * 0.08;
      u.body.position.y = Math.abs(Math.sin(ph)) * 0.04;
    } else if (u.kind === 'smiler') {
      u.sprite.position.y = 1.75 + Math.sin(t * 1.3 + e.brSeedT) * 0.08;
      u.shade.position.y = u.sprite.position.y - 0.03;
      u.sprite.material.opacity = 0.85 + Math.sin(t * 23) * 0.08 + (Math.random() < 0.03 ? -0.4 : 0);
    } else if (u.kind === 'longlimb') {
      u.legs.forEach((L2, k) => { const s = Math.sin(ph + k * 1.6) * mv; L2.up.rotation.z = -1.2 + s * 0.2; L2.kn.rotation.z = 1.52 - s * 0.15; L2.piv.rotation.x = s * 0.15; });
      u.body.position.y = 2.45 + Math.sin(ph * 2) * 0.05 * mv;
      u.head.rotation.x = Math.sin(t * 1.1) * 0.25; u.head.rotation.z = Math.sin(t * 0.7) * 0.3;
    }
  }

  // =====================================================================
  // 모드 진행
  // =====================================================================
  class Backrooms {
    constructor(game) {
      this.game = game;
      this.active = false;
      this.steerer = { steer: (e, c, chosen, dist, sameLevel, dt) => this._steer(e, dt) };
      this._v1 = new THREE.Vector3();
      this._v2 = new THREE.Vector3();
      this.lights = [];
      this.ents = [];
      const css = document.createElement('style');
      css.textContent = `
#br-hud{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:30;color:#f3e7b0;font:600 14px/1.4 'Segoe UI',sans-serif;text-shadow:0 1px 3px #000;text-align:center;pointer-events:none}
#br-hud .lv{font-size:12px;letter-spacing:3px;opacity:.8}
#br-hud .bat{display:inline-block;width:70px;height:7px;border:1px solid #f3e7b0aa;margin-left:6px;vertical-align:middle}
#br-hud .bat i{display:block;height:100%;background:#f3e7b0}
#br-cam{position:fixed;inset:0;z-index:6;pointer-events:none;overflow:hidden}
#br-cam .scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.07) 0,rgba(0,0,0,.07) 1px,transparent 1px,transparent 3px);mix-blend-mode:multiply}
#br-cam canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;opacity:.05;mix-blend-mode:screen}
#br-cam .vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 60%,rgba(0,0,0,.4) 100%)}
#br-cam .mask{position:absolute;inset:-4%;border-radius:38%/46%;box-shadow:inset 0 0 60px 20px rgba(0,0,0,.3)}
#br-cam .rec{position:absolute;top:22px;left:28px;color:#f4f4f4;font:600 20px/1 'Courier New',monospace;text-shadow:0 0 4px #000}
#br-cam .rec b{color:#ff2a2a}
#br-cam .ts{position:absolute;bottom:26px;right:30px;color:#f4f4f4;font:600 18px/1.3 'Courier New',monospace;text-shadow:0 0 4px #000;text-align:right}
#br-cam .bat2{position:absolute;top:22px;right:30px;color:#f4f4f4;font:600 16px/1 'Courier New',monospace}
#br-cam.fear .vig{background:radial-gradient(ellipse at center,rgba(0,0,0,0) 28%,rgba(0,0,0,.9) 100%)}
#br-scare{position:fixed;inset:0;z-index:40;pointer-events:none;background:#000;opacity:0}
#br-scare canvas{position:absolute;inset:0;width:100%;height:100%}
#br-map{position:fixed;right:18px;top:60px;z-index:35;width:560px;height:560px;max-width:46vw;max-height:46vw;border:1px solid #5dff8a88;border-radius:8px;background:rgba(6,8,6,.82);pointer-events:none;display:none}
#hud[data-mode="backrooms"] .minimap-wrap,#hud[data-mode="backrooms"] #minimap{display:none!important}`;
      document.head.appendChild(css);
      this.hud = document.createElement('div'); this.hud.id = 'br-hud'; this.hud.style.display = 'none';
      this.cam = document.createElement('div'); this.cam.id = 'br-cam'; this.cam.style.display = 'none';
      this.cam.innerHTML = '<canvas width="160" height="90"></canvas><div class="scan"></div><div class="vig"></div><div class="mask"></div><div class="rec"><b>●</b> REC</div><div class="bat2">▮▮▮▯</div><div class="ts"></div>';
      this.scare = document.createElement('div'); this.scare.id = 'br-scare';
      this.mapCv = document.createElement('canvas'); this.mapCv.id = 'br-map'; this.mapCv.width = this.mapCv.height = 560;
      document.body.appendChild(this.cam); document.body.appendChild(this.hud); document.body.appendChild(this.scare); document.body.appendChild(this.mapCv);
      this.noise = this.cam.querySelector('canvas');
      this.ts = this.cam.querySelector('.ts');
      this.rec = this.cam.querySelector('.rec b');
    }
    neededMap() { return 'backrooms'; }

    start() {
      const g = this.game, map = g.map;
      this.stop();
      if (map.theme !== 'backrooms') return;
      this.active = true;
      this.S = loadState();
      this.time = 0;
      this.won = false;
      this.caught = null;
      this.fear = 0;
      this.shotHeard = null;
      this._clock0 = Date.now();
      const C = this.S.carry;
      const total = C ? C.ammo : 30;
      const w = g.weapons.getCurrentWeapon();
      if (w) { w.mag = Math.min(w.magSize || 15, total); w.reserve = 0; }
      g.bag.ammo['9mm'] = Math.max(0, total - (w ? w.mag : 0));
      g.bag.medkits = 0; g.fragCount = 0; g.smokeCount = 0;
      this.battery = C ? C.bat : 100;
      this.S.carry = null; saveState(this.S);
      if (g._updateWeaponUI) g._updateWeaponUI();
      // 손전등
      if (!this.flash) {
        this.flash = new THREE.SpotLight(0xfff1d6, 0, 40, 0.5, 0.7, 1.4);
        this.flash.position.set(0.12, -0.1, 0);
        this.flashT = new THREE.Object3D(); this.flashT.position.set(0.05, -0.12, -6);
        g.camera.add(this.flash); g.camera.add(this.flashT);
        this.flash.target = this.flashT;
      }
      this.flashOn = LEVEL >= 2; // 어두운 레벨은 켠 채로 시작
      // 가까운 조명 6개 (위치만 옮김) + 출구 초록빛
      if (!this.lights.length) for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffffff, 0, 9, 2); g.scene.add(l); this.lights.push(l); }
      for (const l of this.lights) { l.color.setHex(L.light); l.distance = L.lightD; }
      if (!this.exitLight) { this.exitLight = new THREE.PointLight(0x5dff8a, 0, 8, 2); g.scene.add(this.exitLight); }
      this.lightT = 0;
      this._suit(true);
      // 엔티티
      const em = g.enemyManager;
      em.zsurv = this.steerer;
      em.monsterSound = (e, d, ev) => this._sound(e, d, ev);
      this.nav = null; this.navT = 0;
      this._buildNav();
      this.ents = [];
      for (let k = 0; k < L.count; k++) this._spawnEnt();
      // 1단계: 평소엔 아무것도 없음 — 불이 꺼지면 웃는 얼굴이 나타남
      this.bo = L.blackout ? { phase: 'lit', t: 40 + R() * 35, lf: 1 } : null;
      if (this.bo) for (const e of this.ents) this._sleep(e);
      // 개발자 지도: 출구가 있는 청크 전부 (청크를 만들지 않아도 계산됨)
      this.exitList = [];
      for (let j = 0; j < NCH; j++) for (let i = 0; i < NCH; i++) if (map._brHasExit(i, j)) this.exitList.push({ i, j, x: -HALF + (i + 0.5) * CS, z: -HALF + (j + 0.5) * CS });
      this.mapMode = 0; this.mapCv.style.display = 'none';
      // 화면: 캠코더
      this.hud.style.display = ''; this.cam.style.display = '';
      g.renderer.domElement.style.filter = 'contrast(1.05) saturate(0.9)';
      if (g.postfx && g.postfx.available) { const u = g.postfx.grade.uniforms; u.uGrain.value = 0.045; g.postfx.baseAb = 0.0016; u.uVignette.value = 0.4; u.uSaturation.value = 0.88; }
      this._startHum();
      g._showBanner(LEVEL === 0 ? '…여긴 어디지? 끝없는 누런 방. 어딘가의 EXIT 문을 찾아야 한다 · [L] 손전등' : `LEVEL ${LEVEL} · ${L.name} — 계속 내려왔다. EXIT 문을 찾아라`, 5);
      this._hud(true);
      g.renderer.domElement.requestPointerLock();
    }

    stop() {
      const g = this.game;
      if (!this.active) return;
      this.active = false;
      if (g.enemyManager.zsurv === this.steerer) g.enemyManager.zsurv = null;
      g.enemyManager.monsterSound = null;
      for (const l of this.lights) l.intensity = 0;
      if (this.exitLight) this.exitLight.intensity = 0;
      if (this.flash) this.flash.intensity = 0;
      this.hud.style.display = 'none'; this.cam.style.display = 'none'; this.scare.style.opacity = 0; this.scare.innerHTML = '';
      this.mapCv.style.display = 'none'; this.mapMode = 0;
      if (this.caught && this.caught.video && !this.caught.video.ended) { const V = this.caught.video; if (V.lens) V.lens.remove(); if (V.im) g.scene.remove(V.im); if (V.pool) g.scene.remove(V.pool); }
      this.caught = null;
      g.renderer.domElement.style.transform = ''; g.weapons.weaponRoot.visible = true;
      if (this.bo) this._setLights(1);
      this.bo = null;
      g.renderer.domElement.style.filter = '';
      this._stopHum();
      this._suit(false);
    }

    // 노란 방호복: 내려다보면 보이는 몸 + 총을 쥔 검은 장갑 · 노란 소매
    _suit(on) {
      const g = this.game;
      if (this._hands) { if (this._hands.parent) this._hands.parent.remove(this._hands); this._hands = null; }
      if (!on) { if (g.selfBodyCls === 'hazmat') g._setSelfBody(null); return; }
      try {
        g._setSelfBody('rifle');
        g.selfBodyCls = 'hazmat';
        const suit = new THREE.MeshStandardMaterial({ color: 0xd8c43a, roughness: 0.55 });
        const blk = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 });
        if (g.selfBody) {
          g.selfBody.group.updateMatrixWorld(true);
          const wp = new THREE.Vector3();
          g.selfBody.group.traverse((o) => {
            if (!o.isMesh) return;
            o.getWorldPosition(wp);
            o.material = wp.y - g.selfBody.group.position.y < 0.22 ? blk : suit;
          });
        }
      } catch (e) { /* 몸 없이 진행 */ }
      const w = g.weapons.getCurrentWeapon();
      if (!w || !w.meshData) return;
      const grp = w.meshData.group;
      const root = g.weapons.weaponRoot;
      root.updateMatrixWorld(true);
      // 총 모양(보이는 부분만 · 총구 섬광 · 레이저 제외)의 크기를 총 기준 좌표로
      const bb = new THREE.Box3();
      const inv = new THREE.Matrix4().copy(grp.matrixWorld).invert();
      const skip = new Set();
      if (w.meshData.muzzleFlash) w.meshData.muzzleFlash.traverse((o) => skip.add(o));
      grp.traverseVisible((o) => {
        if (!o.isMesh || !o.geometry || skip.has(o) || o.material.transparent) return;
        o.geometry.computeBoundingBox();
        bb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
      });
      if (bb.isEmpty()) return;
      const ws = new THREE.Vector3(); grp.getWorldScale(ws);
      const rs = new THREE.Vector3(); root.getWorldScale(rs);
      const k = rs.x / (ws.x || 1); // 미터 → 총 좌표
      const H = new THREE.Group();
      const glove = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55 });
      const sleeve = new THREE.MeshStandardMaterial({ color: 0xd8c43a, roughness: 0.6 });
      const gx = (bb.min.x + bb.max.x) / 2, gz = bb.min.z + (bb.max.z - bb.min.z) * 0.8, gy = bb.min.y + (bb.max.y - bb.min.y) * 0.3;
      const hand = (x, y, z) => {
        const h = new THREE.Group(); h.position.set(x, y, z); h.scale.setScalar(k); H.add(h);
        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.07), glove); h.add(palm);
        // 팔은 아래 · 뒤로 비스듬히 (화면 아래 모서리로 빠지게)
        const fore = new THREE.Group(); fore.position.set(0, -0.02, 0.03); fore.rotation.x = 0.85; h.add(fore);
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.07, 10), glove); cuff.position.y = -0.05; fore.add(cuff);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.45, 10), sleeve); arm.position.y = -0.3; fore.add(arm);
        for (const yy of [-0.16, -0.36]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10), glove); band.position.y = yy; fore.add(band); }
        return h;
      };
      hand(gx, gy, gz);
      const l = hand(gx - 0.04 / k, gy - 0.025 / k, gz - 0.01 / k); l.rotation.z = -0.6; l.rotation.y = -0.2;
      grp.add(H);
      this._hands = H;
    }

    onKey(code, wasDown) {
      if (code === 'KeyL' && !wasDown) {
        if (this.battery <= 0) { this.game._showBanner('손전등 건전지가 없습니다', 1.5); return true; }
        this.flashOn = !this.flashOn;
        this._click();
        return true;
      }
      if (code === 'KeyM') { // 지도 없음 (개발자 모드만: 주변 → 전체 → 끔)
        if (!wasDown && U.dev) { this.mapMode = (this.mapMode + 1) % 3; this.mapCv.style.display = this.mapMode ? 'block' : 'none'; this._mapT = 0; }
        return true;
      }
      return false;
    }
    onShot() { this.shotHeard = { x: this.game.playerPos.x, z: this.game.playerPos.z, t: this.time }; }

    // ------------------------------------------------------------ 엔티티
    _spawnEnt() {
      const g = this.game, em = g.enemyManager, T = ENT[L.ent];
      if (!em._spawnRealZombie) return null;
      const p = this._spawnSpot(28, 45) || { x: g.playerPos.x + 30, z: g.playerPos.z + 30 };
      const e = em._spawnRealZombie(p.x, 0, p.z, 'walker');
      if (!e) return null;
      for (const c of e.group.children) c.visible = false;
      e.group.scale.set(T.sq[0], T.sq[1], T.sq[2]);
      const m = T.make();
      const holder = new THREE.Group(); holder.scale.set(1 / T.sq[0], 1 / T.sq[1], 1 / T.sq[2]); holder.add(m);
      e.group.add(holder);
      e.brMesh = m; e.brEnt = L.ent; e.brPhase = 0; e.brSpd = 0; e.brSeedT = R() * 6;
      e.faType = 'shade'; e.tag = T.tag; e.bloodColor = 0x0a0806;
      e.maxHp = 1e9; e.hp = 1e9;
      e.brZ = { state: 'wander', t: 99, tx: p.x, tz: p.z, lastSeen: -99, pt: R() * 0.3 };
      this.ents.push(e);
      return e;
    }
    // 플레이어에서 min~max m 떨어지고 · 안 보이고 · 길이 이어진 빈 자리
    _spawnSpot(min, max) {
      const g = this.game, map = g.map, pp = g.playerPos, N = this.nav;
      for (let k = 0; k < 80; k++) {
        const a = R() * Math.PI * 2, r = min + R() * (max - min);
        const x = pp.x + Math.cos(a) * r, z = pp.z + Math.sin(a) * r;
        if (Math.abs(x) > HALF - 3 || Math.abs(z) > HALF - 3) continue;
        if (N) { const i = Math.floor(x - N.ox), j = Math.floor(z - N.oz); if (i < 0 || j < 0 || i >= N.W || j >= N.W || N.dist[j * N.W + i] === 65535) continue; }
        if (!this._free(x, z)) continue;
        if (!map.isSegmentBlocked(this._v1.set(x, 1.6, z), this._v2.set(pp.x, pp.y, pp.z))) continue;
        return { x, z };
      }
      return null;
    }
    _free(x, z) {
      const band = this.game.map.colliderBands[0];
      if (!band) return true;
      const out = band.query(x - 0.5, x + 0.5, z - 0.5, z + 0.5, []);
      for (const c of out) if (x > c.minX - 0.45 && x < c.maxX + 0.45 && z > c.minZ - 0.45 && z < c.maxZ + 0.45 && c.minY < 1.5) return false;
      return true;
    }
    // 지역 길찾기: 플레이어 주변 72m × 72m (1m 칸) — 0.4초마다 다시 계산
    _buildNav() {
      const g = this.game, map = g.map, pp = g.playerPos, W = 72;
      const ox = Math.floor(pp.x) - W / 2, oz = Math.floor(pp.z) - W / 2;
      const blocked = (this._navB = this._navB || new Uint8Array(W * W)); blocked.fill(0);
      const dist = (this._navD = this._navD || new Uint16Array(W * W)); dist.fill(65535);
      const band = map.colliderBands[0];
      if (band) {
        const list = band.query(ox, ox + W, oz, oz + W, []);
        for (const c of list) {
          if (c.minY > 1.5 || c.maxY < 0.3) continue;
          const i0 = Math.max(0, Math.floor(c.minX - 0.3 - ox)), i1 = Math.min(W - 1, Math.floor(c.maxX + 0.3 - ox));
          const j0 = Math.max(0, Math.floor(c.minZ - 0.3 - oz)), j1 = Math.min(W - 1, Math.floor(c.maxZ + 0.3 - oz));
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blocked[j * W + i] = 1;
        }
      }
      const q = (this._navQ = this._navQ || new Int32Array(W * W));
      const si = Math.floor(pp.x - ox), sj = Math.floor(pp.z - oz);
      let h = 0, t = 0;
      const s = sj * W + si; dist[s] = 0; q[t++] = s; blocked[s] = 0;
      while (h < t) {
        const c = q[h++], i = c % W, j = (c / W) | 0, d = dist[c] + 1;
        if (i > 0 && !blocked[c - 1] && dist[c - 1] > d) { dist[c - 1] = d; q[t++] = c - 1; }
        if (i < W - 1 && !blocked[c + 1] && dist[c + 1] > d) { dist[c + 1] = d; q[t++] = c + 1; }
        if (j > 0 && !blocked[c - W] && dist[c - W] > d) { dist[c - W] = d; q[t++] = c - W; }
        if (j < W - 1 && !blocked[c + W] && dist[c + W] > d) { dist[c + W] = d; q[t++] = c + W; }
      }
      this.nav = { ox, oz, W, dist, blocked };
    }
    _navDir(x, z) {
      const N = this.nav; if (!N) return null;
      const i = Math.floor(x - N.ox), j = Math.floor(z - N.oz), W = N.W;
      if (i < 1 || j < 1 || i >= W - 1 || j >= W - 1) return null;
      let best = N.dist[j * W + i], bi = -1, bj = -1;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const k = (j + dj) * W + i + di;
        if (di && dj && (N.blocked[j * W + i + di] || N.blocked[(j + dj) * W + i])) continue;
        if (N.dist[k] < best) { best = N.dist[k]; bi = i + di; bj = j + dj; }
      }
      if (bi < 0 || best === 65535) return null;
      const tx = N.ox + bi + 0.5 - x, tz = N.oz + bj + 0.5 - z, l = Math.hypot(tx, tz) || 1;
      return { x: tx / l, z: tz / l, steps: best };
    }

    _steer(e, dt) {
      if (!this.active || !e.brEnt) return false;
      const g = this.game, map = g.map, pp = g.playerPos, pos = e.group.position, T = ENT[e.brEnt], Z = e.brZ;
      e.hp = e.maxHp; // 죽지 않음
      e.attackT = -1;
      if (e.brDormant) { e.group.visible = false; e.brChase = false; return true; }
      e.group.visible = true;
      if (this.caught) return true;
      const dx = pp.x - pos.x, dz = pp.z - pos.z, d = Math.hypot(dx, dz);
      Z.pt -= dt;
      if (Z.pt <= 0 && !g.playerDead) {
        Z.pt = 0.2;
        let range = T.see;
        if (this.flashOn) range += e.brEnt === 'smiler' ? 16 : 8;
        else if (e.brEnt === 'smiler') range *= 0.55; // 빛에 끌림
        if (g.isSprinting) range += 6;
        if (g.stance === 'crouch') range *= 0.6; else if (g.stance === 'prone') range *= 0.4;
        if (Z.state === 'chase') range *= 1.6;
        let seen = d < 2.2;
        if (!seen && d < range) {
          const ry = e.group.rotation.y, cos = (dx * -Math.sin(ry) + dz * -Math.cos(ry)) / (d || 1);
          if (cos > 0.2 || d < 6 || Z.state === 'chase') seen = !map.isSegmentBlocked(this._v1.set(pos.x, 1.7, pos.z), this._v2.set(pp.x, pp.y - 0.1, pp.z));
        }
        if (seen) { if (Z.state !== 'chase') this._sound(e, d, 'alert'); Z.state = 'chase'; Z.lastSeen = this.time; }
        else if (Z.state === 'chase' && this.time - Z.lastSeen > 6) { Z.state = 'search'; Z.t = 0; }
        const sh = this.shotHeard;
        if (sh && this.time - sh.t < 0.5 && Z.state !== 'chase' && Math.hypot(sh.x - pos.x, sh.z - pos.z) < 50) { Z.state = 'search'; Z.t = 0; }
      }
      e.brChase = Z.state === 'chase';
      const stunned = e.faStun > 0; // 총에 맞으면 잠깐 멈칫
      let mx = 0, mz = 0, sp = 0;
      if (!stunned) {
        if (Z.state === 'chase' || Z.state === 'search') {
          const f = this._navDir(pos.x, pos.z);
          if (f) { mx = f.x; mz = f.z; } else { mx = dx / (d || 1); mz = dz / (d || 1); }
          sp = Z.state === 'chase' ? T.chase : T.chase * 0.55;
          Z.t += dt;
          if (Z.state === 'search' && Z.t > 14) { Z.state = 'wander'; Z.t = 99; }
        } else {
          Z.t += dt;
          const tx = Z.tx - pos.x, tz = Z.tz - pos.z, td = Math.hypot(tx, tz);
          if (td < 0.8 || Z.t > 10) {
            Z.t = 0;
            for (let k = 0; k < 10; k++) { const a = R() * 6.283, r = 3 + R() * 10, nx = pos.x + Math.cos(a) * r, nz = pos.z + Math.sin(a) * r; if (this._free(nx, nz) && !map.isSegmentBlocked(this._v1.set(pos.x, 1, pos.z), this._v2.set(nx, 1, nz))) { Z.tx = nx; Z.tz = nz; break; } }
          } else { mx = tx / td; mz = tz / td; sp = T.wander; }
        }
      }
      const ox = pos.x, oz = pos.z;
      if (sp > 0) {
        pos.x += mx * sp * dt; pos.z += mz * sp * dt;
        map.resolveCircleCollision(pos, 0.32, 1.8, 0);
        const want = Math.atan2(-mx, -mz);
        let df = want - e.group.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df));
        e.group.rotation.y += df * Math.min(1, dt * 6);
      } else if (e.brChase) e.group.rotation.y = Math.atan2(-dx, -dz);
      pos.y = 0;
      const moved = Math.hypot(pos.x - ox, pos.z - oz);
      e.brSpd = moved / Math.max(1e-4, dt);
      e.brPhase += moved * (e.brEnt === 'longlimb' ? 1.6 : 3.2);
      animateEnt(e, dt, this.time);
      // 닿으면 즉사
      if (!stunned && d < T.catchR && !g.playerDead) this._catch(e);
      return true;
    }

    _catch(e) {
      const g = this.game;
      if (this.caught || g.playerDead) return;
      this.caught = { e, t: 0, pos: g.playerPos.clone() };
      this._scream();
      g.shake = 1.2;
    }

    // ------------------------------------------------------------ 매 프레임
    update(dt) {
      if (!this.active) return;
      const g = this.game, map = g.map, pp = g.playerPos;
      this.time += dt;
      map._brUpdate(pp.x, pp.z, false);
      this._camFx(dt);
      // 잡힘: 엔티티가 눈앞에 붙고 → 화면이 꺼지고 아무것도 못 함 → 찢기는 영상 → 게임 오버
      if (this.caught) {
        const C = this.caught; C.t += dt;
        if (!C.video) {
          pp.x = C.pos.x; pp.z = C.pos.z;
          const fw = new THREE.Vector3(0, 0, -1).applyQuaternion(g.camera.quaternion);
          const ep = C.e.group.position;
          const k = Math.min(1, C.t / 0.15);
          ep.x += (pp.x + fw.x * 0.75 - ep.x) * k; ep.z += (pp.z + fw.z * 0.75 - ep.z) * k;
          C.e.group.rotation.y = Math.atan2(pp.x - ep.x, pp.z - ep.z) + Math.PI;
          if (C.e.brEnt === 'longlimb') C.e.brMesh.userData.body.position.y = 1.9;
          this.scare.style.opacity = C.t > 0.55 ? Math.min(1, (C.t - 0.55) * 4) : (Math.random() < 0.3 ? 0.35 : 0);
          if (C.t > 0.85) this._startVideo(C);
        } else this._video(C, dt);
        return;
      }
      if (g.playerDead) { if (this.flash) this.flash.intensity = 0; return; }
      // 손전등 · 건전지
      if (this.flashOn) {
        this.battery = Math.max(0, this.battery - dt * 0.35);
        if (this.battery <= 0) { this.flashOn = false; g._showBanner('손전등이 꺼졌다 — 건전지를 찾아야 한다', 2); }
      }
      const low = this.battery < 12 ? (Math.sin(this.time * 31) > 0.6 ? 0.35 : 1) : 1;
      this.flash.intensity = this.flashOn ? 2.4 * low : 0;
      // 가까운 조명 (꺼지거나 깜빡이지 않음)
      this.lightT -= dt;
      if (this.lightT <= 0) {
        this.lightT = 0.25;
        const near = [];
        const ci = Math.floor((pp.x + HALF) / CS), cj = Math.floor((pp.z + HALF) / CS);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const c = map.brChunks.get(ci + di + ',' + (cj + dj));
          if (!c || !c.lights) continue;
          for (const l of c.lights) { const dd = (l[0] - pp.x) ** 2 + (l[1] - pp.z) ** 2; if (dd < 500) near.push([dd, l]); }
        }
        near.sort((a, b) => a[0] - b[0]);
        this.lights.forEach((l, i) => { const o = near[i]; if (o) l.position.set(o[1][0], L.ceil - 0.3, o[1][1]); l.userData.on = !!o; });
        let bx = null, bd = 40 * 40;
        for (const X of map.brExits) { const dd = (X.lx - pp.x) ** 2 + (X.lz - pp.z) ** 2; if (dd < bd) { bd = dd; bx = X; } }
        this.nearExit = bx;
        if (bx) this.exitLight.position.set(bx.lx, 2.3, bx.lz);
        this.exitLight.intensity = bx ? 1.4 : 0;
      }
      if (this.bo) this._blackout(dt);
      const lf = this.bo ? this.bo.lf : 1;
      for (const l of this.lights) l.intensity = l.userData.on ? L.lightI * lf : 0;
      // 지역 길찾기
      this.navT -= dt;
      if (this.navT <= 0) { this.navT = 0.4; this._buildNav(); }
      // 멀어진 엔티티는 근처(안 보이는 곳)로 다시 나타남
      this._relocT = (this._relocT || 0) - dt;
      if (this._relocT <= 0) {
        this._relocT = 3;
        for (const e of this.ents) {
          if (!e.alive || e.brDormant) continue;
          const d = Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z);
          if (d > 90 && R() < 0.35) { const s = this._spawnSpot(40, 60); if (s) { e.group.position.set(s.x, 0, s.z); e.brZ.state = 'wander'; e.brZ.t = 99; } }
        }
      }
      // 물건 줍기
      for (let i = map.brItems.length - 1; i >= 0; i--) {
        const it = map.brItems[i], p = it.mesh.position;
        it.mesh.rotation.y += dt * 0.8;
        if (Math.hypot(p.x - pp.x, p.z - pp.z) > 1.1) continue;
        if (it.kind === 'water') { g.stamina = g.staminaMax || 100; g.exhausted = false; g.adrenalineTimer = Math.max(g.adrenalineTimer || 0, 20); g._showBanner('아몬드 워터 — 20초 동안 지치지 않고 달릴 수 있다', 2); }
        else if (it.kind === 'ammo') { g.bag.ammo['9mm'] = (g.bag.ammo['9mm'] || 0) + 10; g._showBanner('9mm 탄약 +10 (엔티티는 잠깐 멈칫할 뿐이다)', 1.8); if (g._updateWeaponUI) g._updateWeaponUI(); }
        else { this.battery = Math.min(100, this.battery + 50); g._showBanner('건전지 — 손전등 +50%', 1.4); }
        if (g.audio.playPickup) g.audio.playPickup(); else this._click();
        map.brPicked.add(it.key);
        g.scene.remove(it.mesh);
        map.brItems.splice(i, 1);
      }
      // 출구
      if (!this.won) for (const X of map.brExits) if (Math.hypot(X.x - pp.x, X.z - pp.z) < 1.3) { this._escape(); break; }
      // 공포 (쫓기는 중이면 화면 가장자리가 어두워짐) · 심장 소리
      let fear = 0;
      for (const e of this.ents) if (e.alive && !e.brDormant && e.brChase) fear = Math.max(fear, 1 - Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) / 25);
      this.fear += (Math.max(0, fear) - this.fear) * Math.min(1, dt * 3);
      this.cam.classList.toggle('fear', this.fear > 0.3);
      this._beatT = (this._beatT || 0) - dt;
      if (this.fear > 0.15 && this._beatT <= 0) { this._beatT = 1.0 - this.fear * 0.55; this._tone(55, 40, 0.12, 0.25 * this.fear); this._tone(50, 38, 0.1, 0.2 * this.fear, 'sine', 0.16); }
      // 방독면 숨소리
      this._breathT = (this._breathT === undefined ? 3 : this._breathT) - dt;
      if (this._breathT <= 0) { this._breathT = (g.isSprinting ? 1.6 : 3.6) + R(); this._noise(0.9, 700, 0.8, g.isSprinting ? 0.07 : 0.035, 'bandpass'); this._noise(0.7, 400, 0.7, 0.03, 'bandpass', 1.0); }
      this._hud();
      if (this.mapMode) { this._mapT = (this._mapT || 0) - dt; if (this._mapT <= 0) { this._mapT = 0.15; this._drawMap(); } }
    }

    _camFx(dt) {
      this._nT = (this._nT || 0) - dt;
      if (this._nT > 0) return;
      this._nT = 0.06;
      const x = this.noise.getContext('2d'), id = x.createImageData(160, 90), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const v = (Math.random() * 255) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      x.putImageData(id, 0, 0);
      const t = new Date(this._clock0 + this.time * 1000);
      const p2 = (n) => String(n).padStart(2, '0');
      this.ts.innerHTML = `LEVEL ${LEVEL}<br>${t.getFullYear()}.${p2(t.getMonth() + 1)}.${p2(t.getDate())}  ${p2(t.getHours())}:${p2(t.getMinutes())}:${p2(t.getSeconds())}`;
      this.rec.style.visibility = Math.floor(this.time * 1.2) % 2 ? 'hidden' : 'visible';
    }

    _escape() {
      const g = this.game;
      this.won = true;
      this._click(); this._tone(220, 440, 0.6, 0.15, 'triangle');
      if (LEVEL >= 4) {
        this.S.level = 0; this.S.carry = null; this.S.cleared = (this.S.cleared || 0) + 1; this.S.best = 5;
        saveState(this.S);
        g.score += 10000;
        g._showBanner('🚪 마지막 문 너머 — 햇빛이 보인다. 백룸에서 탈출했다!', 4);
        setTimeout(() => { if (g.triggerGameOver) g.triggerGameOver(true); }, 2500);
        return;
      }
      this.S.level = LEVEL + 1;
      this.S.best = Math.max(this.S.best || 0, this.S.level);
      let ammo = g.bag.ammo['9mm'] || 0;
      for (const w of g.weapons.weapons) if (w && w.ammoType === '9mm') ammo += (w.mag || 0) + (w.reserve || 0);
      this.S.carry = { ammo, bat: this.battery };
      saveState(this.S);
      g.score += 1000 * (LEVEL + 1);
      g._showBanner(`🚪 LEVEL ${LEVEL} 탈출 → LEVEL ${LEVEL + 1} · ${LDEF[LEVEL + 1].name}`, 3);
      try { localStorage.setItem('urbanops-autostart', 'backrooms'); } catch (e) { /* 무시 */ }
      setTimeout(() => location.reload(), 2200);
    }
    // ------------------------------------------------------------ 1단계 정전
    _sleep(e) { e.brDormant = true; e.group.visible = false; e.brChase = false; e.brZ.state = 'wander'; const pp = this.game.playerPos; e.group.position.set(pp.x > 0 ? -HALF + 4 : HALF - 4, 0, pp.z > 0 ? -HALF + 4 : HALF - 4); } // 맵 반대편 구석에 숨김
    _wake(e) {
      const g = this.game, pp = g.playerPos;
      const s = this._spawnSpot(14, 24) || this._spawnSpot(8, 30) || { x: pp.x + 18, z: pp.z };
      e.brDormant = false; e.group.position.set(s.x, 0, s.z); e.group.visible = true;
      e.brZ.state = 'search'; e.brZ.t = 0; e.brZ.lastSeen = -99;
    }
    _setLights(lf) {
      const g = this.game, S = g.map.brM;
      if (S && S.tube) S.tube.color.setHex(lf > 0.5 ? 0xf4f8ff : 0x0b0b0c);
      if (g.map.hemiLight && !g.map.isThermal) g.map.hemiLight.intensity = P0.hemi * (0.06 + 0.94 * lf);
    }
    _blackout(dt) {
      const B = this.bo, g = this.game;
      B.t -= dt;
      if (B.phase === 'lit') {
        if (B.t <= 0) { B.phase = 'flicker'; B.t = 1.8; this._tone(120, 60, 1.6, 0.06, 'sawtooth'); }
      } else if (B.phase === 'flicker' || B.phase === 'back') {
        const on = Math.random() < (B.phase === 'flicker' ? 0.35 + B.t * 0.2 : 0.6);
        B.lf = on ? 1 : 0.05;
        if (Math.random() < 0.15) this._noise(0.05, 3000, 4, 0.05, 'bandpass');
        if (B.t <= 0) {
          if (B.phase === 'flicker') {
            B.phase = 'dark'; B.t = 14 + R() * 8; B.lf = 0;
            this._noise(0.25, 90, 1, 0.5, 'lowpass'); // 차단기 내려가는 소리
            if (this.humGain) this.humGain.gain.value = 0;
            for (const e of this.ents) if (e.brDormant) this._wake(e);
            g._showBanner('…불이 나갔다', 2);
          } else {
            B.phase = 'lit'; B.t = 50 + R() * 50; B.lf = 1;
            if (this.humGain) this.humGain.gain.value = 0.025;
            if (!this.caught) for (const e of this.ents) this._sleep(e);
          }
        }
      } else if (B.phase === 'dark') {
        B.lf = 0;
        if (B.t <= 0) { B.phase = 'back'; B.t = 1.0; }
      }
      this._setLights(B.lf);
    }

    // ------------------------------------------------------------ 개발자 지도 (출구 표시)
    _drawMap() {
      const g = this.game, map = g.map, pp = g.playerPos, cv = this.mapCv, x = cv.getContext('2d'), W = cv.width;
      const wide = this.mapMode === 2, sc = wide ? W / (HALF * 2) : W / 240;
      const ox = wide ? 0 : pp.x, oz = wide ? 0 : pp.z;
      const X = (wx) => W / 2 + (wx - ox) * sc, Z = (wz) => W / 2 + (wz - oz) * sc;
      x.clearRect(0, 0, W, W);
      x.fillStyle = 'rgba(6,8,6,0.9)'; x.fillRect(0, 0, W, W);
      // 벽 (만들어진 청크만)
      if (!wide) {
        x.fillStyle = '#c8b860';
        const ci = Math.floor((pp.x + HALF) / CS), cj = Math.floor((pp.z + HALF) / CS);
        for (const c of map.brChunks.values()) {
          if (!c.walls || Math.abs(c.i - ci) > 4 || Math.abs(c.j - cj) > 4) continue;
          for (const w of c.walls) x.fillRect(X(w[0]), Z(w[2]), Math.max(1, (w[1] - w[0]) * sc), Math.max(1, (w[3] - w[2]) * sc));
        }
      } else {
        x.strokeStyle = 'rgba(200,184,96,0.5)'; x.strokeRect(X(-HALF), Z(-HALF), HALF * 2 * sc, HALF * 2 * sc);
      }
      // 출구: 정확한 위치(만들어진 곳) · 예측 위치(아직 안 만든 청크)
      let best = null, bd = 1e12;
      for (const E of this.exitList) {
        const ex = map.brExits.find((q) => Math.floor((q.x + HALF) / CS) === E.i && Math.floor((q.z + HALF) / CS) === E.j);
        const px = ex ? ex.x : E.x, pz = ex ? ex.z : E.z;
        const d = (px - pp.x) ** 2 + (pz - pp.z) ** 2;
        if (d < bd) { bd = d; best = { x: px, z: pz, exact: !!ex }; }
        const sx = X(px), sz = Z(pz);
        if (sx < -10 || sz < -10 || sx > W + 10 || sz > W + 10) continue;
        x.fillStyle = ex ? '#5dff8a' : 'rgba(93,255,138,0.45)';
        x.beginPath(); x.arc(sx, sz, wide ? 3 : 6, 0, 7); x.fill();
        if (!wide) { x.fillStyle = '#062'; x.font = 'bold 9px sans-serif'; x.textAlign = 'center'; x.fillText('EXIT', sx, sz + 3); }
      }
      // 엔티티
      for (const e of this.ents) {
        if (!e.alive || e.brDormant) continue;
        x.fillStyle = '#ff3a3a'; x.beginPath(); x.arc(X(e.group.position.x), Z(e.group.position.z), wide ? 3 : 5, 0, 7); x.fill();
      }
      // 가장 가까운 출구로 선
      const px0 = X(pp.x), pz0 = Z(pp.z);
      if (best) {
        x.strokeStyle = 'rgba(93,255,138,0.8)'; x.setLineDash([6, 5]); x.lineWidth = 1.5;
        x.beginPath(); x.moveTo(px0, pz0); x.lineTo(X(best.x), Z(best.z)); x.stroke(); x.setLineDash([]);
      }
      // 플레이어 (바라보는 방향)
      const yaw = g.yaw || 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      x.fillStyle = '#fff';
      x.beginPath(); x.moveTo(px0 + fx * 10, pz0 + fz * 10); x.lineTo(px0 - fx * 6 + fz * 6, pz0 - fz * 6 - fx * 6); x.lineTo(px0 - fx * 6 - fz * 6, pz0 - fz * 6 + fx * 6); x.closePath(); x.fill();
      x.fillStyle = '#5dff8a'; x.font = 'bold 13px sans-serif'; x.textAlign = 'left';
      x.fillText(`🛠 개발자 지도 · ${wide ? '전체 2.2km' : '주변 240m'} · [M] 전환`, 10, 20);
      if (best) x.fillText(`가장 가까운 EXIT: ${Math.sqrt(bd).toFixed(0)}m${best.exact ? '' : ' (청크 위치)'} · 출구 ${this.exitList.length}개`, 10, W - 12);
    }

    // ------------------------------------------------------------ 잡힘 영상
    _startVideo(C) {
      const g = this.game, e = C.e;
      // 바닥에 쓰러진 플레이어 시점 (실제 게임 화면으로 연출)
      const fw = new THREE.Vector3(0, 0, -1).applyQuaternion(g.camera.quaternion); fw.y = 0;
      if (fw.lengthSq() < 1e-4) fw.set(0, 0, -1);
      fw.normalize();
      const V = C.video = { t: 0, dir: fw, P: new THREE.Vector3(C.pos.x, 0, C.pos.z), drag: 0, hitT: 9, next: 0.75, hits: 0, jolt: new THREE.Vector3(), splats: [], parts: [], ended: false, side: R() < 0.5 ? -1 : 1 };
      g.armor = 0; g.hp = 0;
      if (g._beginDeath) { g._beginDeath(e.group.position); if (g.deathCam) g.deathCam.dur = 1e9; } // 조작 불가 (영상이 끝나면 게임 오버)
      if (g.dom.hud) g.dom.hud.classList.add('hidden');
      this.hud.style.display = 'none'; this.mapCv.style.display = 'none';
      this._suit(false);
      g.weapons.weaponRoot.visible = false;
      this.scare.style.opacity = 1; this.scare.innerHTML = '';
      if (this.humGain) this.humGain.gain.value = 0;
      // 렌즈에 묻는 피
      const lens = document.createElement('canvas'); lens.width = 960; lens.height = 540;
      lens.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:39;pointer-events:none';
      document.body.appendChild(lens); V.lens = lens;
      // 튀는 핏방울 (바닥에 떨어지면 납작하게 남음)
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0x5a0303, roughness: 0.25, metalness: 0.1 }), 220);
      im.count = 0; im.frustumCulled = false; g.scene.add(im); V.im = im;
      // 몸 아래로 번지는 피 웅덩이
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ color: 0x3a0202, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(V.P.x, 0.004, V.P.z); pool.scale.setScalar(0.05); g.scene.add(pool); V.pool = pool;
      e.group.rotation.order = 'YXZ';
      this._sfxThud();
    }
    _sfxThud() { this._noise(0.3, 120, 0.9, 0.9, 'lowpass'); this._tone(70, 35, 0.35, 0.5, 'sine'); }
    _tear() {
      this._noise(0.36, 650 + R() * 500, 0.8, 0.95, 'bandpass');
      this._noise(0.25, 140, 1, 0.85, 'lowpass', 0.02);
      for (let i = 0; i < 6; i++) this._noise(0.022, 2400 + R() * 2600, 3, 0.4, 'bandpass', 0.03 + i * 0.035); // 뼈 부러지는 딱딱 소리
      this._noise(0.5, 380, 1.5, 0.35, 'bandpass', 0.12); // 젖은 소리
    }
    _video(C, dt) {
      const V = C.video, g = this.game, cam = g.camera, e = C.e, t = (V.t += dt);
      const kind = e.brEnt, P = V.P, dir = V.dir;
      if (t > 0.12 && this.scare.style.opacity !== '0' && t < 5.2) this.scare.style.opacity = 0;
      // 공격
      if (t >= V.next && t < 4.1) {
        V.next = t + 0.42 + R() * 0.32; V.hitT = 0; V.hits++;
        V.drag += 0.1 + R() * 0.08; // 조금씩 끌려감
        V.jolt.set((R() - 0.5) * 0.5, (R() - 0.5) * 0.5, (R() - 0.5) * 0.6);
        this._tear();
        if (V.hits === 1 || R() < 0.3) this._tone(800 + R() * 400, 260, 0.55, 0.16, 'sawtooth');
        // 핏방울: 카메라 앞에서 사방으로
        const fwd = this._v2.set(0, 0, -1).applyQuaternion(cam.quaternion);
        const o = this._v1.copy(cam.position).addScaledVector(fwd, 0.7);
        for (let k = 0; k < 26 && V.parts.length < 220; k++) V.parts.push({ p: o.clone(), v: new THREE.Vector3((R() - 0.5) * 3, 0.6 + R() * 2.4, (R() - 0.5) * 3).addScaledVector(fwd, 0.8), r: 0.006 + R() * 0.016, land: false });
        // 렌즈에 튄 피
        if (V.splats.length < 9) V.splats.push(this._mkSplat(V.splats.length));
      }
      if (t > 0.05 && !V.scr) { V.scr = true; this._scream(); }
      V.hitT += dt;
      const ht = V.hitT, lunge = ht < 0.07 ? ht / 0.07 : Math.max(0, 1 - (ht - 0.07) / 0.32);
      // 카메라: 바닥으로 넘어짐 → 공격마다 휘청 → 끌려감
      const fall = Math.min(1, t / 0.45), fe = 1 - Math.pow(1 - fall, 3);
      V.jolt.multiplyScalar(Math.pow(0.004, dt));
      const camPos = this._v1.set(P.x + dir.x * V.drag, 1.6 + (0.26 - 1.6) * fe + (t < 0.6 ? Math.abs(Math.sin(t * 18)) * 0.08 * (1 - fall) : 0), P.z + dir.z * V.drag);
      if (t < 4.8) {
        // 엔티티: 몸 위로 덮쳐 숙였다 들었다
        const head = kind === 'crawler' ? 0.55 : kind === 'longlimb' ? 1.4 : kind === 'smiler' ? 1.7 : 1.75;
        const dist = (kind === 'crawler' ? 0.55 : 0.8) - lunge * 0.35;
        const ep = e.group.position;
        ep.set(camPos.x + dir.x * dist, 0, camPos.z + dir.z * dist);
        e.group.rotation.y = Math.atan2(-dir.x, -dir.z) + Math.PI;
        e.group.rotation.x = lunge * 0.45 + Math.sin(t * 2) * 0.05;
        e.brSpd = 1.5 + lunge * 3; e.brPhase += dt * (6 + lunge * 20); e.brChase = true;
        animateEnt(e, dt, this.time + t);
        if (kind === 'smiler') { const u = e.brMesh.userData; u.sprite.material.opacity = 1; u.sprite.scale.setScalar(1.6 + lunge * 0.6); u.shade.visible = false; }
        cam.position.copy(camPos);
        const look = this._v2.set(ep.x - dir.x * 0.1, head * (1 - lunge * 0.35) * 0.92, ep.z - dir.z * 0.1);
        cam.up.set(0, 1, 0); cam.lookAt(look);
        cam.rotateZ(V.side * (0.5 - fe * 0.15) + V.jolt.z + Math.sin(t * 7) * 0.02);
        cam.rotateX(V.jolt.x * 0.6); cam.rotateY(V.jolt.y * 0.6);
        // 손전등이 엔티티를 비춤 (어두운 레벨에서도 보이게)
        if (this.flash) { this.flash.intensity = (kind === 'smiler' ? 0.12 : LEVEL === 0 ? 1.2 : 2.2) * (Math.random() < 0.06 ? 0.2 : 1); this.flash.angle = 0.7; } // 웃는 얼굴은 어둠 속에서 얼굴만 빛남
        if (this.bo) this._setLights(this.bo.lf);
      }
      // 핏방울 · 웅덩이
      const im = V.im, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
      V.parts.forEach((q, i) => {
        if (!q.land) {
          q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt);
          if (q.p.y <= 0.006) { q.p.y = 0.006; q.land = true; }
        }
        const near = q.p.distanceTo(cam.position) < 0.35 ? 0 : 1; // 렌즈에 닿을 만큼 가까운 방울은 숨김 (렌즈 핏자국이 대신)
        S.set((q.land ? q.r * 2.2 : q.r) * near, (q.land ? q.r * 0.15 : q.r) * near, (q.land ? q.r * 2.2 : q.r) * near);
        M.compose(q.p, Q, S); im.setMatrixAt(i, M);
      });
      im.count = V.parts.length; im.instanceMatrix.needsUpdate = true;
      V.pool.scale.setScalar(Math.min(1.25, 0.05 + t * 0.32));
      V.pool.position.set(camPos.x, 0.004, camPos.z);
      // 렌즈의 피 · 붉은 번쩍임 · 시야 흐려짐
      this._drawLens(V, lunge, t);
      const k = Math.min(1, Math.max(0, (t - 3.6) / 1.2));
      g.renderer.domElement.style.filter = `contrast(1.05) saturate(${(0.9 - k * 0.8).toFixed(2)}) brightness(${(1 - k * 0.75).toFixed(2)}) blur(${(k * 5).toFixed(1)}px)`;
      g.renderer.domElement.style.transform = t > 3.9 && t < 4.9 && Math.random() < 0.35 ? `translateX(${((R() - 0.5) * 40).toFixed(0)}px)` : '';
      // 심장 소리가 느려지다 멈춤
      V.beat = (V.beat === undefined ? 0.2 : V.beat) - dt;
      if (V.beat <= 0 && t < 4.3) { V.beat = 0.45 + t * 0.12; this._tone(55, 38, 0.13, 0.35, 'sine'); this._tone(48, 36, 0.11, 0.28, 'sine', 0.15); }
      if (t > 4.4 && !V.flat) { V.flat = true; this._tone(1000, 1000, 1.3, 0.06, 'sine'); }
      // 끝: 신호 없음
      if (t >= 4.9) {
        if (!V.noSig) {
          V.noSig = document.createElement('canvas'); V.noSig.width = 320; V.noSig.height = 180;
          this.scare.innerHTML = ''; this.scare.appendChild(V.noSig); this.scare.style.opacity = 1;
          this._noise(1.2, 3000, 0.3, 0.22, 'highpass');
        }
        const x = V.noSig.getContext('2d'), id = x.createImageData(320, 180), d = id.data;
        const a = t > 5.8 ? Math.max(0, 1 - (t - 5.8) / 0.4) : 1;
        for (let i = 0; i < d.length; i += 4) { const v = (Math.random() * 190 * a) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
        x.putImageData(id, 0, 0);
        x.fillStyle = `rgba(255,255,255,${a})`; x.font = 'bold 18px Courier New, monospace'; x.textAlign = 'center'; x.fillText('NO SIGNAL', 160, 96);
      }
      if (t > 6.2 && !V.ended) this._endVideo(C);
    }
    _endVideo(C) {
      const V = C.video, g = this.game;
      V.ended = true;
      if (V.lens) V.lens.remove();
      if (V.im) { g.scene.remove(V.im); V.im.geometry.dispose(); }
      if (V.pool) { g.scene.remove(V.pool); V.pool.geometry.dispose(); }
      C.e.group.rotation.x = 0;
      g.renderer.domElement.style.transform = '';
      g.weapons.weaponRoot.visible = true;
      this.cam.style.display = 'none';
      this.scare.style.opacity = 0; this.scare.innerHTML = '';
      if (this.flash) this.flash.intensity = 0;
      this.caught = null;
      if (g.triggerGameOver) g.triggerGameOver(false);
    }
    // 렌즈에 튄 핏자국 하나 (모양은 처음에 정해 두고, 흘러내림만 자람)
    _mkSplat(i) {
      const cx = 960 * (0.15 + R() * 0.7), cy = 540 * (0.1 + R() * 0.6), r = 30 + R() * (i < 2 ? 90 : 55);
      const pts = [];
      for (let k = 0; k < 22; k++) pts.push(r * (0.78 + R() * 0.3));
      const drops = [];
      for (let k = 0; k < 10; k++) { const a = R() * 6.283, d = r * (1.1 + R() * 1.6); drops.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + R() * r * 0.12]); }
      const drips = [];
      for (let k = 0; k < 1 + ((R() * 3) | 0); k++) drips.push({ x: cx + (R() - 0.5) * r * 1.1, w: 3 + R() * 6, sp: 25 + R() * 60, len: 0 });
      return { cx, cy, r, pts, drops, drips, t: 0 };
    }
    _drawLens(V, lunge, t) {
      const cv = V.lens, x = cv.getContext('2d'), W = cv.width, H = cv.height;
      x.clearRect(0, 0, W, H);
      for (const s of V.splats) {
        s.t += 1 / 60;
        const sc = Math.min(1, s.t / 0.06);
        // 흘러내림
        for (const d of s.drips) {
          d.len = Math.min(H, d.len + d.sp / 60);
          const gr = x.createLinearGradient(0, s.cy, 0, s.cy + s.r * 0.5 + d.len);
          gr.addColorStop(0, 'rgba(95,0,0,0.9)'); gr.addColorStop(1, 'rgba(70,0,0,0.85)');
          x.fillStyle = gr; x.beginPath(); x.roundRect ? x.roundRect(d.x - d.w / 2, s.cy, d.w, s.r * 0.5 + d.len, d.w / 2) : x.rect(d.x - d.w / 2, s.cy, d.w, s.r * 0.5 + d.len); x.fill();
          x.beginPath(); x.arc(d.x, s.cy + s.r * 0.5 + d.len, d.w * 0.75, 0, 7); x.fill();
        }
        // 본 자국 (불규칙한 테두리 · 가운데가 진함)
        const gr = x.createRadialGradient(s.cx - s.r * 0.2, s.cy - s.r * 0.2, s.r * 0.1, s.cx, s.cy, s.r * 1.15);
        gr.addColorStop(0, 'rgba(120,4,4,0.95)'); gr.addColorStop(0.7, 'rgba(85,0,0,0.9)'); gr.addColorStop(1, 'rgba(50,0,0,0.75)');
        x.fillStyle = gr; x.beginPath();
        const n = s.pts.length, pt = (k) => { const a = ((k % n) / n) * 6.283, rr = s.pts[k % n] * sc; return [s.cx + Math.cos(a) * rr, s.cy + Math.sin(a) * rr]; };
        for (let k = 0; k <= n; k++) { const p0 = pt(k), p1 = pt(k + 1), mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2; if (!k) x.moveTo(mx, my); else x.quadraticCurveTo(p0[0], p0[1], mx, my); }
        x.closePath();
        x.shadowColor = 'rgba(40,0,0,0.7)'; x.shadowBlur = 8; x.fill(); x.shadowBlur = 0;
        for (const d of s.drops) { x.fillStyle = 'rgba(90,0,0,0.88)'; x.beginPath(); x.arc(s.cx + (d[0] - s.cx) * sc, s.cy + (d[1] - s.cy) * sc, d[2], 0, 7); x.fill(); }
        // 젖은 반사광
        x.strokeStyle = 'rgba(255,190,180,0.22)'; x.lineWidth = 3; x.beginPath(); x.arc(s.cx - s.r * 0.15, s.cy - s.r * 0.2, s.r * 0.45, 3.6, 4.6); x.stroke();
      }
      // 맞을 때 붉게 번쩍 · 가장자리부터 어두워짐
      if (lunge > 0.6) { x.fillStyle = `rgba(150,0,0,${((lunge - 0.6) * 0.6).toFixed(2)})`; x.fillRect(0, 0, W, H); }
      const vg = Math.min(1, t / 4);
      const rg = x.createRadialGradient(W / 2, H / 2, H * (0.7 - vg * 0.45), W / 2, H / 2, H * 1.0);
      rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(25,0,0,${(0.35 + vg * 0.6).toFixed(2)})`);
      x.fillStyle = rg; x.fillRect(0, 0, W, H);
    }
    // 죽으면 레벨 0부터 (다른 레벨 맵이면 다시 시작할 때 새로 불러옴)
    onDeath() {
      this.S = loadState();
      this.S.best = Math.max(this.S.best || 0, LEVEL);
      this.S.level = 0; this.S.carry = null;
      saveState(this.S);
    }
    needsReload() { return LEVEL !== (loadState().level | 0); }
    resetSave() { saveState({ level: 0, best: loadState().best || 0 }); }

    _hud(force) {
      this._hudT = (this._hudT || 0) - 0.016;
      if (!force && this._hudT > 0) return;
      this._hudT = 0.2;
      const g = this.game;
      this.hud.innerHTML = `<div class="lv">LEVEL ${LEVEL} · ${L.name}${this.S.best ? ' · 최고 ' + this.S.best : ''}</div>` +
        `<div>🔦 ${this.flashOn ? 'ON' : 'OFF'} <span class="bat"><i style="width:${this.battery.toFixed(0)}%"></i></span> · 9mm ${g.bag.ammo['9mm'] || 0}${g.adrenalineTimer > 0 ? ' · 💧 ' + Math.ceil(g.adrenalineTimer) + 's' : ''}</div>`;
    }

    // ------------------------------------------------------------ 소리 (합성)
    _ctx() { const A = this.game.audio; return A && A.ctx ? A : null; }
    _startHum() {
      const A = this._ctx();
      if (!A || this.hum) return;
      const c = A.ctx;
      const g = c.createGain(); g.gain.value = LEVEL === 0 ? 0.05 : LEVEL === 1 ? 0.025 : 0.018;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = LEVEL === 0 ? 900 : 300;
      const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = LEVEL === 2 ? 60 : 120;
      const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.value = LEVEL === 2 ? 90.4 : 240.6;
      const g2 = c.createGain(); g2.gain.value = 0.25;
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(A.masterGain);
      o1.start(); o2.start();
      this.hum = [o1, o2]; this.humGain = g;
    }
    _stopHum() {
      if (!this.hum) return;
      for (const o of this.hum) { try { o.stop(); } catch (e) { /* 이미 멈춤 */ } }
      this.hum = null; this.humGain = null;
    }
    _noise(dur, f, q, vol, type = 'bandpass', at = 0) {
      const A = this._ctx(); if (!A) return;
      const c = A.ctx, t = c.currentTime + at;
      const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
      const s = c.createBufferSource(); s.buffer = buf;
      const bp = c.createBiquadFilter(); bp.type = type; bp.frequency.value = f; bp.Q.value = q;
      const g = c.createGain(); g.gain.setValueAtTime(vol, t);
      s.connect(bp); bp.connect(g); g.connect(A.masterGain); s.start(t);
    }
    _tone(f0, f1, dur, vol, type = 'sine', at = 0) {
      const A = this._ctx(); if (!A) return;
      const c = A.ctx, t = c.currentTime + at;
      const o = c.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(A.masterGain); o.start(t); o.stop(t + dur + 0.05);
    }
    _click() { this._noise(0.04, 2400, 2, 0.25, 'highpass'); }
    _scream() {
      this._noise(0.9, 1800, 0.6, 0.9, 'bandpass');
      this._tone(900, 300, 0.8, 0.35, 'sawtooth');
      this._tone(1300, 500, 0.7, 0.25, 'square');
      this._noise(0.4, 120, 0.8, 0.8, 'lowpass');
    }
    _sound(e, d, ev) {
      const v = Math.max(0, 1 - d / 38);
      if (v <= 0.02 || !e.brEnt) return;
      const k = e.brEnt;
      if (ev === 'alert') {
        if (k === 'wire') { for (let i = 0; i < 6; i++) this._noise(0.05, 900 + R() * 1500, 6, 0.3 * v, 'bandpass', i * 0.07); this._tone(90, 60, 0.9, 0.25 * v, 'sawtooth'); }
        else if (k === 'crawler') { this._noise(0.8, 1100, 3, 0.4 * v); this._tone(500, 260, 0.7, 0.18 * v, 'sawtooth'); }
        else if (k === 'smiler') { this._tone(180, 90, 1.4, 0.25 * v, 'sine'); this._noise(1.2, 3000, 10, 0.1 * v); }
        else { this._noise(0.6, 400, 2, 0.4 * v); for (let i = 0; i < 4; i++) this._noise(0.04, 2200, 4, 0.25 * v, 'bandpass', 0.6 + i * 0.12); }
      } else if (ev === 'idle') {
        if (k === 'wire') for (let i = 0; i < 4; i++) this._noise(0.04, 1500 + R() * 1200, 5, 0.18 * v, 'bandpass', i * 0.11); // 철사 긁히는 소리
        else if (k === 'crawler') this._noise(0.6, 600, 2, 0.16 * v); // 쌕쌕 숨소리
        else if (k === 'smiler') this._noise(1.4, 2400 + R() * 600, 9, 0.08 * v); // 속삭임
        else for (let i = 0; i < 3; i++) this._noise(0.05, 900, 3, 0.2 * v, 'bandpass', i * 0.3); // 딱딱 마디 소리
      }
    }
  }
  U.Backrooms = Backrooms;
})();
