window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 잿빛 전초기지 전용 맵: 재가 내려앉은 숲 (840m × 840m) — 기지 · 원정지 · 폐허 · 무법자 소굴이 한 맵에
//  · 가운데 넓은 빈터 = 전초기지 자리 (망치로 방벽을 쌓는 곳)
//  · 숲길(흙길)이 빈터에서 사방으로 뻗고, 길 끝 빈터마다 장소가 있음
//    (오두막 · 산림 감시소 · 야영지 · 감시탑 · 헬기 추락지 · 벌목장 · 벙커 · 버려진 차량)
//  · 북동: 숲에 뒤덮인 옛 마을 폐허 / 남서: 무법자 소굴 (총을 든 무법자들이 지킴)
//  · 맵 위치마다 위험도(map.fDanger): 기지 근처 1 → 멀수록 3 · 폐허 4 · 소굴 5
//  · 교외 맵(suburb.js)의 재질 · 건물 · 차량 도우미를 그대로 씀
// =====================================================================
(function () {
  const UM = window.UrbanFPS.UrbanMap;
  if (!UM) return;
  const P = UM.prototype;
  const FH = 420;            // 맵 반지름 (±420m)
  const BASE_R = 28;          // 가운데 빈터 반지름
  window.UrbanFPS.FOREST_HALF = FH;

  // 재 · 안개가 낀 숲 하늘
  window.UrbanFPS.PALETTE_FOREST = {
    day: { sky: 0xa3aa9e, fog: 0.0042, hemi: 0.9, hemiCol: 0xd8ddd0, sun: 1.0, sunCol: 0xfff0d8, sunPos: [80, 140, 50] },
    dusk: { sky: 0xb07a52, fog: 0.0055, hemi: 0.5, hemiCol: 0xe0a878, sun: 0.65, sunCol: 0xff9a52, sunPos: [160, 36, 40] },
    night: { sky: 0x05070a, fog: 0.012, hemi: 0.1, hemiCol: 0x26324a, sun: 0.07, sunCol: 0x7d90c0, sunPos: [-70, 150, -90] }
  };

  function tex(size, draw, rep) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rep) t.repeat.set(rep, rep);
    t.anisotropy = 8;
    return t;
  }

  // 값 잡음 (시드 고정) — 지형용
  function makeNoise(rng) {
    const p = new Uint16Array(512), a = [];
    for (let i = 0; i < 256; i++) a.push(i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    for (let i = 0; i < 512; i++) p[i] = a[i & 255];
    const g = new Float32Array(256);
    for (let i = 0; i < 256; i++) g[i] = rng();
    return (x, z) => {
      const xi = Math.floor(x), zi = Math.floor(z);
      const xf = x - xi, zf = z - zi, X = xi & 255, Z = zi & 255;
      const u = xf * xf * (3 - 2 * xf), w = zf * zf * (3 - 2 * zf);
      const v00 = g[p[p[X] + Z]], v10 = g[p[p[X + 1] + Z]], v01 = g[p[p[X] + Z + 1]], v11 = g[p[p[X + 1] + Z + 1]];
      return (v00 * (1 - u) + v10 * u) * (1 - w) + (v01 * (1 - u) + v11 * u) * w;
    };
  }
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  // 점 ~ 꺾은선 거리
  function polyDist(pts, x, z) {
    let best = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const qx = ax + dx * t - x, qz = az + dz * t - z;
      const d = qx * qx + qz * qz;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }
  const TH = 560, TS = 2, TN = TH * 2 / TS + 1; // 지형 격자: ±560m · 2m 간격
  // 채석장 구덩이 깊이 (중심에서 거리 → 깊이, 계단식)
  const PIT = [[0, 16], [22, 16], [27, 12], [33, 12], [38, 8], [44, 8], [49, 4], [55, 4], [61, 0]];
  const pitDepth = (r) => { if (r >= 61) return 0; for (let i = 0; i < PIT.length - 1; i++) { const [r0, d0] = PIT[i], [r1, d1] = PIT[i + 1]; if (r <= r1) return d0 + (d1 - d0) * smooth((r - r0) / (r1 - r0)); } return 0; };

  P._buildForestMap = function () {
    const S = this._sbMats();
    this._sbMats2();
    const rng = this.rng;
    this.zContainers = [];
    this.zFloorSpots = [];
    this.zZones = [];
    this.nmRegionLabels = [];
    this.grassRects = [{ x0: -FH, x1: FH, z0: -FH, z1: FH }];
    this.sbNoGrass = [];
    this.supplyDropZones = [];
    this._sbLots = [];
    this._sbOcc = new Uint8Array(270 * 270);
    this._terrainFn = null;
    const t0 = performance.now();
    this.fMoss = new THREE.MeshStandardMaterial({ color: 0x3f4a2c, roughness: 1, flatShading: true });
    this.fDead = new THREE.MeshStandardMaterial({ color: 0x5a5146, roughness: 1, flatShading: true });
    this.fAsh = new THREE.MeshStandardMaterial({ color: 0x7c7a70, roughness: 1, flatShading: true });

    // ================= 1) 지형 배치: 산 · 계곡 · 큰 구역 · 동굴 · 채석장 =================
    const noise = makeNoise(rng), noise2 = makeNoise(rng);
    const fbm = (n, x, z, oct) => { let s = 0, a = 1, f = 1, t = 0; for (let o = 0; o < oct; o++) { s += n(x * f, z * f) * a; t += a; a *= 0.5; f *= 2.03; } return s / t; };
    const J = () => (rng() - 0.5) * 30;
    this.fMountains = [
      { x: -265 + J(), z: -235 + J(), r: 150, h: 78, name: '잿빛 봉우리' },
      { x: 255 + J(), z: 285 + J(), r: 140, h: 62, name: '남동 능선' },
      { x: -370, z: -40 + J(), r: 100, h: 46, name: '서쪽 언덕' },
      { x: -70 + J(), z: -385, r: 110, h: 50, name: '북쪽 능선' },
      { x: 385, z: 30 + J(), r: 100, h: 44, name: '동쪽 언덕' },
      { x: -110 + J(), z: 385, r: 90, h: 40, name: '남쪽 언덕' }
    ];
    // 계곡 (남쪽을 동서로 가로지름) · 바닥에 개울
    this.fValley = [[-440, 130], [-300, 95], [-190, 70], [-90, 118], [10, 150], [120, 128], [230, 70], [330, 92], [440, 140]].map(([x, z]) => [x, z + J() * 0.6]);
    this.fRuins = { x: 225, z: -228, w: 330, d: 300 };
    this.fDen = { x: -265, z: 262, r: 62 };
    const M1 = this.fMountains[0], M2 = this.fMountains[1];
    // 동굴: 큰 봉우리 동쪽 옆구리에서 서쪽(-x)으로 파고 들어감
    this.fCave = { x: M1.x + 112, z: M1.z + 8, dir: -1, len: 46, name: '트롤의 동굴' };
    // 채석장: 남동 능선 서쪽 비탈
    this.fQuarry = { x: M2.x - 118, z: M2.z + 22, r: 72, name: '드워프 광산' };
    const natural = (x, z) => {
      let h = 4 + 16 * fbm(noise, x / 230, z / 230, 4) + 3 * (fbm(noise2, x / 55, z / 55, 3) - 0.5);
      for (const m of this.fMountains) {
        const d2 = ((x - m.x) * (x - m.x) + (z - m.z) * (z - m.z)) / (m.r * m.r);
        if (d2 > 3) continue;
        const ridge = 1 - Math.abs(2 * fbm(noise2, x / 70 + 9, z / 70 - 4, 3) - 1);
        h += m.h * Math.exp(-d2 * 2.2) * (0.7 + 0.55 * ridge);
      }
      const vd = polyDist(this.fValley, x, z);
      if (vd < 120) { const v = Math.exp(-(vd / 46) * (vd / 46)); h += (1.2 - h) * v * 0.96; }
      return Math.max(0.6, h);
    };
    this._fNatural = natural;
    const inRegion = (x, z, pad) => {
      const R = this.fRuins, D = this.fDen;
      if (Math.abs(x - R.x) < R.w / 2 + pad && Math.abs(z - R.z) < R.d / 2 + pad) return true;
      if (Math.hypot(x - this.fCave.x, z - this.fCave.z) < 50 + pad) return true;
      if (Math.hypot(x - this.fQuarry.x, z - this.fQuarry.z) < this.fQuarry.r + 20 + pad) return true;
      return Math.hypot(x - D.x, z - D.z) < D.r + pad;
    };

    // ---- 장소 배치 (빈터에서 멀리, 서로 떨어지게 · 계곡 바닥 · 산꼭대기는 피함) ----
    const KINDS = ['cabin', 'ranger', 'camp', 'tower', 'crash', 'logging', 'bunker', 'trucks', 'cabin', 'camp', 'ruin', 'logging', 'bunker', 'cabin'];
    for (let i = KINDS.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [KINDS[i], KINDS[j]] = [KINDS[j], KINDS[i]]; }
    const sites = [];
    for (let k = 0; k < 900 && sites.length < KINDS.length; k++) {
      const x = (rng() * 2 - 1) * (FH - 34), z = (rng() * 2 - 1) * (FH - 34);
      if (Math.hypot(x, z) < 85) continue;
      if (inRegion(x, z, 30)) continue;
      if (polyDist(this.fValley, x, z) < 34) continue;
      if (this.fMountains.some((m) => Math.hypot(x - m.x, z - m.z) < m.r * 0.45)) continue;
      if (sites.some((s) => Math.hypot(s.x - x, s.z - z) < 80)) continue;
      sites.push({ x, z, kind: KINDS[sites.length] });
    }

    // ---- 평평하게 다진 자리 (기지 · 장소 · 폐허 · 소굴 · 동굴 앞 · 채석장) ----
    const C = this.fCave, Q = this.fQuarry, R = this.fRuins, D = this.fDen;
    const pads = [];
    const circ = (x, z, r0, r1, h) => pads.push({ c: true, x, z, r0, r1, h: h !== undefined ? h : natural(x, z) });
    circ(0, 0, 44, 86, Math.min(16, Math.max(6, natural(0, 0))));
    for (const s of sites) circ(s.x, s.z, 20, 42);
    pads.push({ c: false, x0: R.x - R.w / 2 - 14, x1: R.x + R.w / 2 + 14, z0: R.z - R.d / 2 - 14, z1: R.z + R.d / 2 + 14, f: 40, h: Math.min(14, Math.max(4, natural(R.x, R.z))) });
    circ(D.x, D.z, D.r + 12, D.r + 46, Math.min(16, Math.max(4, natural(D.x, D.z))));
    C.F = natural(C.x + 14, C.z);
    circ(C.x + 16, C.z, 14, 30, C.F);
    Q.H = Math.max(18, natural(Q.x, Q.z));
    circ(Q.x, Q.z, Q.r, Q.r + 34, Q.H);
    Q.F = Q.H - 16;
    const padded = (x, z) => {
      let h = natural(x, z);
      for (const p of pads) {
        let w;
        if (p.c) { const d = Math.hypot(x - p.x, z - p.z); if (d >= p.r1) continue; w = 1 - smooth((d - p.r0) / (p.r1 - p.r0)); }
        else { const dx = Math.max(p.x0 - x, 0, x - p.x1), dz = Math.max(p.z0 - z, 0, z - p.z1); const d = Math.hypot(dx, dz); if (d >= p.f) continue; w = 1 - smooth(d / p.f); }
        h += (p.h - h) * w;
      }
      const qd = Math.hypot(x - Q.x, z - Q.z);
      if (qd < 61) h -= pitDepth(qd);
      return h;
    };
    // 격자로 굽기
    const grid = new Float32Array(TN * TN);
    let hMax = 0;
    for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const v = padded(-TH + i * TS, -TH + j * TS); grid[j * TN + i] = v; if (v > hMax) hMax = v; }
    this._fGrid = grid; this._fHMax = hMax + 2;
    const meshH = (x, z) => {
      let fx = (x + TH) / TS, fz = (z + TH) / TS;
      fx = fx < 0 ? 0 : fx > TN - 1.001 ? TN - 1.001 : fx; fz = fz < 0 ? 0 : fz > TN - 1.001 ? TN - 1.001 : fz;
      const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * TN + i;
      return (grid[k] * (1 - u) + grid[k + 1] * u) * (1 - v) + (grid[k + TN] * (1 - u) + grid[k + TN + 1] * u) * v;
    };
    this._fMeshH = meshH;
    // 동굴 · 갱도 안쪽은 바닥 높이 (산 속을 걸을 수 있게) — 위의 산 표면은 '산 껍질' 바닥으로 따로 등록
    this._fTunnels = [];
    this._terrainFn = (x, z) => {
      for (const T of this._fTunnels) for (const r of T.rects) if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return T.F;
      return meshH(x, z);
    };
    this._mtnRay = (o, d, maxT) => this._fRay(o, d, maxT);
    // 동굴 · 갱도 모양 미리 정함 (나무 · 길이 그 위에 나지 않게)
    this._fPlanTunnel(C.x, C.z, C.dir, C.len, C.F, 'cave', rng);
    this._fPlanTunnel(Q.x + 20, Q.z, 1, 34, Q.F, 'mine', rng);
    const baseH = this._terrainFn(0, 8);
    window.UrbanFPS.PLAYER_SPAWN = { x: 0, z: 8, y: baseH };

    // ================= 2) 지형에 맞춰 올려 세우는 것들 (y 는 땅 기준 0) =================
    const snap = { ch: this.scene.children.length, walk: this.walkableSurfaces.length, cover: this.coverPoints.length, spawn: this.spawnPoints.length, items: this.itemSpawnSpots.length, zc: this.zContainers.length, zf: this.zFloorSpots.length };
    this._liftOn = true;
    let n = 0;
    try {
      this._sbOccMark(-BASE_R, -BASE_R, BASE_R, BASE_R);
      for (let i = 0; i < 14; i++) { const a = rng() * Math.PI * 2, r = BASE_R - 2 - rng() * 4; this._fStump(Math.cos(a) * r, Math.sin(a) * r, rng); }
      this._fRuins(rng);
      this._fDen(rng);
      this._fQuarry(rng);
      // 동굴 앞마당
      this._sbOccMark(C.x - 4, C.z - 18, C.x + 34, C.z + 18);
      for (const T of this._fTunnels) for (const r of T.rects) this._sbOccMark(r[0] - 2, r[2] - 2, r[1] + 2, r[3] + 2);

      // ---- 숲길 ----
      this.fTrails = [];
      const nodes = [{ x: 0, z: 0 }];
      const left = sites.slice();
      left.push({ x: R.x - R.w / 2 - 4, z: R.z + 30 }, { x: D.x + D.r + 6, z: D.z - 10 }, { x: C.x + 30, z: C.z }, { x: Q.x - Q.r - 4, z: Q.z - 10 });
      while (left.length) {
        let bi = 0, bn = null, bd = Infinity;
        for (let i = 0; i < left.length; i++) for (const nd of nodes) { const d = Math.hypot(left[i].x - nd.x, left[i].z - nd.z); if (d < bd) { bd = d; bi = i; bn = nd; } }
        const s = left.splice(bi, 1)[0];
        this._fTrail(bn.x, bn.z, s.x, s.z, rng);
        nodes.push(s);
      }
      for (const [ax, az, bx, bz] of [[0, -BASE_R, 0, -FH + 12], [0, BASE_R, 0, FH - 12], [-BASE_R, 0, -FH + 12, 0], [BASE_R, 0, FH - 12, 0]]) if (rng() < 0.75) this._fTrail(ax, az, bx, bz, rng);

      // ---- 장소 만들기 ----
      const NAMES = { cabin: '사냥꾼 오두막', ranger: '순찰대 초소', camp: '버려진 야영지', tower: '감시탑', crash: '부서진 마차', logging: '나무꾼 벌목장', bunker: '폐허 사원', trucks: '상단 행렬 잔해', ruin: '불탄 산장' };
      for (const s of sites) {
        const rot = Math.floor(rng() * 4);
        this._sbOccMark(s.x - 16, s.z - 16, s.x + 16, s.z + 16);
        this['_fSite_' + s.kind](s.x, s.z, rot, rng);
        this.zZones.push({ name: NAMES[s.kind], kind: s.kind, x: s.x, z: s.z, r: 22, dens: 1.5 });
        this.nmRegionLabels.push({ x: s.x, z: s.z, text: NAMES[s.kind], big: false, color: '#fde68a' });
        this.supplyDropZones.push({ x: s.x + 20, z: s.z });
        this.spawnPoints.push({ x: s.x + 12, y: 0, z: s.z + 12, isRooftop: false });
      }
      // ---- 숲 채우기 (계곡 바닥 개울 · 가파른 바위 비탈은 듬성듬성) ----
      const sp = 6.4;
      for (let z = -FH + 3; z < FH - 3; z += sp) {
        for (let x = -FH + 3; x < FH - 3; x += sp) {
          const px = x + (rng() - 0.5) * sp * 0.95, pz = z + (rng() - 0.5) * sp * 0.95;
          if (this._sbOccAt(px, pz) || this._sbOccAt(px + 2.5, pz) || this._sbOccAt(px - 2.5, pz) || this._sbOccAt(px, pz + 2.5) || this._sbOccAt(px, pz - 2.5)) continue;
          if (polyDist(this.fValley, px, pz) < 5) continue; // 개울
          const h = meshH(px, pz);
          const slope = Math.abs(meshH(px + 2, pz) - meshH(px - 2, pz)) + Math.abs(meshH(px, pz + 2) - meshH(px, pz - 2));
          const dn = Math.sin(px * 0.023 + 1.3) * Math.sin(pz * 0.019 - 0.7) + Math.sin(px * 0.008 - pz * 0.011) * 0.6;
          const bare = slope > 3.2 ? 0.6 : h > 62 ? 0.5 : 0;
          if (dn < -0.55 || rng() < (dn < 0 ? 0.45 : 0.12) + bare) {
            if (slope > 3.2 && rng() < 0.12) this._fRock(px, pz, 0.8 + rng() * 1.8, rng);
            else if (rng() < 0.18) this._fBush(px, pz, rng);
            continue;
          }
          const r = rng();
          this._fTree(px, pz, rng, h > 45 ? (r < 0.75 ? 'pine' : 'dead') : r < 0.6 ? 'pine' : r < 0.9 ? 'leaf' : 'dead', true);
          if (rng() < 0.22) this._fBush(px + (rng() - 0.5) * 4, pz + (rng() - 0.5) * 4, rng);
          n++;
        }
      }
      for (let k = 0; k < 260; k++) {
        const x = (rng() * 2 - 1) * (FH - 6), z = (rng() * 2 - 1) * (FH - 6);
        if (this._sbOccAt(x, z) || Math.hypot(x, z) < BASE_R + 4) continue;
        if (rng() < 0.6) this._fRock(x, z, 0.7 + rng() * 1.6, rng); else this._fLog(x, z, rng() * Math.PI, 3 + rng() * 5, rng);
      }
      // 계곡 개울가 바위
      for (let k = 0; k < 90; k++) {
        const i = Math.floor(rng() * (this.fValley.length - 1)), t = rng();
        const [ax, az] = this.fValley[i], [bx, bz] = this.fValley[i + 1];
        const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L, off = (rng() < 0.5 ? -1 : 1) * (3.5 + rng() * 5);
        const x = ax + (bx - ax) * t + nx * off, z = az + (bz - az) * t + nz * off;
        if (Math.abs(x) > FH - 4 || Math.abs(z) > FH - 4 || this._sbOccAt(x, z)) continue;
        this._fRock(x, z, 0.5 + rng() * 1.2, rng);
      }
      this._fForestCount = n;
      // 바깥쪽 빽빽한 숲 · 경계 말뚝
      for (let t = -FH - 14; t <= FH + 14; t += 3.5 + rng() * 3) {
        for (const o of [3 + rng() * 4, 10 + rng() * 6, 19 + rng() * 8]) {
          for (const [x, z] of [[t, -FH - o], [t, FH + o], [-FH - o, t], [FH + o, t]]) this._fTree(x, z, rng, rng() < 0.7 ? 'pine' : 'leaf', false);
        }
      }
      for (const s of [-1, 1]) for (let t = -FH; t < FH; t += 6) {
        this._sbBox(t, 0.7, s * (FH - 0.6), 0.12, 1.4, 0.12, S.darkWood, { raycast: false });
        this._sbBox(s * (FH - 0.6), 0.7, t, 0.12, 1.4, 0.12, S.darkWood, { raycast: false });
      }
      for (let k = 0; k < 40; k++) {
        const x = (rng() * 2 - 1) * (FH - 20), z = (rng() * 2 - 1) * (FH - 20);
        if (Math.hypot(x, z) > 50 && !this._sbOccAt(x, z)) this.spawnPoints.push({ x, y: 0, z, isRooftop: false });
      }
    } finally { this._liftOn = false; }
    this._fApplyLift(snap);

    // ================= 3) 높이를 직접 정하는 것들 =================
    for (const T of this._fTunnels) this._fBuildTunnel(T, rng);
    // 맵 경계 (산 위로도 못 넘어가게 아주 높게)
    for (const [x, z, w, d] of [[0, -FH, FH * 2, 2], [0, FH, FH * 2, 2], [-FH, 0, 2, FH * 2], [FH, 0, 2, FH * 2]]) {
      this._addCollider(x - w / 2, x + w / 2, -5, 260, z - d / 2, z + d / 2, 'wall');
      this._addRayAABB(x - w / 2, x + w / 2, -5, 260, z - d / 2, z + d / 2);
    }
    this._fTerrainMesh(S);
    this._fTrailMeshes(S);
    this._fCreek();

    // ---- 이름 · 구역 ----
    this.nmRegionLabels.push({ x: 0, z: 0, text: '목책 마을', big: true, color: '#f8fafc' });
    this.nmRegionLabels.push({ x: R.x, z: R.z, text: '무너진 성채 마을', big: true, color: '#a7f3d0' });
    this.nmRegionLabels.push({ x: D.x, z: D.z, text: '오크 요새', big: true, color: '#fca5a5' });
    this.nmRegionLabels.push({ x: C.x, z: C.z, text: C.name, big: true, color: '#c4b5fd' });
    this.nmRegionLabels.push({ x: Q.x, z: Q.z, text: Q.name, big: true, color: '#fdba74' });
    for (const m of this.fMountains) this.nmRegionLabels.push({ x: m.x, z: m.z, text: `▲ ${m.name}`, big: false, color: '#e5e7eb' });
    this.zZones.push({ name: '무너진 성채 마을', kind: 'ruins', x: R.x, z: R.z, r: 160, dens: 3 });
    this.zZones.push({ name: '오크 요새', kind: 'den', x: D.x, z: D.z, r: D.r, dens: 0 });
    this.zZones.push({ name: C.name, kind: 'cave', x: C.x - C.len / 2, z: C.z, r: 40, dens: 2 });
    this.zZones.push({ name: Q.name, kind: 'quarry', x: Q.x, z: Q.z, r: Q.r, dens: 2 });
    this.zZones.push({ name: '목책 마을', kind: 'base', x: 0, z: 0, r: BASE_R, dens: 0 });
    for (const [x, z] of [[60, 60], [-60, 60], [60, -60], [-60, -60]]) this.supplyDropZones.push({ x, z });
    this._fBuildMs = performance.now() - t0;
  };

  // 지형에 맞춰 올리기 — 배치 · 충돌 · 사격 판정은 만들 때 올라가고, 나머지(바닥 · 지점 · 직접 넣은 메시)는 여기서
  P._fApplyLift = function (snap) {
    const L = (x, z) => this._fMeshH(x, z);
    for (let i = snap.ch; i < this.scene.children.length; i++) { const o = this.scene.children[i]; o.position.y += L(o.position.x, o.position.z); }
    for (let i = snap.walk; i < this.walkableSurfaces.length; i++) {
      const s = this.walkableSurfaces[i];
      const l = L((s.minX + s.maxX) / 2, (s.minZ + s.maxZ) / 2);
      const g = s.getY;
      s.getY = (x, z) => g(x, z) + l;
      s.maxTopY += l;
    }
    for (const [arr, from] of [[this.coverPoints, snap.cover], [this.spawnPoints, snap.spawn], [this.itemSpawnSpots, snap.items], [this.zContainers, snap.zc], [this.zFloorSpots, snap.zf]]) {
      for (let i = from; i < arr.length; i++) arr[i].y = (arr[i].y || 0) + L(arr[i].x, arr[i].z);
    }
  };

  // 광선 ~ 지형 교점 (지형 표면을 따라 걸음 → 이분법). 없으면 -1
  P._fRay = function (o, d, maxT) {
    const H = this._fMeshH;
    let t = 0, y = o.y, h = H(o.x, o.z);
    if (y < h) return -1; // 산 속(동굴)에서 쏜 것
    if (d.y > 0 && y > this._fHMax) return -1;
    for (let it = 0; it < 400 && t < maxT; it++) {
      const tn = Math.min(maxT, t + Math.max(0.9, (y - h) * 0.6));
      const yn = o.y + d.y * tn, hn = H(o.x + d.x * tn, o.z + d.z * tn);
      if (yn < hn) {
        let lo = t, hi = tn;
        for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (o.y + d.y * m < H(o.x + d.x * m, o.z + d.z * m)) hi = m; else lo = m; }
        return hi;
      }
      if (d.y > 0 && yn > this._fHMax) return -1;
      t = tn; y = yn; h = hn;
    }
    return -1;
  };

  // 지형 메시 (4m 격자 · 정점 색: 이끼 · 흙 · 바위 비탈 · 높은 곳은 잿빛) — 동굴 입구 자리는 구멍
  P._fTerrainMesh = function (S) {
    const H = this._fMeshH;
    const floorTex = tex(512, (x, s) => {
      x.fillStyle = '#8a8a7a'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 26000; i++) {
        const r = Math.random(), v = 110 + Math.random() * 60;
        x.fillStyle = r < 0.5 ? `rgba(${v * 0.9 | 0},${v | 0},${v * 0.7 | 0},0.5)` : `rgba(${v | 0},${v * 0.92 | 0},${v * 0.8 | 0},0.5)`;
        x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 1 + Math.random() * 3);
      }
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(60,54,40,${Math.random() * 0.16})`; x.beginPath(); x.ellipse(Math.random() * s, Math.random() * s, 20 + Math.random() * 60, 10 + Math.random() * 30, Math.random() * 3, 0, 7); x.fill(); }
    });
    const step = 4, E = TH, N = Math.round(E * 2 / step);
    const V = (N + 1) * (N + 1);
    const pos = new Float32Array(V * 3), col = new Float32Array(V * 3), uv = new Float32Array(V * 2);
    const cMoss = new THREE.Color(0x56603c), cMoss2 = new THREE.Color(0x6a6a44), cDirt = new THREE.Color(0x6e5c40), cRock = new THREE.Color(0x77736a), cAsh = new THREE.Color(0x9a978c), cMud = new THREE.Color(0x4a4232), t = new THREE.Color();
    const Q = this.fQuarry;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = -E + i * step, z = -E + j * step, k = j * (N + 1) + i;
      const h = H(x, z);
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      uv[k * 2] = x / 7; uv[k * 2 + 1] = z / 7;
      const sl = (Math.abs(H(x + 2, z) - H(x - 2, z)) + Math.abs(H(x, z + 2) - H(x, z - 2))) / 4;
      t.copy(cMoss).lerp(cMoss2, 0.5 + 0.5 * Math.sin(x * 0.031) * Math.sin(z * 0.027));
      t.lerp(cDirt, Math.min(0.6, Math.max(0, Math.sin(x * 0.013 + z * 0.017) * 0.5)));
      t.lerp(cRock, smooth((sl - 0.55) / 0.5));
      t.lerp(cAsh, smooth((h - 50) / 25) * 0.8);
      const vd = polyDist(this.fValley, x, z);
      if (vd < 9) t.lerp(cMud, 1 - vd / 9);
      if (Math.hypot(x - Q.x, z - Q.z) < Q.r + 4) t.lerp(cRock, 0.75);
      col[k * 3] = t.r; col[k * 3 + 1] = t.g; col[k * 3 + 2] = t.b;
    }
    // 동굴 · 갱도: 산 표면이 굴 안으로 파고드는 칸은 비움 (입구)
    const holes = [];
    for (const T of this._fTunnels) for (const r of T.rects) holes.push({ r, top: T.F + T.Hc + 0.8 });
    const idx = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
      const x0 = -E + i * step, z0 = -E + j * step;
      let cut = false;
      for (const hl of holes) {
        const r = hl.r;
        if (x0 + step > r[0] - 1 && x0 < r[1] + 1 && z0 + step > r[2] - 1 && z0 < r[3] + 1) {
          const lo = Math.min(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]);
          if (lo < hl.top) { cut = true; break; }
        }
      }
      if (!cut) idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: floorTex, vertexColors: true, roughness: 1 }));
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    this.scene.add(mesh);
    this._fTerrain = mesh;
  };

  // 숲길: 지형을 따라 얇게 깐 흙길 띠
  P._fTrailMeshes = function (S) {
    const H = this._terrainFn;
    const pos = [], uv = [], idx = [];
    const w = 1.9;
    for (const pts of this.fTrails || []) {
      // 2m 간격으로 잘게 나눈 중심선
      const line = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 2));
        for (let k = 0; k < n; k++) line.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]);
      }
      line.push(pts[pts.length - 1]);
      let acc = 0;
      const base = pos.length / 3;
      for (let k = 0; k < line.length; k++) {
        const [x, z] = line[k];
        const [px, pz] = line[Math.max(0, k - 1)], [nx, nz] = line[Math.min(line.length - 1, k + 1)];
        let dx = nx - px, dz = nz - pz; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        if (k > 0) acc += Math.hypot(x - line[k - 1][0], z - line[k - 1][1]);
        for (const s of [-1, 1]) { const qx = x - dz * w * s, qz = z + dx * w * s; pos.push(qx, H(qx, qz) + 0.07, qz); uv.push(s < 0 ? 0 : 1, acc / 4); }
        if (k < line.length - 1) { const o = base + k * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mat = S.dirtRoad.clone();
    mat.color.setHex(0x8a7c66);
    mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;
    mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; m.matrixAutoUpdate = false;
    this.scene.add(m);
  };

  // 계곡 바닥의 얕은 개울 (발목 깊이 — 걸어서 건널 수 있음)
  P._fCreek = function () {
    const H = this._fMeshH, V = this.fValley;
    const pos = [], idx = [];
    const line = [];
    for (let i = 0; i < V.length - 1; i++) {
      const [x0, z0] = V[i], [x1, z1] = V[i + 1];
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 3);
      for (let k = 0; k < n; k++) line.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]);
    }
    line.push(V[V.length - 1]);
    for (let k = 0; k < line.length; k++) {
      const [x, z] = line[k], [px, pz] = line[Math.max(0, k - 1)], [nx, nz] = line[Math.min(line.length - 1, k + 1)];
      let dx = nx - px, dz = nz - pz; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const w = 2.6 + Math.sin(k * 0.37) * 0.8, y = H(x, z) + 0.12;
      pos.push(x - dz * w, y, z + dx * w, x + dz * w, y, z - dx * w);
      if (k < line.length - 1) { const o = k * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3e5a62, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false }));
    m.matrixAutoUpdate = false;
    this.scene.add(m);
    for (let k = 0; k < line.length; k += 2) this.sbNoGrass.push({ x0: line[k][0] - 3, x1: line[k][0] + 3, z0: line[k][1] - 3, z1: line[k][1] + 3 });
  };

  // 나무 (땅 기준 높이 0 — 지형에 맞춰 올라감)
  P._fTree = function (x, z, rng, kind, collide) {
    const S = this._sbM;
    if (kind === 'pine') {
      const h = 9 + rng() * 9, r = h * (0.2 + rng() * 0.06);
      this._placeGeo(this.geo.trunk, x, -0.3, z, 1.5, h * 0.5, 1.5, 0, S.bark);
      const m = rng() < 0.5 ? S.pine : S.pine2;
      this._placeGeo(this.geo.cone, x, h * 0.2, z, r, h * 0.5, r, rng() * 6, m);
      this._placeGeo(this.geo.cone, x, h * 0.45, z, r * 0.78, h * 0.45, r * 0.78, rng() * 6, m);
      this._placeGeo(this.geo.cone, x, h * 0.7, z, r * 0.5, h * 0.35, r * 0.5, rng() * 6, m);
    } else if (kind === 'dead') {
      // 말라 죽은 나무 (잎 없이 가지만)
      const h = 6 + rng() * 6;
      this._placeGeo(this.geo.trunk, x, -0.3, z, 1.3, h, 1.3, 0, this.fDead);
      for (let k = 0; k < 3; k++) {
        const a = rng() * Math.PI * 2, y = h * (0.45 + rng() * 0.4), L = 1.2 + rng() * 1.6;
        this._sbBeam(x, y, z, x + Math.cos(a) * L, y + L * 0.6, z + Math.sin(a) * L, 0.09, this.fDead, false);
      }
    } else {
      const h = 6 + rng() * 5, r = 2.4 + rng() * 1.8;
      this._placeGeo(this.geo.trunk, x, -0.3, z, 1.7, h * 0.75, 1.7, 0, S.bark);
      const m = [S.leafLow, S.leafLow2, this.fMoss, S.leafAut][Math.floor(rng() * 4)];
      this._placeGeo(this.geo.crown, x, h * 0.75, z, r, r * 0.85, r, rng() * 6, m);
      this._placeGeo(this.geo.crown, x + (rng() - 0.5) * r, h * 0.95, z + (rng() - 0.5) * r, r * 0.7, r * 0.6, r * 0.7, rng() * 6, m);
    }
    if (collide) {
      this._addCollider(x - 0.3, x + 0.3, -0.5, 4, z - 0.3, z + 0.3, 'tree');
      this._addRayAABB(x - 0.26, x + 0.26, 0, 6, z - 0.26, z + 0.26);
    }
  };

  // 덤불 (몸 · 총알 통과, 시야만 가림)
  P._fBush = function (x, z, rng) {
    const r = 0.7 + rng() * 0.9;
    const m = rng() < 0.7 ? this._sbM.hedge : this.fMoss;
    this._placeGeo(this.geo.crown, x, r * 0.45, z, r, r * 0.7, r, rng() * 6, m, false);
  };

  P._fRock = function (x, z, s, rng) {
    const S = this._sbM;
    this._placeGeo(this.geo.rubble, x, s * 0.35, z, s * (1 + rng() * 0.4), s * 0.75, s, rng() * 6, rng() < 0.6 ? S.rock : this.fAsh);
    const h = s * 1.05;
    this._addCollider(x - s * 0.8, x + s * 0.8, 0, h, z - s * 0.8, z + s * 0.8, 'wall');
    this._addRayAABB(x - s * 0.75, x + s * 0.75, 0, h, z - s * 0.75, z + s * 0.75);
    if (h > 0.9) this.coverPoints.push({ x, y: 0, z, radius: s + 0.9 });
  };

  P._fLog = function (x, z, rot, L, rng) {
    const S = this._sbM;
    const r = 0.3 + rng() * 0.18;
    const m = new THREE.Matrix4().makeRotationY(rot).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
    m.premultiply(new THREE.Matrix4().makeTranslation(x, r, z));
    m.multiply(new THREE.Matrix4().makeScale(r / 0.2, L, r / 0.2));
    m.multiply(new THREE.Matrix4().makeTranslation(0, -0.5, 0));
    this._batch(this.geo.trunk, m, rng() < 0.5 ? S.bark2 : this.fDead, true);
    const cx = Math.abs(Math.cos(rot)) * L / 2 + r, cz = Math.abs(Math.sin(rot)) * L / 2 + r;
    this._addCollider(x - cx, x + cx, 0, r * 2, z - cz, z + cz, 'sandbag');
    this._addRayAABB(x - cx * 0.9, x + cx * 0.9, 0, r * 2, z - cz * 0.9, z + cz * 0.9);
    this.coverPoints.push({ x, y: 0, z, radius: Math.max(cx, cz) + 0.6 });
  };

  P._fStump = function (x, z, rng) {
    const S = this._sbM;
    const r = 0.3 + rng() * 0.25, h = 0.35 + rng() * 0.4;
    this._placeGeo(this.geo.trunk, x, 0, z, r / 0.2, h, r / 0.2, rng() * 6, S.bark2);
    this._sbBox(x, h + 0.005, z, r * 1.5, 0.01, r * 1.5, S.logEnd, { raycast: false, castShadow: false });
    this._addCollider(x - r, x + r, 0, h, z - r, z + r, 'sandbag');
  };

  // 흙길 (구불구불한 꺾은선) — 모양만 정하고(나무가 안 나게 점유) 띠 메시는 지형이 정해진 뒤 _fTrailMeshes 에서
  P._fTrail = function (ax, az, bx, bz, rng) {
    const pts = [[ax, az]];
    const L = Math.hypot(bx - ax, bz - az);
    const nSeg = Math.max(2, Math.round(L / 28));
    const nx = -(bz - az) / (L || 1), nz = (bx - ax) / (L || 1);
    for (let i = 1; i < nSeg; i++) {
      const t = i / nSeg, off = (rng() - 0.5) * Math.min(26, L * 0.18);
      pts.push([ax + (bx - ax) * t + nx * off, az + (bz - az) * t + nz * off]);
    }
    pts.push([bx, bz]);
    (this.fTrails = this.fTrails || []).push(pts);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      for (let s = 0; s <= len; s += 2) {
        const px = x0 + dx * (s / len), pz = z0 + dz * (s / len);
        this._sbOccMark(px - 3, pz - 3, px + 3, pz + 3);
        this.sbNoGrass.push({ x0: px - 1.6, x1: px + 1.6, z0: pz - 1.6, z1: pz + 1.6 });
      }
      if (len > 18) this.spawnPoints.push({ x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2, isRooftop: false });
    }
  };

  // ---------- 장소들 (rot: 0~3 = 90° 단위 방향) ----------
  const R4 = (rot, dx, dz) => [[dx, dz], [-dz, dx], [-dx, -dz], [dz, -dx]][rot];
  const SIDES = ['s', 'w', 'n', 'e'];
  P._fItem = function (x, y, z) { this.itemSpawnSpots.push({ x, y: y + 0.2, z }); };
  P._fClear = function (x, z, r) { this.sbNoGrass.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r }); };

  P._fCabin = function (x, z, rot, w, d, opt = {}) {
    const S = this._sbM;
    const alongX = rot % 2 === 0;
    const W = alongX ? w : d, D = alongX ? d : w;
    const b = this._sbBld({ x, z, w: W, d: D, fh: opt.fh || 3.0, floors: opt.floors || 1, wall: opt.wall || S.planks, inner: opt.inner || S.planks, floor: S.hardwood, roofMat: opt.roof || S.darkWood, upFloor: S.hardwood, doors: [{ s: SIDES[rot], w: 1.2 }, ...(opt.back ? [{ s: SIDES[(rot + 2) % 4], w: 1.1 }] : [])], win: { step: 3.2, w: 1.1 }, mm: opt.mm || '#7c5a3a', parapet: false });
    // 안쪽 물건 자리
    this._fItem(x + (alongX ? -W / 4 : 0), b.y0 + 0.16, z + (alongX ? 0 : -D / 4));
    this._fItem(x + (alongX ? W / 4 : 0), b.y0 + 0.16, z + (alongX ? 0 : D / 4));
    if (b.floors > 1) this._fItem(x - W / 4, b.fy(1), z - D / 5);
    return b;
  };

  P._fSite_cabin = function (x, z, rot, rng) {
    const S = this._sbM;
    this._fClear(x, z, 9);
    this._fCabin(x, z, rot, 8, 6, { back: rng() < 0.5 });
    this._fTable(x, 0.16, z, 1.4, 0.8, S.cabWood);
    const [ox, oz] = R4(rot, 0, 6.5);
    this._fCrate(x + ox + 2, 0, z + oz, 0.7);
    this._fItem(x + ox + 2, 0.8, z + oz);
    // 장작더미
    const [lx, lz] = R4(rot, 5.5, 0);
    for (let k = 0; k < 4; k++) this._fLog(x + lx, z + lz + (k - 1.5) * 0.4, rot % 2 ? 0 : Math.PI / 2, 2.2, rng);
  };

  P._fSite_ruin = function (x, z, rot, rng) {
    const S = this._sbM;
    this._fClear(x, z, 10);
    // 불탄 산장: 벽 일부 · 그을린 바닥 · 무너진 굴뚝
    this._sbBox(x, 0.08, z, 11, 0.16, 9, S.charred, { walkable: true, raycast: false, castShadow: false });
    const walls = [[0, -4.5, 11, 0.3, 2.6], [-5.5, 0, 0.3, 9, 1.8], [5.5, 1.5, 0.3, 6, 2.9], [-2, 4.5, 6, 0.3, 1.2]];
    for (const [ox, oz, w, d, h] of walls) {
      const [rx, rz] = R4(rot, ox, oz), sw = rot % 2 ? d : w, sd = rot % 2 ? w : d;
      this._sbBox(x + rx, h / 2, z + rz, sw, h, sd, S.charred, { collide: true, cover: true });
    }
    const [cx, cz] = R4(rot, 3.5, -3);
    this._sbBox(x + cx, 2.2, z + cz, 1.2, 4.4, 1.2, S.brick, { collide: true });
    for (let k = 0; k < 6; k++) this._fRock(x + (rng() - 0.5) * 9, z + (rng() - 0.5) * 7, 0.4 + rng() * 0.4, rng);
    this._fItem(x - 2, 0.16, z + 1); this._fItem(x + 2, 0.16, z - 1); this._fItem(x + cx - 1.2, 0, z + cz);
  };


  // ---------- 판타지 수레 · 마차 (kind: cart 손수레 · wagon 짐마차 · covered 포장마차 · logs 통나무 수레 · ore 광석 수레)
  P._fCart = function (x, z, rot, kind, broken, rng) {
    rng = rng || Math.random;
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rot;
    const wood = this._fWoodM || (this._fWoodM = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.85 }));
    const dark = this._fDarkM || (this._fDarkM = new THREE.MeshStandardMaterial({ color: 0x3e2a18, roughness: 0.9 }));
    const iron = this._fIronM || (this._fIronM = new THREE.MeshStandardMaterial({ color: 0x4a4c50, roughness: 0.5, metalness: 0.6 }));
    const canvasM = this._fCanvasM || (this._fCanvasM = new THREE.MeshStandardMaterial({ color: 0xd8ccae, roughness: 0.95, side: THREE.DoubleSide }));
    const box = (w, h, d, px, py, pz, m, r) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); if (r) o.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0); g.add(o); return o; };
    const big = kind === 'wagon' || kind === 'covered' || kind === 'logs';
    const L = kind === 'ore' ? 1.6 : big ? 3.6 : 2.2, W = kind === 'ore' ? 1.0 : big ? 1.7 : 1.3, by = kind === 'ore' ? 0.5 : 0.8;
    const tilt = broken ? [0, 0, 0.22] : null;
    const bed = new THREE.Group(); bed.position.y = broken ? -0.2 : 0; if (tilt) bed.rotation.z = tilt[2]; g.add(bed);
    const bx = (w, h, d, px, py, pz, m, r) => { const o = box(w, h, d, px, py, pz, m, r); g.remove(o); bed.add(o); return o; };
    bx(W, 0.1, L, 0, by, 0, wood);
    const sideH = kind === 'ore' ? 0.6 : 0.5;
    for (const sx of [-1, 1]) { if (broken && sx === 1 && rng() < 0.6) continue; bx(0.07, sideH, L, sx * W / 2, by + sideH / 2, 0, wood); }
    bx(W, sideH, 0.07, 0, by + sideH / 2, L / 2, wood); bx(W, sideH, 0.07, 0, by + sideH / 2, -L / 2, wood);
    if (kind === 'ore') { for (const sx of [-1, 1]) bx(0.04, sideH + 0.02, L + 0.02, sx * (W / 2 + 0.02), by + sideH / 2, 0, iron); for (let k = 0; k < 5; k++) bx(0.25 + rng() * 0.2, 0.2, 0.25 + rng() * 0.2, (rng() - 0.5) * 0.6, by + sideH - 0.05, (rng() - 0.5) * 1.1, this._sbM.rock, [rng(), rng(), rng()]); }
    if (kind === 'covered') { for (let k = 0; k < 4; k++) { const arc = new THREE.Mesh(new THREE.TorusGeometry(W / 2 + 0.02, 0.03, 5, 12, Math.PI), dark); arc.position.set(0, by + 0.5, -L / 2 + 0.3 + k * (L - 0.6) / 3); arc.rotation.y = Math.PI / 2; arc.rotation.x = 0; bed.add(arc); arc.rotation.set(0, Math.PI / 2, 0); } const cov = new THREE.Mesh(new THREE.CylinderGeometry(W / 2 + 0.05, W / 2 + 0.05, L - 0.4, 14, 1, true, -Math.PI / 2, Math.PI), canvasM); cov.rotation.x = Math.PI / 2; cov.rotation.y = 0; cov.position.y = by + 0.5; cov.rotation.set(Math.PI / 2, 0, 0); cov.rotateY(Math.PI / 2); bed.add(cov); if (broken) cov.scale.set(1, 1, 0.8); }
    if (kind === 'logs') for (let k = 0; k < 5; k++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, L + 0.6, 8), this._sbM.bark2 || dark); lg.rotation.x = Math.PI / 2; lg.position.set(-0.45 + (k % 3) * 0.45, by + 0.25 + Math.floor(k / 3) * 0.38, 0); bed.add(lg); }
    if (kind === 'wagon' || kind === 'cart') for (let k = 0; k < 2; k++) { const cr = bx(0.6, 0.5, 0.6, (rng() - 0.5) * 0.4, by + 0.3, (k - 0.5) * (L * 0.4), dark); cr.rotation.y = rng(); }
    // 바퀴 (나무 테 + 바퀴살)
    const wR = kind === 'ore' ? 0.3 : big ? 0.55 : 0.6;
    const axles = kind === 'cart' ? [0] : [-L * 0.32, L * 0.32];
    for (const az of axles) for (const sx of [-1, 1]) {
      if (broken && sx === 1 && az === axles[axles.length - 1]) { const wl = new THREE.Mesh(new THREE.TorusGeometry(wR, 0.05, 5, 14), dark); wl.position.set(sx * (W / 2 + 0.9), 0.06, az + 0.6); wl.rotation.x = Math.PI / 2; g.add(wl); continue; }
      const wh = new THREE.Group(); wh.position.set(sx * (W / 2 + 0.08), wR - (broken ? 0.1 : 0), az); wh.rotation.y = Math.PI / 2; g.add(wh);
      wh.add(new THREE.Mesh(new THREE.TorusGeometry(wR, 0.05, 5, 16), dark));
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8), iron); hub.rotation.x = Math.PI / 2; wh.add(hub);
      for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.04, wR * 2, 0.04), wood); sp.rotation.z = (k * Math.PI) / 4; wh.add(sp); }
    }
    if (kind !== 'ore') { for (const sx of [-1, 1]) box(0.07, 0.07, 1.6, sx * 0.35, by - 0.05 + (broken ? -0.35 : 0), -L / 2 - 0.75, wood, [broken ? -0.35 : 0.08, 0, 0]); }
    this._bakeGroup(g);
    const isH = Math.abs(Math.sin(rot)) > 0.7;
    const len = L + (kind === 'ore' ? 0 : 1.2), wid = W + 0.3;
    const bw = isH ? len : wid, bd = isH ? wid : len;
    this._addCollider(x - bw / 2, x + bw / 2, 0, by + sideH + 0.2, z - bd / 2, z + bd / 2, 'vehicle');
    this.coverPoints.push({ x, y: 0, z, radius: 2.5 });
  };
  // 나무 기중기 (드워프 채석장)
  P._fCrane = function (x, z, rot) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
    const wood = this._fWoodM || new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.85 });
    const rope = new THREE.MeshStandardMaterial({ color: 0xc8b88a, roughness: 1 });
    const beam = (a, b, r) => { const d = b.clone().sub(a); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), wood); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m); };
    const V = (a, b, c) => new THREE.Vector3(a, b, c);
    beam(V(-1.5, 0, -1.5), V(0, 6, 0), 0.14); beam(V(1.5, 0, -1.5), V(0, 6, 0), 0.14); beam(V(0, 0, 1.8), V(0, 6, 0), 0.14);
    beam(V(0, 5.6, 0), V(0, 6.6, -5), 0.11);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.4, 4), rope); r.position.set(0, 4.4, -4.8); g.add(r);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), this._sbM.rock); st.position.set(0, 2.0, -4.8); g.add(st);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 6, 16), wood); wheel.position.set(0, 1.1, 1.4); g.add(wheel);
    this._bakeGroup(g);
    this._addCollider(x - 1.6, x + 1.6, 0, 6, z - 1.6, z + 1.6, 'wall');
  };

  P._fSite_ranger = function (x, z, rot, rng) {
    const S = this._sbM;
    this._fClear(x, z, 12);
    this._fCabin(x, z, rot, 10, 8, { floors: 2, fh: 3.2, wall: S.siding[5], inner: S.paint[2], roof: S.shingle[1], mm: '#5b7a5a', back: true });
    const [tx, tz] = R4(rot, 9, -4);
    this._sbWatchtower(x + tx, z + tz, 7, S.darkWood);
    this._fItem(x + tx + 2.5, 0, z + tz + 2.5);
    const [cx, cz] = R4(rot, -7, 4);
    this._fCart(x + cx, z + cz, rot * Math.PI / 2 + 0.3, 'wagon', false, rng);
  };

  P._fSite_camp = function (x, z, rot, rng) {
    const S = this._sbM;
    this._fClear(x, z, 13);
    const n = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng(), r = 7;
      const tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r;
      this._sbTent(tx, tz, rng() < 0.5, 'camp', rng);
      this._fItem(tx, 0.12, tz);
    }
    // 모닥불 자리 (돌 원)
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; this._placeGeo(this.geo.rubble, x + Math.cos(a) * 0.9, 0.12, z + Math.sin(a) * 0.9, 0.22, 0.16, 0.2, rng() * 6, S.rock, false); }
    this._sbBox(x, 0.02, z, 1.4, 0.02, 1.4, S.charred, { raycast: false, castShadow: false });
    for (let k = 0; k < 2; k++) this._fLog(x + (k ? 2.2 : -2.2), z, Math.PI / 2 * (rot % 2), 2.4, rng);
    this._fCrate(x + 2.5, 0, z + 2.5, 0.6); this._fItem(x + 2.5, 0.6, z + 2.5);
  };

  P._fSite_tower = function (x, z, rot, rng) {
    const S = this._sbM;
    this._fClear(x, z, 9);
    this._sbWatchtower(x, z, 9, S.darkWood);
    for (let k = 0; k < 3; k++) { const [sx, sz] = R4((rot + k) % 4, 0, 6); this._sbSandbagsAt(x + sx, 0, z + sz, k % 2 ? Math.PI / 2 : 0); }
    this._fCrate(x + 1.2, 0, z - 1.2, 0.7); this._fItem(x + 1.2, 0.7, z - 1.2);
    this._fItem(x - 2.6, 0, z + 2.6);
    void rng;
  };

  P._fSite_crash = function (x, z, rot, rng) {
    const S = this._sbM;
    this._fClear(x, z, 12);
    this._sbBox(x, 0.015, z, 16, 0.02, 9, S.charred, { raycast: false, castShadow: false });
    this._fCart(x, z, rot * Math.PI / 2 + 0.4, 'covered', true, rng);
    { const [wx, wz] = R4(rot, 5, -3); this._fCart(x + wx, z + wz, rot * Math.PI / 2 - 0.8, 'cart', true, rng); }
    // 부러진 나무 · 잔해
    for (let k = 0; k < 7; k++) {
      const dx = (rng() - 0.5) * 18, dz = (rng() - 0.5) * 12;
      if (Math.hypot(dx, dz) < 5) continue;
      this._sbBox(x + dx, 0.25, z + dz, 0.6 + rng() * 1.4, 0.4 + rng() * 0.6, 0.5 + rng(), rng() < 0.5 ? S.charred : S.olive, { collide: true });
    }
    for (let k = 0; k < 3; k++) this._fLog(x + (rng() - 0.5) * 14, z + (rng() - 0.5) * 10, rng() * 3, 4 + rng() * 3, rng);
    const [cx, cz] = R4(rot, 0, 5);
    this._fCrate(x + cx, 0, z + cz, 0.8); this._fItem(x + cx, 0.8, z + cz);
    this._fItem(x - cx + 1, 0, z - cz);
    this._fItem(x + 4, 0, z + 2);
  };

  P._fSite_logging = function (x, z, rot, rng) {
    const S = this._sbM;
    this._fClear(x, z, 14);
    this._sbBox(x, 0.015, z, 24, 0.02, 20, S.dirt, { raycast: false, castShadow: false });
    // 통나무 더미 3개
    for (let p = 0; p < 3; p++) {
      const [px, pz] = R4(rot, -7 + p * 6, -5);
      const along = rot % 2 ? 0 : Math.PI / 2;
      for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) {
        const o = (k - (3 - row) / 2) * 0.75;
        const lx = x + px + (rot % 2 ? o : 0), lz = z + pz + (rot % 2 ? 0 : o);
        const m = new THREE.Matrix4().makeRotationY(along).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
        m.premultiply(new THREE.Matrix4().makeTranslation(lx, 0.36 + row * 0.62, lz));
        m.multiply(new THREE.Matrix4().makeScale(1.8, 6, 1.8)).multiply(new THREE.Matrix4().makeTranslation(0, -0.5, 0));
        this._batch(this.geo.trunk, m, S.bark2, true);
      }
      const hw = rot % 2 ? 1.6 : 3.1, hd = rot % 2 ? 3.1 : 1.6;
      this._addCollider(x + px - hw, x + px + hw, 0, 1.9, z + pz - hd, z + pz + hd, 'wall');
      this._addRayAABB(x + px - hw, x + px + hw, 0, 1.9, z + pz - hd, z + pz + hd);
      this.coverPoints.push({ x: x + px, y: 0, z: z + pz, radius: 3.5 });
    }
    // 작업 창고 (함석)
    const [hx, hz] = R4(rot, 5, 5);
    this._fCabin(x + hx, z + hz, rot, 6, 5, { wall: S.corr[0], inner: S.corr[0], roof: S.corr[2], mm: '#6b7280' });
    this._fToolcab(x + hx, 0.16, z + hz);
    const [tx, tz] = R4(rot, -6, 6);
    this._fCart(x + tx, z + tz, rot * Math.PI / 2, 'logs', false, rng);
    this._fItem(x, 0, z + 1);
  };

  P._fSite_bunker = function (x, z, rot, rng) {
    const S = this._sbM;
    this._fClear(x, z, 10);
    this._fCabin(x, z, rot, 7, 6, { wall: S.concrete, inner: S.concrete, roof: S.concrete, mm: '#64748b' });
    this._fAmmo(x, 0.16, z, rot % 2 === 0);
    for (let k = 0; k < 2; k++) { const [sx, sz] = R4(rot, (k ? 3 : -3), 6.5); this._sbSandbagsAt(x + sx, 0, z + sz, rot % 2 ? Math.PI / 2 : 0); }
    const [fx, fz] = R4(rot, 0, -8);
    if (rot % 2 === 0) this._sbChainFence(x - 8, z + fz, x + 8, z + fz, 0, 2.2); else this._sbChainFence(x + fx, z - 8, x + fx, z + 8, 0, 2.2);
    this._fItem(x + 2, 0.16, z + 1);
    void rng;
  };

  P._fSite_trucks = function (x, z, rot, rng) {
    const S = this._sbM;
    this._fClear(x, z, 14);
    const ang = rot * Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const [ox, oz] = R4(rot, (rng() - 0.5) * 3, -9 + i * 8.5);
      this._fCart(x + ox, z + oz, ang + (rng() - 0.5) * 0.4, i === 1 ? 'covered' : 'wagon', rng() < 0.6, rng);
    }
    for (let k = 0; k < 3; k++) { const [cx, cz] = R4(rot, 4, -6 + k * 6); this._fCrate(x + cx, 0, z + cz, 0.7); this._fItem(x + cx, 0.7, z + cz); }
    void S;
  };
  // ---------- 위치별 위험도 (원정 · 변이체 · 보급 상자 품질) ----------
  P.fDanger = function (x, z) {
    const R = this.fRuins, D = this.fDen, C = this.fCave, Q = this.fQuarry;
    if (D && Math.hypot(x - D.x, z - D.z) < D.r + 12) return 5;
    if (R && Math.abs(x - R.x) < R.w / 2 + 8 && Math.abs(z - R.z) < R.d / 2 + 8) return 4;
    if (C && this._fTunnels && this._fTunnels.length) { const b = this._fTunnels[0].bb; if (x > b[0] - 20 && x < b[1] + 20 && z > b[2] - 20 && z < b[3] + 20) return 4; }
    if (Q && Math.hypot(x - Q.x, z - Q.z) < Q.r + 10) return 3;
    const r = Math.hypot(x, z);
    if (r < 45) return 0;
    return Math.min(3, 1 + Math.floor((r - 45) / 120));
  };
  P.fZoneName = function (x, z) {
    const R = this.fRuins, D = this.fDen, C = this.fCave, Q = this.fQuarry;
    if (D && Math.hypot(x - D.x, z - D.z) < D.r + 12) return '오크 요새';
    if (R && Math.abs(x - R.x) < R.w / 2 + 8 && Math.abs(z - R.z) < R.d / 2 + 8) return '무너진 성채 마을';
    if (C && this._fTunnels && this._fTunnels.length) { const b = this._fTunnels[0].bb; if (x > b[0] - 20 && x < b[1] + 20 && z > b[2] - 20 && z < b[3] + 20) return C.name; }
    if (Q && Math.hypot(x - Q.x, z - Q.z) < Q.r + 10) return Q.name;
    if (Math.hypot(x, z) < 45) return '목책 마을';
    let best = null, bd = 30;
    for (const Z of this.zZones || []) { if (Z.kind === 'ruins' || Z.kind === 'den' || Z.kind === 'base' || Z.kind === 'cave' || Z.kind === 'quarry') continue; const q = Math.hypot(x - Z.x, z - Z.z); if (q < bd) { bd = q; best = Z; } }
    if (best) return best.name;
    for (const m of this.fMountains || []) if (Math.hypot(x - m.x, z - m.z) < m.r * 0.7) return m.name;
    if (this.fValley && this._fMeshH && this._fMeshH(x, z) < 3) return '계곡 개울가';
    return ['', '숲 가장자리', '깊은 숲', '검은 숲'][this.fDanger(x, z)] || '숲';
  };

  // =====================================================================
  // 숲에 뒤덮인 옛 마을 폐허 — 금 간 도로 · 무너진 건물 · 녹슨 차 · 건물 사이로 자란 나무
  // =====================================================================
  P._fRuins = function (rng) {
    const S = this._sbM;
    const R = this.fRuins;
    const x0 = R.x - R.w / 2, x1 = R.x + R.w / 2, z0 = R.z - R.d / 2, z1 = R.z + R.d / 2;
    // 중세 재질: 이끼 낀 돌벽 · 목조 회벽 · 기와 · 자갈길
    const ctex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
    const vr0 = this.rng || Math.random;
    const stoneTex = ctex(256, 256, (x, W, H) => {
      x.fillStyle = '#5a564e'; x.fillRect(0, 0, W, H);
      let y = 0;
      while (y < H) {
        const rh = 22 + vr0() * 18; let xx = -vr0() * 30;
        while (xx < W) { const rw = 34 + vr0() * 40; const v = 120 + vr0() * 50 | 0; x.fillStyle = `rgb(${v},${v - 6},${v - 16})`; x.fillRect(xx + 2, y + 2, rw - 4, rh - 4); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(xx + 2, y + rh - 6, rw - 4, 4); xx += rw; }
        y += rh;
      }
      for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${60 + vr0() * 40 | 0},${90 + vr0() * 40 | 0},40,${0.15 + vr0() * 0.25})`; x.beginPath(); x.arc(vr0() * W, vr0() * H, 2 + vr0() * 9, 0, 7); x.fill(); }
    });
    const timberTex = ctex(256, 256, (x, W, H) => {
      x.fillStyle = '#ddd2b8'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(0,0,0,${vr0() * 0.05})`; x.fillRect(vr0() * W, vr0() * H, 2, 2); }
      x.fillStyle = '#4a3020';
      x.fillRect(0, 0, W, 16); x.fillRect(0, H - 16, W, 16); x.fillRect(0, 0, 16, H); x.fillRect(W / 2 - 8, 0, 16, H);
      x.save(); x.lineWidth = 13; x.strokeStyle = '#4a3020';
      x.beginPath(); x.moveTo(16, H - 16); x.lineTo(W / 2 - 8, 16); x.moveTo(W - 16, H - 16); x.lineTo(W / 2 + 8, 16); x.stroke(); x.restore();
      for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(80,100,50,${vr0() * 0.25})`; x.beginPath(); x.arc(vr0() * W, H - vr0() * 60, 2 + vr0() * 6, 0, 7); x.fill(); }
    });
    const roofTex = ctex(256, 256, (x, W, H) => {
      x.fillStyle = '#5a2a1c'; x.fillRect(0, 0, W, H);
      for (let r = 0; r < 12; r++) for (let c = 0; c < 9; c++) { const v = vr0() * 30 | 0; x.fillStyle = `rgb(${130 + v},${62 + v / 2 | 0},${42})`; x.beginPath(); x.ellipse(c * 30 + (r % 2) * 15, r * 22 + 14, 14, 11, 0, 0, Math.PI); x.fill(); }
      for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(70,100,40,${vr0() * 0.4})`; x.beginPath(); x.arc(vr0() * W, vr0() * H, 2 + vr0() * 7, 0, 7); x.fill(); }
    });
    const cobTex = ctex(256, 256, (x, W, H) => {
      x.fillStyle = '#4a463e'; x.fillRect(0, 0, W, H);
      for (let r = 0; r < 14; r++) for (let c = 0; c < 14; c++) { const v = 95 + vr0() * 45 | 0; x.fillStyle = `rgb(${v},${v - 4},${v - 12})`; x.beginPath(); x.ellipse(c * 19 + (r % 2) * 9 + 6, r * 19 + 8, 8 + vr0() * 2, 7 + vr0() * 2, vr0(), 0, 7); x.fill(); }
      for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(70,95,40,${vr0() * 0.35})`; x.beginPath(); x.arc(vr0() * W, vr0() * H, 1 + vr0() * 4, 0, 7); x.fill(); }
    });
    const mossC = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 1 }); mossC.userData.uvm = 3;     // 돌벽
    const mossB = new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.95 }); mossB.userData.uvm = 3.4; // 목조 회벽
    const roofM = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.9, side: THREE.DoubleSide }); roofM.userData.uvm = 3.5;
    const woodFloor = new THREE.MeshStandardMaterial({ map: S.hardwood.map, color: 0x9a7a5a, roughness: 0.8 }); woodFloor.userData.uvm = 2.2;
    // 덩굴: 위에서 늘어진 줄기 + 잎 무더기를 그린 투명 텍스처 (판이 아니라 잎만 보이게)
    const vineTex = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 512;
      const x = c.getContext('2d');
      const vr = this.rng || Math.random;
      const greens = ['#2f4a22', '#3c5c2a', '#4a6e30', '#56783a', '#3a5226', '#6a8a44'];
      for (let k = 0; k < 9; k++) {
        let px = 14 + vr() * 228, py = 0;
        const len = 160 + vr() * 352;
        x.strokeStyle = '#3a3020'; x.lineWidth = 2 + vr() * 2;
        x.beginPath(); x.moveTo(px, py);
        const pts = [];
        while (py < len) { px += (vr() - 0.5) * 14; px = Math.max(6, Math.min(250, px)); py += 10 + vr() * 8; x.lineTo(px, py); pts.push([px, py]); }
        x.stroke();
        for (const [qx, qy] of pts) {
          const n = qy < 120 ? 5 : qy < 300 ? 3 : 2; // 위쪽이 더 무성
          for (let i = 0; i < n; i++) {
            x.fillStyle = greens[Math.floor(vr() * greens.length)];
            const lx = qx + (vr() - 0.5) * 30, ly = qy + (vr() - 0.5) * 20, r = 4 + vr() * 6;
            x.beginPath(); x.ellipse(lx, ly, r, r * 0.7, vr() * Math.PI, 0, Math.PI * 2); x.fill();
          }
        }
      }
      // 맨 위 지붕선의 두꺼운 잎 덮개
      for (let i = 0; i < 160; i++) { x.fillStyle = greens[Math.floor(vr() * greens.length)]; x.beginPath(); x.ellipse(vr() * 256, vr() * 40, 5 + vr() * 7, 4 + vr() * 4, vr() * 3, 0, Math.PI * 2); x.fill(); }
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = 4;
      t.wrapS = THREE.RepeatWrapping;
      return t;
    })();
    const vine = new THREE.MeshStandardMaterial({ map: vineTex, alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide });
    const crack = new THREE.MeshStandardMaterial({ map: cobTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); crack.userData.uvm = 3;
    this.fRuinMats = { mossC, mossB, vine, roofM, woodFloor };
    // 길: 동서 · 남북 자갈길 (풀이 비집고 자람)
    const lines = (a0, a1) => { const out = []; const n = Math.max(2, Math.round((a1 - a0 - 50) / 66)); for (let i = 0; i <= n; i++) out.push(a0 + 25 + (a1 - a0 - 50) * i / n); return out; };
    const rx = lines(x0, x1), rz = lines(z0, z1);
    const RW = 9;
    for (const z of rz) { this._sbBox(R.x, 0.025, z, R.w, 0.04, RW, crack, { raycast: false, castShadow: false }); this._sbOccMark(x0, z - RW / 2 - 1, x1, z + RW / 2 + 1); for (let u = x0 + 10; u < x1 - 10; u += 26) this.spawnPoints.push({ x: u, y: 0, z, isRooftop: false }); }
    for (const x of rx) { this._sbBox(x, 0.027, R.z, RW, 0.04, R.d, crack, { raycast: false, castShadow: false }); this._sbOccMark(x - RW / 2 - 1, z0, x + RW / 2 + 1, z1); }
    // 도로에 갈라진 틈으로 자란 풀 · 작은 나무
    for (let k = 0; k < 70; k++) {
      const onX = rng() < 0.5;
      const x = onX ? x0 + rng() * R.w : rx[Math.floor(rng() * rx.length)] + (rng() - 0.5) * 6;
      const z = onX ? rz[Math.floor(rng() * rz.length)] + (rng() - 0.5) * 6 : z0 + rng() * R.d;
      if (rng() < 0.35) this._fTree(x, z, rng, rng() < 0.5 ? 'leaf' : 'dead', true); else this._fBush(x, z, rng);
    }
    // 버려진 수레
    for (let k = 0; k < 24; k++) {
      const onX = rng() < 0.5;
      const x = onX ? x0 + 12 + rng() * (R.w - 24) : rx[Math.floor(rng() * rx.length)] + (rng() < 0.5 ? -2.2 : 2.2);
      const z = onX ? rz[Math.floor(rng() * rz.length)] + (rng() < 0.5 ? -2.2 : 2.2) : z0 + 12 + rng() * (R.d - 24);
      const rot = (onX ? Math.PI / 2 : 0) + (rng() - 0.5) * 0.5;
      this._fCart(x, z, rot, rng() < 0.2 ? 'covered' : rng() < 0.5 ? 'wagon' : 'cart', rng() < 0.7, rng);
    }
    // 블록 (도로 사이 사각형) 마다 건물 2~4채
    const xs = [x0, ...rx, x1], zs = [z0, ...rz, z1];
    for (let i = 0; i < xs.length - 1; i++) {
      for (let j = 0; j < zs.length - 1; j++) {
        const bx0 = xs[i] + RW / 2 + 3, bx1 = xs[i + 1] - RW / 2 - 3, bz0 = zs[j] + RW / 2 + 3, bz1 = zs[j + 1] - RW / 2 - 3;
        if (bx1 - bx0 < 14 || bz1 - bz0 < 14) continue;
        const nx = Math.max(1, Math.floor((bx1 - bx0) / 15)), nz = Math.max(1, Math.floor((bz1 - bz0) / 15)); // 중세 마을: 빽빽하게
        for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
          const cx = bx0 + (a + 0.5) * (bx1 - bx0) / nx, cz = bz0 + (b + 0.5) * (bz1 - bz0) / nz;
          const r = rng();
          if (r < 0.1) continue; // 빈 터 → 숲이 차지함
          const tall = rng() < 0.12;
          const cw = (bx1 - bx0) / nx - 2.5, cd = (bz1 - bz0) / nz - 2.5;
          const w = Math.min(cw, tall ? 9 + rng() * 2 : 8 + rng() * 5), d = Math.min(cd, tall ? 9 + rng() * 2 : 7.5 + rng() * 4);
          if (tall) this._fRuinBld(cx, cz, w, d, 4 + Math.floor(rng() * 2), rng, true);
          else if (r < 0.85) this._fRuinBld(cx, cz, w, d, 1 + Math.floor(Math.pow(rng(), 1.3) * 3), rng);
          else this._fRuinShell(cx, cz, w, d, rng);
        }
      }
    }
    // 광장 우물
    { const wx = rx[Math.floor(rx.length / 2)], wz = rz[Math.floor(rz.length / 2)];
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; this._sbBox(wx + Math.cos(a) * 1.1, 0.45, wz + Math.sin(a) * 1.1, 0.7, 0.9, 0.45, mossC, { collide: k % 2 === 0 }); }
      for (const s of [-1, 1]) this._sbBox(wx + s * 1.1, 1.6, wz, 0.15, 2.2, 0.15, S.darkWood, { raycast: false });
      this._sbBox(wx, 2.75, wz, 2.6, 0.12, 0.15, S.darkWood, { raycast: false });
      const rf = this._sbRoofGeo(2.8, 2.4, 0.9, 0.1); this._batch(rf, new THREE.Matrix4().makeTranslation(wx, 2.8, wz), roofM, true); }
    this._fCityWalls(x0, x1, z0, z1, rx, rz, mossC, rng);
  };

  // 성벽: 성가퀴 · 모서리 탑 · 길이 닿는 곳마다 성문 (군데군데 무너짐)
  P._fCityWalls = function (x0, x1, z0, z1, rx, rz, stone, rng) {
    const M = 5, H = 6.5, T = 1.6, GATE = 11;
    const X0 = x0 - M, X1 = x1 + M, Z0 = z0 - M, Z1 = z1 + M;
    const tower = (x, z, s, h) => {
      this._sbBox(x, h / 2, z, s, h, s, stone, { collide: true, cover: false });
      for (let k = 0; k < 4; k++) for (let q = -1; q <= 1; q += 2) {
        const ax = k < 2 ? x + q * s * 0.3 : x + (k === 2 ? -1 : 1) * s / 2, az = k < 2 ? z + (k === 0 ? -1 : 1) * s / 2 : z + q * s * 0.3;
        this._sbBox(ax, h + 0.45, az, k < 2 ? 0.8 : 0.5, 0.9, k < 2 ? 0.5 : 0.8, stone, { raycast: false });
      }
      this._sbOccMark(x - s / 2 - 1, z - s / 2 - 1, x + s / 2 + 1, z + s / 2 + 1);
    };
    // 한 변: alongX 이면 z 고정
    const side = (alongX, fixed, a0, a1, gates) => {
      let t = a0;
      const gs = gates.map((g) => [g - GATE / 2, g + GATE / 2]).sort((p, q) => p[0] - q[0]);
      const cuts = [];
      let cur = a0;
      for (const [g0, g1] of gs) { if (g0 > cur) cuts.push([cur, g0]); cur = Math.max(cur, g1); }
      if (cur < a1) cuts.push([cur, a1]);
      for (const [c0, c1] of cuts) {
        t = c0;
        while (t < c1 - 0.1) {
          const L = Math.min(8, c1 - t);
          const r = rng();
          const h = r < 0.12 ? 0 : r < 0.3 ? 1.5 + rng() * 2.5 : H;
          if (h > 0) {
            const cx = alongX ? t + L / 2 : fixed, cz = alongX ? fixed : t + L / 2;
            this._sbBox(cx, h / 2, cz, alongX ? L : T, h, alongX ? T : L, stone, { collide: true, cover: h < 2 });
            if (h === H) for (let u = 0.6; u < L - 0.3; u += 1.6) this._sbBox(alongX ? t + u : fixed, H + 0.4, alongX ? fixed : t + u, alongX ? 0.8 : T * 0.5, 0.8, alongX ? T * 0.5 : 0.8, stone, { raycast: false });
            this._sbOccMark(cx - (alongX ? L / 2 : T), cz - (alongX ? T : L / 2), cx + (alongX ? L / 2 : T), cz + (alongX ? T : L / 2));
          } else this._fRock(alongX ? t + L / 2 : fixed, alongX ? fixed : t + L / 2, 1 + rng(), rng);
          t += L;
        }
      }
      for (const g of gates) for (const q of [-1, 1]) tower(alongX ? g + q * (GATE / 2 + 1.6) : fixed, alongX ? fixed : g + q * (GATE / 2 + 1.6), 3.2, H + 2);
    };
    side(true, Z0, X0, X1, rx); side(true, Z1, X0, X1, rx);
    side(false, X0, Z0, Z1, rz); side(false, X1, Z0, Z1, rz);
    for (const [x, z] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]]) tower(x, z, 5, H + 4);
  };

  // 서 있는 폐건물 (들어갈 수 있음 · 덩굴 · 일부 창문 뚫림)
  P._fRuinBld = function (x, z, w, d, floors, rng, keep) {
    const S = this._sbM, M = this.fRuinMats;
    const sides = ['n', 's', 'w', 'e'];
    const door = sides[Math.floor(rng() * 4)];
    // 1층집 · 탑은 돌, 나머지는 목조 회벽 (아래층 돌 느낌은 재질로)
    const wallM = keep || floors === 1 || rng() < 0.35 ? M.mossC : M.mossB;
    const pitched = !keep && rng() < 0.7;
    (this.fRuinBlds || (this.fRuinBlds = [])).push({ x, z, w, d, floors, keep: !!keep });
    const b = this._sbBld({ x, z, w, d, floors, fh: 3.4, wall: wallM, inner: S.paint[Math.floor(rng() * 6)], floor: M.woodFloor, upFloor: M.woodFloor, roofMat: M.mossC, parapet: !!keep, doors: [{ s: door, w: 1.6 }, { s: sides[(sides.indexOf(door) + 2) % 4], w: 1.4 }], win: { step: keep ? 4.2 : 3.4, w: keep ? 0.6 : 1.0, y0: 1.2, y1: 2.3 }, mm: '#6b5a40' });
    if (pitched) {
      // 박공 기와지붕 (긴 변을 따라 용마루)
      const alongX = w >= d, W = alongX ? w : d, D = alongX ? d : w;
      const rise = 2.2 + rng() * 1.4;
      const m = new THREE.Matrix4().makeTranslation(x, b.top + 0.24, z);
      if (!alongX) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
      this._batch(this._sbRoofGeo(W, D, rise, 0.5), m, M.roofM, true);
      for (const sx of [-1, 1]) {
        const gm = m.clone().multiply(new THREE.Matrix4().makeTranslation(sx * W / 2, 0, 0));
        if (sx < 0) gm.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
        this._batch(this._sbGableGeo(W, D, rise), gm, wallM, true);
      }
      if (rng() < 0.5) this._sbBox(x + (rng() - 0.5) * w * 0.4, b.top + rise * 0.7, z + (rng() - 0.5) * d * 0.3, 0.6, rise * 1.2, 0.6, M.mossC, { raycast: false }); // 굴뚝
      this._addRayAABB(x - w / 2, x + w / 2, b.top, b.top + rise, z - d / 2, z + d / 2);
    }
    if (keep) {
      // 성가퀴
      const top = b.top + 0.24 + 0.7;
      for (let u = -w / 2 + 0.5; u < w / 2; u += 1.4) for (const sz of [-1, 1]) this._sbBox(x + u, top + 0.35, z + sz * (d / 2 + 0.15), 0.7, 0.7, 0.3, M.mossC, { raycast: false });
      for (let u = -d / 2 + 0.5; u < d / 2; u += 1.4) for (const sx of [-1, 1]) this._sbBox(x + sx * (w / 2 + 0.15), top + 0.35, z + u, 0.3, 0.7, 0.7, M.mossC, { raycast: false });
    }
    // 덩굴 (지붕에서 늘어진 잎 텍스처) — 문이 있는 벽은 피함
    const back = sides[(sides.indexOf(door) + 2) % 4];
    const free = [0, 1, 2, 3].filter((k) => sides[k] !== door && sides[k] !== back);
    for (let k = 0; k < 3; k++) {
      const sd = free[Math.floor(rng() * free.length)], h = Math.min(7.8, floors * 3.4 + 0.3, 3 + rng() * floors * 3), ww = 2 + rng() * 3;
      const ox = sd < 2 ? (rng() - 0.5) * (w - ww) : (sd === 2 ? -1 : 1) * (w / 2 + 0.17);
      const oz = sd < 2 ? (sd === 0 ? -1 : 1) * (d / 2 + 0.17) : (rng() - 0.5) * (d - ww);
      const top = floors * 3.4 + 0.3; // 지붕선에서 아래로 늘어짐
      const pg = new THREE.PlaneGeometry(ww, h);
      const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * (ww / 4) + rng()); uv.setY(i, 1 - (1 - uv.getY(i)) * (h / 8)); }
      this._placeGeo(pg, x + ox, top - h / 2, z + oz, 1, 1, 1, sd < 2 ? 0 : Math.PI / 2, M.vine, false);
    }
    // 지붕 위 작은 나무 · 덤불
    if (!pitched && rng() < 0.5) this._placeGeo(this.geo.crown, x + (rng() - 0.5) * w * 0.5, b.top + 0.8, z + (rng() - 0.5) * d * 0.5, 1.2, 0.9, 1.2, rng() * 6, this._sbM.hedge, false);
    // 안쪽 잔해 · 물건 자리
    for (let f = 0; f < floors; f++) {
      const y = b.fy(f);
      this._fItem(x - w / 4, y, z + d / 5);
      if (rng() < 0.6) this._fItem(x + w / 5, y, z - d / 4);
      if (rng() < 0.5) this._sbBox(x + (rng() - 0.5) * w * 0.5, y + 0.3, z + (rng() - 0.5) * d * 0.5, 1 + rng(), 0.6, 0.8 + rng(), M.mossC, { collide: true, cover: true });
    }
  };

  // 무너진 건물 (벽 조각 · 잔해 더미 · 그 사이로 자란 나무)
  P._fRuinShell = function (x, z, w, d, rng) {
    const M = this.fRuinMats;
    this._sbBox(x, 0.08, z, w, 0.16, d, M.woodFloor, { walkable: true, raycast: false, castShadow: false });
    this._sbOccMark(x - w / 2 - 1, z - d / 2 - 1, x + w / 2 + 1, z + d / 2 + 1);
    this.sbNoGrass.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    const mat = rng() < 0.5 ? M.mossC : M.mossB;
    const walls = [[0, -d / 2, w, 0.3], [0, d / 2, w, 0.3], [-w / 2, 0, 0.3, d], [w / 2, 0, 0.3, d]];
    for (const [ox, oz, ww, dd] of walls) {
      const L = Math.max(ww, dd);
      let t = -L / 2;
      while (t < L / 2) {
        const seg = Math.min(L / 2 - t, 1.5 + rng() * 4);
        if (rng() < 0.7) {
          const h = 0.6 + rng() * 4.5;
          const cx = ww > dd ? x + ox + t + seg / 2 : x + ox, cz = ww > dd ? z + oz : z + oz + t + seg / 2;
          this._sbBox(cx, h / 2, cz, ww > dd ? seg : 0.3, h, ww > dd ? 0.3 : seg, mat, { collide: true, cover: h < 1.6 });
        }
        t += seg + (rng() < 0.3 ? 1.2 : 0);
      }
    }
    for (let k = 0; k < 4; k++) this._fRock(x + (rng() - 0.5) * w * 0.7, z + (rng() - 0.5) * d * 0.7, 0.5 + rng() * 0.8, rng);
    if (rng() < 0.7) this._fTree(x + (rng() - 0.5) * w * 0.4, z + (rng() - 0.5) * d * 0.4, rng, rng() < 0.6 ? 'leaf' : 'dead', true);
    this._fItem(x + w / 5, 0.16, z - d / 5);
    this._fItem(x - w / 5, 0.16, z + d / 5);
  };

  // =====================================================================
  // 무법자 소굴 — 녹슨 함석 담장 · 감시탑 · 판잣집 · 드럼통 불 · 차량 바리케이드
  // =====================================================================
  P._fDen = function (rng) {
    const S = this._sbM;
    const D = this.fDen;
    const cx = D.x, cz = D.z, r = D.r;
    this._sbOccMark(cx - r - 6, cz - r - 6, cx + r + 6, cz + r + 6);
    this._sbBox(cx, 0.015, cz, r * 2 + 8, 0.02, r * 2 + 8, S.dirt, { raycast: false, castShadow: false });
    this.sbNoGrass.push({ x0: cx - r - 4, x1: cx + r + 4, z0: cz - r - 4, z1: cz + r + 4 });
    const wallM = S.corr[2];
    const H = 3.2;
    // 담장 (사각형, 동쪽 · 북쪽에 출입구)
    const gaps = { e: cz - 10, n: cx + 8 };
    const seg = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
      this._sbBox((ax + bx) / 2, H / 2, (az + bz) / 2, alongX ? L : 0.15, H, alongX ? 0.15 : L, wallM, { collide: true });
      for (let t = 0; t <= L; t += 4) { const px = ax + (bx - ax) * t / L, pz = az + (bz - az) * t / L; this._sbBox(px, H / 2 + 0.2, pz, 0.18, H + 0.4, 0.18, S.darkWood, { raycast: false }); }
    };
    const x0 = cx - r, x1 = cx + r, z0 = cz - r, z1 = cz + r, G = 4;
    seg(x0, z1, x1, z1);                                  // 남
    seg(x0, z0, gaps.n - G, z0); seg(gaps.n + G, z0, x1, z0); // 북 (출입구)
    seg(x0, z0, x0, z1);                                  // 서
    seg(x1, z0, x1, gaps.e - G); seg(x1, gaps.e + G, x1, z1); // 동 (출입구)
    // 출입구 바리케이드 · 감시탑
    this._fCart(x1 + 6, gaps.e - 9, 0.4, 'wagon', false, rng);
    this._sbSandbagsAt(x1 + 4, 0, gaps.e + 7, Math.PI / 2);
    this._sbSandbagsAt(gaps.n - 9, 0, z0 - 4, 0);
    for (const [tx, tz] of [[x1 - 5, z0 + 5], [x0 + 5, z1 - 5], [x1 - 5, z1 - 5], [x0 + 5, z0 + 5]]) this._sbWatchtower(tx, tz, 6.5, S.darkWood);
    // 안쪽: 판잣집 · 텐트 · 드럼통 불 · 상자
    this.fDen.guards = [];
    const shacks = [[-28, -22, 0], [-26, 6, 1], [-6, 28, 2], [22, 26, 3], [26, -2, 3], [6, -30, 0]];
    for (const [ox, oz, rot] of shacks) {
      this._fCabin(cx + ox, cz + oz, rot, 7, 5.5, { wall: S.corr[rng() < 0.5 ? 2 : 3], inner: S.planks, roof: S.corr[2], mm: '#7f1d1d' });
      this.fDen.guards.push({ x: cx + ox + (rot % 2 ? 4.5 : 0), z: cz + oz + (rot % 2 ? 0 : 4.5) });
    }
    this._sbTent(cx - 4, cz - 8, true, 'den', rng);
    this._sbTent(cx + 8, cz + 6, false, 'den', rng);
    const fire = new THREE.MeshStandardMaterial({ color: 0xff7a20, emissive: 0xff5a10, emissiveIntensity: 2.2 });
    for (const [ox, oz] of [[0, 0], [-14, 14], [14, -14], [-16, -10], [12, 16]]) {
      this._placeGeo(this.geo.drum, cx + ox, 0.52, cz + oz, 1, 1, 1, 0, S.rust);
      this._placeGeo(this.geo.crown, cx + ox, 1.2, cz + oz, 0.28, 0.35, 0.28, rng() * 6, fire, false);
      this._addCollider(cx + ox - 0.35, cx + ox + 0.35, 0, 1.05, cz + oz - 0.35, cz + oz + 0.35, 'sandbag');
      this.fDen.guards.push({ x: cx + ox + 2, z: cz + oz + 1.5 });
    }
    for (let k = 0; k < 6; k++) { const ox = (rng() - 0.5) * r * 1.4, oz = (rng() - 0.5) * r * 1.4; this._fCrate(cx + ox, 0, cz + oz, 0.8); this._fItem(cx + ox, 0.8, cz + oz); }
    this._fAmmo(cx + 2, 0, cz - 3, true);
    this._fItem(cx + 2, 0.4, cz - 3);
    this._fCart(cx - 30, cz + 30, Math.PI / 4, 'covered', false, rng);
    this.spawnPoints.push({ x: x1 + 14, y: 0, z: gaps.e, isRooftop: false });
  };

  // =====================================================================
  // 동굴 · 갱도: 산 속으로 파고든 굴 (입구 = (x, z), dir = ±1 → x 방향으로 들어감)
  //  · 굴 안 땅 높이는 바닥(F) · 위의 산 표면은 '산 껍질' 바닥으로 따로 → 산 위를 걸어도 굴로 떨어지지 않음
  // =====================================================================
  const WT = 2.0; // 벽 두께
  P._fPlanTunnel = function (x, z, dir, len, F, style, rng) {
    const mine = style === 'mine';
    const k = len * (0.42 + rng() * 0.1);
    const loc = mine
      ? [[0, len, -2.1, 2.1], [len, len + 12, -6, 6], [k, k + 4.2, -12, -2.1], [k - 3, k + 8, -21, -12]]
      : [[0, len, -2.3, 2.3], [len, len + 16, -7.5, 7.5], [k, k + 4.6, 2.3, 12], [k - 4, k + 10, 12, 23]];
    const toW = (u0, u1, v0, v1) => { const a = x + dir * u0, b = x + dir * u1; return [Math.min(a, b), Math.max(a, b), z + v0, z + v1]; };
    const interior = loc.map((r) => toW(...r));
    const rects = loc.map(([u0, u1, v0, v1]) => toW(u0 - (u0 === 0 ? 2 : WT), u1 + WT, v0 - WT, v1 + WT));
    const bb = [Math.min(...rects.map((r) => r[0])), Math.max(...rects.map((r) => r[1])), Math.min(...rects.map((r) => r[2])), Math.max(...rects.map((r) => r[3]))];
    const T = { x, z, dir, len, F, style, Hc: mine ? 3.6 : 4.4, loc, interior, rects, bb, k };
    this._fTunnels.push(T);
    for (const r of rects) this.sbNoGrass.push({ x0: r[0], x1: r[1], z0: r[2], z1: r[3] });
    return T;
  };

  P._fBuildTunnel = function (T, rng) {
    const S = this._sbM, H = this._fMeshH;
    const mine = T.style === 'mine';
    const F = T.F, Hc = T.Hc;
    const rock = new THREE.MeshStandardMaterial({ color: mine ? 0x6e6458 : 0x5a5650, roughness: 1, flatShading: true });
    const rockD = new THREE.MeshStandardMaterial({ color: mine ? 0x4a4036 : 0x3e3b36, roughness: 1 });
    const W = (u, v) => [T.x + T.dir * u, T.z + v];
    const inside = (u, v) => T.loc.some(([u0, u1, v0, v1]) => u > u0 && u < u1 && v > v0 && v < v1);
    const box = (u0, u1, v0, v1, y0, y1, mat, o) => {
      const [a] = W(u0, 0), [b] = W(u1, 0);
      const x0 = Math.min(a, b), x1 = Math.max(a, b);
      this._sbBox((x0 + x1) / 2, (y0 + y1) / 2, T.z + (v0 + v1) / 2, x1 - x0, y1 - y0, v1 - v0, mat, o || { collide: true });
    };
    const exposedTop = F + Hc + 2.8;
    const umin = -1, umax = Math.max(...T.loc.map((r) => r[1])) + 1, vmin = Math.min(...T.loc.map((r) => r[2])) - 1, vmax = Math.max(...T.loc.map((r) => r[3])) + 1;
    // 벽: 굴 안 칸(0.5m)과 바깥 칸 경계를 따라 최대 4m 씩. 산 표면이 낮은 곳(입구 쪽)은 바깥으로 두껍고 높게 덮어 틈이 안 보이게
    const st = 0.5;
    const wall = (u0, u1, v0, v1, ou, ov) => {
      const mx = (u0 + u1) / 2 + ou * (WT + 2), mz = (v0 + v1) / 2 + ov * (WT + 2);
      const [wx, wz] = W(mx, mz);
      const mh = H(wx, wz);
      let top = F + Hc + 0.3, ext = 0;
      if (mh < exposedTop) { top = Math.max(top, mh + 0.6); ext = 3.5; }
      const tu0 = ou < 0 ? u0 - WT - ext : ou > 0 ? u1 : u0, tu1 = ou < 0 ? u0 : ou > 0 ? u1 + WT + ext : u1;
      const tv0 = ov < 0 ? v0 - WT - ext : ov > 0 ? v1 : v0, tv1 = ov < 0 ? v0 : ov > 0 ? v1 + WT + ext : v1;
      box(tu0, tu1, tv0, tv1, F - 0.6, top, rock);
    };
    // v 방향 경계 (u 를 따라 이어진 벽)
    for (let v = vmin; v <= vmax; v += st) {
      for (const side of [1, -1]) {
        let run = null;
        for (let u = umin; u <= umax + st; u += st) {
          const e = u <= umax && inside(u + st / 2, v + st / 2) && !inside(u + st / 2, v + st / 2 + side * st);
          if (e && run === null) run = u;
          if ((!e || u - run >= 4) && run !== null) { const vb = side > 0 ? v + st : v; wall(run, u, vb, vb, 0, side); run = e ? u : null; }
        }
      }
    }
    // u 방향 경계 (v 를 따라 이어진 벽) — 입구(u=0 바깥쪽)는 비움
    for (let u = umin; u <= umax; u += st) {
      for (const side of [1, -1]) {
        let run = null;
        for (let v = vmin; v <= vmax + st; v += st) {
          const inC = inside(u + st / 2, v + st / 2), out = !inside(u + st / 2 + side * st, v + st / 2);
          const mouth = side < 0 && u < 0.5;
          const e = v <= vmax && inC && out && !mouth;
          if (e && run === null) run = v;
          if ((!e || v - run >= 4) && run !== null) { const ub = side > 0 ? u + st : u; wall(ub, ub, run, v, side, 0); run = e ? v : null; }
        }
      }
    }
    // 천장 (3m 판 · 입구 쪽은 산 표면 높이까지 바위로 채움) · 바닥
    for (const [u0, u1, v0, v1] of T.loc) {
      for (let u = u0 - 0.3; u < u1 + 0.3; u += 3) for (let v = v0 - 0.3; v < v1 + 0.3; v += 3) {
        const ue = Math.min(u + 3, u1 + 0.3), ve = Math.min(v + 3, v1 + 0.3);
        const [cx, cz] = W((u + ue) / 2, (v + ve) / 2);
        const mh = H(cx, cz);
        const top = mh < exposedTop ? Math.max(F + Hc + 1.2, mh + 0.5) : F + Hc + 1.2;
        box(u, ue, v, ve, F + Hc, top, rock, { walkable: true });
      }
      box(u0, u1, v0, v1, F - 0.3, F + 0.03, rockD, { walkable: true, castShadow: false });
    }
    box(-5, 0, -4, 4, F - 0.3, F + 0.03, rockD, { walkable: true, castShadow: false }); // 입구 앞 바닥
    // 산 껍질: 굴 위 산 표면을 걷는 바닥 (굴 안에서는 너무 높아서 무시됨)
    const [bx0, bx1, bz0, bz1] = T.bb;
    const inner = T.interior;
    const skin = { minX: bx0, maxX: bx1, minZ: bz0, maxZ: bz1, maxTopY: this._fHMax, getY: (x, z) => {
      const h = H(x, z);
      if (h > F + Hc + 0.6) return h;
      for (const r of inner) if (x > r[0] - 0.3 && x < r[1] + 0.3 && z > r[2] - 0.3 && z < r[3] + 0.3) return -999; // 입구 쪽 굴 안: 산 표면이 천장보다 낮음 → 무시
      return h;
    } };
    this.walkableSurfaces.push(skin);
    this.walkGrid.insert(skin);
    // 입구 둘레 바위
    for (let k = 0; k < 14; k++) {
      const v = (k < 7 ? -1 : 1) * (Hc * 0.6 + 1.5 + rng() * 3), u = -1.5 + rng() * 4;
      const [px, pz] = W(u, v);
      const s = 1.2 + rng() * 2.2;
      this._placeGeo(this.geo.rubble, px, Math.max(F, H(px, pz)) + s * 0.2, pz, s * 1.2, s, s, rng() * 6, rock);
    }
    const it = (u, v, y = 0) => { const [px, pz] = W(u, v); this._fItem(px, F + y, pz); };
    const crate = (u, v, s) => { const [px, pz] = W(u, v); this._fCrate(px, F, pz, s); this._fItem(px, F + s, pz); };
    const room = T.loc[1], side = T.loc[3];
    const rc = (r) => [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2];
    const [ru, rv] = rc(room), [su, sv] = rc(side);
    if (mine) {
      const wood = S.darkWood, steel = S.steel;
      // 갱목 틀 (4m 마다)
      for (let u = 1; u < T.len + 10; u += 4) {
        if (!inside(u, 0)) continue;
        const hw = u > T.len ? 5.6 : 1.85;
        box(u - 0.15, u + 0.15, -hw - 0.15, -hw + 0.15, F, F + Hc, wood);
        box(u - 0.15, u + 0.15, hw - 0.15, hw + 0.15, F, F + Hc, wood);
        box(u - 0.17, u + 0.17, -hw - 0.2, hw + 0.2, F + Hc - 0.32, F + Hc, wood, { raycast: false });
        if ((u - 1) % 8 === 0) { // 등불
          const [lx, lz] = W(u + 0.25, hw - 0.4);
          this._sbBox(lx, F + 2.4, lz, 0.18, 0.26, 0.18, new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb040, emissiveIntensity: 1.6 }), { raycast: false, castShadow: false });
        }
      }
      // 입구 갱목 문틀 · 간판
      box(-0.6, 0, -2.6, -2.1, F, F + Hc + 0.4, wood); box(-0.6, 0, 2.1, 2.6, F, F + Hc + 0.4, wood);
      box(-0.7, 0.1, -2.8, 2.8, F + Hc, F + Hc + 0.6, wood);
      const [gx, gz] = W(-0.75, 0);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), this._sbSignMat('드워프 광산 · 위험', '#3a2a14', '#ffd27a'));
      sign.position.set(gx, F + Hc + 0.3, gz); sign.rotation.y = T.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      this.scene.add(sign);
      // 레일 · 침목
      for (const v of [-0.62, 0.62]) box(-6, T.len + 8, v - 0.04, v + 0.04, F + 0.03, F + 0.13, steel, { raycast: false, castShadow: false });
      for (let u = -6; u < T.len + 8; u += 1) box(u - 0.12, u + 0.12, -0.95, 0.95, F + 0.02, F + 0.08, wood, { raycast: false, castShadow: false });
      // 광차
      for (const [u, tilt] of [[T.len + 4, 0], [T.k + 2, 0.3]]) {
        box(u - 1, u + 1, -0.7, 0.7, F + 0.35, F + 1.25, S.rust || steel);
        box(u - 0.9, u + 0.9, -0.6, 0.6, F + 1.0, F + 1.3, rockD, { raycast: false });
        void tilt;
      }
      // 폭약 상자 · 물건
      const red = new THREE.MeshStandardMaterial({ color: 0x8a1e14, roughness: 0.8 });
      for (let k = 0; k < 4; k++) { const [px, pz] = W(su - 2 + k * 1.1, sv + 3); this._sbBox(px, F + 0.3, pz, 0.9, 0.6, 0.6, red, { collide: true }); }
      crate(ru + 3, rv - 3, 0.8); crate(su - 3, sv - 2, 0.7);
      it(ru - 3, rv + 3); it(su + 2, sv); it(T.len * 0.3, 1.2); it(ru, rv - 4);
    } else {
      // 종유석 (천장에 매달린 뾰족한 바위)
      const st2 = new THREE.MeshStandardMaterial({ color: 0x6a655c, roughness: 1, flatShading: true });
      for (let k = 0; k < 46; k++) {
        const r = T.loc[Math.floor(rng() * T.loc.length)];
        const u = r[0] + rng() * (r[1] - r[0]), v = r[2] + 0.5 + rng() * (r[3] - r[2] - 1);
        const [px, pz] = W(u, v), L = 0.5 + rng() * 1.6;
        const m = new THREE.Matrix4().makeRotationX(Math.PI).premultiply(new THREE.Matrix4().makeTranslation(px, F + Hc, pz)).multiply(new THREE.Matrix4().makeScale(0.25 + rng() * 0.3, L, 0.25 + rng() * 0.3)).multiply(new THREE.Matrix4().makeTranslation(0, -0.5, 0));
        this._batch(this.geo.cone, m, st2, false);
      }
      // 빛나는 버섯 · 바위 · 뼈
      const glow = new THREE.MeshStandardMaterial({ color: 0x7affd8, emissive: 0x2affb0, emissiveIntensity: 1.4, roughness: 0.6 });
      for (let k = 0; k < 40; k++) {
        const r = T.loc[Math.floor(rng() * T.loc.length)];
        const edge = rng() < 0.5;
        const u = r[0] + rng() * (r[1] - r[0]), v = edge ? (rng() < 0.5 ? r[2] + 0.4 : r[3] - 0.4) : r[2] + rng() * (r[3] - r[2]);
        const [px, pz] = W(u, v);
        if (rng() < 0.6) this._placeGeo(this.geo.crown, px, F + 0.08, pz, 0.12 + rng() * 0.12, 0.08, 0.12 + rng() * 0.12, 0, glow, false);
        else this._placeGeo(this.geo.rubble, px, F + 0.2, pz, 0.5 + rng() * 0.6, 0.4, 0.5 + rng() * 0.5, rng() * 6, rock, false);
      }
      const bone = new THREE.MeshStandardMaterial({ color: 0xd8d0bc, roughness: 0.8 });
      for (let k = 0; k < 10; k++) { const [px, pz] = W(ru + (rng() - 0.5) * 10, rv + (rng() - 0.5) * 10); this._sbBox(px, F + 0.06, pz, 0.08, 0.08, 0.5 + rng() * 0.3, bone, { raycast: false, castShadow: false }); }
      crate(ru + 4, rv + 4, 0.8); crate(su, sv + 3, 0.7); crate(ru - 4, rv - 5, 0.7);
      it(ru, rv); it(su - 3, sv - 2); it(T.len * 0.5, -1.5); it(T.len * 0.2, 1.5); it(ru + 5, rv - 2);
    }
    this.spawnPoints.push({ x: W(-8, 0)[0], y: F, z: T.z, isRooftop: false });
    this.coverPoints.push({ x: W(ru, rv)[0], y: F, z: T.z + rv, radius: 3 });
  };

  // =====================================================================
  // 버려진 채석장 — 계단식 구덩이 · 굴착기 · 덤프트럭 · 컨베이어 · 분쇄동 · 갱도 입구
  //  (지형에 맞춰 올려 세우는 단계에서 호출 · y 는 그 자리 땅 기준)
  // =====================================================================
  P._fQuarry = function (rng) {
    const S = this._sbM, Q = this.fQuarry, H = this._fMeshH;
    const yellow = new THREE.MeshStandardMaterial({ color: 0xc9971e, roughness: 0.6, metalness: 0.2 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.8 });
    const gravel = S.gravel || S.rock;
    this._sbOccMark(Q.x - Q.r - 6, Q.z - Q.r - 6, Q.x + Q.r + 6, Q.z + Q.r + 6);
    // 나무 기중기 · 광석 수레 (구덩이 바닥)
    const ex = Q.x - 9, ez = Q.z + 7;
    this._fCrane(ex, ez, 0.3);
    for (let k = 0; k < 3; k++) this._fCart(Q.x + 6 + k * 2.2, Q.z - 8 + k * 1.2, 0.6, 'ore', k === 2, rng);
    // 돌무더기 · 자갈 언덕
    for (let k = 0; k < 9; k++) {
      const a = rng() * Math.PI * 2, r = 6 + rng() * 14;
      const x = Q.x + Math.cos(a) * r, z = Q.z + Math.sin(a) * r;
      if (Math.hypot(x - ex, z - ez) < 6 || Math.hypot(x - Q.x - 8, z - Q.z + 8) < 6 || (x > Q.x + 14 && Math.abs(z - Q.z) < 6)) continue;
      if (rng() < 0.5) this._fRock(x, z, 1 + rng() * 1.6, rng);
      else { const s = 2 + rng() * 2.5; this._placeGeo(this.geo.cone, x, 0, z, s, s * 0.55, s, rng() * 6, gravel); this._addCollider(x - s * 0.55, x + s * 0.55, 0, s * 0.5, z - s * 0.55, z + s * 0.55, 'wall'); this._addRayAABB(x - s * 0.5, x + s * 0.5, 0, s * 0.45, z - s * 0.5, z + s * 0.5); this.coverPoints.push({ x, y: 0, z, radius: s + 0.6 }); }
    }
    // 계단 단마다 바위 · 물건
    for (const [r, n] of [[30, 6], [41, 7], [52, 8]]) {
      for (let k = 0; k < n; k++) {
        const a = rng() * Math.PI * 2, x = Q.x + Math.cos(a) * r, z = Q.z + Math.sin(a) * r;
        if (x > Q.x + 14 && Math.abs(z - Q.z) < 8) continue;
        if (rng() < 0.6) this._fRock(x, z, 0.6 + rng(), rng); else { this._fCrate(x, 0, z, 0.7); this._fItem(x, 0.7, z); }
      }
    }
    // 가장자리: 분쇄동 · 현장 사무실 · 조명탑 · 울타리
    const rimA = Math.PI * 0.85, bx = Q.x + Math.cos(rimA) * (Q.r + 8), bz = Q.z + Math.sin(rimA) * (Q.r + 8);
    const b = this._sbBld({ x: bx, z: bz, w: 12, d: 9, floors: 2, fh: 3.6, wall: S.corr[1], inner: S.corr[0], floor: S.concrete, upFloor: S.concrete, roofMat: S.corr[2], doors: [{ s: 'e', w: 2.4 }, { s: 'w', w: 1.4 }], win: { step: 4, w: 1.4 }, mm: '#9a7a3a', parapet: false });
    this._fItem(bx - 2, b.y0 + 0.16, bz); this._fItem(bx + 2, b.fy(1), bz - 2);
    this._sbBox(bx + 8, 4.5, bz, 4, 3, 4, S.rust || S.steel, { collide: true }); // 깔때기
    for (const [ox, oz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) this._sbBox(bx + 8 + ox, 1.5, bz + oz, 0.25, 3, 0.25, S.steel, { collide: true });
    const oa = Math.PI * 1.25, ox2 = Q.x + Math.cos(oa) * (Q.r + 7), oz2 = Q.z + Math.sin(oa) * (Q.r + 7);
    this._fCabin(ox2, oz2, 1, 7, 4, { wall: S.corr[3], inner: S.planks, roof: S.corr[2], mm: '#9a7a3a' });
    this._fTable(ox2, 0.16, oz2, 1.4, 0.8, S.cabWood || S.planks);
    // 횃불 기둥
    const lightM = new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff7a10, emissiveIntensity: 1.6 });
    for (const a of [0.2, 1.9, 3.4, 4.6]) {
      const x = Q.x + Math.cos(a) * (Q.r + 3), z = Q.z + Math.sin(a) * (Q.r + 3);
      this._sbBox(x, 1.6, z, 0.18, 3.2, 0.18, S.darkWood, { collide: true });
      this._sbBox(x, 3.35, z, 0.3, 0.3, 0.3, lightM, { raycast: false, castShadow: false });
    }
    for (let a = 0; a < Math.PI * 2; a += 0.12) {
      if (Math.abs(a - rimA) < 0.3 || Math.abs(a - oa) < 0.25 || Math.abs(a - Math.PI * 1.0) < 0.12) continue;
      const x = Q.x + Math.cos(a) * (Q.r + 0.5), z = Q.z + Math.sin(a) * (Q.r + 0.5);
      this._sbBox(x, 0.6, z, 0.1, 1.2, 0.1, S.darkWood, { raycast: false });
    }
    // 컨베이어 (구덩이 바닥 → 분쇄동 깔때기): 높이를 직접 정함
    this._noLift = true;
    try {
      const x0 = Q.x + Math.cos(rimA) * 14, z0 = Q.z + Math.sin(rimA) * 14, y0 = H(x0, z0) + 1.2;
      const x1 = bx + 8, z1 = bz, y1 = H(x1, z1) + 6.2;
      this._sbBeam(x0, y0, z0, x1, y1, z1, 0.9, this._fWoodM || dark, true); // 나무 활송로
      for (let t = 0.1; t < 1; t += 0.15) {
        const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t, g = H(x, z);
        if (y - g > 0.6) this._sbBox(x, (g + y) / 2, z, 0.25, y - g, 0.25, S.steel, { collide: true });
      }
    } finally { this._noLift = false; }
    this.spawnPoints.push({ x: Q.x, y: 0, z: Q.z + 12, isRooftop: false });
    this.coverPoints.push({ x: ex, y: 0, z: ez, radius: 3 });
  };
})();
