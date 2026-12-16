window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 나뭇잎 · 풀
//  - 나뭇잎: 잎 하나하나를 그린 잔가지 텍스처를 붙인 카드 수십 장으로 수관(樹冠)을 만듦 (원뿔/공 모양 대신)
//  - 침엽수: 바늘잎 가지 카드를 층층이 원뿔 형태로
//  - 풀: 플레이어 주변에 입체 풀포기를 깔고 바람에 흔들림 (멀어지면 앞쪽으로 다시 깔림)
// =====================================================================
(function () {
  const F = {};
  const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---------- 알파 커버리지 보존 밉맵 ----------
  // alphaTest 를 쓰는 잎·풀 텍스처는 보통 밉맵에서 알파가 평균되어 옅어지고, 멀리서는 기준값 아래로 떨어져
  // 잎이 통째로 사라진다(나무가 앙상해지고 풀이 듬성해 보임). 단계마다 알파를 키워 "보이는 면적"을 원본과 같게 맞춘다.
  F.coverageMips = function (tex, cut) {
    const src = tex.image;
    if (!src || !src.width) return tex;
    const cover = (d, k) => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] * k > cut * 255) n++; return n / (d.length / 4); };
    const base = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
    const want = cover(base, 1);
    const mips = [src];
    let prev = src, w = src.width, h = src.height;
    while (w > 1 || h > 1) {
      w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d');
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(prev, 0, 0, w, h);
      const img = x.getImageData(0, 0, w, h), d = img.data;
      // 알파 배율 k 를 이분 탐색: 기준값을 넘는 픽셀 비율이 원본과 같아지도록
      let lo = 1, hi = 8;
      for (let it = 0; it < 14; it++) { const mid = (lo + hi) / 2; if (cover(d, mid) < want) lo = mid; else hi = mid; }
      const k = (lo + hi) / 2;
      for (let i = 0; i < d.length; i += 4) {
        // 반투명 가장자리의 색이 검게 번지지 않게: 알파로 미리 곱해진 색을 되돌림
        const a = d[i + 3];
        if (a > 0 && a < 255) { const u = 255 / a; d[i] = Math.min(255, d[i] * u); d[i + 1] = Math.min(255, d[i + 1] * u); d[i + 2] = Math.min(255, d[i + 2] * u); }
        d[i + 3] = Math.min(255, a * k);
      }
      x.putImageData(img, 0, 0);
      mips.push(c); prev = c;
    }
    tex.mipmaps = mips;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  // ---------- 잎 가지 텍스처 ----------
  // kind: 'oak' (갈래진 참나무잎) · 'birch' (작고 둥근 잎) · 'dark' (짙은 활엽) · 'autumn'
  F.leafTexture = function (kind = 'oak') {
    F._tex = F._tex || {};
    if (F._tex[kind]) return F._tex[kind];
    const S = 256;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const x = c.getContext('2d');
    const rnd = rngOf(kind.length * 977 + 13);
    const pal = {
      oak: [[96, 128, 44], [120, 150, 52], [70, 100, 38], [150, 170, 70], [58, 84, 32]],
      birch: [[110, 146, 52], [132, 166, 62], [86, 120, 44], [160, 180, 80]],
      dark: [[52, 82, 36], [64, 96, 40], [44, 70, 32], [80, 110, 46]],
      autumn: [[170, 120, 40], [190, 150, 50], [150, 90, 34], [120, 110, 40]]
    }[kind] || [[90, 120, 44]];
    // 잔가지: 아래 가운데에서 위 · 옆으로 뻗음
    const twigs = [];
    const branch = (x0, y0, ang, len, depth) => {
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      x.strokeStyle = 'rgba(70,52,34,0.95)';
      x.lineWidth = Math.max(1, 3.2 - depth);
      x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + (rnd() - 0.5) * 14, (y0 + y1) / 2, x1, y1); x.stroke();
      twigs.push([x0, y0, x1, y1]);
      if (depth < 3) for (let k = 0; k < 2; k++) branch(x0 + (x1 - x0) * (0.4 + rnd() * 0.5), y0 + (y1 - y0) * (0.4 + rnd() * 0.5), ang + (rnd() - 0.5) * 1.6, len * (0.5 + rnd() * 0.25), depth + 1);
    };
    for (let k = 0; k < 3; k++) branch(S / 2 + (rnd() - 0.5) * 30, S - 4, -Math.PI / 2 + (rnd() - 0.5) * 1.3, S * 0.42, 0);
    // 잎 하나 그리기
    const leaf = (cx, cy, ang, L) => {
      const col = pal[Math.floor(rnd() * pal.length)];
      const sh = 0.8 + rnd() * 0.4;
      x.save();
      x.translate(cx, cy);
      x.rotate(ang);
      const W = kind === 'birch' ? L * 0.62 : L * 0.5;
      const g = x.createLinearGradient(-W, 0, W, 0);
      g.addColorStop(0, `rgb(${col[0] * sh * 0.78 | 0},${col[1] * sh * 0.78 | 0},${col[2] * sh * 0.7 | 0})`);
      g.addColorStop(0.5, `rgb(${Math.min(255, col[0] * sh * 1.08) | 0},${Math.min(255, col[1] * sh * 1.08) | 0},${col[2] * sh | 0})`);
      g.addColorStop(1, `rgb(${col[0] * sh * 0.85 | 0},${col[1] * sh * 0.85 | 0},${col[2] * sh * 0.75 | 0})`);
      x.fillStyle = g;
      x.beginPath();
      const N = 26;
      for (let i = 0; i <= N; i++) {
        const t = i / N;               // 잎자루(0) → 잎끝(1) → 다시 잎자루
        const a = t * Math.PI * 2;
        const along = (1 - Math.cos(a)) / 2;   // 0 → 1 → 0
        const side = Math.sin(a) >= 0 ? 1 : -1;
        let w = Math.sin(along * Math.PI) * W * (kind === 'birch' ? 1 : 0.9);
        if (kind === 'oak' || kind === 'autumn') w *= 0.72 + 0.28 * Math.abs(Math.sin(along * Math.PI * 4.5)); // 갈래(결각)
        else w *= 0.94 + 0.06 * Math.sin(along * Math.PI * 14); // 톱니
        const px = side * w, py = -along * L;
        if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.closePath();
      x.fill();
      // 잎맥
      x.strokeStyle = 'rgba(210,225,150,0.35)';
      x.lineWidth = 1;
      x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -L * 0.92); x.stroke();
      x.restore();
    };
    const n = kind === 'birch' ? 150 : 95;
    for (let i = 0; i < n; i++) {
      const tw = twigs[Math.floor(rnd() * twigs.length)];
      const t = 0.25 + rnd() * 0.75;
      const px = tw[0] + (tw[2] - tw[0]) * t, py = tw[1] + (tw[3] - tw[1]) * t;
      const ang = Math.atan2(tw[3] - tw[1], tw[2] - tw[0]) + Math.PI / 2 + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.9);
      leaf(px, py, ang, (kind === 'birch' ? 16 : 26) * (0.7 + rnd() * 0.5));
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    F.coverageMips(tex, 0.42);
    F._tex[kind] = tex;
    return tex;
  };

  // 바늘잎(침엽수) 가지 텍스처
  F.needleTexture = function () {
    if (F._needle) return F._needle;
    const S = 256;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const x = c.getContext('2d');
    const rnd = rngOf(4242);
    for (let b = 0; b < 4; b++) {
      const y0 = 40 + b * 52 + rnd() * 10;
      // 아래로 처지는 가지 줄기
      const pts = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([10 + t * (S - 20), y0 + Math.sin(t * Math.PI) * -10 + t * t * 18]); }
      x.strokeStyle = 'rgb(70,52,36)'; x.lineWidth = 2.5;
      x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke();
      for (let i = 0; i < 260; i++) {
        const t = rnd();
        const k = Math.min(11, Math.floor(t * 12));
        const p = pts[k];
        const len = (6 + rnd() * 10) * (1 - t * 0.4);
        const a = (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.9) + 0.25;
        const g = 60 + rnd() * 50;
        x.strokeStyle = `rgb(${g * 0.45 | 0},${g | 0},${g * 0.5 | 0})`;
        x.lineWidth = 1.3;
        x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + Math.cos(a + 0.3) * len, p[1] + Math.sin(a) * len); x.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    F.coverageMips(tex, 0.42);
    F._needle = tex;
    return tex;
  };

  // 잎 재질: alphaTest + 그림자도 잎 모양대로
  F.leafMaterial = function (kind, tint = 0xffffff) {
    F._mats = F._mats || {};
    const key = `${kind}|${tint}`;
    if (F._mats[key]) return F._mats[key];
    const map = kind === 'needle' ? F.needleTexture() : F.leafTexture(kind);
    const m = new THREE.MeshStandardMaterial({ map, color: tint, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
    m.userData.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42, side: THREE.DoubleSide });
    F._mats[key] = m;
    return m;
  };

  // 카드 여러 장을 하나의 지오메트리로 (법선은 수관 중심에서 바깥쪽 → 부드럽게 빛을 받음)
  const cardsGeo = (cards) => {
    const pos = [], nor = [], uv = [], idx = [];
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), n = new THREE.Vector3();
    for (const cd of cards) {
      q.setFromEuler(new THREE.Euler(cd.rx, cd.ry, cd.rz, 'YXZ'));
      const base = pos.length / 3;
      const corners = [[-0.5, -0.5, 0, 0], [0.5, -0.5, 1, 0], [0.5, 0.5, 1, 1], [-0.5, 0.5, 0, 1]];
      for (const [cx, cy, u, w] of corners) {
        v.set(cx * cd.w, cy * cd.h, 0).applyQuaternion(q).add(cd.p);
        pos.push(v.x, v.y, v.z);
        n.copy(v).sub(cd.c || new THREE.Vector3()).normalize();
        n.y = n.y * 0.7 + 0.45; // 위쪽이 밝게
        n.normalize();
        nor.push(n.x, n.y, n.z);
        uv.push(u, w);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };

  // 활엽 수관 (반지름 1 의 타원체 안, 중심 = 원점). 모양 변형 몇 가지를 캐시
  F.crownGeo = function (variant = 0) {
    F._crowns = F._crowns || {};
    if (F._crowns[variant]) return F._crowns[variant];
    const rnd = rngOf(1000 + variant * 31);
    const cards = [];
    const N = 36;
    for (let i = 0; i < N; i++) {
      // 바깥 껍질 쪽에 많이 (속이 꽉 찬 덩어리처럼 보이게), 아래는 살짝 평평
      const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2;
      const r = 0.45 + Math.pow(rnd(), 0.5) * 0.6;
      const s = Math.sqrt(1 - u * u);
      const p = new THREE.Vector3(Math.cos(th) * s * r, u * r * 0.85, Math.sin(th) * s * r);
      if (p.y < -0.45) p.y = -0.45 + (p.y + 0.45) * 0.3;
      const out = Math.atan2(p.x, p.z);
      const size = 0.85 + rnd() * 0.5;
      cards.push({ p, w: size, h: size, ry: out + (rnd() - 0.5) * 1.2, rx: (rnd() - 0.5) * 1.4 - 0.25, rz: rnd() * Math.PI * 2 });
    }
    const g = cardsGeo(cards);
    F._crowns[variant] = g;
    return g;
  };

  // 침엽수 (원점 = 밑동 기준 높이 0 ~ 1, 아래 반지름 1)
  F.coniferGeo = function () {
    if (F._conifer) return F._conifer;
    const rnd = rngOf(777);
    const cards = [];
    const tiers = 9;
    for (let t = 0; t < tiers; t++) {
      const y = 0.08 + (t / tiers) * 0.88;
      const rad = (1 - y) * 1.05 + 0.05;
      const n = Math.max(4, Math.round(rad * 9));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd() * 0.5;
        const p = new THREE.Vector3(Math.sin(a) * rad * 0.55, y, Math.cos(a) * rad * 0.55);
        cards.push({ p, c: new THREE.Vector3(0, y, 0), w: rad * 1.15 + 0.15, h: 0.32 + rad * 0.15, ry: a + Math.PI / 2, rx: 0.35 + rnd() * 0.2, rz: (rnd() - 0.5) * 0.3 });
      }
    }
    F._conifer = cardsGeo(cards);
    return F._conifer;
  };

  // =====================================================================
  // 입체 풀밭: 플레이어 주변 칸(tile)마다 풀포기를 깔고, 멀어진 칸은 앞쪽 새 칸으로 옮겨 씀
  // =====================================================================
  function grassTexture(flowers) {
    const W = 128, H = 128;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    const rnd = rngOf(flowers ? 99 : 55);
    for (let i = 0; i < 70; i++) {
      const bx = 4 + rnd() * (W - 8);
      const h = H * (0.45 + rnd() * 0.55);
      const lean = (rnd() - 0.5) * 30;
      const w = 2 + rnd() * 2.6;
      const g = x.createLinearGradient(0, H, 0, H - h);
      const gr = 70 + rnd() * 60;
      g.addColorStop(0, `rgb(${gr * 0.35 | 0},${gr * 0.62 | 0},${gr * 0.25 | 0})`);
      g.addColorStop(0.6, `rgb(${gr * 0.7 | 0},${gr | 0},${gr * 0.38 | 0})`);
      g.addColorStop(1, `rgb(${Math.min(255, gr * 1.15) | 0},${Math.min(255, gr * 1.25) | 0},${gr * 0.55 | 0})`);
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(bx - w, H);
      x.quadraticCurveTo(bx - w * 0.5 + lean * 0.4, H - h * 0.5, bx + lean, H - h);
      x.quadraticCurveTo(bx + w * 0.5 + lean * 0.4, H - h * 0.5, bx + w, H);
      x.closePath();
      x.fill();
    }
    if (flowers) {
      // 민들레 홀씨 · 노란 꽃 · 흰 들꽃
      for (let i = 0; i < 7; i++) {
        const fx = 12 + rnd() * (W - 24), fy = 14 + rnd() * 50;
        x.strokeStyle = 'rgb(80,110,50)'; x.lineWidth = 1.5;
        x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + (rnd() - 0.5) * 6, H); x.stroke();
        const kind = rnd();
        if (kind < 0.45) {
          const g = x.createRadialGradient(fx, fy, 0, fx, fy, 7);
          g.addColorStop(0, 'rgba(255,255,250,1)'); g.addColorStop(0.7, 'rgba(240,240,232,0.85)'); g.addColorStop(1, 'rgba(240,240,232,0)');
          x.fillStyle = g; x.beginPath(); x.arc(fx, fy, 7, 0, Math.PI * 2); x.fill();
        } else if (kind < 0.75) {
          x.fillStyle = '#f2c230'; x.beginPath(); x.arc(fx, fy, 4, 0, Math.PI * 2); x.fill();
        } else {
          x.fillStyle = '#f4f4ee';
          for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; x.beginPath(); x.ellipse(fx + Math.cos(a) * 3, fy + Math.sin(a) * 3, 2.6, 1.4, a, 0, Math.PI * 2); x.fill(); }
          x.fillStyle = '#e8b820'; x.beginPath(); x.arc(fx, fy, 1.8, 0, Math.PI * 2); x.fill();
        }
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    F.coverageMips(t, 0.45);
    return t;
  }

  function tuftGeo() {
    const pos = [], nor = [], uv = [], idx = [];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI;
      const dx = Math.cos(a) * 0.32, dz = Math.sin(a) * 0.32;
      const base = pos.length / 3;
      // 아래 · 가운데 · 위 3줄 (위로 갈수록 바람에 휨)
      for (let r = 0; r <= 2; r++) {
        const y = (r / 2) * 0.5;
        for (const s of [-1, 1]) {
          pos.push(dx * s, y, dz * s);
          nor.push(0, 1, 0);
          uv.push(s < 0 ? 0 : 1, r / 2);
        }
      }
      for (let r = 0; r < 2; r++) {
        const o = base + r * 2;
        idx.push(o, o + 1, o + 3, o, o + 3, o + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }

  // fade = [나타나기 시작, 다 나타남, 사라지기 시작, 다 사라짐] (카메라와의 거리, m) — 가까운 풀밭과 먼 풀밭이 겹치지 않게 서로 이어 줌
  function windMaterial(map, shared, fade) {
    const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, metalness: 0 });
    const fv = new THREE.Vector4(...(fade || [-2, -1, 1e5, 2e5]));
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = shared;
      sh.uniforms.uFade = { value: fv };
      sh.vertexShader = 'uniform float uTime;\nuniform vec4 uFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 wp0 = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          vec3 wp0 = vec3(0.0);
        #endif
        float camD = distance(wp0.xz, cameraPosition.xz);
        float fadeK = smoothstep(uFade.x, uFade.y, camD) * (1.0 - smoothstep(uFade.z, uFade.w, camD));
        float bend = position.y * position.y * 3.2;
        float gust = sin(uTime * 1.3 + wp0.x * 0.07 + wp0.z * 0.05) * 0.5 + 0.5;
        transformed.x += (sin(uTime * 2.1 + wp0.x * 0.5 + wp0.z * 0.3) * 0.05 + gust * 0.07) * bend;
        transformed.z += cos(uTime * 1.7 + wp0.z * 0.45) * 0.04 * bend;
        transformed *= fadeK;`);
    };
    return m;
  }

  class GrassField {
    // opts: { isGrass(x,z) → 높이(y) 또는 null, tile, radius(칸 수), perTile }
    constructor(scene, opts) {
      this.scene = scene;
      this.isGrass = opts.isGrass;
      this.tile = opts.tile || 8;
      this.R = opts.radius || 4;
      this.perTile = opts.perTile || 120;
      this.flowerPer = opts.flowerPer || 6;
      this.scale = opts.scale || 1;
      this.density = 1;   // 그래픽 품질: 칸마다 실제로 깔 풀포기 비율
      this.enabled = true;
      const side = this.R * 2 + 1;
      this.slots = side * side;
      this.time = { value: 0 };
      const geo = tuftGeo();
      this.mesh = new THREE.InstancedMesh(geo, windMaterial(grassTexture(false), this.time, opts.fade), this.slots * this.perTile);
      this.flowers = new THREE.InstancedMesh(geo, windMaterial(grassTexture(true), this.time, opts.fade), this.slots * Math.max(1, this.flowerPer));
      for (const m of [this.mesh, this.flowers]) {
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.receiveShadow = true;
        m.castShadow = false;
        m.frustumCulled = false;
        m.userData.noAerial = true;
        scene.add(m);
      }
      this.slotTile = new Array(this.slots).fill(null);
      this.center = null;
      this._m = new THREE.Matrix4();
      this._q = new THREE.Quaternion();
      this._e = new THREE.Euler();
      this._v = new THREE.Vector3();
      this._s = new THREE.Vector3();
      this._c = new THREE.Color();
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < this.mesh.count; i++) { this.mesh.setMatrixAt(i, zero); this.mesh.setColorAt(i, this._c.setRGB(1, 1, 1)); }
      for (let i = 0; i < this.flowers.count; i++) { this.flowers.setMatrixAt(i, zero); this.flowers.setColorAt(i, this._c.setRGB(1, 1, 1)); }
    }

    _fill(slot, tx, tz) {
      const rnd = rngOf((tx * 73856093) ^ (tz * 19349663) ^ (this.T_SEED || 0));
      const T = this.tile;
      const fill = (mesh, base, n, sMin, sMax) => {
        for (let k = 0; k < n; k++) {
          const x = (tx + rnd()) * T, z = (tz + rnd()) * T;
          const y = this.isGrass(x, z);
          const rot = rnd() * Math.PI * 2;
          const sc = (sMin + rnd() * (sMax - sMin)) * this.scale;
          const shade = 0.72 + rnd() * 0.42;
          if (y == null) this._m.makeScale(0, 0, 0);
          else {
            this._q.setFromEuler(this._e.set((rnd() - 0.5) * 0.25, rot, (rnd() - 0.5) * 0.25));
            this._m.compose(this._v.set(x, y - 0.02, z), this._q, this._s.set(sc, sc * (0.8 + rnd() * 0.6), sc));
          }
          mesh.setMatrixAt(base + k, this._m);
          mesh.setColorAt(base + k, this._c.setRGB(shade * (0.92 + rnd() * 0.12), shade, shade * (0.85 + rnd() * 0.2)));
        }
      };
      fill(this.mesh, slot * this.perTile, this.perTile, 0.75, 1.5);
      fill(this.flowers, slot * this.flowerPer, this.flowerPer, 0.8, 1.2);
      // 품질을 낮추면 칸마다 앞쪽 일부만 남기고 나머지는 크기 0 (같은 자리가 유지되어 깜빡이지 않음)
      if (this.density < 1) {
        const zero = this._m.makeScale(0, 0, 0);
        const keep = Math.round(this.perTile * this.density), keepF = Math.round(this.flowerPer * this.density);
        for (let k = keep; k < this.perTile; k++) this.mesh.setMatrixAt(slot * this.perTile + k, zero);
        for (let k = keepF; k < this.flowerPer; k++) this.flowers.setMatrixAt(slot * this.flowerPer + k, zero);
      }
      this.slotTile[slot] = `${tx},${tz}`;
    }

    // 그래픽 품질 바꾸기: 풀 밀도(0~1)와 켜고 끄기 — 다음 update 때 모든 칸을 다시 깐다
    setQuality(density, enabled = true) {
      this.density = density;
      this.enabled = enabled;
      for (const m of [this.mesh, this.flowers]) m.visible = enabled;
      this.slotTile.fill(null);
      this.center = null;
    }

    update(dt, playerPos) {
      if (!this.enabled) return;
      this.time.value += dt;
      const T = this.tile;
      const cx = Math.floor(playerPos.x / T), cz = Math.floor(playerPos.z / T);
      const key = `${cx},${cz}`;
      if (key === this.center) return;
      this.center = key;
      const need = new Map();
      for (let dz = -this.R; dz <= this.R; dz++) for (let dx = -this.R; dx <= this.R; dx++) need.set(`${cx + dx},${cz + dz}`, [cx + dx, cz + dz]);
      const free = [];
      for (let s = 0; s < this.slots; s++) {
        const t = this.slotTile[s];
        if (t && need.has(t)) need.delete(t);
        else free.push(s);
      }
      let changed = false;
      for (const [, [tx, tz]] of need) {
        const s = free.pop();
        if (s == null) break;
        this._fill(s, tx, tz);
        changed = true;
      }
      if (changed) {
        for (const m of [this.mesh, this.flowers]) {
          m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
        }
      }
    }

    dispose() {
      for (const m of [this.mesh, this.flowers]) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
    }
  }
  F.GrassField = GrassField;

  window.UrbanFPS.Foliage = F;
})();
