window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 사격장 옆 CQB 훈련장 (킬하우스)
//  · 사선 뒤쪽 오른편 둑 사이 통로로 들어감
//  · 지붕 없는 방 구조 + 벽 위 관측 통로(캣워크) · 계단 · 철골 지붕틀
//  · 맵 3종 (입구 콘솔에서 F로 교체): A 킬하우스 / B 사무실 / C 창고
//  · 방마다 종이 표적(문 쪽을 바라봄) · 소품(가구 · 상자 · 드럼통 등)
// =====================================================================
(function () {
  const RM = window.UrbanFPS.RangeManager;
  if (!RM) return;
  const RX = 1100;
  const RZ = 150;

  // 건물(로컬 u,v → 월드 x = BX + u, z = BZ + v)
  const BX = RX + 46;
  const BZ = RZ - 30;
  const W = 44;
  const D = 36;
  const WALL_H = 2.5;
  const WALK_Y = 2.62; // 캣워크 바닥 높이
  const DOOR = 1.05;

  // 이동 가능 구역 (사격장 본 구역 · 통로 · CQB 마당)
  const YARD = { minX: RX + 38.5, maxX: RX + 95.5, minZ: RZ - 35.5, maxZ: RZ + 13.5 };
  const CORRIDOR = { minX: RX + 30, maxX: RX + 39, minZ: RZ + 3.8, maxZ: RZ + 12.2 };
  const MAIN = { minX: RX - 30.5, maxX: RX + 30.5, minZ: RZ - 324, maxZ: RZ + 13.5 };
  RM.CQB_AREAS = [MAIN, CORRIDOR, YARD];

  const LAYOUTS = [
    {
      key: 'A', name: '킬하우스', seed: 11, theme: 'killhouse', extraDoor: 0.35,
      cu: [0, 11, 22, 33, 44], cv: [0, 12, 24, 36], merge: [],
      entrances: [['W', 0], ['W', 2], ['S', 1], ['E', 1], ['N', 2]],
      walks: [['h', 12, -1.6, 44], ['h', 24, -1.6, 44], ['v', 22, 0, 36]]
    },
    {
      key: 'B', name: '사무실', seed: 23, theme: 'office', extraDoor: 0.15,
      cu: [0, 9, 16, 22, 29, 36, 44], cv: [0, 11, 15, 25, 36],
      merge: [[[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1]]], // 가운데 복도
      entrances: [['W', 1], ['E', 1], ['S', 2], ['N', 4]],
      walks: [['h', 11, -1.6, 44], ['h', 25, -1.6, 44], ['v', 22, 0, 36]]
    },
    {
      key: 'C', name: '창고', seed: 37, theme: 'warehouse', extraDoor: 0.3,
      cu: [0, 14, 26, 44], cv: [0, 9, 20, 36],
      merge: [[[1, 1], [2, 1], [1, 2], [2, 2]]], // 큰 창고 홀
      entrances: [['W', 0], ['W', 2], ['N', 2], ['E', 2]],
      walks: [['h', 9, -1.6, 44], ['v', 26, 0, 36]]
    }
  ];

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 여러 상자를 재질별로 한 지오메트리로 합침 (그리기 호출 절약)
  class Batch {
    constructor() { this.map = new Map(); }
    box(mat, w, h, d, x, y, z, ry = 0) {
      const g = new THREE.BoxGeometry(w, h, d);
      if (ry) g.rotateY(ry);
      g.translate(x, y, z);
      this.add(mat, g);
    }
    cyl(mat, rt, rb, h, x, y, z, seg = 12) {
      const g = new THREE.CylinderGeometry(rt, rb, h, seg);
      g.translate(x, y, z);
      this.add(mat, g);
    }
    add(mat, g) {
      if (!this.map.has(mat)) this.map.set(mat, []);
      this.map.get(mat).push(g.index ? g.toNonIndexed() : g);
    }
    flush(parent, shadow = true) {
      for (const [mat, list] of this.map) {
        let n = 0;
        for (const g of list) n += g.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
        let o = 0;
        for (const g of list) {
          pos.set(g.attributes.position.array, o * 3);
          nor.set(g.attributes.normal.array, o * 3);
          if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
          o += g.attributes.position.count;
          g.dispose();
        }
        const bg = new THREE.BufferGeometry();
        bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        bg.computeBoundingSphere();
        const m = new THREE.Mesh(bg, mat);
        m.castShadow = shadow;
        m.receiveShadow = true;
        parent.add(m);
      }
      this.map.clear();
    }
  }

  // 길이에 맞춰 텍스처가 늘어나지 않게 UV를 실제 크기(m) 비율로
  function scaledBox(w, h, d, su, sv) {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const nrm = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i));
      const across = nx > 0.5 ? d : w; // 면의 가로 길이
      const up = ny > 0.5 ? d : h;
      uv.setXY(i, uv.getX(i) * across / su, uv.getY(i) * up / sv);
    }
    return g;
  }

  Object.assign(RM.prototype, {
    _cqbMaterials() {
      if (this._cqbM) return this._cqbM;
      const panel = this._canvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#3b3d42';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 2500; i++) {
          const g = 50 + Math.random() * 25;
          ctx.fillStyle = `rgba(${g},${g},${g + 4},0.35)`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        // 고무 방탄 패널 4×4 (홈 + 모서리 볼트)
        ctx.strokeStyle = '#25272b';
        ctx.lineWidth = 3;
        for (let i = 1; i < 4; i++) {
          ctx.beginPath(); ctx.moveTo(i * w / 4, 0); ctx.lineTo(i * w / 4, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i * h / 4); ctx.lineTo(w, i * h / 4); ctx.stroke();
        }
        ctx.fillStyle = '#1c1d20';
        for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
          ctx.beginPath(); ctx.arc(i * w / 4, j * h / 4, 4, 0, 7); ctx.fill();
        }
        // 기둥(밝은 회색 세로 띠)
        ctx.fillStyle = '#b9bcc2';
        ctx.fillRect(0, 0, 16, h);
        ctx.fillStyle = '#8d9097';
        ctx.fillRect(14, 0, 3, h);
      });
      const floorTex = this._canvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#b39a74';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 5000; i++) {
          const g = 120 + Math.random() * 70;
          ctx.fillStyle = `rgba(${g | 0},${g * 0.85 | 0},${g * 0.62 | 0},0.45)`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.fillStyle = 'rgba(40,30,20,0.55)'; // 탄피 · 자갈
        for (let i = 0; i < 60; i++) ctx.fillRect(Math.random() * w, Math.random() * h, 3, 2);
      }, W / 4, D / 4);
      const yardTex = this._canvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#8a8a86';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 6000; i++) {
          const g = 110 + Math.random() * 50;
          ctx.fillStyle = `rgba(${g},${g},${g - 6},0.4)`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.strokeStyle = 'rgba(60,60,58,0.6)';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, w, h);
      }, 58 / 6, 50 / 6);
      const meshTex = this._canvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#2a2b2c';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#6a6c6e';
        ctx.lineWidth = 1.5;
        for (let i = -h; i < w; i += 10) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(i + h, 0); ctx.lineTo(i, h); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(150,140,110,0.25)';
        ctx.fillRect(0, 0, w, h);
      });
      const grateTex = this._canvasTex(64, 64, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#4a4e55';
        for (let i = 0; i < w; i += 8) ctx.fillRect(i, 0, 3, h);
        for (let j = 0; j < h; j += 16) ctx.fillRect(0, j, w, 2);
      });
      const S = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
      this._cqbM = {
        panelTex: panel,
        wall: S({ map: panel, roughness: 0.95 }),
        cap: S({ color: 0xb59c72, roughness: 0.9 }),
        red: S({ color: 0xd8414a, roughness: 0.7 }),
        steel: S({ color: 0xa9adb4, roughness: 0.45, metalness: 0.6 }),
        beam: S({ color: 0x5d6672, roughness: 0.55, metalness: 0.55 }),
        grate: S({ map: grateTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.6 }),
        grateFloor: S({ color: 0x2c2f34, roughness: 0.7, metalness: 0.4 }),
        floor: S({ map: floorTex, roughness: 1 }),
        yard: S({ map: yardTex, roughness: 0.95 }),
        hesco: S({ map: meshTex, roughness: 0.95 }),
        roof: S({ color: 0x9aa3ad, roughness: 0.6, metalness: 0.35, side: THREE.DoubleSide }),
        wood: S({ color: 0x8a6a44 }),
        darkWood: S({ color: 0x5a4230 }),
        crate: S({ color: 0x9c7a4c }),
        fabric: S({ color: 0x7a4a3a, roughness: 1 }),
        fabric2: S({ color: 0x3f4a5a, roughness: 1 }),
        white: S({ color: 0xe6e4de, roughness: 0.7 }),
        black: S({ color: 0x1d1f22, roughness: 0.6 }),
        blue: S({ color: 0x2f6fb5, roughness: 0.5, metalness: 0.2 }),
        green: S({ color: 0x3f5a3a, roughness: 0.8 }),
        orange: S({ color: 0xc8642a, roughness: 0.6 }),
        container: S({ color: 0x8a3a2c, roughness: 0.7, metalness: 0.3 }),
        container2: S({ color: 0x2f5a7a, roughness: 0.7, metalness: 0.3 })
      };
      return this._cqbM;
    },

    // 정적 부분: 마당 · 방벽 · 지붕틀 · 콘솔 (맵을 바꿔도 그대로)
    _buildCqb() {
      const M = this._cqbMaterials();
      const root = new THREE.Group();
      root.name = 'cqbStatic';
      this.root.add(root);
      const B = new Batch();

      // 바닥: 주변 잔디 + 콘크리트 마당 + 통로
      const grass = new THREE.Mesh(new THREE.PlaneGeometry(110, 90), this.root.children.find((c) => c.isMesh && c.geometry.type === 'PlaneGeometry').material);
      grass.rotation.x = -Math.PI / 2;
      grass.position.set(RX + 72, 0.004, RZ - 12);
      grass.receiveShadow = true;
      root.add(grass);
      const yard = new THREE.Mesh(new THREE.PlaneGeometry(58, 50), M.yard);
      yard.rotation.x = -Math.PI / 2;
      yard.position.set((YARD.minX + YARD.maxX) / 2, 0.011, (YARD.minZ + YARD.maxZ) / 2);
      yard.receiveShadow = true;
      root.add(yard);
      const cor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8.4), M.yard);
      cor.rotation.x = -Math.PI / 2;
      cor.position.set(RX + 34.5, 0.013, RZ + 8);
      cor.receiveShadow = true;
      root.add(cor);

      // 마당 둘레 방벽 (철망 개비온 2단)
      const hesco = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const horiz = Math.abs(z1 - z0) < 0.01;
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        const w = horiz ? len : 1.6, d = horiz ? 1.6 : len;
        const g = scaledBox(w, 4.2, d, 1.6, 1.4);
        g.translate(cx, 2.1, cz);
        B.add(M.hesco, g);
        // 개비온 칸 이음새(세로 기둥)
        const n = Math.round(len / 1.6);
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
          B.box(M.black, horiz ? 0.06 : 1.64, 4.22, horiz ? 1.64 : 0.06, x, 2.1, z);
        }
        B.box(M.black, horiz ? len : 1.64, 0.06, horiz ? 1.64 : len, cx, 2.1, cz);
        this._addCollider(cx, cz, w, d, 4.2);
      };
      const E = 0.8;
      hesco(YARD.minX - E, YARD.minZ - E, YARD.maxX + E, YARD.minZ - E);     // 북
      hesco(YARD.maxX + E, YARD.minZ - E, YARD.maxX + E, YARD.maxZ + E);     // 동
      hesco(YARD.minX - E, YARD.maxZ + E, YARD.maxX + E, YARD.maxZ + E);     // 남
      hesco(YARD.minX - E, YARD.minZ - E, YARD.minX - E, CORRIDOR.minZ - 0.1); // 서(통로 위)
      hesco(YARD.minX - E, CORRIDOR.maxZ + 0.1, YARD.minX - E, YARD.maxZ + E); // 서(통로 아래)
      // 통로 양옆 벽
      hesco(CORRIDOR.minX + 4, CORRIDOR.minZ - E, YARD.minX - E - 0.8, CORRIDOR.minZ - E);
      hesco(CORRIDOR.minX + 4, CORRIDOR.maxZ + E, YARD.minX - E - 0.8, CORRIDOR.maxZ + E);

      // 철골 지붕틀 (기둥 · 보 · 띠 모양 지붕판: 햇빛이 줄무늬로 들어옴)
      const RY = 7.4;
      const cols = [];
      for (let u = -2; u <= W + 2; u += 12) cols.push(u);
      for (const v of [-2, D + 2]) for (const u of cols) {
        B.box(M.beam, 0.35, RY, 0.35, BX + u, RY / 2, BZ + v);
        this._addCollider(BX + u, BZ + v, 0.35, 0.35, RY);
      }
      for (const u of cols) {
        B.box(M.beam, 0.3, 0.5, D + 4.4, BX + u, RY, BZ + D / 2);
        // 트러스 사선
        for (let k = 0; k < 6; k++) {
          const v0 = -2 + k * (D + 4) / 6;
          const g = new THREE.BoxGeometry(0.1, 0.1, Math.hypot((D + 4) / 6, 1.2));
          g.rotateX((k % 2 ? 1 : -1) * Math.atan2(1.2, (D + 4) / 6));
          g.translate(BX + u, RY - 0.85, BZ + v0 + (D + 4) / 12);
          B.add(M.beam, g);
        }
        B.box(M.beam, 0.12, 0.12, D + 4.4, BX + u, RY - 1.45, BZ + D / 2);
      }
      for (let v = -2; v <= D + 2; v += 4) B.box(M.beam, W + 4.4, 0.16, 0.16, BX + W / 2, RY + 0.3, BZ + v);
      for (let v = -2; v < D + 2; v += 4) {
        if (((v + 2) / 4) % 2 === 1) continue; // 채광창(빈칸): 한 줄 걸러 비워 햇빛이 줄무늬로
        B.box(M.roof, W + 4.4, 0.04, 3.4, BX + W / 2, RY + 0.42, BZ + v + 2);
      }

      // 입구 콘솔 (맵 교체)
      const cx = RX + 40.5, cz = RZ + 10.6;
      B.box(M.black, 0.6, 1.1, 0.4, cx, 0.55, cz);
      B.box(M.steel, 0.7, 0.05, 0.5, cx, 1.12, cz);
      this._addCollider(cx, cz, 0.6, 0.4, 1.1);
      this.cqbConsole = { x: cx, z: cz };
      this.cqbButtons = [];
      this._makeCqbButton(root, RX + 40.5, RZ + 6.2, 0, false);
      const bl = this._label('[F] 더미 일으키기', '#ef4444', 1.8, 0.4);
      bl.position.set(RX + 40.2, 1.75, RZ + 6.2);
      bl.rotation.y = -Math.PI / 2;
      root.add(bl);
      const sign = this._label('CQB 훈련장 · [F] 맵 교체', '#f97316', 3.4, 0.6);
      sign.position.set(RX + 40.2, 3.4, CORRIDOR.minZ - 0.05);
      sign.rotation.y = -Math.PI / 2;
      root.add(sign);
      const sign2 = this._label('→ CQB 훈련장', '#f97316', 2.6, 0.55);
      sign2.position.set(RX + 30.2, 2.6, RZ + 4.0);
      root.add(sign2);

      B.flush(root);
      this.cqbStatic = root;
      this.cqbLayout = 0;
      this._buildCqbLayout(0);
    },

    findCqbConsole(pos, maxDist = 1.6) {
      const c = this.cqbConsole;
      if (!c) return null;
      return Math.hypot(pos.x - c.x, pos.z - c.z) < maxDist ? c : null;
    },

    cqbLayoutName(i = this.cqbLayout) {
      const L = LAYOUTS[i];
      return `${L.key} ${L.name}`;
    },

    nextCqbLayout() {
      this._buildCqbLayout((this.cqbLayout + 1) % LAYOUTS.length);
      return this.cqbLayoutName();
    },

    // ---------- 문 ----------
    _makeCqbDoor(G, hx, hz, cx, cz, axis, leafW) {
      const M = this._cqbMaterials();
      const pivot = new THREE.Group();
      pivot.position.set(hx, 0, hz);
      G.add(pivot);
      const leaf = new THREE.Mesh(axis === 'h' ? new THREE.BoxGeometry(leafW, 2.04, 0.05) : new THREE.BoxGeometry(0.05, 2.04, leafW), M.white);
      leaf.position.set(axis === 'h' ? leafW / 2 : 0, 1.03, axis === 'h' ? 0 : leafW / 2);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      pivot.add(leaf);
      // 손잡이(양쪽) + 아래 발차기 판
      for (const sg of [-1, 1]) {
        const h = new THREE.Mesh(new THREE.BoxGeometry(axis === 'h' ? 0.14 : 0.05, 0.04, axis === 'h' ? 0.05 : 0.14), M.steel);
        h.position.set(axis === 'h' ? leafW - 0.12 : sg * 0.05, 1.0, axis === 'h' ? sg * 0.05 : leafW - 0.12);
        pivot.add(h);
      }
      const kick = new THREE.Mesh(axis === 'h' ? new THREE.BoxGeometry(leafW - 0.04, 0.22, 0.06) : new THREE.BoxGeometry(0.06, 0.22, leafW - 0.04), M.steel);
      kick.position.set(axis === 'h' ? leafW / 2 : 0, 0.13, axis === 'h' ? 0 : leafW / 2);
      pivot.add(kick);
      const c = { minX: cx - (axis === 'h' ? DOOR / 2 : 0.07), maxX: cx + (axis === 'h' ? DOOR / 2 : 0.07), minZ: cz - (axis === 'h' ? 0.07 : DOOR / 2), maxZ: cz + (axis === 'h' ? 0.07 : DOOR / 2), minY: 0, maxY: 2.06, cqb: true, door: true };
      this.colliders.push(c);
      // 열린 문짝 자리 (열면 켜짐: 열린 문짝도 몸 · 총알을 막음)
      const oc = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, minY: 0, maxY: 2.06, cqb: true, door: true, off: true };
      this.colliders.push(oc);
      this.cqbDoors.push({ pivot, x: cx, z: cz, hx, hz, leafW, axis, ang: 0, target: 0, collider: c, openCol: oc });
    },

    // 빨간 버튼 (기둥 위 상자)
    _makeCqbButton(parent, x, z, floor, layoutOnly) {
      const M = this._cqbMaterials();
      const g = new THREE.Group();
      g.position.set(x, floor, z);
      parent.add(g);
      if (!floor) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), M.steel);
        post.position.y = 0.5;
        g.add(post);
        this._addCollider(x, z, 0.2, 0.2, 1.0);
      }
      const boxY = floor ? 1.0 : 1.08;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.16), new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.6 }));
      box.position.y = boxY;
      g.add(box);
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x550000, roughness: 0.4 }));
      btn.position.y = boxY + 0.12;
      g.add(btn);
      this.cqbButtons.push({ x, z, floor, btn, press: 0, layout: !!layoutOnly });
    },

    findCqbButton(pos, feetY = 0, maxDist = 1.5) {
      for (const b of this.cqbButtons || []) {
        if (Math.abs(feetY - b.floor) > 1.0) continue;
        if (Math.hypot(b.x - pos.x, b.z - pos.z) < maxDist) return b;
      }
      return null;
    },

    // 버튼: 더미를 모두 다시 세움 — 매번 다른 방 · 다른 자리에서 (가장 가까운 문을 바라봄)
    resetCqbDummies(b, playerPos, quiet) {
      let n = 0;
      const S = this._cqbSpots;
      const taken = S ? S.props.map((q) => ({ x: q.x, z: q.z, r: q.r })) : [];
      for (const t of this.targets) {
        if (t.type !== 'dummy') continue;
        n++;
        t.downTimer = 0;
        t.down = 0;
        t.hits = 0;
        t.seen = 0;
        t.burst = 0;
        t.cd = 0.3 + Math.random() * 0.3;
        t.pivot.rotation.x = 0;
        if (!S) continue;
        for (let k = 0; k < 40; k++) {
          const c = S.cells[Math.floor(Math.random() * S.cells.length)];
          const x = BX + c.u0 + 0.8 + Math.random() * Math.max(0, c.u1 - c.u0 - 1.6);
          const z = BZ + c.v0 + 0.8 + Math.random() * Math.max(0, c.v1 - c.v0 - 1.6);
          if (S.doors.some((d) => Math.hypot(d.x - x, d.z - z) < 1.7)) continue;
          if (taken.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.8)) continue;
          if (playerPos && Math.hypot(playerPos.x - x, playerPos.z - z) < 4) continue;
          if (k < 30 && Math.hypot(t.x - x, t.z - z) < 4) continue; // 원래 자리와 확실히 다른 곳으로
          taken.push({ x, z, r: 0.45 });
          let best = null, bd = Infinity;
          for (const d of S.doors) { const dd = Math.hypot(d.x - x, d.z - z); if (dd < bd) { bd = dd; best = d; } }
          t.x = x; t.z = z;
          t.group.position.set(x, 0, z);
          t.group.rotation.y = best ? Math.atan2(best.x - x, best.z - z) : 0;
          break;
        }
      }
      // 문도 모두 닫음
      let closed = 0;
      for (const d of this.cqbDoors || []) {
        if (d.target !== 0) closed++;
        d.target = 0;
        d.collider.off = false;
        if (d.openCol) d.openCol.off = true;
      }
      if (closed && !quiet && this.audio.playDoor) this.audio.playDoor(false);
      if (b) b.press = 1;
      if (!quiet && this.audio.playSteelPing) this.audio.playSteelPing(0);
      return n;
    },

    findCqbDoor(pos, maxDist = 1.7) {
      let best = null, bd = maxDist;
      for (const d of this.cqbDoors || []) {
        const dd = Math.hypot(d.x - pos.x, d.z - pos.z);
        if (dd < bd) { bd = dd; best = d; }
      }
      return best;
    },

    // 열 때는 플레이어 반대쪽으로 밀어서 엶
    toggleCqbDoor(d, pos) {
      const oc = d.openCol;
      if (d.target !== 0) {
        d.target = 0;
        d.collider.off = false;
        oc.off = true;
      } else {
        const away = d.axis === 'h' ? (pos.z > d.z ? 1 : -1) : (pos.x < d.x ? 1 : -1);
        d.target = away * Math.PI / 2 * 0.97;
        d.collider.off = true;
        const T = 0.05, L = d.leafW;
        if (d.axis === 'h') { // 문짝이 -z(away=1) 또는 +z 쪽으로 섬
          oc.minX = d.hx - T; oc.maxX = d.hx + T;
          oc.minZ = away > 0 ? d.hz - L : d.hz; oc.maxZ = away > 0 ? d.hz : d.hz + L;
        } else { // 문짝이 +x(away=1) 또는 -x 쪽으로 섬
          oc.minZ = d.hz - T; oc.maxZ = d.hz + T;
          oc.minX = away > 0 ? d.hx : d.hx - L; oc.maxX = away > 0 ? d.hx + L : d.hx;
        }
        oc.off = false;
      }
      if (this.audio.playDoor) this.audio.playDoor(d.target !== 0);
      return d.target !== 0;
    },

    // ---------- 더미 사격 ----------
    // 벽 · 닫힌 문 · 소품에 가리지 않으면 플레이어 쪽으로 돌아서 점사 (사격장이라 죽지는 않음)
    _cqbLos(a, b) {
      const dir = b.clone().sub(a);
      const dist = dir.length();
      dir.divideScalar(dist);
      for (const c of this.colliders) {
        if (c.off || c.noShot) continue;
        const t = this._slab(a, dir, c);
        if (t >= 0 && t < dist - 0.3) return false;
      }
      return true;
    },

    updateCqbDummies(dt, eye, onHit) {
      if (!this.cqbGroup) return;
      const V = THREE.Vector3;
      // 예광탄 · 총구 불꽃 정리
      for (let i = (this._cqbFx || []).length - 1; i >= 0; i--) {
        const f = this._cqbFx[i];
        f.life -= dt;
        if (f.line) f.line.material.opacity = Math.max(0, f.life / f.max) * 0.8;
        if (f.flash) f.flash.visible = f.life > 0;
        if (f.life <= 0) {
          if (f.line) { this.root.remove(f.line); f.line.geometry.dispose(); f.line.material.dispose(); }
          this._cqbFx.splice(i, 1);
        }
      }
      if (eye.x < RX + 38) return; // CQB 마당 밖
      const head = this._v1 || (this._v1 = new V());
      for (const t of this.targets) {
        if (t.type !== 'dummy') continue;
        if (t.down > 0.05 || t.downTimer > 0) { t.seen = 0; t.burst = 0; continue; }
        head.set(t.x, 1.78, t.z);
        const d = head.distanceTo(eye);
        const sees = d < 32 && this._cqbLos(head, eye);
        if (!sees) { t.seen = Math.max(0, t.seen - dt * 1.5); t.burst = 0; continue; }
        t.seen += dt;
        // 몸을 돌려 조준
        const want = Math.atan2(eye.x - t.x, eye.z - t.z);
        let diff = want - t.group.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const turn = 6.0 * dt;
        t.group.rotation.y += Math.max(-turn, Math.min(turn, diff));
        t.cd -= dt;
        if (t.seen < 0.3 || Math.abs(diff) > 0.25 || t.cd > 0) continue; // 반응 시간 (0.3초)
        if (t.burst <= 0) t.burst = t.pose === 1 ? 2 : 3;
        t.burst -= 1;
        t.cd = t.burst > 0 ? (t.pose === 1 ? 0.2 : 0.09) : 0.7 + Math.random() * 0.7;
        // 발사
        const ry = t.group.rotation.y;
        const fw = new V(Math.sin(ry), 0, Math.cos(ry));
        const muzzle = new V(t.x, t.pose === 1 ? 1.48 : 1.42, t.z).addScaledVector(fw, t.pose === 1 ? 0.7 : 0.72);
        if (t.pose !== 1) muzzle.addScaledVector(new V(fw.z, 0, -fw.x), -0.06);
        const acc = Math.max(0.18, Math.min(0.6, 0.62 - d * 0.016));
        let end;
        if (Math.random() < acc) {
          end = eye.clone().add(new V((Math.random() - 0.5) * 0.3, -0.25 - Math.random() * 0.4, (Math.random() - 0.5) * 0.3));
          onHit(Math.round((t.pose === 1 ? 6 : 8) + Math.random() * 4), new V(t.x, 1.4, t.z));
        } else {
          const sp = 0.6 + d * 0.04;
          end = eye.clone().add(new V((Math.random() - 0.5) * sp * 2, (Math.random() - 0.5) * sp * 1.4, (Math.random() - 0.5) * sp * 2)).sub(muzzle).multiplyScalar(1.8).add(muzzle);
        }
        if (this.audio.playShot) this.audio.playShot(t.pose === 1 ? 'glock19' : 'akm', d, muzzle);
        this._cqbFx = this._cqbFx || [];
        const geo = new THREE.BufferGeometry().setFromPoints([muzzle, end]);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffcc66, transparent: true, opacity: 0.8 }));
        this.root.add(line);
        this._cqbFx.push({ line, life: 0.08, max: 0.08 });
        if (!t.flash) {
          t.flash = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
          this.cqbGroup.add(t.flash);
        }
        t.flash.position.copy(muzzle);
        t.flash.scale.set(1, 1, 2.2);
        t.flash.rotation.y = ry;
        t.flash.visible = true;
        this._cqbFx.push({ flash: t.flash, life: 0.05, max: 0.05 });
      }
    },

    _updateCqbDoors(dt) {
      for (const b of this.cqbButtons || []) {
        if (b.press > 0) { b.press = Math.max(0, b.press - dt * 4); b.btn.scale.y = 1 - b.press * 0.6; }
      }
      for (const d of this.cqbDoors || []) {
        if (Math.abs(d.ang - d.target) < 1e-3) continue;
        const sp = 5.5 * dt;
        d.ang += Math.max(-sp, Math.min(sp, d.target - d.ang));
        d.pivot.rotation.y = d.ang;
      }
    },

    // 열화상: 더미(발열 마네킹)가 사람처럼 밝게 보이도록
    setThermal(on, color) {
      this._thermal = on;
      this._thermalColor = color;
      const dm = this._dummyMats;
      if (!dm) return;
      const heat = color ? 0x9c9c9c : 0xdedede;
      dm.foam.emissive.setHex(on ? heat : 0x000000);
      dm.vest.emissive.setHex(on ? (color ? 0x8a8a8a : 0xc8c8c8) : 0x000000);
    },

    // ---------- 입체 더미 표적 ----------
    _createDummy(G, x, z, ry, pose) {
      const dm = this._dummyMats || (this._dummyMats = {
        foam: new THREE.MeshStandardMaterial({ color: 0xc8a97e, roughness: 0.9 }),
        vest: new THREE.MeshStandardMaterial({ color: 0x4d5a3c, roughness: 0.85 }),
        dark: new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.6, metalness: 0.3 }),
        base: new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.6, metalness: 0.5 })
      });
      if (this._thermal && !this._thermalApplied) { this._thermalApplied = true; this.setThermal(true, this._thermalColor); }
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      G.add(g);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 18), dm.base);
      base.position.y = 0.03;
      g.add(base);
      const pivot = new THREE.Group(); // 발목 축으로 뒤로 넘어감
      pivot.position.set(0, 0.06, 0);
      g.add(pivot);
      const target = { type: 'dummy', group: g, pivot, x, z, pose, dist: 0, hits: 0, down: 0, downTimer: 0, sway: 0, swayV: 0, cqb: true, seen: 0, cd: 0.3 + Math.random() * 0.3, burst: 0 };
      const add = (geo, mat, px, py, pz, zone, rx = 0, rz = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(px, py, pz);
        m.rotation.set(rx, 0, rz);
        m.castShadow = true;
        pivot.add(m);
        if (zone) { m.userData = { target, zone }; this.hitMeshes.push(m); }
        return m;
      };
      const cap = (r, len) => {
        const geo = new THREE.CylinderGeometry(r, r, len, 12);
        return geo;
      };
      // 다리 · 골반
      for (const sx of [-1, 1]) {
        add(cap(0.075, 0.46), dm.foam, sx * 0.11, 0.24, 0, 'C');
        add(cap(0.085, 0.44), dm.foam, sx * 0.11, 0.68, 0, 'C');
        add(new THREE.BoxGeometry(0.13, 0.07, 0.24), dm.dark, sx * 0.11, 0.0, 0.05, null);
      }
      add(new THREE.BoxGeometry(0.34, 0.2, 0.22), dm.foam, 0, 0.95, 0, 'C');
      // 몸통 + 조끼
      add(new THREE.BoxGeometry(0.4, 0.52, 0.24), dm.foam, 0, 1.31, 0, 'A');
      add(new THREE.BoxGeometry(0.42, 0.36, 0.27), dm.vest, 0, 1.36, 0.005, 'A');
      for (const sx of [-0.12, 0, 0.12]) add(new THREE.BoxGeometry(0.09, 0.12, 0.05), dm.vest, sx, 1.27, 0.15, 'A');
      // 목 · 머리
      add(cap(0.055, 0.1), dm.foam, 0, 1.62, 0, 'head');
      add(new THREE.SphereGeometry(0.115, 16, 12), dm.foam, 0, 1.76, 0.0, 'head');
      // 팔 (자세: 0 소총 조준 · 1 권총 두 손 · 2 소총 낮춤)
      const armMat = dm.foam;
      if (pose === 1) {
        for (const sx of [-1, 1]) {
          add(cap(0.06, 0.32), armMat, sx * 0.17, 1.42, 0.13, 'C', Math.PI / 2 - 0.25, -sx * 0.3);
          add(cap(0.05, 0.3), armMat, sx * 0.07, 1.4, 0.38, 'C', Math.PI / 2, -sx * 0.55);
        }
        add(new THREE.BoxGeometry(0.04, 0.12, 0.2), dm.dark, 0, 1.42, 0.56, 'C');
      } else {
        const low = pose === 2 ? -0.35 : 0;
        add(cap(0.06, 0.32), armMat, 0.22, 1.36 + low * 0.2, 0.1, 'C', Math.PI / 2 - 0.5 + low, 0.15);
        add(cap(0.05, 0.3), armMat, 0.16, 1.32 + low * 0.3, 0.32, 'C', Math.PI / 2 + low, 0.35);
        add(cap(0.06, 0.32), armMat, -0.2, 1.36 + low * 0.2, 0.12, 'C', Math.PI / 2 - 0.2 + low, -0.2);
        add(cap(0.05, 0.34), armMat, -0.05, 1.32 + low * 0.3, 0.38, 'C', Math.PI / 2 + low, -0.5);
        const gun = new THREE.Group();
        gun.position.set(0.06, 1.36 + low * 0.35, 0.36 + low * 0.08);
        gun.rotation.x = low * 0.9;
        pivot.add(gun);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.62), dm.dark);
        gun.add(body);
        const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.07), dm.dark);
        mag.position.set(0, -0.11, 0.08);
        mag.rotation.x = -0.25;
        gun.add(mag);
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.2), dm.dark);
        stock.position.set(0, -0.02, -0.38);
        gun.add(stock);
      }
      this.targets.push(target);
      return target;
    },

    _clearCqbLayout() {
      if (this.cqbGroup) {
        this.root.remove(this.cqbGroup);
        this.cqbGroup.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      }
      this.colliders = this.colliders.filter((c) => !c.cqb);
      this.cqbDoors = [];
      if (this.cqbButtons) this.cqbButtons = this.cqbButtons.filter((b) => !b.layout);
      this.platforms = this.platforms.filter((p) => !p.cqb);
      this.targets = this.targets.filter((t) => !t.cqb);
      this.hitMeshes = this.hitMeshes.filter((m) => !(m.userData.target && m.userData.target.cqb));
      this.holes = this.holes.filter((h) => !h.cqb);
      this._mapData = null;
    },

    _buildCqbLayout(idx) {
      this._clearCqbLayout();
      this.cqbLayout = idx;
      const L = LAYOUTS[idx];
      const M = this._cqbMaterials();
      const R = rng(L.seed);
      const G = new THREE.Group();
      G.name = 'cqbLayout';
      this.root.add(G);
      this.cqbGroup = G;
      const B = new Batch();
      const col = (cx, cz, w, d, h, minY = 0) => {
        this.colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, minY, maxY: h, cqb: true });
      };
      const plat = (minX, maxX, minZ, maxZ, top) => this.platforms.push({ minX, maxX, minZ, maxZ, top, cqb: true });

      // 바닥
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M.floor);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(BX + W / 2, 0.016, BZ + D / 2);
      floor.receiveShadow = true;
      G.add(floor);

      // ---------- 방 나누기 ----------
      const { cu, cv } = L;
      const nI = cu.length - 1, nJ = cv.length - 1;
      const group = [];
      for (let i = 0; i < nI; i++) { group[i] = []; for (let j = 0; j < nJ; j++) group[i][j] = i * 100 + j; }
      for (const m of L.merge) { const id = m[0][0] * 100 + m[0][1]; for (const [i, j] of m) group[i][j] = id; }

      // 벽 조각(인접 칸 사이 · 바깥벽)
      const segs = []; // { axis, at, a, b, g1, g2, doors: [] }
      for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) {
        if (i < nI - 1 && group[i][j] !== group[i + 1][j]) segs.push({ axis: 'v', at: cu[i + 1], a: cv[j], b: cv[j + 1], g1: group[i][j], g2: group[i + 1][j], doors: [] });
        if (j < nJ - 1 && group[i][j] !== group[i][j + 1]) segs.push({ axis: 'h', at: cv[j + 1], a: cu[i], b: cu[i + 1], g1: group[i][j], g2: group[i][j + 1], doors: [] });
      }
      for (let i = 0; i < nI; i++) {
        segs.push({ axis: 'h', at: 0, a: cu[i], b: cu[i + 1], side: 'N', idx: i, doors: [] });
        segs.push({ axis: 'h', at: D, a: cu[i], b: cu[i + 1], side: 'S', idx: i, doors: [] });
      }
      for (let j = 0; j < nJ; j++) {
        segs.push({ axis: 'v', at: 0, a: cv[j], b: cv[j + 1], side: 'W', idx: j, doors: [] });
        segs.push({ axis: 'v', at: W, a: cv[j], b: cv[j + 1], side: 'E', idx: j, doors: [] });
      }
      const putDoor = (s) => {
        const len = s.b - s.a;
        if (len < DOOR + 1.6) return;
        const p = s.a + 0.8 + DOOR / 2 + R() * (len - 1.6 - DOOR);
        if (s.doors.some((d) => Math.abs(d - p) < DOOR + 0.8)) return;
        s.doors.push(p);
      };
      // 모든 방이 이어지도록 (무작위 신장 트리) + 여분의 문
      const parent = new Map();
      const find = (x) => { while (parent.get(x) !== x) x = parent.get(x); return x; };
      for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) parent.set(group[i][j], group[i][j]);
      const inner = segs.filter((s) => s.g1 !== undefined);
      for (let k = inner.length - 1; k > 0; k--) { const r = Math.floor(R() * (k + 1)); [inner[k], inner[r]] = [inner[r], inner[k]]; }
      for (const s of inner) {
        const a = find(s.g1), b = find(s.g2);
        if (a !== b) { parent.set(a, b); putDoor(s); } else if (R() < L.extraDoor) putDoor(s);
      }
      for (const [side, idx] of L.entrances) {
        const s = segs.find((q) => q.side === side && q.idx === idx);
        if (s) putDoor(s);
      }

      // 벽 세우기: 문 자리는 비움, 위에 갈색 덮개 + 빨간 띠
      const wallPiece = (s, a, b) => {
        if (b - a < 0.05) return;
        const len = b - a, mid = (a + b) / 2;
        const horiz = s.axis === 'h';
        const x = BX + (horiz ? mid : s.at), z = BZ + (horiz ? s.at : mid);
        const w = horiz ? len : 0.2, d = horiz ? 0.2 : len;
        const g = scaledBox(w, WALL_H, d, 2.4, 2.5);
        g.translate(x, WALL_H / 2, z);
        B.add(M.wall, g);
        B.box(M.cap, horiz ? len + 0.02 : 0.34, 0.07, horiz ? 0.34 : len + 0.02, x, WALL_H + 0.035, z);
        B.box(M.red, horiz ? len : 0.24, 0.07, horiz ? 0.24 : len, x, WALL_H - 0.12, z);
        col(x, z, w, d, WALL_H);
      };
      const doorList = [];
      for (const s of segs) {
        const ds = s.doors.slice().sort((p, q) => p - q);
        let a = s.a;
        for (const p of ds) {
          wallPiece(s, a, p - DOOR / 2);
          a = p + DOOR / 2;
          doorList.push({ x: BX + (s.axis === 'h' ? p : s.at), z: BZ + (s.axis === 'h' ? s.at : p), axis: s.axis });
          // 문틀 기둥 + 닫힌 문짝 (F로 밀어서 엶)
          const fx = s.axis === 'h', ex = (o) => (fx ? [BX + p + o, BZ + s.at] : [BX + s.at, BZ + p + o]);
          for (const o of [-DOOR / 2, DOOR / 2]) { const [x, z] = ex(o); B.box(M.steel, 0.08, WALL_H, 0.08, x, WALL_H / 2, z); }
          {
            const [hx, hz] = ex(-DOOR / 2 + 0.04);
            const [cx, cz] = ex(0);
            B.box(M.steel, fx ? DOOR : 0.22, 0.1, fx ? 0.22 : DOOR, cx, 2.12, cz); // 문 위 인방
            this._makeCqbDoor(G, hx, hz, cx, cz, fx ? 'h' : 'v', DOOR - 0.08);
          }
        }
        wallPiece(s, a, s.b);
      }
      // 벽 이음 기둥
      for (const u of cu) for (const v of cv) B.box(M.steel, 0.24, WALL_H + 0.02, 0.24, BX + u, WALL_H / 2, BZ + v);

      // ---------- 캣워크 · 계단 ----------
      const CW = 1.3;
      const railSide = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 0.3) return;
        const horiz = Math.abs(z1 - z0) < 1e-3;
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        for (const y of [WALK_Y + 0.55, WALK_Y + 1.05]) B.box(M.steel, horiz ? len : 0.05, 0.05, horiz ? 0.05 : len, cx, y, cz);
        // 난간은 몸을 막음 (캣워크 위에서만 · 총알은 통과)
        this.colliders.push({ minX: cx - (horiz ? len / 2 : 0.05), maxX: cx + (horiz ? len / 2 : 0.05), minZ: cz - (horiz ? 0.05 : len / 2), maxZ: cz + (horiz ? 0.05 : len / 2), minY: WALK_Y + 0.05, maxY: WALK_Y + 1.1, cqb: true, noShot: true });
        const n = Math.max(1, Math.round(len / 1.5));
        for (let k = 0; k <= n; k++) {
          const t = k / n;
          B.box(M.steel, 0.05, 1.08, 0.05, x0 + (x1 - x0) * t, WALK_Y + 0.54, z0 + (z1 - z0) * t);
        }
      };
      const cross = [];
      for (const w1 of L.walks) for (const w2 of L.walks) {
        if (w1[0] === 'h' && w2[0] === 'v') cross.push({ u: w2[1], v: w1[1] });
      }
      for (const wk of L.walks) {
        const [ax, at, a, b] = wk;
        const horiz = ax === 'h';
        const len = b - a, mid = (a + b) / 2;
        const x = BX + (horiz ? mid : at), z = BZ + (horiz ? at : mid);
        const w = horiz ? len : CW, d = horiz ? CW : len;
        B.box(M.grateFloor, w, 0.06, d, x, WALK_Y - 0.03, z);
        const gg = scaledBox(w, 0.01, d, 0.5, 0.5);
        gg.translate(x, WALK_Y + 0.005, z);
        B.add(M.grate, gg);
        plat(x - w / 2, x + w / 2, z - d / 2, z + d / 2, WALK_Y);
        // 난간: 교차점 · 계단 자리는 비움
        const stops = cross.filter((c) => (horiz ? Math.abs(c.v - at) < 0.01 : Math.abs(c.u - at) < 0.01)).map((c) => (horiz ? c.u : c.v)).sort((p, q) => p - q);
        for (const sgn of [-1, 1]) {
          let s0 = a;
          for (const st of stops.concat([b])) {
            const e = st >= b ? b : st - CW / 2;
            if (horiz) railSide(BX + s0, BZ + at + sgn * CW / 2, BX + e, BZ + at + sgn * CW / 2);
            else railSide(BX + at + sgn * CW / 2, BZ + s0, BX + at + sgn * CW / 2, BZ + e);
            s0 = st + CW / 2;
          }
        }
        // 끝막이 난간 (계단이 붙은 서쪽 끝은 비움)
        const ends = horiz ? (a < 0 ? [b] : [a, b]) : [a, b];
        for (const e of ends) {
          if (horiz) railSide(BX + e, BZ + at - CW / 2, BX + e, BZ + at + CW / 2);
          else railSide(BX + at - CW / 2, BZ + e, BX + at + CW / 2, BZ + e);
        }
        // 계단 꼭대기: 더미 일으키기 버튼
        if (horiz && a < 0) this._makeCqbButton(G, BX + a + 0.35, BZ + at - CW / 2 + 0.02, WALK_Y, true);
        // 벽이 없는 구간(합쳐진 방 위)엔 받침 기둥
        for (let p = Math.ceil(a / 4) * 4; p <= b; p += 4) {
          if (p < 0.5) continue;
          const px = BX + (horiz ? p : at), pz = BZ + (horiz ? at : p);
          B.box(M.beam, 0.12, WALK_Y, 0.12, px + (horiz ? 0 : CW / 2 - 0.06), WALK_Y / 2, pz + (horiz ? CW / 2 - 0.06 : 0));
        }
        // 바깥(서쪽)에서 오르는 계단
        if (horiz && a < 0) {
          const steps = 9, run = 0.32;
          const top0 = BX + a; // 캣워크 서쪽 끝
          for (let k = 0; k < steps; k++) {
            const top = WALK_Y * (k + 1) / steps;
            const x1 = top0 - (steps - 1 - k) * run, x0 = x1 - run;
            B.box(M.black, run, 0.05, CW, (x0 + x1) / 2, top - 0.025, z);
            plat(x0, x1, z - CW / 2, z + CW / 2, top);
          }
          const sx0 = top0 - steps * run;
          for (const sgn of [-1, 1]) {
            const g = new THREE.BoxGeometry(Math.hypot(steps * run, WALK_Y), 0.08, 0.06);
            g.rotateZ(Math.atan2(WALK_Y, steps * run));
            g.translate((sx0 + top0) / 2, WALK_Y / 2 + 0.5, z + sgn * CW / 2);
            B.add(M.steel, g);
            const g2 = g.clone();
            g2.translate(0, 0.5, 0);
            B.add(M.steel, g2);
          }
        }
      }

      // ---------- 방마다 소품 · 표적 ----------
      const cellsOf = new Map();
      for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) {
        const id = group[i][j];
        if (!cellsOf.has(id)) cellsOf.set(id, []);
        cellsOf.get(id).push({ u0: cu[i], u1: cu[i + 1], v0: cv[j], v1: cv[j + 1] });
      }
      const placed = []; // {x,z,r}
      const nearDoor = (x, z, r) => doorList.some((d) => Math.hypot(d.x - x, d.z - z) < r + 1.5);
      const free = (x, z, r) => !nearDoor(x, z, r) && !placed.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r + 0.5);
      const spot = (c, r, wallBias) => {
        for (let t = 0; t < 24; t++) {
          let x, z;
          if (wallBias && R() < 0.75) {
            const side = Math.floor(R() * 4);
            const inset = r + 0.2;
            x = BX + (side === 0 ? c.u0 + inset : side === 1 ? c.u1 - inset : c.u0 + inset + R() * (c.u1 - c.u0 - inset * 2));
            z = BZ + (side === 2 ? c.v0 + inset : side === 3 ? c.v1 - inset : c.v0 + inset + R() * (c.v1 - c.v0 - inset * 2));
          } else {
            x = BX + c.u0 + r + 0.4 + R() * Math.max(0, c.u1 - c.u0 - 2 * r - 0.8);
            z = BZ + c.v0 + r + 0.4 + R() * Math.max(0, c.v1 - c.v0 - 2 * r - 0.8);
          }
          if (free(x, z, r)) { placed.push({ x, z, r }); return { x, z }; }
        }
        return null;
      };
      const P = {
        table: (x, z, ry) => {
          const w = ry ? 0.9 : 1.6, d = ry ? 1.6 : 0.9;
          B.box(M.wood, w, 0.06, d, x, 0.76, z);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(M.darkWood, 0.06, 0.74, 0.06, x + sx * (w / 2 - 0.08), 0.37, z + sz * (d / 2 - 0.08));
          col(x, z, w, d, 0.79);
        },
        chair: (x, z) => {
          B.box(M.black, 0.45, 0.05, 0.45, x, 0.46, z);
          B.box(M.black, 0.45, 0.5, 0.05, x, 0.72, z - 0.2);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(M.steel, 0.03, 0.45, 0.03, x + sx * 0.19, 0.22, z + sz * 0.19);
        },
        sofa: (x, z, ry) => {
          const w = ry ? 0.9 : 2.0, d = ry ? 2.0 : 0.9;
          B.box(M.fabric, w, 0.45, d, x, 0.22, z);
          if (ry) B.box(M.fabric, 0.22, 0.5, d, x + 0.34, 0.65, z); else B.box(M.fabric, w, 0.5, 0.22, x, 0.65, z - 0.34);
          col(x, z, w, d, 0.9);
        },
        bed: (x, z, ry) => {
          const w = ry ? 2.0 : 1.0, d = ry ? 1.0 : 2.0;
          B.box(M.darkWood, w, 0.3, d, x, 0.15, z);
          B.box(M.white, w - 0.08, 0.16, d - 0.08, x, 0.38, z);
          col(x, z, w, d, 0.46);
        },
        cabinet: (x, z, ry) => {
          const w = ry ? 0.5 : 1.0, d = ry ? 1.0 : 0.5;
          B.box(M.darkWood, w, 1.8, d, x, 0.9, z);
          col(x, z, w, d, 1.8);
        },
        desk: (x, z, ry) => {
          const w = ry ? 0.8 : 1.4, d = ry ? 1.4 : 0.8;
          B.box(M.white, w, 0.05, d, x, 0.74, z);
          B.box(M.darkWood, ry ? w : 0.4, 0.7, ry ? 0.4 : d, x + (ry ? 0 : w / 2 - 0.2), 0.36, z + (ry ? d / 2 - 0.2 : 0));
          B.box(M.black, 0.5, 0.32, 0.04, x, 0.95, z);
          col(x, z, w, d, 0.77);
        },
        crate: (x, z) => {
          const s = 0.9 + R() * 0.3, h = R() < 0.4 ? 2 : 1;
          for (let k = 0; k < h; k++) {
            B.box(M.crate, s, s, s, x, s / 2 + k * s, z, R() * 0.3);
            B.box(M.darkWood, s + 0.02, 0.08, s + 0.02, x, k * s + s * 0.15, z);
          }
          col(x, z, s, s, s * h);
        },
        barrel: (x, z) => {
          for (const [ox, oz] of R() < 0.5 ? [[0, 0]] : [[-0.32, 0], [0.32, 0]]) {
            B.cyl(R() < 0.6 ? M.blue : M.green, 0.29, 0.29, 0.9, x + ox, 0.45, z + oz, 14);
            B.cyl(M.black, 0.3, 0.3, 0.04, x + ox, 0.62, z + oz, 14);
          }
          col(x, z, 1.25, 0.62, 0.9);
        },
        pallet: (x, z) => {
          B.box(M.wood, 1.2, 0.14, 1.0, x, 0.07, z);
          B.box(M.fabric2, 1.1, 0.6, 0.9, x, 0.44, z);
          col(x, z, 1.2, 1.0, 0.74);
        },
        vending: (x, z, ry) => {
          const w = ry ? 0.8 : 1.0, d = ry ? 1.0 : 0.8;
          B.box(M.white, w, 1.9, d, x, 0.95, z);
          B.box(M.blue, ry ? w + 0.01 : 0.7, 0.9, ry ? 0.7 : d + 0.01, x, 1.2, z);
          col(x, z, w, d, 1.9);
        },
        cover: (x, z, ry) => {
          const w = ry ? 0.3 : 2.4, d = ry ? 2.4 : 0.3;
          const g = scaledBox(w, 1.2, d, 2.4, 2.5);
          g.translate(x, 0.6, z);
          B.add(M.wall, g);
          B.box(M.cap, w + 0.04, 0.06, d + 0.04, x, 1.23, z);
          col(x, z, w, d, 1.23);
        },
        container: (x, z, ry) => {
          const w = ry ? 2.44 : 6.06, d = ry ? 6.06 : 2.44;
          const m = R() < 0.5 ? M.container : M.container2;
          B.box(m, w, 2.4, d, x, 1.2, z);
          const n = 14;
          for (let k = 0; k <= n; k++) {
            const t = -0.5 + k / n;
            if (ry) B.box(M.black, w + 0.04, 2.3, 0.05, x, 1.2, z + t * d);
            else B.box(M.black, 0.05, 2.3, d + 0.04, x + t * w, 1.2, z);
          }
          col(x, z, w, d, 2.4);
        }
      };
      const sets = {
        killhouse: [['table', 0.9, 1], ['chair', 0.35, 0], ['sofa', 1.0, 1], ['cabinet', 0.6, 1], ['crate', 0.6, 0]],
        office: [['desk', 0.8, 1], ['desk', 0.8, 1], ['chair', 0.35, 0], ['cabinet', 0.6, 1], ['sofa', 1.0, 1], ['table', 0.9, 0], ['bed', 1.1, 1], ['vending', 0.6, 1]],
        warehouse: [['crate', 0.6, 0], ['crate', 0.6, 1], ['barrel', 0.7, 1], ['pallet', 0.7, 0], ['table', 0.9, 0], ['cover', 1.3, 0], ['chair', 0.35, 0]]
      };
      const set = sets[L.theme];
      const tgtFace = (x, z) => {
        // 가장 가까운 문을 바라봄 (방에 들어오는 사람을 향해)
        let best = null, bd = Infinity;
        for (const d of doorList) { const dd = Math.hypot(d.x - x, d.z - z); if (dd < bd) { bd = dd; best = d; } }
        return best ? Math.atan2(best.x - x, best.z - z) : 0;
      };
      this._tParent = G;
      this._tagCqb = true;
      for (const [id, cells] of cellsOf) {
        const area = cells.reduce((s, c) => s + (c.u1 - c.u0) * (c.v1 - c.v0), 0);
        const big = cells.length > 1;
        // 큰 창고 홀: 컨테이너 · 엄폐벽
        if (L.theme === 'warehouse' && big) {
          for (let k = 0; k < 2; k++) {
            const c = cells[Math.floor(R() * cells.length)];
            const p = spot(c, 3.2, false);
            if (p) P.container(p.x, p.z, R() < 0.5);
          }
        }
        const thin = cells.every((c) => Math.min(c.u1 - c.u0, c.v1 - c.v0) < 5);
        const nProps = thin ? 1 : Math.min(9, Math.round(area / 22));
        for (let k = 0; k < nProps; k++) {
          const c = cells[Math.floor(R() * cells.length)];
          const [kind, r, wallBias] = set[Math.floor(R() * set.length)];
          const p = spot(c, r, wallBias);
          if (!p) continue;
          const ry = R() < 0.5;
          P[kind](p.x, p.z, ry);
          if (kind === 'table' || kind === 'desk') {
            const q = { x: p.x + (ry ? 0.75 : 0), z: p.z + (ry ? 0 : 0.75) };
            if (R() < 0.7) P.chair(q.x, q.z);
          }
        }
        // 표적
        const nT = thin ? 1 : Math.max(1, Math.min(5, Math.round(area / 60) + (R() < 0.5 ? 1 : 0)));
        for (let k = 0; k < nT; k++) {
          const c = cells[Math.floor(R() * cells.length)];
          const p = spot(c, 0.45, false);
          if (!p) continue;
          if (L.theme === 'warehouse' && R() < 0.25) {
            this._createTarget({ type: 'popper' }, p.x, p.z, null);
            const t = this.targets[this.targets.length - 1];
            t.cqb = true;
            t.group.rotation.y = tgtFace(p.x, p.z);
          } else {
            this._createDummy(G, p.x, p.z, tgtFace(p.x, p.z), Math.floor(R() * 3));
            placed[placed.length - 1].dummy = true;
          }
        }
      }
      this._tParent = null;
      this._tagCqb = false;

      // 입구 간판
      const sign = this._label(`CQB ${L.key} · ${L.name}`, '#fbbf24', 3.2, 0.6);
      sign.position.set(BX - 0.12, 3.4, BZ + (cv[0] + cv[1]) / 2);
      sign.rotation.y = -Math.PI / 2;
      G.add(sign);

      B.flush(G);
      this._mapData = null;
      // 더미를 다시 세울 때 무작위 자리 고르기용
      this._cqbSpots = { cells: [...cellsOf.values()].flat(), doors: doorList, props: placed.filter((q) => !q.dummy) };
      this.resetCqbDummies(null, null, true); // 맵을 불러올 때마다 더미 자리도 무작위
    }
  });
})();
