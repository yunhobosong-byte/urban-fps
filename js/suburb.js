window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 좀비 아포칼립스 전용 맵: 미국 교외 주택가
//  · 동서로 뻗은 주택가 3줄(양쪽에 집) + 남북 연결 도로 3줄
//  · 집은 모두 들어갈 수 있는 1~3층 주택 (거실 · 주방 · 욕실 · 침실 · 다락) + 가구 가득
//  · 물건은 가구 안(서랍 · 수납장 · 냉장고 · 싱크대 · 책장 · 테이블 …)에만 → map.zContainers 에 등록
//  · 텍스처는 크기에 맞춰 반복(월드 좌표 UV) → 늘어나 뭉개진 '픽셀' 느낌이 나지 않음
// =====================================================================
(function () {
  const UM = window.UrbanFPS.UrbanMap;
  if (!UM) return;
  const P = UM.prototype;

  // 맑은 미국 교외 하늘 (낮 파란 하늘 · 해질녘 금빛 · 정전된 밤은 아주 어두움)
  window.UrbanFPS.PALETTE_SUBURB = {
    day: { sky: 0x9cc4e8, fog: 0.0027, hemi: 0.95, hemiCol: 0xe4eef8, sun: 1.15, sunCol: 0xfff4dc, sunPos: [90, 150, 60] },
    dusk: { sky: 0xd88a55, fog: 0.0035, hemi: 0.55, hemiCol: 0xf0b080, sun: 0.75, sunCol: 0xffa25a, sunPos: [170, 38, 40] },
    night: { sky: 0x05070c, fog: 0.0105, hemi: 0.1, hemiCol: 0x2a3550, sun: 0.07, sunCol: 0x7d90c0, sunPos: [-70, 150, -90] }
  };
  // 월드: 1080m × 1080m (±540). '#' 모양 고속도로 4줄(x=±215, z=±215)이 9칸으로 나눔
  //  가운데 = 송신타워 산 · 북서 = 메이플 힐(시작 마을) · 북동 = 시가지 · 남동 = 오크데일 · 남서 = 교도소
  //  북 = 공장 · 공사장 · 제재소 / 남 = 군부대 · 주유소 / 동 = 파인 크릭(소방서 · 학교) / 서 = 시더 밸리(경찰서 · 마트 · 주유소)
  const WH = 540;
  const HWY = 215;
  const MTN = { R0: 26, R1: 178, H: 44 };            // 산: 정상 평지 반지름 · 산기슭 반지름 · 높이
  const SPIRAL = { r0: 176, r1: 30, turns: 2, a0: Math.PI / 2 }; // 산 나선 흙길 (남쪽 기슭 → 남쪽 정상 입구)
  window.UrbanFPS.SUBURB_HALF = WH;

  const ROAD_W = 10;

  // ---------- 캔버스 텍스처 (크게 그리고 밉맵 · 이방성 필터 → 가까이서도 선명) ----------
  const TEX = {};
  function canvasTex(key, size, draw) {
    if (TEX[key]) return TEX[key];
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    draw(x, size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    TEX[key] = t;
    return t;
  }
  const noise = (x, S, n, a, light) => {
    for (let i = 0; i < n; i++) {
      x.fillStyle = `rgba(${light ? '255,255,255' : '0,0,0'},${Math.random() * a})`;
      x.fillRect(Math.random() * S, Math.random() * S, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  };

  P._sbMats = function () {
    if (this._sbM) return this._sbM;
    const M = (o, uvm = 1) => { const m = new THREE.MeshStandardMaterial(o); m.userData.uvm = uvm; return m; };
    // 가로 판자 외벽 (랩 사이딩) — 흰 바탕에 그림자 줄 → 색은 재질 color 로
    const siding = canvasTex('siding', 512, (x, S) => {
      x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, S, S);
      const n = 8;
      for (let i = 0; i < n; i++) {
        const y = (i / n) * S;
        const g = x.createLinearGradient(0, y, 0, y + S / n);
        g.addColorStop(0, 'rgba(0,0,0,0.22)'); g.addColorStop(0.12, 'rgba(0,0,0,0.04)'); g.addColorStop(0.9, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.1)');
        x.fillStyle = g; x.fillRect(0, y, S, S / n);
      }
      noise(x, S, 2500, 0.05, false);
      // 낡은 얼룩 · 흙탕
      for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(90,80,60,${Math.random() * 0.06})`; x.beginPath(); x.ellipse(Math.random() * S, S - Math.random() * 90, 60 + Math.random() * 90, 20 + Math.random() * 30, 0, 0, 7); x.fill(); }
    });
    const brick = canvasTex('brick', 512, (x, S) => {
      x.fillStyle = '#8c8379'; x.fillRect(0, 0, S, S);
      const rows = 16, bw = S / 6;
      for (let r = 0; r < rows; r++) {
        const y = (r / rows) * S, off = r % 2 ? bw / 2 : 0;
        for (let c = -1; c < 7; c++) {
          const v = 150 + Math.random() * 50;
          x.fillStyle = `rgb(${v},${v * 0.52 | 0},${v * 0.4 | 0})`;
          x.fillRect(c * bw + off + 2, y + 2, bw - 4, S / rows - 4);
        }
      }
      noise(x, S, 4000, 0.08, false);
    });
    const shingle = canvasTex('shingle', 512, (x, S) => {
      x.fillStyle = '#3a3a3c'; x.fillRect(0, 0, S, S);
      const rows = 14, tw = S / 10;
      for (let r = 0; r < rows; r++) {
        const y = (r / rows) * S, off = r % 2 ? tw / 2 : 0;
        for (let c = -1; c < 11; c++) {
          const v = 70 + Math.random() * 45;
          x.fillStyle = `rgb(${v},${v},${v + 4})`;
          x.fillRect(c * tw + off + 1, y, tw - 2, S / rows - 3);
        }
        x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, y + S / rows - 3, S, 3);
      }
      noise(x, S, 6000, 0.12, true);
    });
    const plaster = canvasTex('plaster', 256, (x, S) => { x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, S, S); noise(x, S, 3000, 0.035, false); });
    const wood = canvasTex('hardwood', 512, (x, S) => {
      const n = 8;
      for (let i = 0; i < n; i++) {
        const v = 120 + Math.random() * 40;
        x.fillStyle = `rgb(${v},${v * 0.72 | 0},${v * 0.48 | 0})`;
        x.fillRect(0, (i / n) * S, S, S / n);
        for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(60,35,15,${Math.random() * 0.25})`; x.beginPath(); const yy = (i / n) * S + Math.random() * S / n; x.moveTo(0, yy); x.bezierCurveTo(S * 0.3, yy + 3, S * 0.6, yy - 3, S, yy); x.stroke(); }
        x.fillStyle = 'rgba(30,18,8,0.6)'; x.fillRect(0, (i / n) * S, S, 2);
        const cut = Math.random() * S; x.fillRect(cut, (i / n) * S, 2, S / n);
      }
    });
    const tile = canvasTex('tile', 256, (x, S) => {
      x.fillStyle = '#9a9a96'; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 225 + Math.random() * 18; x.fillStyle = `rgb(${v},${v},${v - 4})`; x.fillRect(i * S / 4 + 2, j * S / 4 + 2, S / 4 - 4, S / 4 - 4); }
      noise(x, S, 800, 0.05, false);
    });
    const carpet = canvasTex('carpet', 256, (x, S) => { x.fillStyle = '#c8c2b6'; x.fillRect(0, 0, S, S); noise(x, S, 9000, 0.12, false); noise(x, S, 5000, 0.1, true); });
    const lawn = canvasTex('lawn', 512, (x, S) => {
      x.fillStyle = '#4f7a34'; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 26000; i++) { const g = 80 + Math.random() * 70; x.fillStyle = `rgba(${g * 0.5 | 0},${g | 0},${g * 0.3 | 0},0.5)`; x.fillRect(Math.random() * S, Math.random() * S, 1, 2 + Math.random() * 3); }
      for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(120,110,60,${Math.random() * 0.12})`; x.beginPath(); x.arc(Math.random() * S, Math.random() * S, 20 + Math.random() * 50, 0, 7); x.fill(); }
    });
    const asphalt = canvasTex('asphalt', 512, (x, S) => {
      x.fillStyle = '#3b3c3f'; x.fillRect(0, 0, S, S);
      noise(x, S, 30000, 0.2, true); noise(x, S, 20000, 0.25, false);
      for (let i = 0; i < 5; i++) { x.strokeStyle = 'rgba(15,15,15,0.55)'; x.lineWidth = 2; x.beginPath(); let px = Math.random() * S, py = Math.random() * S; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (Math.random() - 0.5) * 70; py += (Math.random() - 0.5) * 70; x.lineTo(px, py); } x.stroke(); }
    });
    const concrete = canvasTex('concrete', 512, (x, S) => {
      x.fillStyle = '#b7b4ad'; x.fillRect(0, 0, S, S); noise(x, S, 14000, 0.1, false); noise(x, S, 8000, 0.08, true);
      x.fillStyle = 'rgba(60,60,60,0.5)'; x.fillRect(0, 0, S, 3); x.fillRect(0, 0, 3, S);
    });
    const granite = canvasTex('granite', 256, (x, S) => { x.fillStyle = '#2d2d30'; x.fillRect(0, 0, S, S); noise(x, S, 6000, 0.5, true); noise(x, S, 3000, 0.5, false); });
    const quilt = canvasTex('quilt', 256, (x, S) => {
      const cols = ['#7f96b5', '#d8d2c4', '#a86b5f', '#5e7a64', '#d9b56b'];
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = cols[(i * 3 + j * 7) % cols.length]; x.fillRect(i * S / 8, j * S / 8, S / 8, S / 8); }
      x.strokeStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * S / 8, 0); x.lineTo(i * S / 8, S); x.moveTo(0, i * S / 8); x.lineTo(S, i * S / 8); x.stroke(); }
      noise(x, S, 3000, 0.08, false);
    });
    const rug = canvasTex('rug', 256, (x, S) => {
      x.fillStyle = '#7a2e2a'; x.fillRect(0, 0, S, S);
      x.strokeStyle = '#d9c08a'; x.lineWidth = 8; x.strokeRect(14, 14, S - 28, S - 28);
      x.strokeStyle = '#1f2e4a'; x.lineWidth = 5; x.strokeRect(30, 30, S - 60, S - 60);
      x.fillStyle = '#d9c08a'; x.beginPath(); x.moveTo(S / 2, 60); x.lineTo(S - 60, S / 2); x.lineTo(S / 2, S - 60); x.lineTo(60, S / 2); x.closePath(); x.fill();
      noise(x, S, 4000, 0.15, false);
    });
    const books = canvasTex('books', 256, (x, S) => {
      x.fillStyle = '#2a1f17'; x.fillRect(0, 0, S, S);
      for (let r = 0; r < 4; r++) {
        let px = 0;
        while (px < S) {
          const w = 6 + Math.random() * 12, h = S / 4 * (0.65 + Math.random() * 0.3);
          x.fillStyle = `hsl(${Math.random() * 360},${30 + Math.random() * 40}%,${25 + Math.random() * 30}%)`;
          x.fillRect(px, (r + 1) * S / 4 - h - 4, w - 1, h);
          x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(px + 1, (r + 1) * S / 4 - h + 6, w - 3, 2);
          px += w;
        }
        x.fillStyle = '#4a3526'; x.fillRect(0, (r + 1) * S / 4 - 4, S, 4);
      }
    });
    const art = canvasTex('art', 256, (x, S) => {
      const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#8fb6d9'); g.addColorStop(0.55, '#e8d6a8'); g.addColorStop(0.56, '#5f7f4a'); g.addColorStop(1, '#3d5532');
      x.fillStyle = g; x.fillRect(0, 0, S, S);
      x.fillStyle = '#f5e6b0'; x.beginPath(); x.arc(S * 0.7, S * 0.3, 24, 0, 7); x.fill();
      x.fillStyle = '#2f4a2a'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(i * 60 + 10, S * 0.58); x.lineTo(i * 60 + 40, S * 0.3); x.lineTo(i * 60 + 70, S * 0.58); x.fill(); }
      x.strokeStyle = '#6b4a2a'; x.lineWidth = 16; x.strokeRect(0, 0, S, S);
    });
    const cabinetFront = canvasTex('cabfront', 256, (x, S) => {
      x.fillStyle = '#f1efe9'; x.fillRect(0, 0, S, S);
      x.strokeStyle = 'rgba(0,0,0,0.18)'; x.lineWidth = 6; x.strokeRect(14, 14, S - 28, S - 28);
      x.fillStyle = '#8a8a8a'; x.fillRect(S - 40, S / 2 - 16, 8, 32);
      noise(x, S, 1500, 0.04, false);
    });
    const blood = canvasTex('blood', 256, (x, S) => {
      x.clearRect(0, 0, S, S);
      for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(${70 + Math.random() * 40},6,4,${0.4 + Math.random() * 0.5})`; x.beginPath(); x.ellipse(S / 2 + (Math.random() - 0.5) * S * 0.6, S / 2 + (Math.random() - 0.5) * S * 0.6, 6 + Math.random() * 40, 4 + Math.random() * 24, Math.random() * 3, 0, 7); x.fill(); }
    });
    this._sbM = {
      siding: [0xf2efe6, 0xc9d6df, 0xd8c9a8, 0xb9bcb6, 0xe6d9a2, 0xa9b8a0, 0xa7b5c9, 0xe8e0d0].map((c) => M({ map: siding, color: c, roughness: 0.85 }, 2.4)),
      brick: M({ map: brick, roughness: 0.9 }, 2.2),
      shingle: [0x6a6a6e, 0x7a5e4e, 0x56585e, 0x8a7a6a].map((c) => M({ map: shingle, color: c, roughness: 0.9 }, 3.5)),
      trim: M({ color: 0xf4f3ee, roughness: 0.6 }),
      trimDark: M({ color: 0x2e3238, roughness: 0.6 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x9ab4c6, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.32, depthWrite: false }),
      paint: [0xece6da, 0xdde6e8, 0xe9dcc9, 0xe2e8dc, 0xf1ede6, 0xe6dde6].map((c) => M({ map: plaster, color: c, roughness: 0.9 }, 2.5)),
      hardwood: M({ map: wood, roughness: 0.55 }, 2.2),
      tile: M({ map: tile, roughness: 0.35 }, 1.2),
      carpet: [0xc8c2b6, 0xb0b8c0, 0xc0b0a0].map((c) => M({ map: carpet, color: c, roughness: 1 }, 1.5)),
      lawn: M({ map: lawn, color: 0xc4cdb0, roughness: 1 }, 6),
      // 천장: 아래를 향해 햇빛을 못 받으므로 은은한 자체광(반사광 흉내) — 낮 밝기에 맞춰 zsurv 가 조절
      ceiling: M({ map: plaster, color: 0xf4f2ec, roughness: 0.95, emissive: 0x4a4844, emissiveIntensity: 1 }, 2.5),
      asphalt: M({ map: asphalt, roughness: 0.95 }, 6),
      concrete: M({ map: concrete, roughness: 0.92 }, 2),
      granite: M({ map: granite, roughness: 0.3, metalness: 0.1 }, 1),
      cabinet: M({ map: cabinetFront, roughness: 0.6 }, 0.7),
      cabWood: M({ color: 0x8a5d3b, roughness: 0.6 }),
      darkWood: M({ color: 0x4a3222, roughness: 0.55 }),
      lightWood: M({ color: 0xb58a5e, roughness: 0.6 }),
      steel: M({ color: 0xc4c7cc, roughness: 0.25, metalness: 0.85 }),
      enamel: M({ color: 0xf6f6f3, roughness: 0.25 }),
      black: M({ color: 0x111214, roughness: 0.25, metalness: 0.3 }),
      fabric: [0x6b7a8f, 0x8a6f5a, 0x4f5d4a, 0x9a8f80, 0x7a4a4a, 0x3f4a5a].map((c) => M({ color: c, roughness: 1 })),
      bedding: M({ color: 0xf2efe8, roughness: 1 }),
      quilt: M({ map: quilt, roughness: 1 }, 2.2),
      rug: M({ map: rug, roughness: 1 }, 2.4),
      books: M({ map: books, roughness: 0.9 }, 1.8),
      art: M({ map: art, roughness: 0.7 }, 0.9),
      shade: M({ color: 0xefe3c4, roughness: 1, emissive: 0x332a18, emissiveIntensity: 0.25 }),
      plant: M({ color: 0x3f6a32, roughness: 1 }),
      pot: M({ color: 0x9a5a3a, roughness: 0.9 }),
      fence: M({ color: 0xf2f1ec, roughness: 0.7 }),
      privacy: M({ color: 0x8c6a4a, roughness: 0.9 }),
      mailbox: M({ color: 0x2a3340, roughness: 0.5, metalness: 0.4 }),
      bin: M({ color: 0x2f4f3a, roughness: 0.7 }),
      pool: M({ color: 0x3fa6c9, roughness: 0.1, metalness: 0.1 }),
      poolWall: M({ color: 0x5d7fa0, roughness: 0.6 }),
      yellow: M({ color: 0xf2c230, roughness: 0.6 }),
      white: M({ color: 0xf1f1ee, roughness: 0.7 }),
      curb: M({ map: concrete, color: 0xd0cdc5, roughness: 0.9 }, 1.5),
      blood: new THREE.MeshStandardMaterial({ map: blood, transparent: true, depthWrite: false, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }),
      bark: M({ color: 0x5a4632, roughness: 1 }),
      hedge: M({ color: 0x35582a, roughness: 1, flatShading: true }),
      towel: M({ color: 0x8fb3c9, roughness: 1 }),
      pillow: M({ color: 0xfaf8f2, roughness: 1 })
    };
    return this._sbM;
  };

  // ---------- 월드 좌표 UV 상자: 텍스처가 크기만큼 반복되어 늘어나지 않음 ----------
  P._sbGeo = function (x, y, z, w, h, d, uvm) {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const m = uvm || 1;
    // BoxGeometry 면 순서: +x, -x, +y, -y, +z, -z (면마다 정점 4개)
    for (let f = 0; f < 6; f++) {
      for (let k = 0; k < 4; k++) {
        const i = f * 4 + k;
        const u0 = uv.getX(i), v0 = uv.getY(i);
        let u, v;
        if (f < 2) { u = (z - d / 2 + u0 * d) / m; v = (y - h / 2 + v0 * h) / m; } // 옆면: 깊이 × 높이
        else if (f < 4) { u = (x - w / 2 + u0 * w) / m; v = (z - d / 2 + v0 * d) / m; } // 윗면 · 밑면
        else { u = (x - w / 2 + u0 * w) / m; v = (y - h / 2 + v0 * h) / m; } // 앞 · 뒤
        uv.setXY(i, u, v);
      }
    }
    return g;
  };
  P._sbBox = function (x, y, z, w, h, d, mat, o = {}) {
    if (w <= 0.001 || h <= 0.001 || d <= 0.001) return;
    const g = this._sbGeo(x, y, z, w, h, d, mat.userData && mat.userData.uvm);
    this._tmpM.makeTranslation(x, y, z);
    this._batch(g, this._tmpM, mat, o.castShadow !== false);
    if (o.raycast !== false) this._addRayAABB(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2);
    if (o.collide) this._addCollider(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2, o.tag || 'wall');
    if (o.walkable) {
      const topY = y + h / 2;
      const s = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, maxTopY: topY, getY: () => topY };
      this.walkableSurfaces.push(s);
      this.walkGrid.insert(s);
    }
    if (o.minimap) this.buildingBlocks2D.push({ x: x - w / 2, z: z - d / 2, w, d, color: o.minimapColor || '#475569' });
    if (o.cover) this.coverPoints.push({ x, y: y - h / 2, z, radius: Math.max(w, d) * 0.5 + 1.0 });
  };

  // 박공지붕: 앞뒤(z) 방향 경사, 용마루는 x 방향
  P._sbRoofGeo = function (w, d, rise, over) {
    const W = w / 2 + over, D = d / 2 + over;
    const pos = [], uv = [], idx = [];
    const quad = (a, b, c, e, uvs) => { const o = pos.length / 3; pos.push(...a, ...b, ...c, ...e); uv.push(...uvs); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const sl = Math.hypot(D, rise) / 3.5;
    const ww = (2 * W) / 3.5;
    quad([-W, 0, D], [W, 0, D], [W, rise, 0], [-W, rise, 0], [0, 0, ww, 0, ww, sl, 0, sl]);     // 앞 경사
    quad([W, 0, -D], [-W, 0, -D], [-W, rise, 0], [W, rise, 0], [0, 0, ww, 0, ww, sl, 0, sl]);   // 뒤 경사
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  P._sbGableGeo = function (w, d, rise) { // 옆면 삼각형 박공벽
    const g = new THREE.BufferGeometry();
    const D = d / 2;
    const s = 2.4;
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, D, 0, 0, -D, 0, rise, 0, 0, 0, -D, 0, 0, D, 0, rise, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([D / s, 0, -D / s, 0, 0, rise / s, -D / s, 0, D / s, 0, 0, rise / s], 2));
    g.computeVertexNormals();
    return g;
  };

  // =====================================================================
  // 맵 전체
  // =====================================================================
  P._buildSuburbMap = function () {
    const S = this._sbMats();
    this._sbMats2();
    const rng = this.rng;
    this.zContainers = [];
    this.zFloorSpots = [];
    this.zZones = [];
    this.nmRegionLabels = [];
    this.grassRects = [];
    this.sbNoGrass = []; // 집 · 차고 · 포치 자리 (벽 틈으로 풀이 실내에 삐져나오지 않게)
    this.supplyDropZones = [];
    this._sbLots = [];
    this._sbOcc = new Uint8Array(270 * 270); // 4m 칸 점유 지도 (숲이 길 · 건물 위에 나지 않게)
    // 산 지형 (가운데만 솟음 · 나머지는 평지 y=0) — _liftOn 은 쓰지 않음 (높이는 직접 지정)
    this._terrainFn = (x, z) => this._sbTerrainH(x, z);
    this._mtnRay = (o, d, maxT) => this._sbMtnRay(o, d, maxT);
    const t0 = performance.now();

    // 땅 (잔디) — 길 · 보도 · 마당은 그 위에 얇게
    const ground = new THREE.Mesh(this._sbGeo(0, -0.05, 0, WH * 2 + 220, 0.1, WH * 2 + 220, 6), S.lawn);
    ground.position.set(0, -0.05, 0);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // ---- 송신타워 산 · 정상 기지 ----
    this._sbMountain(rng);
    this._sbTowerCompound(rng);

    // ---- 고속도로 (# 모양) · 옆길이 붙는 곳은 가드레일을 끊음 ----
    this._sbJunc = [
      [-224, -420], [-224, -328], [-377, -224], [224, 328], [224, 420], [377, 224],
      [224, -46], [224, 46], [377, -206], [377, 206], [224, -118], [224, 118],
      [-224, -46], [-224, 46], [-377, -206], [-377, 206], [-224, -118], [-224, 118],
      [0, 206], [-115, -224], [55, -224], [165, -224], [-80, 224], [130, 224], [-377, 224],
      [262, 206], [-262, 206], [-292, -206], [-432, -206],
      [224, -250], [224, -320], [224, -390], [224, -460], [250, -224], [320, -224], [390, -224], [460, -224]
    ];
    // ---- 고속도로 (# 모양) ----
    for (const c of [-HWY, HWY]) { this._sbHighway('x', c, rng); this._sbHighway('z', c, rng); }
    for (const x of [-HWY, HWY]) for (const z of [-HWY, HWY]) this._sbBox(x, 0.034, z, 18.4, 0.02, 18.4, S.asphalt, { raycast: false, castShadow: false });

    // ---- 마을 4곳 (기존 주택 그대로) ----
    let houseIdx = 0;
    const towns = [
      { name: '메이플 힐', ax: -377, streets: [-420, -328], offs: [-114, -84, -54, -24, 24, 54, 84], x0: -505, x1: -224, avZ0: -472, avZ1: -224 },
      { name: '오크데일', ax: 377, streets: [328, 420], offs: [-84, -54, -24, 24, 54, 84], x0: 224, x1: 492, avZ0: 224, avZ1: 472 },
      { name: '파인 크릭', ax: 377, streets: [-46, 46], offs: [-54, -24, 24, 54], x0: 224, x1: 470, avZ0: -206, avZ1: 206 },
      { name: '시더 밸리', ax: -377, streets: [-46, 46], offs: [-54, -24, 24, 54], x0: -470, x1: -224, avZ0: -206, avZ1: 206 }
    ];
    for (const t of towns) houseIdx = this._sbTown(t, houseIdx, rng);

    // ---- 동쪽 · 서쪽 마을 옆 시설 ----
    for (const sx of [-1, 1]) {
      this._sbRuralRoad(sx > 0 ? 224 : -500, -118, sx > 0 ? 500 : -224, -118, 8);
      this._sbRuralRoad(sx > 0 ? 224 : -500, 118, sx > 0 ? 500 : -224, 118, 8);
    }
    this._sbFireStation(290, -160);
    this._sbSchool(445, -160, rng);
    this._sbGasStation(262, 150, -1, rng, '파인 크릭 주유소');
    this._sbChurch(440, 160);
    this._sbPolice(-292, -160, rng);
    this._sbMart(-432, -166, rng);
    this._sbGasStation(-262, 150, -1, rng, '시더 밸리 주유소');
    this._sbDiner(-420, 150, rng);

    // ---- 북쪽: 공장 · 공사장 · 제재소 ----
    this._sbFactory(rng);
    this._sbConstruction(rng);
    this._sbLumber(rng);
    // ---- 남쪽: 군부대 · 주유소 ----
    this._sbMilitary(rng);
    this._sbGasStation(130, 250, -1, rng, '하이웨이 주유소');
    // ---- 북동: 폐허 시가지 · 남서: 교도소 ----
    this._sbCity(rng);
    this._sbPrison(rng);

    // ---- 숲 (빈 땅 채우기) ----
    this._sbForest(rng);

    // ---- 맵 바깥 경계: 높은 나무 울타리 + 바깥 숲 ----
    for (const [x, z, w, d] of [[0, -WH, WH * 2, 2], [0, WH, WH * 2, 2], [-WH, 0, 2, WH * 2], [WH, 0, 2, WH * 2]]) {
      this._addCollider(x - w / 2, x + w / 2, 0, 12, z - d / 2, z + d / 2, 'wall');
      this._addRayAABB(x - w / 2, x + w / 2, 0, 12, z - d / 2, z + d / 2);
      this._sbBox(x, 1.1, z, w, 2.2, d, S.privacy, { raycast: false, castShadow: false });
    }
    for (let t = -WH - 10; t <= WH + 10; t += 6 + rng() * 5) {
      for (const k of [0]) {
        const o = 6 + k * 9 + rng() * 8;
        for (const [x, z] of [[t, -WH - o], [t, WH + o], [-WH - o, t], [WH + o, t]]) this._sbTree(x, z, rng, rng() < 0.6 ? 'pine' : 'leaf', false);
      }
    }

    // ---- 구역 (전체 지도 지명 · 좀비 밀도) ----
    const Z = (name, kind, x, z, r, dens, big) => { this.zZones.push({ name, kind, x, z, r, dens }); if (big !== null) this.nmRegionLabels.push({ x, z, text: name, big: !!big, color: big ? '#f8fafc' : kind === 'tower' ? '#fca5a5' : '#fde68a' }); };
    Z('송신타워', 'tower', 0, 0, 48, 4, true);
    Z('송신탑 산', 'mountain', 0, 0, 178, 1.4, null);
    Z('메이플 힐', 'town', -377, -374, 150, 1, true);
    Z('오크데일', 'town', 377, 374, 140, 1.1, true);
    Z('파인 크릭', 'town', 377, 0, 120, 1.2, true);
    Z('시더 밸리', 'town', -377, 0, 120, 1.2, true);
    Z('리버턴 시가지', 'city', 385, -385, 150, 2, true);
    Z('블랙록 교도소', 'prison', -377, 377, 130, 2, true);
    Z('포트 하일랜드 기지', 'military', -80, 350, 100, 2, true);
    Z('해밀턴 공장', 'factory', -115, -365, 85, 1.5, false);
    Z('공사 현장', 'construction', 55, -362, 60, 1.3, false);
    Z('그린우드 제재소', 'lumber', 165, -365, 50, 1, false);
    Z('소방서', 'fire', 290, -160, 26, 1.3, false);
    Z('링컨 초등학교', 'school', 445, -160, 34, 1.5, false);
    Z('경찰서', 'police', -292, -160, 26, 1.8, false);
    Z('프레시 마트', 'mart', -432, -166, 34, 1.5, false);
    Z('파인 크릭 주유소', 'gas', 262, 150, 24, 1, false);
    Z('시더 밸리 주유소', 'gas', -262, 150, 24, 1, false);
    Z('하이웨이 주유소', 'gas', 130, 250, 24, 1, false);
    Z('북부 숲', 'forest', 160, -500, 60, 0.4, null);
    Z('남동 숲', 'forest', 120, 400, 90, 0.4, null);
    Z('고속도로', 'highway', 0, -HWY, 20, 0.4, null);

    // ---- 보급/좀비 기준점 ----
    for (const t of towns) for (const z of t.streets) for (const o of [-60, 60]) this.supplyDropZones.push({ x: t.ax + o, z });
    for (const [x, z] of [[-80, 330], [-377, 400], [385, -355], [-115, -330]]) this.supplyDropZones.push({ x, z });

    // 시작 위치: 메이플 힐 남쪽 길(z=-328) 남쪽 첫 집 거실 안 (현관문 바로 안쪽)
    const start = this._sbLots.find((l) => l.street === -328 && l.side === 1 && l.x === -377 + 24) || this._sbLots[0];
    this.zStart = { x: start.doorX, z: start.doorZ + start.side * 1.6, y: 0.2 };
    window.UrbanFPS.PLAYER_SPAWN = { x: this.zStart.x, z: this.zStart.z, y: 0.2 };
    this._sbBuildMs = performance.now() - t0;
  };

  // ---------- 점유 지도 (4m 칸) ----------
  P._sbOccMark = function (x0, z0, x1, z1) {
    const O = this._sbOcc;
    if (!O) return;
    const i0 = Math.max(0, Math.floor((Math.min(x0, x1) + WH) / 4)), i1 = Math.min(269, Math.floor((Math.max(x0, x1) + WH) / 4));
    const j0 = Math.max(0, Math.floor((Math.min(z0, z1) + WH) / 4)), j1 = Math.min(269, Math.floor((Math.max(z0, z1) + WH) / 4));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) O[j * 270 + i] = 1;
  };
  P._sbOccAt = function (x, z) {
    const i = Math.floor((x + WH) / 4), j = Math.floor((z + WH) / 4);
    if (i < 0 || j < 0 || i > 269 || j > 269) return 1;
    return this._sbOcc[j * 270 + i];
  };

  // 구간 [a,b] 에서 교차 도로 자리(c ± half)를 뺀 조각들
  const splitSpans = (a, b, cuts, half) => {
    const out = [];
    let cur = a;
    for (const c of (cuts || []).slice().sort((p, q) => p - q)) {
      if (c + half < a || c - half > b) continue;
      if (c - half > cur) out.push([cur, c - half]);
      cur = Math.max(cur, c + half);
    }
    if (b > cur) out.push([cur, b]);
    return out;
  };

  // ---------- 마을 도로 (동서) ----------
  P._sbRoadX = function (x0, x1, z, cross) {
    const S = this._sbM;
    const L = x1 - x0, cx = (x0 + x1) / 2;
    this._sbBox(cx, 0.02, z, L, 0.04, ROAD_W, S.asphalt, { raycast: false, castShadow: false });
    this._sbOccMark(x0, z - ROAD_W / 2 - 4, x1, z + ROAD_W / 2 + 4);
    // 중앙 황색 겹선 · 흰 가장자리선
    for (const [a, b] of splitSpans(x0, x1, cross, ROAD_W / 2)) {
      for (const o of [-0.14, 0.14]) this._sbBox((a + b) / 2, 0.045, z + o, b - a, 0.005, 0.1, S.yellow, { raycast: false, castShadow: false });
      for (const o of [-ROAD_W / 2 + 0.35, ROAD_W / 2 - 0.35]) this._sbBox((a + b) / 2, 0.045, z + o, b - a, 0.005, 0.12, S.white, { raycast: false, castShadow: false });
    }
    // 연석 · 보도 (교차로는 끊음) · 가로수 · 꺼진 가로등
    for (const s of [-1, 1]) {
      for (const [a, b] of splitSpans(x0, x1, cross, ROAD_W / 2 + 2.6)) {
        this._sbBox((a + b) / 2, 0.08, z + s * (ROAD_W / 2 + 0.1), b - a, 0.16, 0.2, S.curb, { raycast: false, walkable: true, castShadow: false });
        this._sbBox((a + b) / 2, 0.06, z + s * (ROAD_W / 2 + 1.0 + 0.7), b - a, 0.12, 1.6, S.concrete, { raycast: false, walkable: true, castShadow: false });
      }
      for (let x = x0 + 8; x < x1 - 8; x += 22) {
        if ((cross || []).some((ax) => Math.abs(ax - x) < 9)) continue;
        const tz = z + s * (ROAD_W / 2 + 3.2);
        if (window.UrbanFPS.Foliage && this.rng() < 0.75) {
          const tx = x + (this.rng() - 0.5) * 3;
          this._leafTree(tx, tz, this.rng, 'oak', this.rng() < 0.4 ? 'dark' : 'oak');
          this._addCollider(tx - 0.3, tx + 0.3, 0, 4, tz - 0.3, tz + 0.3, 'tree');
        }
        if ((Math.round(x) % 44 + 44) % 44 < 22) {
          this._sbBox(x + 6, 3.2, z + s * (ROAD_W / 2 + 0.6), 0.14, 6.4, 0.14, S.trimDark, { collide: true });
          this._sbBox(x + 6, 6.35, z + s * (ROAD_W / 2 - 0.2), 0.12, 0.1, 1.6, S.trimDark, { raycast: false });
          this._sbBox(x + 6, 6.28, z + s * (ROAD_W / 2 - 0.9), 0.35, 0.12, 0.5, S.steel, { raycast: false });
        }
      }
    }
    for (let x = x0 + 8; x < x1 - 8; x += 16) this.spawnPoints.push({ x, y: 0, z: z + (this.rng() - 0.5) * 6, isRooftop: false });
  };
  P._sbRoadZ = function (z0, z1, x, cross) {
    const S = this._sbM;
    const L = z1 - z0, cz = (z0 + z1) / 2;
    this._sbBox(x, 0.021, cz, ROAD_W, 0.04, L, S.asphalt, { raycast: false, castShadow: false });
    this._sbOccMark(x - ROAD_W / 2 - 4, z0, x + ROAD_W / 2 + 4, z1);
    for (const [a, b] of splitSpans(z0, z1, cross, ROAD_W / 2)) {
      for (const o of [-0.14, 0.14]) this._sbBox(x + o, 0.046, (a + b) / 2, 0.1, 0.005, b - a, S.yellow, { raycast: false, castShadow: false });
    }
    for (const s of [-1, 1]) {
      for (const [a, b] of splitSpans(z0, z1, cross, ROAD_W / 2 + 2.6)) {
        this._sbBox(x + s * (ROAD_W / 2 + 0.1), 0.08, (a + b) / 2, 0.2, 0.16, b - a, S.curb, { raycast: false, walkable: true, castShadow: false });
        this._sbBox(x + s * (ROAD_W / 2 + 1.7), 0.06, (a + b) / 2, 1.6, 0.12, b - a, S.concrete, { raycast: false, walkable: true, castShadow: false });
      }
    }
    for (let z = z0 + 8; z < z1 - 8; z += 16) this.spawnPoints.push({ x: x + (this.rng() - 0.5) * 6, y: 0, z, isRooftop: false });
  };

  // ---------- 마을 한 곳: 동서 주택가 도로 + 남북 큰길 + 양쪽 필지 ----------
  P._sbTown = function (t, houseIdx, rng) {
    const S = this._sbM;
    for (const z of t.streets) this._sbRoadX(t.x0, t.x1, z, [t.ax]);
    this._sbRoadZ(t.avZ0, t.avZ1, t.ax, t.streets);
    for (const z of t.streets) this._sbBox(t.ax, 0.026, z, ROAD_W + 0.2, 0.02, ROAD_W + 0.2, S.asphalt, { raycast: false, castShadow: false });
    for (const z of t.streets) {
      for (const side of [-1, 1]) {
        for (const off of t.offs) {
          const front = z + side * (ROAD_W / 2 + 2.4 + 0.6);
          const lotDepth = 38;
          this._sbLot(t.ax + off, front + side * (lotDepth / 2), side, lotDepth, houseIdx++, rng, z);
        }
      }
    }
    // 도로 위 방치된 차 · 핏자국
    const carCols = [0x7a1f1f, 0x1f3a5f, 0x2e2e2e, 0xb8b8b0, 0x3f5f3a, 0x8a6a2a, 0xdcdcd6, 0x4a2a5a];
    for (const z of t.streets) {
      for (let x = t.x0 + 10; x < t.x1 - 10; x += 18 + rng() * 26) {
        if (Math.abs(t.ax - x) < 9) continue;
        const lane = rng() < 0.5 ? -2.4 : 2.4;
        const yaw = (lane > 0 ? Math.PI / 2 : -Math.PI / 2) + (rng() - 0.5) * (rng() < 0.25 ? 1.6 : 0.3);
        this._buildAbandonedCar(x, z + lane, yaw, carCols[Math.floor(rng() * carCols.length)]);
        if (rng() < 0.3) this._sbBox(x + 2, 0.031, z + lane * 0.4, 2.4, 0.005, 2.4, S.blood, { raycast: false, castShadow: false });
      }
    }
    for (let z = t.avZ0 + 14; z < t.avZ1 - 14; z += 30 + rng() * 30) {
      if (t.streets.some((sz) => Math.abs(sz - z) < 10)) continue;
      if (rng() < 0.55) this._buildAbandonedCar(t.ax + (rng() < 0.5 ? -2.4 : 2.4), z, (rng() < 0.5 ? 0 : Math.PI) + (rng() - 0.5) * 0.5, carCols[Math.floor(rng() * carCols.length)]);
    }
    return houseIdx;
  };

  // =====================================================================
  // 필지 한 칸: 앞마당 · 진입로 · 우편함 · 울타리 · 뒷마당(수영장) + 집
  //  side = +1 이면 집이 도로의 남쪽(+z)에 있고 현관이 -z(도로)를 향함
  // =====================================================================
  P._sbLot = function (lx, cz, side, lotDepth, idx, rng, street) {
    const S = this._sbM;
    const lotW = 30;
    const fz = -side; // 집 기준 '앞(+lz)' 이 월드에서 향하는 z 부호 (도로 쪽)
    const W = 12 + Math.floor(rng() * 4);       // 집 폭 12~15
    const D = 10 + Math.floor(rng() * 3);        // 집 깊이 10~12
    const r = rng();
    const floors = r < 0.32 ? 1 : r < 0.84 ? 2 : 3;
    const setback = 9 + rng() * 2;               // 도로 쪽 필지 경계에서 집 앞벽까지
    const lotFront = cz - side * lotDepth / 2;   // 도로 쪽 경계 (z)
    const hz = lotFront + side * (setback + D / 2);
    const hasGarage = rng() < 0.55;
    const gSide = rng() < 0.5 ? -1 : 1;
    const hx = lx - (hasGarage ? gSide * 3.2 : 0);
    const L = (ax, az) => [hx + ax, hz + az * fz]; // 집 로컬 → 월드 (x 는 그대로, z 는 앞이 도로 쪽)

    // 잔디 영역 (3D 풀)
    this.grassRects.push({ x0: lx - lotW / 2, x1: lx + lotW / 2, z0: Math.min(lotFront, cz + side * lotDepth / 2), z1: Math.max(lotFront, cz + side * lotDepth / 2) });

    // 진입로 (차고 쪽 또는 옆)
    const dwX = hasGarage ? hx + gSide * (W / 2 + 3.2) : hx + (W / 2 + 2.2) * (rng() < 0.5 ? -1 : 1);
    const dwLen = setback + (hasGarage ? 6.5 : D * 0.6) + 2.6;
    const dwZ = lotFront + side * (dwLen / 2 - 2.6);
    this._sbBox(dwX, 0.03, dwZ, 4.2, 0.06, dwLen + 0.1, S.concrete, { raycast: false, castShadow: false, walkable: true });
    // 현관 길 (보도 → 현관 계단)
    const doorLX = -W * 0.22;
    const [doorX, doorFrontZ] = L(doorLX, D / 2);
    const walkLen = setback - 1.6;
    this._sbBox(doorX, 0.03, lotFront + side * (walkLen / 2 - 0.6), 1.3, 0.06, walkLen + 1.2, S.concrete, { raycast: false, castShadow: false, walkable: true });
    // 우편함
    const mbX = dwX + (dwX > lx ? -2.6 : 2.6), mbZ = lotFront + side * 0.4;
    this._sbBox(mbX, 0.55, mbZ, 0.08, 1.1, 0.08, S.darkWood, { collide: true });
    this._sbBox(mbX, 1.15, mbZ, 0.26, 0.24, 0.48, S.mailbox, { raycast: true });
    // 앞마당 덤불 · 나무
    for (let k = 0; k < 4; k++) {
      const [bx, bz] = L(-W / 2 + 1 + k * (W / 4), D / 2 + 0.9);
      if (Math.abs(bx - doorX) < 1.6) continue;
      this._placeGeo(this.geo.crown, bx, 0.45, bz, 0.8, 0.6, 0.6, rng() * 6, S.hedge);
    }
    if (window.UrbanFPS.Foliage) {
      const tx = lx + (dwX > lx ? -1 : 1) * (lotW / 2 - 4), tz = lotFront + side * (3 + rng() * 3);
      this._leafTree(tx, tz, rng, 'oak', rng() < 0.5 ? 'oak' : 'dark');
      this._addCollider(tx - 0.35, tx + 0.35, 0, 5, tz - 0.35, tz + 0.35, 'tree');
    }
    // 뒷마당 울타리 (집 뒤 경계 + 양옆, 문 틈 하나)
    const backZ = cz + side * lotDepth / 2 - side * 0.3;
    const yardFrontZ = hz + side * (-D / 2 + D * 0.3);
    const fenceH = 1.8;
    const fenceRun = (x0, z0, x1, z1) => {
      const along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      const len = along ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
      const cx2 = (x0 + x1) / 2, cz2 = (z0 + z1) / 2;
      this._sbBox(cx2, fenceH / 2, cz2, along ? len : 0.08, fenceH, along ? 0.08 : len, S.privacy, { collide: true, cover: false });
      const n = Math.floor(len / 2.4);
      for (let i = 0; i <= n; i++) {
        const t = -len / 2 + (i / Math.max(1, n)) * len;
        this._sbBox(along ? cx2 + t : cx2, fenceH / 2 + 0.05, along ? cz2 : cz2 + t, 0.12, fenceH + 0.1, 0.12, S.privacy, { raycast: false });
      }
    };
    fenceRun(lx - lotW / 2 + 0.3, backZ, lx + lotW / 2 - 0.3, backZ);
    const gapA = Math.min(yardFrontZ, backZ), gapB = Math.max(yardFrontZ, backZ);
    // 옆 울타리: 가운데에 1.4m 문 틈
    for (const sx of [-1, 1]) {
      const fx2 = lx + sx * (lotW / 2 - 0.3);
      const mid = (gapA + gapB) / 2;
      fenceRun(fx2, gapA, fx2, mid - 0.7);
      fenceRun(fx2, mid + 0.7, fx2, gapB);
    }
    // 뒷마당: 원형 간이 수영장 · 바비큐 그릴 · 쓰레기통
    const byZ = hz + side * (D / 2 + 6.5);
    if (rng() < 0.35 && Math.abs(byZ - backZ) > 4) {
      const px = lx + (rng() - 0.5) * 10;
      const pr = 2.2 + rng() * 0.8;
      this._placeGeo(new THREE.CylinderGeometry(1, 1, 1, 28), px, 0.6, byZ, pr, 1.2, pr, 0, S.poolWall);
      this._placeGeo(new THREE.CylinderGeometry(1, 1, 1, 28), px, 1.05, byZ, pr - 0.08, 0.04, pr - 0.08, 0, S.pool, false);
      this._addCollider(px - pr * 0.8, px + pr * 0.8, 0, 1.2, byZ - pr * 0.8, byZ + pr * 0.8, 'wall');
      this._addRayAABB(px - pr * 0.8, px + pr * 0.8, 0, 1.2, byZ - pr * 0.8, byZ + pr * 0.8);
    } else {
      const gx = lx + (rng() - 0.5) * 12;
      this._sbBox(gx, 0.5, byZ, 0.7, 1.0, 0.5, S.black, { collide: true });
      this._sbBox(gx, 1.05, byZ, 0.75, 0.12, 0.55, S.steel, { raycast: false });
    }
    const [binX, binZ] = L(W / 2 + 0.6, -D / 2 + 1);
    this._sbBox(binX, 0.55, binZ, 0.6, 1.1, 0.7, S.bin, { collide: true });

    // 집
    this.sbNoGrass.push({ x0: hx - W / 2 - 0.7, x1: hx + W / 2 + 0.7, z0: hz - D / 2 - 0.7, z1: hz + D / 2 + 0.7 });
    this.sbNoGrass.push({ x0: hx - W * 0.22 - 2.4, x1: hx - W * 0.22 + 2.4, z0: Math.min(hz, hz + fz * (D / 2 + 3.6)), z1: Math.max(hz, hz + fz * (D / 2 + 3.6)) });
    if (hasGarage) { const gx = hx + gSide * (W / 2 + 3.2), gz = hz + fz * (D / 2 - 3.4); this.sbNoGrass.push({ x0: gx - 3.6, x1: gx + 3.6, z0: gz - 4, z1: gz + 4 }); }
    const house = this._sbHouse(hx, hz, W, D, floors, fz, rng);
    if (hasGarage) this._sbGarage(hx + gSide * (W / 2 + 3.2), hz + fz * (D / 2 - 3.4), fz, gSide, house.wallMat, house.roofMat, rng);
    // 방치된 차 (진입로)
    if (rng() < 0.45) this._buildAbandonedCar(dwX, lotFront + side * 4.2, side > 0 ? 0 : Math.PI, [0x7a1f1f, 0x1f3a5f, 0x2e2e2e, 0xb8b8b0][Math.floor(rng() * 4)]);

    // 숲 나무가 집 · 현관 · 차고 · 진입로 위에 심어지지 않게: 앞마당부터 집 뒤 4m 까지 점유 표시 (뒷마당은 나무 허용)
    this._sbOccMark(lx - lotW / 2, lotFront, lx + lotW / 2, hz - fz * (D / 2 + 4));
    this._sbLots.push({ x: lx, z: cz, side, street: street !== undefined ? street : lotFront, doorX, doorZ: doorFrontZ, hx, hz, W, D, floors });
  };

  // =====================================================================
  // 집 한 채
  //  로컬 좌표: lx = 월드 x 오프셋, lz = 앞(+, 도로 쪽) ~ 뒤(-) — 월드 z = hz + lz * fz
  //  1층: 앞 거실 · 뒤 주방/식당 · 뒤 오른쪽 욕실 · 오른쪽 벽을 따라 계단
  //  2층: 침실 2 · 욕실 · 복도 / 3층(다락): 넓은 방
  // =====================================================================
  P._sbHouse = function (hx, hz, W, D, floors, fz, rng) {
    const S = this._sbM;
    const FH = 3.0;
    const T = 0.2;
    const wallMat = rng() < 0.15 ? S.brick : S.siding[Math.floor(rng() * S.siding.length)];
    const roofMat = S.shingle[Math.floor(rng() * S.shingle.length)];
    const paints = [S.paint[Math.floor(rng() * S.paint.length)], S.paint[Math.floor(rng() * S.paint.length)], S.paint[Math.floor(rng() * S.paint.length)]];
    const B = (lx, y, lz, w, h, d, mat, o) => this._sbBox(hx + lx, y, hz + lz * fz, w, h, d, mat, o);
    const C = (lx, y, lz, type, label) => this.zContainers.push({ x: hx + lx, y, z: hz + lz * fz, type, label, searched: false, zone: 'house' });
    const F = (lx, y, lz) => this.zFloorSpots.push({ x: hx + lx, y, z: hz + lz * fz, zone: 'house' });
    const geoAt = (geo, lx, y, lz, sx, sy, sz, rot, mat, sh = true) => this._placeGeo(geo, hx + lx, y, hz + lz * fz, sx, sy, sz, fz > 0 ? rot : Math.PI - rot, mat, sh);

    const sX = W / 2 - T - 1.15;           // 계단 칸 왼쪽 경계 (lx)
    const sW = 1.1;
    const stairFront = D / 2 - 1.0;         // 계단 아래쪽 (앞)
    const stairBack = stairFront - 4.6;     // 계단 위쪽 (뒤)
    const halX = sX - 1.15;                 // 2층 복도 왼쪽 벽

    // 바닥 (1층)
    B(0, 0.08, 0, W, 0.16, D, S.hardwood, { walkable: true, raycast: false, minimap: true, minimapColor: '#6b5a48', castShadow: false });
    // 1층 주방 · 욕실 바닥 타일
    B(-W / 4 + 0.2, 0.165, -D / 4, W / 2 - 0.2, 0.01, D / 2 - 0.2, S.tile, { raycast: false, castShadow: false });

    // ---------- 벽 (구멍 = 문 · 창) ----------
    // run: 로컬 축을 따라 [a,b] 구간, 구멍 목록 {a,b,y0,y1,win}
    const wall = (alongX, fixed, a, b, y0, h, holes, matOut, matIn, thick) => {
      const th = thick || T;
      const parts = [];
      const hs = holes.slice().sort((p, q) => p.a - q.a);
      let cur = a;
      for (const hl of hs) {
        if (hl.a > cur) parts.push([cur, hl.a, y0, y0 + h]);
        if (hl.y0 > y0) parts.push([hl.a, hl.b, y0, hl.y0]);
        if (hl.y1 < y0 + h) parts.push([hl.a, hl.b, hl.y1, y0 + h]);
        if (hl.win) {
          // 유리 + 흰 창틀
          const m = (hl.a + hl.b) / 2, L = hl.b - hl.a, hh = hl.y1 - hl.y0, cy = (hl.y0 + hl.y1) / 2;
          if (alongX) {
            B(m, cy, fixed, L, hh, 0.03, S.glass, { collide: true, raycast: false, castShadow: false });
            for (const yy of [hl.y0, hl.y1]) B(m, yy, fixed + 0.0, L + 0.16, 0.08, th + 0.08, S.trim, { raycast: false });
            for (const xx of [hl.a, hl.b, m]) B(xx, cy, fixed, 0.07, hh, th + 0.06, S.trim, { raycast: false });
          } else {
            B(fixed, cy, m, 0.03, hh, L, S.glass, { collide: true, raycast: false, castShadow: false });
            for (const yy of [hl.y0, hl.y1]) B(fixed, yy, m, th + 0.08, 0.08, L + 0.16, S.trim, { raycast: false });
            for (const zz of [hl.a, hl.b, m]) B(fixed, cy, zz, th + 0.06, hh, 0.07, S.trim, { raycast: false });
          }
        } else if (hl.door) {
          // 문틀
          const m = (hl.a + hl.b) / 2;
          if (alongX) { for (const xx of [hl.a, hl.b]) B(xx, (hl.y0 + hl.y1) / 2, fixed, 0.08, hl.y1 - hl.y0, th + 0.05, S.trim, { raycast: false }); B(m, hl.y1, fixed, hl.b - hl.a + 0.16, 0.1, th + 0.05, S.trim, { raycast: false }); }
          else { for (const zz of [hl.a, hl.b]) B(fixed, (hl.y0 + hl.y1) / 2, zz, th + 0.05, hl.y1 - hl.y0, 0.08, S.trim, { raycast: false }); B(fixed, hl.y1, m, th + 0.05, 0.1, hl.b - hl.a + 0.16, S.trim, { raycast: false }); }
        }
        cur = Math.max(cur, hl.b);
      }
      if (b > cur) parts.push([cur, b, y0, y0 + h]);
      for (const [p0, p1, q0, q1] of parts) {
        const m = (p0 + p1) / 2, L = p1 - p0, hh = q1 - q0, cy = (q0 + q1) / 2;
        if (L < 0.01 || hh < 0.01) continue;
        if (matIn && matIn !== matOut) {
          // 바깥(외벽재) + 안쪽(페인트) 두 겹: 바깥쪽은 집 중심에서 먼 쪽
          const sgn = Math.sign(fixed) || 1;
          if (alongX) { B(m, cy, fixed + sgn * th / 4, L, hh, th / 2, matOut, { collide: true, cover: true }); B(m, cy, fixed - sgn * th / 4, L, hh, th / 2, matIn, { raycast: false }); }
          else { B(fixed + sgn * th / 4, cy, m, th / 2, hh, L, matOut, { collide: true, cover: true }); B(fixed - sgn * th / 4, cy, m, th / 2, hh, L, matIn, { raycast: false }); }
        } else if (alongX) B(m, cy, fixed, L, hh, th, matOut, { collide: true });
        else B(fixed, cy, m, th, hh, L, matOut, { collide: true });
      }
    };
    const win = (c, w = 1.3) => ({ a: c - w / 2, b: c + w / 2, y0: 0.95, y1: 2.3, win: true });
    const door = (c, w = 1.2, h = 2.3) => ({ a: c - w / 2, b: c + w / 2, y0: 0, y1: h, door: true });
    const off = (hl, y) => ({ ...hl, y0: hl.y0 + y, y1: hl.y1 + y });

    const doorLX = -W * 0.22;
    for (let f = 0; f < floors; f++) {
      const y = f * FH + (f === 0 ? 0.16 : 0);
      const h = FH - (f === 0 ? 0.16 : 0);
      const pIn = paints[f % paints.length];
      const isTop = f === floors - 1;
      // 앞벽 (현관문 + 창 2) / 뒷벽 (뒷문 + 창)
      const fh = f === 0 ? [off(door(doorLX, 1.25), y), off(win(W * 0.2), y), off(win(-W * 0.4 + 0.4, 1.0), y)] : [off(win(-W * 0.25), y), off(win(W * 0.22), y)];
      const bh = f === 0 ? [off(door(W * 0.05, 1.15), y), off(win(-W * 0.33, 1.5), y)] : [off(win(-W * 0.25), y), off(win(W * 0.12, 1.0), y)];
      // 로컬 z 기준 앞(+D/2)·뒤(-D/2) → 월드에서 fz 로 뒤집힘: wall() 은 로컬 좌표, B 가 변환
      wall(true, D / 2, -W / 2 - T / 2, W / 2 + T / 2, y, h, fh, wallMat, pIn);
      wall(true, -D / 2, -W / 2 - T / 2, W / 2 + T / 2, y, h, bh, wallMat, pIn);
      wall(false, -W / 2, -D / 2 + T / 2, D / 2 - T / 2, y, h, [off(win(D * 0.2, 1.2), y), off(win(-D * 0.25, 1.2), y)], wallMat, pIn);
      wall(false, W / 2, -D / 2 + T / 2, D / 2 - T / 2, y, h, isTop || f > 0 ? [off(win(-D * 0.3, 1.0), y)] : [off(win(-D * 0.32, 0.9), y)], wallMat, pIn);

      // 천장 / 윗층 바닥 (계단 구멍 제외)
      const ny = (f + 1) * FH;
      const goesUp = f < floors - 1;
      if (goesUp && (f === 0 || floors === 3)) {
        // 구멍: 1→2층 계단은 오른쪽 칸(sX~sX+sW), 2→3층 계단은 복도 칸(halX~sX)
        const hx0 = f === 0 ? sX : halX, hx1 = f === 0 ? sX + sW + 0.05 : sX;
        const holeZ0 = stairBack, holeZ1 = stairFront + 0.2;
        const floorMat = f + 1 === floors - 1 && floors === 3 ? S.hardwood : S.carpet[Math.floor(rng() * S.carpet.length)];
        // 구멍 왼쪽 · 오른쪽 · 앞 · 뒤 조각
        const slab = (x0, x1, z0, z1, mat) => {
          B((x0 + x1) / 2, ny - 0.1, (z0 + z1) / 2, x1 - x0, 0.2, z1 - z0, mat, { walkable: true, collide: true, tag: 'floor', castShadow: true });
          B((x0 + x1) / 2, ny - 0.205, (z0 + z1) / 2, x1 - x0, 0.01, z1 - z0, S.ceiling, { raycast: false, castShadow: false }); // 아래층 천장면
        };
        slab(-W / 2, hx0, -D / 2, D / 2, floorMat);
        if (hx1 < W / 2) slab(hx1, W / 2, -D / 2, D / 2, floorMat);
        slab(hx0, hx1, -D / 2, holeZ0, floorMat);
        slab(hx0, hx1, holeZ1, D / 2, floorMat);
        // 구멍 둘레 난간 (열린 옆면 + 계단 아래쪽 끝; 위로 올라오는 쪽은 비워 둠)
        const rails = f === 0 ? [sX] : [halX, sX];
        for (const rx of rails) {
          B(rx - 0.02, ny + 1.0, (holeZ0 + holeZ1) / 2, 0.07, 0.06, holeZ1 - holeZ0, S.darkWood, { collide: false, raycast: false });
          B(rx - 0.02, ny + 0.48, (holeZ0 + holeZ1) / 2, 0.02, 0.96, holeZ1 - holeZ0, S.glass, { collide: true, raycast: false, castShadow: false });
          for (let k = 0; k <= 8; k++) B(rx - 0.02, ny + 0.5, holeZ0 + (k / 8) * (holeZ1 - holeZ0), 0.04, 1.0, 0.04, S.trim, { raycast: false, collide: false });
        }
        const endZ = f === 0 ? holeZ1 + 0.02 : holeZ0 - 0.02; // 계단 시작(낮은) 쪽 끝
        B((hx0 + hx1) / 2, ny + 0.5, endZ, hx1 - hx0, 0.96, 0.06, S.trim, { collide: true, raycast: false });
      } else if (goesUp) {
        // 3층 집의 2층 바닥에서 위로: (2층 → 3층) 은 위 분기에서 처리됨 — 여기는 2층 집의 천장 없음
        B(0, ny - 0.1, 0, W, 0.2, D, S.carpet[0], { walkable: true, collide: true, tag: 'floor' });
      } else {
        // 지붕 밑 천장
        B(0, ny - 0.08, 0, W + T, 0.16, D + T, S.ceiling, { collide: true, raycast: true, castShadow: true });
      }

      // 계단 (로컬: 앞 → 뒤로 올라감) — 1→2층은 오른쪽 칸, 2→3층은 복도 칸에서 반대로(뒤 → 앞)
      if (goesUp) {
        const up1 = f === 0;
        const sx = up1 ? sX + sW / 2 : halX + sW / 2 + 0.02;
        const lowZ = up1 ? stairFront : stairBack, highZ = up1 ? stairBack : stairFront;
        const zc = (lowZ + highZ) / 2, len = Math.abs(lowZ - highZ);
        // 경사 판정 (걷기) — 로컬 lz 감소 방향이 월드 z 의 -fz 방향
        const riseTowardWorldZ = Math.sign((highZ - lowZ) * fz);
        this._addRamp(hx + sx, hz + zc * fz, sW - 0.05, len, y, ny, 'z', riseTowardWorldZ, S.hardwood);
        // 보이는 계단 디딤판
        const n = 15;
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const sz = lowZ + (highZ - lowZ) * t;
          const sy = y + (ny - y) * ((k + 1) / n);
          B(sx, sy - 0.1, sz, sW - 0.05, 0.06, len / n + 0.04, S.hardwood, { raycast: false, castShadow: false });
          B(sx, sy - 0.18, sz + (highZ > lowZ ? -1 : 1) * len / n / 2, sW - 0.08, 0.18, 0.03, S.trim, { raycast: false, castShadow: false });
        }
        // 계단 옆 난간 (열린 쪽)
        const rx = up1 ? sX : halX;
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          const sz = lowZ + (highZ - lowZ) * t;
          const sy = y + (ny - y) * t;
          B(rx, sy + 0.45, sz, 0.04, 0.9, 0.04, S.trim, { raycast: false, collide: false });
        }
        const tilt = Math.atan2(ny - y, len);
        this._placeGeoEuler(this.geo.unitBox, hx + rx, (y + ny) / 2 + 0.92, hz + zc * fz, 0.07, 0.07, Math.hypot(len, ny - y), riseTowardWorldZ > 0 ? -tilt : tilt, 0, 0, S.darkWood, false);
        // 계단 밑 (높은 쪽 절반) 막힌 수납공간 — 계단 밑으로 걸어 들어가지 못하게
        const hb = (ny - y) * 0.5 - 0.18;
        const qz = highZ + (lowZ - highZ) * 0.25;
        B(sx, y + hb / 2, qz, sW - 0.04, hb, len / 2, pIn, { collide: true, raycast: true });
        if (f === 0) {
          B(sx + (sx > 0 ? -1 : 1) * (sW / 2 - 0.01), y + hb * 0.45, qz, 0.03, hb * 0.8, 0.8, S.cabWood, { raycast: false });
          C(sx, y + 0.6, qz, 'drawer', '계단 밑 수납장');
        }
      }

      // ---------- 방 나누기 + 가구 ----------
      if (f === 0) this._sbGround(hx, hz, W, D, fz, y, sX, stairFront, stairBack, doorLX, wall, door, off, paints[0], B, C, geoAt, rng, floors > 1);
      else if (floors === 3 && f === 2) this._sbLoft(W, D, y, sX, halX, stairBack, stairFront, B, C, geoAt, rng);
      else this._sbUpper(W, D, y, sX, halX, stairBack, stairFront, wall, door, off, pIn, B, C, geoAt, rng, floors === 3);
    }

    // ---------- 바닥에 떨어진 물건 자리 (현관 복도 · 주방 · 2층 안방 · 다락) ----------
    F(doorLX + 0.2, 0.17, D / 2 - 1.5);
    F(-W / 4 + 0.4, 0.18, -D / 2 + 1.4);
    if (floors > 1) F((-W / 2 + 0.2 + halX - 0.2) / 2 + 0.4, FH + 0.01, D / 2 - 0.8);
    if (floors > 2) F((-W / 2 + halX) / 2 + 0.6, FH * 2 + 0.01, -0.6);

    // ---------- 지붕 ----------
    const topY = floors * FH;
    const rise = 2.4 + rng() * 0.6;
    const roofG = this._sbRoofGeo(W, D, rise, 0.6);
    this._tmpM.makeTranslation(hx, topY, hz);
    this._batch(roofG, this._tmpM.clone(), roofMat, true);
    for (const sx of [-1, 1]) {
      const g = this._sbGableGeo(W, D, rise);
      const m = new THREE.Matrix4().makeTranslation(hx + sx * W / 2, topY, hz);
      if (sx < 0) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
      this._batch(g, m, wallMat, true);
    }
    this._addRayAABB(hx - W / 2, hx + W / 2, topY, topY + rise, hz - D / 2, hz + D / 2);
    // 처마 홈통 · 굴뚝
    for (const s of [-1, 1]) B(0, topY + 0.02, s * (D / 2 + 0.6), W + 1.3, 0.12, 0.14, S.trim, { raycast: false });
    if (rng() < 0.6) B(-W / 2 + 1.2, topY + rise * 0.6, -D / 4, 0.9, rise * 1.4 + 1, 0.9, S.brick, { raycast: true });

    // ---------- 현관 포치 (덱 · 계단 · 기둥 · 지붕) ----------
    const pW = 3.6, pD = 2.0;
    const pz = D / 2 + pD / 2;
    B(doorLX, 0.2, pz, pW, 0.4, pD, S.lightWood, { walkable: true, collide: false, raycast: true });
    this._addRamp(hx + doorLX, hz + (pz + pD / 2 + 0.6) * fz, 1.6, 1.2, 0, 0.4, 'z', -fz, S.lightWood);
    for (const s of [-1, 1]) B(doorLX + s * (pW / 2 - 0.12), 1.55, pz + pD / 2 - 0.12, 0.16, 2.3, 0.16, S.trim, { collide: true });
    B(doorLX, 2.75, pz, pW + 0.3, 0.12, pD + 0.2, roofMat, { raycast: false });
    B(doorLX, 2.68, pz + pD / 2 - 0.12, pW, 0.18, 0.12, S.trim, { raycast: false });
    // 현관 매트 · 열린 현관문
    B(doorLX, 0.175, D / 2 - 0.6, 1.0, 0.01, 0.6, S.rug, { raycast: false, castShadow: false });
    geoAt(this.geo.unitBox, doorLX - 0.55, 1.3, D / 2 - 0.6, 0.06, 2.25, 1.1, 0, S.cabWood);

    return { wallMat, roofMat };
  };

  // ---------- 1층: 거실 · 주방 · 식당 · 욕실 ----------
  P._sbGround = function (hx, hz, W, D, fz, y, sX, stairFront, stairBack, doorLX, wall, door, off, paint, B, C, geoAt, rng, hasStairs) {
    const S = this._sbM;
    const h = 3.0 - 0.16;
    const fab = S.fabric[Math.floor(rng() * S.fabric.length)];
    // 거실/주방 칸막이 (가운데에 넓은 통로)
    const divEnd = sX - 0.05;
    const opC = Math.min(divEnd - 1.0, (-W / 2 + sX) / 2 + 2.15); // 소파 오른쪽 옆 넓은 통로
    wall(true, 0, -W / 2, divEnd, y, h, [off({ a: opC - 0.9, b: opC + 0.9, y0: 0, y1: 2.4, door: true }, y)], paint, paint, 0.14);
    // 욕실 (뒤 오른쪽)
    const bx0 = W / 2 - 0.2 - 2.4, bz1 = -D / 2 + 2.6;
    wall(true, bz1, bx0, W / 2 - 0.1, y, h, [off(door(bx0 + 1.4, 0.8, 2.2), y)], paint, paint, 0.12);
    wall(false, bx0, -D / 2 + 0.1, bz1, y, h, [], paint, paint, 0.12);

    // --- 거실 (앞, 왼쪽 ~ 계단 전) ---
    const lx0 = -W / 2 + 0.2, lx1 = sX - 0.2;
    const lcx = (lx0 + lx1) / 2;
    B(lcx, y + 0.012, D / 4, Math.min(3.4, lx1 - lx0 - 0.8), 0.01, 2.4, S.rug, { raycast: false, castShadow: false });
    // 소파 (등받이 · 팔걸이 · 쿠션 3)
    const sofaZ = 0.75, sw = 2.3;
    B(lcx, y + 0.24, sofaZ, sw, 0.3, 0.9, fab, { collide: true, cover: true });
    B(lcx, y + 0.6, sofaZ - 0.36, sw, 0.6, 0.2, fab, { raycast: true });
    for (const s of [-1, 1]) B(lcx + s * (sw / 2 - 0.1), y + 0.48, sofaZ, 0.2, 0.36, 0.9, fab, { raycast: false });
    for (let k = -1; k <= 1; k++) B(lcx + k * 0.68, y + 0.45, sofaZ + 0.06, 0.64, 0.14, 0.62, fab, { raycast: false });
    for (const s of [-1, 1]) geoAt(this.geo.unitBox, lcx + s * 0.75, y + 0.68, sofaZ - 0.18, 0.42, 0.38, 0.14, s * 0.15, S.pillow, false);
    // 커피 테이블 (서랍)
    B(lcx, y + 0.42, D / 4, 1.2, 0.06, 0.6, S.darkWood, { collide: true });
    B(lcx, y + 0.28, D / 4, 1.1, 0.2, 0.5, S.cabWood, { raycast: false });
    C(lcx, y + 0.4, D / 4, 'table', '커피 테이블 서랍');
    // TV 장식장 + TV (앞벽 쪽)
    const tvZ = D / 2 - 0.45;
    const tvX = lcx + 0.6;
    B(tvX, y + 0.3, tvZ, 1.8, 0.6, 0.45, S.darkWood, { collide: true });
    for (const s of [-1, 1]) B(tvX + s * 0.45, y + 0.3, tvZ - 0.23, 0.8, 0.5, 0.02, S.cabWood, { raycast: false });
    B(tvX, y + 0.95, tvZ + 0.05, 1.45, 0.82, 0.06, S.black, { raycast: true });
    B(tvX, y + 0.95, tvZ + 0.01, 1.38, 0.76, 0.01, S.trimDark, { raycast: false });
    C(tvX, y + 0.4, tvZ, 'drawer', 'TV 장식장');
    // 안락의자 · 스탠드 · 협탁
    const acX = lx0 + 0.7;
    const acZ = D / 4 - 0.75;
    B(acX, y + 0.25, acZ, 0.85, 0.34, 0.85, S.fabric[(S.fabric.indexOf(fab) + 2) % S.fabric.length], { collide: true });
    B(acX - 0.33, y + 0.6, acZ, 0.2, 0.7, 0.85, S.fabric[(S.fabric.indexOf(fab) + 2) % S.fabric.length], { raycast: false });
    B(lx0 + 0.35, y + 0.75, 0.5, 0.05, 1.5, 0.05, S.trimDark, { raycast: false });
    B(lx0 + 0.35, y + 1.55, 0.5, 0.36, 0.3, 0.36, S.shade, { raycast: false });
    // 책장 (옆벽)
    B(lx0 + 0.2, y + 1.0, D / 2 - 1.6, 0.36, 2.0, 1.4, S.darkWood, { collide: true, cover: true });
    B(lx0 + 0.39, y + 1.0, D / 2 - 1.6, 0.01, 1.9, 1.3, S.books, { raycast: false, castShadow: false });
    C(lx0 + 0.4, y + 1.0, D / 2 - 1.6, 'bookshelf', '거실 책장');
    // 액자 · 화분
    B(lcx, y + 1.65, 0.08, 1.0, 0.7, 0.03, S.art, { raycast: false, castShadow: false });
    this._placeGeo(new THREE.CylinderGeometry(0.2, 0.15, 0.4, 12), hx + lx1 - 0.3, y + 0.2, hz + (D / 2 - 0.4) * fz, 1, 1, 1, 0, S.pot);
    this._placeGeo(this.geo.crown, hx + lx1 - 0.3, y + 0.75, hz + (D / 2 - 0.4) * fz, 0.35, 0.5, 0.35, rng() * 6, S.plant);

    // --- 주방 (뒤 왼쪽): 냉장고 | 하부장 · 싱크대(창 밑) · 가스레인지 | 뒷문 ---
    const kz = -D / 2 + 0.2 + 0.32;
    const kx0 = -W / 2 + 0.2;
    const frX = kx0 + 0.45;
    const cx0 = kx0 + 0.92, cx1 = W * 0.05 - 0.75; // 조리대: 냉장고 옆 ~ 뒷문 앞
    const kLen = cx1 - cx0, kcx = (cx0 + cx1) / 2;
    B(kcx, y + 0.45, kz, kLen, 0.9, 0.62, S.cabinet, { collide: true, cover: true });
    B(kcx, y + 0.93, kz + 0.02, kLen + 0.04, 0.05, 0.66, S.granite, { raycast: false });
    B(kcx, y + 0.06, kz + 0.29, kLen, 0.1, 0.05, S.trimDark, { raycast: false, castShadow: false });
    C(cx0 + 0.5, y + 0.6, kz, 'cabinet', '주방 하부장');
    // 싱크대 (창 밑 · 오목 + 수전)
    const sinkX = Math.max(cx0 + 0.6, Math.min(cx1 - 1.4, -W * 0.33));
    B(sinkX, y + 0.9, kz + 0.02, 0.8, 0.06, 0.48, S.steel, { raycast: false });
    B(sinkX, y + 0.86, kz + 0.02, 0.7, 0.02, 0.4, S.trimDark, { raycast: false, castShadow: false });
    B(sinkX, y + 1.08, kz - 0.22, 0.04, 0.28, 0.04, S.steel, { raycast: false });
    B(sinkX, y + 1.2, kz - 0.14, 0.04, 0.04, 0.2, S.steel, { raycast: false });
    C(sinkX, y + 0.7, kz, 'sink', '주방 싱크대');
    // 상부장 (창 오른쪽 ~ 조리대 끝)
    const ux0 = Math.max(cx0, -W * 0.33 + 0.85);
    if (cx1 - ux0 > 0.6) {
      B((ux0 + cx1) / 2, y + 1.95, -D / 2 + 0.2 + 0.18, cx1 - ux0, 0.75, 0.36, S.cabinet, { collide: true });
      C((ux0 + cx1) / 2, y + 1.8, kz, 'cabinet', '주방 상부장');
    }
    // 가스레인지 · 오븐 (조리대 끝)
    const stX = cx1 - 0.45;
    B(stX, y + 0.47, kz, 0.76, 0.94, 0.64, S.steel, { collide: true });
    B(stX, y + 0.4, kz + 0.33, 0.6, 0.38, 0.02, S.black, { raycast: false });
    const burner = this._sbBurner || (this._sbBurner = new THREE.CylinderGeometry(0.09, 0.09, 0.02, 14));
    for (const [ox, oz] of [[-0.18, -0.12], [0.18, -0.12], [-0.18, 0.14], [0.18, 0.14]]) this._placeGeo(burner, hx + stX + ox, y + 0.95, hz + (kz + oz) * fz, 1, 1, 1, 0, S.black, false);
    // 양문형 냉장고 (주방 왼쪽 끝)
    B(frX, y + 0.95, kz + 0.08, 0.86, 1.9, 0.78, S.steel, { collide: true, cover: true });
    B(frX, y + 0.95, kz + 0.475, 0.01, 1.85, 0.02, S.trimDark, { raycast: false });
    for (const s of [-1, 1]) B(frX + s * 0.06, y + 1.1, kz + 0.5, 0.03, 0.7, 0.04, S.steel, { raycast: false });
    C(frX, y + 1.0, kz + 0.1, 'fridge', '냉장고');
    // 전자레인지 · 토스터
    B(Math.min(cx1 - 1.2, sinkX + 0.95), y + 1.1, kz - 0.05, 0.5, 0.3, 0.38, S.black, { raycast: false });
    B(cx0 + 0.3, y + 1.04, kz - 0.05, 0.28, 0.18, 0.18, S.steel, { raycast: false });    // 식탁 + 의자 4
    const dtX = (kx0 + bx0) / 2 + 0.3, dtZ = -D / 4 + 0.6;
    B(dtX, y + 0.75, dtZ, 1.6, 0.06, 0.9, S.lightWood, { collide: true });
    for (const [ox, oz] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) B(dtX + ox, y + 0.37, dtZ + oz, 0.06, 0.74, 0.06, S.lightWood, { raycast: false });
    C(dtX, y + 0.8, dtZ, 'table', '식탁');
    for (const [ox, oz, rot] of [[-0.45, -0.75, 0], [0.45, -0.75, 0], [-0.45, 0.75, Math.PI], [0.45, 0.75, Math.PI]]) {
      geoAt(this.geo.unitBox, dtX + ox, y + 0.45, dtZ + oz, 0.44, 0.06, 0.44, rot, S.lightWood, false);
      geoAt(this.geo.unitBox, dtX + ox, y + 0.75, dtZ + oz + (oz < 0 ? -0.2 : 0.2), 0.44, 0.55, 0.05, rot, S.lightWood, false);
    }
    this._sbBox(hx + dtX, y + 0.79, hz + dtZ * fz, 0.3, 0.02, 0.3, S.white, { raycast: false, castShadow: false });

    // --- 욕실 ---
    const bcx = (bx0 + W / 2) / 2, bcz = (-D / 2 + bz1) / 2;
    B(bcx, y + 0.01, bcz, W / 2 - bx0 - 0.2, 0.012, bz1 + D / 2 - 0.2, S.tile, { raycast: false, castShadow: false });
    // 욕조
    B(bcx + 0.2, y + 0.3, -D / 2 + 0.55, 1.7, 0.6, 0.75, S.enamel, { collide: true });
    B(bcx + 0.2, y + 0.58, -D / 2 + 0.55, 1.55, 0.04, 0.6, S.pool, { raycast: false, castShadow: false });
    // 변기
    B(bx0 + 0.42, y + 0.22, bz1 - 0.9, 0.55, 0.44, 0.4, S.enamel, { collide: true });
    B(bx0 + 0.16, y + 0.62, bz1 - 0.9, 0.18, 0.4, 0.42, S.enamel, { raycast: false });
    // 세면대 + 약장 (거울)
    B(W / 2 - 0.45, y + 0.42, bz1 - 0.6, 0.5, 0.84, 0.7, S.cabWood, { collide: true });
    B(W / 2 - 0.45, y + 0.86, bz1 - 0.6, 0.52, 0.05, 0.72, S.enamel, { raycast: false });
    B(W / 2 - 0.22, y + 1.55, bz1 - 0.6, 0.12, 0.6, 0.5, S.steel, { raycast: false });
    C(W / 2 - 0.4, y + 1.3, bz1 - 0.6, 'medcab', '욕실 약장');
    B(bx0 + 0.15, y + 1.3, bz1 - 1.0, 0.04, 0.6, 0.4, S.towel, { raycast: false });

    // 바닥 핏자국 (일부 집)
    if (rng() < 0.35) B(lcx + (rng() - 0.5) * 2, y + 0.02, (rng() - 0.3) * D / 3, 1.4, 0.004, 1.4, S.blood, { raycast: false, castShadow: false });
    // 계단 없는 1층 집: 계단 칸 자리에 옷장
    if (!hasStairs) { B(sX + 0.55, y + 0.9, stairFront - 1.6, 0.9, 1.8, 0.5, S.cabWood, { collide: true }); C(sX + 0.55, y + 0.9, stairFront - 1.6, 'wardrobe', '현관 옷장'); }
    // 1층 집: 계단 칸 자리에 침실 (작은 침대)
    if (!hasStairs) this._sbBed(sX + 0.55, y, 0.8, 0.95, 1.9, B, C, rng, null);
  };

  // 침대 (+ 협탁) — 로컬 (x,z) 중심, 머리는 -z(뒤) 쪽
  P._sbBed = function (x, y, z, w, l, B, C, rng, ntLabel) {
    const S = this._sbM;
    B(x, y + 0.22, z, w + 0.1, 0.3, l + 0.1, S.darkWood, { collide: true });
    B(x, y + 0.45, z, w, 0.2, l, S.bedding, { raycast: false });
    B(x, y + 0.57, z + 0.15, w + 0.04, 0.06, l * 0.72, S.quilt, { raycast: false });
    B(x, y + 0.62, z - l / 2 + 0.25, w * 0.85, 0.14, 0.35, S.pillow, { raycast: false });
    B(x, y + 0.65, z - l / 2 - 0.05, w + 0.1, 1.0, 0.08, S.darkWood, { raycast: true });
    if (ntLabel) {
      const nx = x + w / 2 + 0.35;
      B(nx, y + 0.3, z - l / 2 + 0.3, 0.48, 0.6, 0.42, S.cabWood, { collide: true });
      B(nx, y + 0.42, z - l / 2 + 0.51, 0.4, 0.02, 0.02, S.steel, { raycast: false });
      B(nx, y + 0.72, z - l / 2 + 0.3, 0.06, 0.24, 0.06, S.steel, { raycast: false });
      B(nx, y + 0.9, z - l / 2 + 0.3, 0.3, 0.22, 0.3, S.shade, { raycast: false });
      C(nx, y + 0.4, z - l / 2 + 0.3, 'nightstand', ntLabel);
    }
  };

  // ---------- 2층: 침실 2 · 욕실 · 복도 ----------
  P._sbUpper = function (W, D, y, sX, halX, stairBack, stairFront, wall, door, off, paint, B, C, geoAt, rng, toLoft) {
    const S = this._sbM;
    const h = 3.0;
    // 복도 벽 (침실 문 2개)
    // 욕실 (복도 끝, 계단 뒤) · 계단참 = bz1 ~ stairBack
    const bz1 = stairBack - 2.0;
    const backDoorZ = (bz1 + stairBack) / 2;
    // 복도 벽: 뒤 침실 문은 계단참에, 앞 침실 문은 복도(다락 계단이 있으면 침실 사이 벽)에
    wall(false, halX, -D / 2 + 0.1, D / 2 - 0.1, y, h, toLoft ? [off(door(backDoorZ, 0.95, 2.2), y)] : [off(door(D / 4 + 0.4, 1.0, 2.2), y), off(door(backDoorZ, 0.95, 2.2), y)], paint, paint, 0.12);
    // 앞 · 뒤 침실 사이 벽
    wall(true, 0, -W / 2 + 0.1, halX, y, h, toLoft ? [off(door(halX - 0.9, 0.95, 2.2), y)] : [], paint, paint, 0.12);
    if (bz1 > -D / 2 + 1.6) {
      wall(true, bz1, halX, W / 2 - 0.1, y, h, [off(door(halX + 0.75, 0.9, 2.2), y)], paint, paint, 0.12);
      const bcx = (halX + W / 2) / 2;
      B(bcx, y + 0.01, (bz1 - D / 2) / 2, W / 2 - halX - 0.2, 0.012, bz1 + D / 2 - 0.2, S.tile, { raycast: false, castShadow: false });
      B(W / 2 - 0.5, y + 0.22, bz1 - 0.45, 0.4, 0.44, 0.55, S.enamel, { collide: true });
      B(halX + 0.45, y + 0.42, -D / 2 + 0.45, 0.7, 0.84, 0.5, S.cabWood, { collide: true });
      B(halX + 0.45, y + 1.5, -D / 2 + 0.22, 0.5, 0.6, 0.1, S.steel, { raycast: false });
      C(halX + 0.45, y + 1.2, -D / 2 + 0.4, 'medcab', '2층 욕실 약장');
      B(W / 2 - 0.5, y + 1.0, -D / 2 + 0.5, 0.9, 2.0, 0.9, S.glass, { collide: true, raycast: false, castShadow: false });
    }
    // 앞 침실 (안방: 더블 침대 · 서랍장 · 옷장)
    const rx0 = -W / 2 + 0.2, rx1 = halX - 0.2, rcx = (rx0 + rx1) / 2;
    this._sbBed(rcx - 0.3, y, 0.15 + 1.0, 1.5, 2.0, B, C, rng, '안방 협탁');
    B(rcx, y + 0.012, D / 4 + 0.6, 2.6, 0.01, 1.8, S.rug, { raycast: false, castShadow: false });
    B(rx0 + 0.3, y + 0.45, D / 2 - 0.9, 0.5, 0.9, 1.3, S.cabWood, { collide: true });
    for (let k = 0; k < 3; k++) B(rx0 + 0.56, y + 0.2 + k * 0.28, D / 2 - 0.9, 0.02, 0.22, 1.2, S.lightWood, { raycast: false });
    C(rx0 + 0.5, y + 0.6, D / 2 - 0.9, 'drawer', '안방 서랍장');
    const wdZ = toLoft ? 1.9 : 0.6;
    B(rx1 - 0.35, y + 1.05, wdZ, 0.6, 2.1, 1.2, S.lightWood, { collide: true, cover: true });
    B(rx1 - 0.66, y + 1.05, wdZ, 0.02, 1.9, 0.02, S.darkWood, { raycast: false });
    C(rx1 - 0.5, y + 1.0, wdZ, 'wardrobe', '안방 옷장');
    B(rcx, y + 1.7, D / 2 - 0.13, 0.8, 0.6, 0.03, S.art, { raycast: false, castShadow: false });
    // 뒤 침실 (아이방/서재: 싱글 침대 · 책상 · 책장)
    this._sbBed(rx0 + 0.7, y, -D / 2 + 0.2 + 0.95, 0.95, 1.9, B, C, rng, '작은방 협탁');
    const dkX = rx1 - 0.6, dkZ = -D / 2 + 0.55;
    B(dkX, y + 0.74, dkZ, 1.2, 0.05, 0.6, S.lightWood, { collide: true });
    B(dkX + 0.35, y + 0.37, dkZ, 0.45, 0.72, 0.56, S.lightWood, { raycast: false });
    B(dkX - 0.1, y + 1.0, dkZ - 0.15, 0.5, 0.35, 0.04, S.black, { raycast: false });
    C(dkX + 0.35, y + 0.5, dkZ, 'desk', '책상 서랍');
    const bsX = (rx0 + rx1) / 2 + 0.4;
    B(bsX, y + 1.0, -0.26, 1.0, 2.0, 0.36, S.darkWood, { collide: true });
    B(bsX, y + 1.0, -0.45, 0.9, 1.9, 0.01, S.books, { raycast: false, castShadow: false });
    C(bsX, y + 1.0, -0.5, 'bookshelf', '작은방 책장');
    // 복도 수납장
    if (!toLoft) { B(halX + 0.55, y + 0.45, D / 2 - 0.5, 0.9, 0.9, 0.45, S.cabWood, { collide: true }); C(halX + 0.55, y + 0.6, D / 2 - 0.5, 'drawer', '복도 수납장'); }
  };

  // ---------- 3층 다락: 넓은 방 (소파 · 당구대 · 책장 · 책상) ----------
  P._sbLoft = function (W, D, y, sX, halX, stairBack, stairFront, B, C, geoAt, rng) {
    const S = this._sbM;
    const fab = S.fabric[Math.floor(rng() * S.fabric.length)];
    const cx = (-W / 2 + halX) / 2;
    B(cx, y + 0.012, 0, 3.4, 0.01, 2.6, S.rug, { raycast: false, castShadow: false });
    B(cx, y + 0.24, -D / 4, 2.2, 0.3, 0.85, fab, { collide: true });
    B(cx, y + 0.6, -D / 4 - 0.33, 2.2, 0.55, 0.2, fab, { raycast: false });
    // 당구대
    B(cx, y + 0.78, D / 4, 2.2, 0.12, 1.2, S.darkWood, { collide: true });
    B(cx, y + 0.85, D / 4, 2.0, 0.02, 1.0, S.plant, { raycast: false });
    for (const [ox, oz] of [[-0.95, -0.5], [0.95, -0.5], [-0.95, 0.5], [0.95, 0.5]]) B(cx + ox, y + 0.36, D / 4 + oz, 0.12, 0.72, 0.12, S.darkWood, { raycast: false });
    // 책장 · 책상 · 상자
    B(-W / 2 + 0.4, y + 1.0, 0, 0.36, 2.0, 1.6, S.darkWood, { collide: true });
    B(-W / 2 + 0.59, y + 1.0, 0, 0.01, 1.9, 1.5, S.books, { raycast: false, castShadow: false });
    C(-W / 2 + 0.6, y + 1.0, 0, 'bookshelf', '다락 책장');
    B(W / 2 - 0.6, y + 0.74, D / 2 - 0.8, 1.0, 0.05, 1.4, S.lightWood, { collide: true });
    C(W / 2 - 0.6, y + 0.6, D / 2 - 0.8, 'desk', '다락 책상');
    for (let k = 0; k < 3; k++) B(W / 2 - 0.6 - (k % 2) * 0.3, y + 0.3 + Math.floor(k / 2) * 0.6, -D / 2 + 0.7 + k * 0.1, 0.6, 0.6, 0.6, S.lightWood, { collide: k < 2 });
    C(W / 2 - 0.7, y + 0.5, -D / 2 + 0.8, 'boxes', '다락 상자 더미');
  };

  // ---------- 차고 (한 층, 뒤쪽 옆문으로 출입) ----------
  P._sbGarage = function (gx, gz, fz, gSide, wallMat, roofMat, rng) {
    const S = this._sbM;
    const W = 6.0, D = 6.8, H = 2.9;
    const B = (lx, y, lz, w, h, d, mat, o) => this._sbBox(gx + lx, y, gz + lz * fz, w, h, d, mat, o);
    B(0, 0.06, 0, W, 0.12, D, S.concrete, { walkable: true, raycast: false, minimap: true, minimapColor: '#5f5a52', castShadow: false });
    // 앞: 닫힌 차고문 (가로 줄무늬)
    B(0, H / 2, D / 2, W, H, 0.2, S.trim, { collide: true, cover: true });
    for (let k = 1; k < 5; k++) B(0, k * H / 5, D / 2 + 0.11, W - 0.3, 0.03, 0.02, S.siding[3], { raycast: false });
    // 뒤: 옆문 (뒷마당 쪽)
    B(-W / 4 - 0.6, H / 2, -D / 2, W / 2 - 1.2 + 0.6, H, 0.2, wallMat, { collide: true });
    B(W / 4 + 0.6, H / 2, -D / 2, W / 2 - 1.2 + 0.6, H, 0.2, wallMat, { collide: true });
    B(0, H - 0.3, -D / 2, 1.2, 0.6, 0.2, wallMat, { collide: true });
    // 옆벽 (집 쪽 · 바깥쪽)
    for (const s of [-1, 1]) B(s * W / 2, H / 2, 0, 0.2, H, D, wallMat, { collide: true, cover: true });
    B(0, H + 0.08, 0, W + 0.6, 0.16, D + 0.6, roofMat, { collide: true });
    // 작업대 (공구함) · 선반
    const wbX = -gSide * (W / 2 - 0.45);
    B(wbX, 0.85, 0, 0.7, 0.08, 2.4, S.lightWood, { collide: true });
    B(wbX, 0.42, 0, 0.6, 0.8, 2.3, S.cabWood, { raycast: false });
    B(wbX - gSide * 0.3, 1.5, 0, 0.04, 1.0, 2.2, S.privacy, { raycast: false });
    this.zContainers.push({ x: gx + wbX, y: 0.8, z: gz, type: 'toolbox', label: '차고 작업대 공구함', searched: false, zone: 'house' });
    const shX = gSide * (W / 2 - 0.35);
    B(shX, 1.0, -D / 4, 0.5, 2.0, 1.8, S.steel, { collide: true });
    for (const yy of [0.5, 1.1, 1.7]) B(shX, yy, -D / 4, 0.48, 0.3, 1.6, S.lightWood, { raycast: false });
    this.zContainers.push({ x: gx + shX, y: 1.0, z: gz - D / 4 * fz, type: 'shelf', label: '차고 선반', searched: false, zone: 'house' });
    // 안에 세워 둔 차 (일부)
    if (rng() < 0.5) this._buildAbandonedCar(gx, gz + 0.6 * fz, 0, [0x2e2e2e, 0x7a1f1f, 0xb8b8b0][Math.floor(rng() * 3)]);
  };

  // =====================================================================
  // 확장 월드: 재질 · 공용 도구
  // =====================================================================
  P._sbMats2 = function () {
    const S = this._sbM;
    if (S._v2) return S;
    S._v2 = true;
    const M = (o, uvm = 1) => { const m = new THREE.MeshStandardMaterial(o); m.userData.uvm = uvm; return m; };
    // 고층 건물 외벽: 4×4 창 (텍스처 한 장 = 14m) · 깨진 창 · 그을음
    const facade = (key, bg, frame, glassFn) => canvasTex(key, 512, (x, S2) => {
      x.fillStyle = bg; x.fillRect(0, 0, S2, S2);
      noise(x, S2, 5000, 0.08, false);
      const n = 4, cw = S2 / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const px = i * cw, py = j * cw;
        x.fillStyle = frame; x.fillRect(px + cw * 0.1, py + cw * 0.18, cw * 0.8, cw * 0.62);
        const r = Math.random();
        if (r < 0.16) { x.fillStyle = '#07080a'; x.fillRect(px + cw * 0.14, py + cw * 0.22, cw * 0.72, cw * 0.54); x.fillStyle = 'rgba(160,180,200,0.35)'; x.beginPath(); x.moveTo(px + cw * 0.14, py + cw * 0.22); x.lineTo(px + cw * 0.5, py + cw * 0.22); x.lineTo(px + cw * 0.14, py + cw * 0.55); x.fill(); }
        else glassFn(x, px + cw * 0.14, py + cw * 0.22, cw * 0.72, cw * 0.54, r);
        if (Math.random() < 0.12) { const g = x.createLinearGradient(0, py + cw * 0.2, 0, py - cw * 0.6); g.addColorStop(0, 'rgba(15,12,10,0.7)'); g.addColorStop(1, 'rgba(15,12,10,0)'); x.fillStyle = g; x.fillRect(px + cw * 0.05, py - cw * 0.6, cw * 0.9, cw * 0.8); }
      }
    });
    const glassWin = (x, px, py, w, h, r) => { const g = x.createLinearGradient(px, py, px + w, py + h); g.addColorStop(0, r < 0.5 ? '#5d7a92' : '#3c5266'); g.addColorStop(1, '#1d2a36'); x.fillStyle = g; x.fillRect(px, py, w, h); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(px, py, w * 0.3, h); };
    const fGlass = canvasTex('fglass', 512, (x, S2) => {
      x.fillStyle = '#2b3a48'; x.fillRect(0, 0, S2, S2);
      const n = 8, cw = S2 / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n / 2; j++) {
        const r = Math.random();
        const g = x.createLinearGradient(i * cw, j * cw * 2, i * cw + cw, j * cw * 2 + cw * 2);
        g.addColorStop(0, r < 0.1 ? '#050607' : '#7d9bb3'); g.addColorStop(1, r < 0.1 ? '#111' : '#2f4558');
        x.fillStyle = g; x.fillRect(i * cw + 2, j * cw * 2 + 2, cw - 4, cw * 2 - 4);
      }
      x.fillStyle = '#9aa3ab'; for (let j = 0; j < n / 2; j++) x.fillRect(0, j * cw * 2, S2, 6);
      noise(x, S2, 3000, 0.08, true);
    });
    const fConc = facade('fconc', '#a9a49a', '#5a5852', glassWin);
    const fBrick = facade('fbrick', '#8a4f3a', '#d8d0c0', glassWin);
    const chain = canvasTex('chain', 128, (x, S2) => {
      x.clearRect(0, 0, S2, S2);
      x.strokeStyle = 'rgba(170,175,180,1)'; x.lineWidth = 5;
      for (let k = -S2; k < S2 * 2; k += S2 / 4) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + S2, S2); x.stroke(); x.beginPath(); x.moveTo(k, S2); x.lineTo(k + S2, 0); x.stroke(); }
    });
    const dirt = canvasTex('dirt', 512, (x, S2) => { x.fillStyle = '#7a6448'; x.fillRect(0, 0, S2, S2); noise(x, S2, 30000, 0.22, false); noise(x, S2, 12000, 0.12, true); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(60,48,32,${Math.random() * 0.25})`; x.beginPath(); x.ellipse(Math.random() * S2, Math.random() * S2, 10 + Math.random() * 40, 4 + Math.random() * 16, Math.random() * 3, 0, 7); x.fill(); } });
    const corr = canvasTex('corr', 256, (x, S2) => { x.fillStyle = '#eeeeee'; x.fillRect(0, 0, S2, S2); for (let i = 0; i < 16; i++) { const g = x.createLinearGradient(i * S2 / 16, 0, (i + 1) * S2 / 16, 0); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.5, 'rgba(255,255,255,0.15)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); x.fillStyle = g; x.fillRect(i * S2 / 16, 0, S2 / 16, S2); } for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(120,60,20,${Math.random() * 0.25})`; x.fillRect(Math.random() * S2, Math.random() * S2, 4 + Math.random() * 20, 30 + Math.random() * 90); } });
    const planks = canvasTex('planks', 256, (x, S2) => { for (let i = 0; i < 8; i++) { const v = 150 + Math.random() * 40; x.fillStyle = `rgb(${v},${v * 0.78 | 0},${v * 0.52 | 0})`; x.fillRect(0, i * S2 / 8, S2, S2 / 8); x.fillStyle = 'rgba(40,25,10,0.5)'; x.fillRect(0, i * S2 / 8, S2, 2); } noise(x, S2, 3000, 0.1, false); });
    const hazard = canvasTex('hazard', 128, (x, S2) => { x.fillStyle = '#f2c230'; x.fillRect(0, 0, S2, S2); x.fillStyle = '#151515'; for (let k = -S2; k < S2 * 2; k += 32) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 16, 0); x.lineTo(k + 16 + S2, S2); x.lineTo(k + S2, S2); x.fill(); } });
    const tentT = canvasTex('tent', 256, (x, S2) => { x.fillStyle = '#7a7f58'; x.fillRect(0, 0, S2, S2); noise(x, S2, 8000, 0.12, false); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, i * S2 / 4, S2, 3); } });
    const lockerT = canvasTex('locker', 128, (x, S2) => { x.fillStyle = '#7d8a96'; x.fillRect(0, 0, S2, S2); x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 3; x.strokeRect(4, 4, S2 - 8, S2 - 8); x.fillStyle = 'rgba(0,0,0,0.5)'; for (let k = 0; k < 5; k++) x.fillRect(S2 * 0.3, 16 + k * 7, S2 * 0.4, 3); x.fillStyle = '#c9ccd0'; x.fillRect(S2 * 0.78, S2 * 0.5, 6, 18); });
    const shelfT = canvasTex('goods', 256, (x, S2) => {
      x.fillStyle = '#2a2a2a'; x.fillRect(0, 0, S2, S2);
      for (let r = 0; r < 4; r++) { let px = 0; while (px < S2) { const w = 10 + Math.random() * 26, h = S2 / 4 * (0.45 + Math.random() * 0.45); if (Math.random() < 0.25) { px += w; continue; } x.fillStyle = `hsl(${Math.random() * 360},${45 + Math.random() * 40}%,${35 + Math.random() * 30}%)`; x.fillRect(px, (r + 1) * S2 / 4 - h - 5, w - 2, h); x.fillStyle = 'rgba(255,255,255,0.4)'; x.fillRect(px + 2, (r + 1) * S2 / 4 - h, w - 6, 3); px += w; } x.fillStyle = '#9aa0a6'; x.fillRect(0, (r + 1) * S2 / 4 - 5, S2, 5); }
    });
    const board = canvasTex('chalk', 256, (x, S2) => { x.fillStyle = '#23412f'; x.fillRect(0, 0, S2, S2); x.strokeStyle = 'rgba(240,240,230,0.7)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); const y = 30 + i * 22; x.moveTo(20 + Math.random() * 20, y); for (let k = 0; k < 8; k++) x.lineTo(30 + k * 25, y + (Math.random() - 0.5) * 6); x.stroke(); } });
    const facadeMat = (map, c) => M({ map, color: c, roughness: 0.75 }, 14);
    Object.assign(S, {
      fGlass: M({ map: fGlass, roughness: 0.25, metalness: 0.45 }, 12),
      fConc: [0xffffff, 0xd8d4cc, 0xc4ccd4, 0xe6dccb].map((c) => facadeMat(fConc, c)),
      fBrick: [0xffffff, 0xc9a896].map((c) => facadeMat(fBrick, c)),
      chain: (() => { const m = new THREE.MeshStandardMaterial({ map: chain, alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.5 }); m.userData.uvm = 2.2; return m; })(),
      dirt: M({ map: dirt, roughness: 1 }, 5),
      dirtRoad: (() => { const m = new THREE.MeshStandardMaterial({ map: dirt, color: 0xc8b8a0, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); return m; })(),
      corr: [0xd9d9d6, 0x8a9aa8, 0xb85a3a, 0x6f8a6a].map((c) => M({ map: corr, color: c, roughness: 0.6, metalness: 0.35 }, 3)),
      planks: M({ map: planks, roughness: 0.85 }, 2),
      hazard: M({ map: hazard, roughness: 0.6 }, 1.4),
      tent: M({ map: tentT, roughness: 1, side: THREE.DoubleSide }, 3),
      locker: M({ map: lockerT, roughness: 0.4, metalness: 0.5 }, 1.9),
      goods: M({ map: shelfT, roughness: 0.8 }, 1.8),
      chalk: M({ map: board, roughness: 0.9 }, 3.5),
      pine: M({ color: 0x2c4a2e, roughness: 1, flatShading: true }),
      pine2: M({ color: 0x3a5a33, roughness: 1, flatShading: true }),
      leafLow: M({ color: 0x4f7234, roughness: 1, flatShading: true }),
      leafLow2: M({ color: 0x66803a, roughness: 1, flatShading: true }),
      leafAut: M({ color: 0x9a7a34, roughness: 1, flatShading: true }),
      olive: M({ color: 0x4d5536, roughness: 0.85 }),
      khaki: M({ color: 0xb4a374, roughness: 0.95 }),
      charred: M({ color: 0x1f1c1a, roughness: 1 }),
      rust: M({ color: 0x7e4a2c, roughness: 0.9, metalness: 0.3 }),
      redLamp: new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff1a0a, emissiveIntensity: 2.2 }),
      towerRed: M({ color: 0xc4361f, roughness: 0.55, metalness: 0.4 }),
      towerWhite: M({ color: 0xe8e8e4, roughness: 0.55, metalness: 0.4 }),
      crane: M({ color: 0xe2a91d, roughness: 0.5, metalness: 0.35 }),
      prisonWall: M({ map: TEX.concrete, color: 0xc2bcae, roughness: 0.95 }, 3),
      bars: M({ color: 0x40454c, roughness: 0.35, metalness: 0.75 }),
      orange: M({ color: 0xd8641c, roughness: 0.6 }),
      fireRed: M({ color: 0xb01c18, roughness: 0.45, metalness: 0.3 }),
      navy: M({ color: 0x1d2c48, roughness: 0.6 }),
      green: M({ color: 0x2f6b3a, roughness: 0.8 }),
      bark2: M({ color: 0x6a4a30, roughness: 1 }),
      logEnd: M({ color: 0xc9a26a, roughness: 0.9 }),
      water: M({ color: 0x35607a, roughness: 0.1, metalness: 0.2 }),
      rock: M({ color: 0x77736b, roughness: 1, flatShading: true }),
      gravel: M({ map: TEX.concrete, color: 0x58554e, roughness: 1 }, 1.2),
      yard: M({ map: TEX.concrete, color: 0x5e5c58, roughness: 1 }, 2.5), // 공장·도심 넓은 바닥 (밝은 흰색 방지)
      signGreen: M({ color: 0x1f6b3a, roughness: 0.5 }),
      sand: M({ color: 0xc8ae7a, roughness: 1, flatShading: true }),
      paperW: M({ color: 0xe8e4d8, roughness: 0.9 }),
      chrome: M({ color: 0xdfe3e8, roughness: 0.15, metalness: 0.95 })
    });
    S.goodsCols = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xe67e22, 0x8e44ad, 0xecf0f1].map((c) => M({ color: c, roughness: 0.7 }));
    return S;
  };

  // 글자 간판 (캔버스 텍스처 · 재질 하나)
  P._sbSignMat = function (text, bg, fg, w = 512, h = 128) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = fg; x.font = `bold ${Math.round(h * 0.5)}px "Malgun Gothic", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 2);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  };
  P._zc = function (x, y, z, type, label, zone) { this.zContainers.push({ x, y, z, type, label, searched: false, zone }); };
  P._zf = function (x, y, z, zone) { this.zFloorSpots.push({ x, y, z, zone }); };
  P._zfRect = function (x0, z0, x1, z1, y, n, zone, rng) { for (let i = 0; i < n; i++) this._zf(x0 + (x1 - x0) * rng(), y, z0 + (z1 - z0) * rng(), zone); };

  // 두 점을 잇는 각진 기둥 (격자탑 · 크레인 · 비계)
  P._sbBeam = function (ax, ay, az, bx, by, bz, t, mat, sh = true) {
    const d = this._tmpV.set(bx - ax, by - ay, bz - az);
    const len = d.length();
    if (len < 0.01) return;
    d.multiplyScalar(1 / len);
    this._tmpQ.setFromUnitVectors(this._sbY || (this._sbY = new THREE.Vector3(0, 1, 0)), d);
    this._tmpS.set(t, len, t);
    this._tmpM.compose(new THREE.Vector3((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), this._tmpQ, this._tmpS);
    this._batch(this.geo.unitBox, this._tmpM, mat, sh);
  };

  // ---------- 벽 한 줄 (월드 좌표) ----------
  //  alongX: x 방향 벽(z = fixed) · 구멍 {a,b,y0,y1,win|door} (절대 좌표) · outSign: 바깥쪽 방향 (+1/-1)
  P._sbWall = function (alongX, fixed, a, b, y0, h, holes, matOut, matIn, th, outSign) {
    const S = this._sbM;
    th = th || 0.25;
    outSign = outSign || 1;
    const B = (u, y, hh, L, mat, o, thick, off) => {
      if (alongX) this._sbBox(u, y, fixed + (off || 0), L, hh, thick, mat, o);
      else this._sbBox(fixed + (off || 0), y, u, thick, hh, L, mat, o);
    };
    const parts = [];
    const hs = (holes || []).filter((q) => q.b > a && q.a < b).sort((p, q) => p.a - q.a);
    let cur = a;
    for (const hl of hs) {
      const ha = Math.max(hl.a, cur), hb = Math.min(hl.b, b);
      if (hb <= ha) continue;
      if (ha > cur) parts.push([cur, ha, y0, y0 + h]);
      if (hl.y0 > y0) parts.push([ha, hb, y0, hl.y0]);
      if (hl.y1 < y0 + h) parts.push([ha, hb, hl.y1, y0 + h]);
      const m = (ha + hb) / 2, L = hb - ha, hh = hl.y1 - hl.y0, cy = (hl.y0 + hl.y1) / 2;
      if (hl.win) {
        B(m, cy, hh, L, S.glass, { collide: true, raycast: false, castShadow: false }, 0.03, 0);
        for (const yy of [hl.y0, hl.y1]) B(m, yy, 0.08, L + 0.16, S.trim, { raycast: false }, th + 0.08, 0);
        for (const uu of [ha, hb]) B(uu, cy, hh, 0.07, S.trim, { raycast: false }, th + 0.06, 0);
        if (L > 1.4) B(m, cy, hh, 0.06, S.trim, { raycast: false }, th + 0.04, 0);
      } else if (hl.door) {
        for (const uu of [ha, hb]) B(uu, cy, hh, 0.08, S.trim, { raycast: false }, th + 0.05, 0);
        B(m, hl.y1, 0.1, L + 0.16, S.trim, { raycast: false }, th + 0.05, 0);
      }
      cur = hb;
    }
    if (b > cur) parts.push([cur, b, y0, y0 + h]);
    for (const [p0, p1, q0, q1] of parts) {
      const m = (p0 + p1) / 2, L = p1 - p0, hh = q1 - q0, cy = (q0 + q1) / 2;
      if (L < 0.01 || hh < 0.01) continue;
      if (matIn && matIn !== matOut) {
        B(m, cy, hh, L, matOut, { collide: true, cover: true }, th / 2, outSign * th / 4);
        B(m, cy, hh, L, matIn, { raycast: false }, th / 2, -outSign * th / 4);
      } else B(m, cy, hh, L, matOut, { collide: true }, th, 0);
    }
  };
  const hDoor = (c, w = 1.4, y = 0, h = 2.4) => ({ a: c - w / 2, b: c + w / 2, y0: y, y1: y + h, door: true });
  const hWin = (c, w = 1.4, y0 = 1.0, y1 = 2.3) => ({ a: c - w / 2, b: c + w / 2, y0, y1, win: true });
  P._sbPart = function (alongX, fixed, a, b, y0, h, holes, mat) { this._sbWall(alongX, fixed, a, b, y0, h, holes, mat, mat, 0.14, 1); };

  // ---------- 상자형 건물 (들어갈 수 있음) ----------
  //  o: x, z, w(x), d(z), y0, floors, fh, wall, inner, floor, roof, doors[{s:'n'|'s'|'e'|'w', o, w, h}],
  //     win{step,w,y0,y1,sides} · shop{side, ...} 큰 유리 · roof:false 면 천장만(위에 다른 덩어리) · mm 미니맵 색
  //  계단(층이 2 이상): 동쪽 벽 안쪽, 북쪽으로 올라감
  P._sbBld = function (o) {
    const S = this._sbM;
    const y0 = o.y0 || 0, floors = o.floors || 1, fh = o.fh || 3.6, T = o.T || 0.3;
    const wallM = o.wall || S.concrete, inM = o.inner || S.paint[0], floorM = o.floor || S.tile, roofM = o.roofMat || S.concrete;
    const { x, z, w, d } = o;
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
    this._sbBox(x, y0 + 0.08, z, w + T, 0.16, d + T, floorM, { walkable: true, raycast: false, minimap: true, minimapColor: o.mm || '#64748b', castShadow: false });
    if (y0 < 0.5) { this.sbNoGrass.push({ x0: x0 - 1, x1: x1 + 1, z0: z0 - 1, z1: z1 + 1 }); this._sbOccMark(x0 - 2, z0 - 2, x1 + 2, z1 + 2); }
    const sL = fh * 1.45;
    const st = floors > 1 ? { x: x1 - T / 2 - 0.75, zHigh: z0 + T / 2 + 0.9, zLow: z0 + T / 2 + 0.9 + sL } : null;
    const fy = (f) => y0 + f * fh + (f === 0 ? 0.16 : 0);
    const sides = { n: [true, z0, x0 - T / 2, x1 + T / 2, -1], s: [true, z1, x0 - T / 2, x1 + T / 2, 1], w: [false, x0, z0 + T / 2, z1 - T / 2, -1], e: [false, x1, z0 + T / 2, z1 - T / 2, 1] };
    for (let f = 0; f < floors; f++) {
      const yb = fy(f), hh = fh - (f === 0 ? 0.16 : 0);
      for (const sd of ['n', 's', 'w', 'e']) {
        const [alongX, fixed, a, b, out] = sides[sd];
        const c0 = alongX ? x : z;
        const holes = [];
        if (f === 0) for (const dr of o.doors || []) if (dr.s === sd) holes.push(hDoor(c0 + (dr.o || 0), dr.w || 1.4, yb, dr.h || 2.4));
        if (o.shop && o.shop.side === sd && f === 0) {
          const step = o.shop.step || 3.6, ww = o.shop.w || 2.8;
          for (let c = a + step * 0.6; c < b - step * 0.5; c += step) if (!holes.some((q) => c + ww / 2 + 0.3 > q.a && c - ww / 2 - 0.3 < q.b)) holes.push(hWin(c, ww, yb + 0.5, yb + Math.min(hh - 0.4, 3.0)));
        } else if (o.win && (!o.win.sides || o.win.sides.includes(sd))) {
          const step = o.win.step || 4.5, ww = o.win.w || 1.5;
          for (let c = a + step * 0.6; c < b - step * 0.45; c += step) {
            if (holes.some((q) => c + ww / 2 + 0.4 > q.a && c - ww / 2 - 0.4 < q.b)) continue;
            if (st && sd === 'e' && c < st.zLow + 0.5) continue;
            holes.push(hWin(c, ww, yb + (o.win.y0 || 1.0), yb + (o.win.y1 || 2.3)));
          }
        }
        this._sbWall(alongX, fixed, a, b, yb, hh, holes, wallM, inM, T, out);
      }
      const ny = y0 + (f + 1) * fh;
      if (f < floors - 1) {
        // 윗층 바닥 (계단 구멍) + 아래층 천장
        const hx0 = st.x - 0.68, hx1 = x1, hz0 = st.zHigh, hz1 = st.zLow + 0.2;
        const slab = (ax, bx, az, bz) => {
          if (bx - ax < 0.05 || bz - az < 0.05) return;
          this._sbBox((ax + bx) / 2, ny - 0.1, (az + bz) / 2, bx - ax, 0.2, bz - az, o.upFloor || floorM, { walkable: true, collide: true, tag: 'floor' });
          this._sbBox((ax + bx) / 2, ny - 0.205, (az + bz) / 2, bx - ax, 0.01, bz - az, S.ceiling, { raycast: false, castShadow: false });
        };
        slab(x0, hx0, z0, z1);
        slab(hx0, hx1, z0, hz0);
        slab(hx0, hx1, hz1, z1);
        // 구멍 둘레 난간
        this._sbBox(hx0 - 0.02, ny + 0.5, (hz0 + hz1) / 2, 0.06, 1.0, hz1 - hz0, S.trimDark, { collide: true, raycast: false });
        this._sbBox((hx0 + hx1) / 2, ny + 0.5, hz1 + 0.02, hx1 - hx0, 1.0, 0.06, S.trimDark, { collide: true, raycast: false });
        // 계단 (남 → 북으로 오름)
        this._addRamp(st.x, (st.zHigh + st.zLow) / 2, 1.25, sL, yb, ny, 'z', -1, S.concrete);
        const n = 14;
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          this._sbBox(st.x, yb + (ny - yb) * ((k + 1) / n) - 0.1, st.zLow - sL * t, 1.2, 0.06, sL / n + 0.04, S.concrete, { raycast: false, castShadow: false });
        }
        const hb = (ny - yb) * 0.5 - 0.2;
        this._sbBox(st.x, yb + hb / 2, st.zHigh + sL * 0.25, 1.22, hb, sL / 2, inM, { collide: true });
      } else if (o.roof === false) {
        this._sbBox(x, ny - 0.08, z, w, 0.16, d, S.ceiling, { collide: true, raycast: true, castShadow: false });
      } else {
        this._sbBox(x, ny + 0.12, z, w + T, 0.24, d + T, roofM, { collide: true });
        this._sbBox(x, ny - 0.005, z, w, 0.01, d, S.ceiling, { raycast: false, castShadow: false });
        if (o.parapet !== false) {
          const ph = 0.7, py = ny + 0.24 + ph / 2;
          this._sbBox(x, py, z0 - T / 2, w + T, ph, 0.2, wallM, { raycast: false });
          this._sbBox(x, py, z1 + T / 2, w + T, ph, 0.2, wallM, { raycast: false });
          this._sbBox(x0 - T / 2, py, z, 0.2, ph, d + T, wallM, { raycast: false });
          this._sbBox(x1 + T / 2, py, z, 0.2, ph, d + T, wallM, { raycast: false });
        }
      }
    }
    return { x0, x1, z0, z1, y0, fh, floors, T, st, fy, top: y0 + floors * fh };
  };

  // ---------- 가구 (월드 좌표 · alongX = 긴 쪽이 x 방향 · face = 앞면이 향하는 쪽 부호) ----------
  P._fLockers = function (x, y, z, n, alongX, face, zone, label) {
    const S = this._sbM;
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 0.52;
      const cx = alongX ? x + o : x, cz = alongX ? z : z + o;
      this._sbBox(cx, y + 0.95, cz, alongX ? 0.5 : 0.5, 1.9, 0.5, S.locker, { collide: true, cover: i % 3 === 0 });
      if (i % 2 === 0) this._zc(cx + (alongX ? 0 : face * 0.3), y + 1.4, cz + (alongX ? face * 0.3 : 0), 'locker', label || '사물함', zone);
    }
  };
  P._fGunrack = function (x, y, z, alongX, face, zone, label) {
    const S = this._sbM;
    const bx = alongX ? 0 : -face * 0.05, bz = alongX ? -face * 0.05 : 0;
    this._sbBox(x + bx, y + 1.1, z + bz, alongX ? 2.0 : 0.08, 1.6, alongX ? 0.08 : 2.0, S.darkWood, { collide: true });
    this._sbBox(x, y + 0.3, z, alongX ? 2.0 : 0.4, 0.06, alongX ? 0.4 : 2.0, S.darkWood, { raycast: false });
    for (let k = 0; k < 5; k++) {
      const o = -0.8 + k * 0.4;
      const rx = alongX ? x + o : x + face * 0.1, rz = alongX ? z + face * 0.1 : z + o;
      this._sbBox(rx, y + 1.0, rz, 0.06, 1.15, 0.06, S.black, { raycast: false, castShadow: false });
      this._sbBox(rx, y + 0.5, rz, alongX ? 0.08 : 0.16, 0.22, alongX ? 0.16 : 0.08, S.cabWood, { raycast: false, castShadow: false });
    }
    this._zc(x + (alongX ? 0 : face * 0.35), y + 1.2, z + (alongX ? face * 0.35 : 0), 'gunrack', label || '총기 거치대', zone);
  };
  P._fCrate = function (x, y, z, s, zone, label, type) {
    const S = this._sbM;
    this._sbBox(x, y + s / 2, z, s * 1.3, s, s, this.mats.crate, { collide: true, cover: true });
    if (label) this._zc(x, y + s, z, type || 'crate', label, zone);
  };
  P._fAmmo = function (x, y, z, alongX, zone, label) {
    const S = this._sbM;
    for (let k = 0; k < 3; k++) {
      const o = (k - 1) * 0.5;
      this._sbBox(alongX ? x + o : x, y + 0.16 + (k === 1 ? 0.32 : 0), alongX ? z : z + o, alongX ? 0.45 : 0.3, 0.3, alongX ? 0.3 : 0.45, S.olive, { collide: k !== 1, raycast: true });
    }
    this._zc(x, y + 0.55, z, 'ammobox', label || '탄약 상자', zone);
  };
  P._fShelf = function (x, y, z, len, alongX, zone, label, type, h = 1.9) {
    const S = this._sbM;
    const dp = 0.6;
    this._sbBox(x, y + h / 2, z, alongX ? len : dp, h, alongX ? dp : len, S.goods, { collide: true, cover: true });
    for (const e of [-1, 1]) this._sbBox(alongX ? x + e * len / 2 : x, y + h / 2, alongX ? z : z + e * len / 2, alongX ? 0.06 : dp + 0.04, h + 0.02, alongX ? dp + 0.04 : 0.06, S.steel, { raycast: false });
    this._sbBox(x, y + h + 0.02, z, alongX ? len : dp, 0.04, alongX ? dp : len, S.steel, { raycast: false, castShadow: false });
    const n = Math.max(1, Math.round(len / 3));
    for (let k = 0; k < n; k++) {
      const o = -len / 2 + (k + 0.5) * len / n;
      this._zc(alongX ? x + o : x, y + 1.1, alongX ? z : z + o, type || 'martshelf', label || '진열대', zone);
    }
  };
  P._fDesk = function (x, y, z, alongX, face, zone, label) {
    const S = this._sbM;
    this._sbBox(x, y + 0.74, z, alongX ? 1.5 : 0.75, 0.05, alongX ? 0.75 : 1.5, S.lightWood, { collide: true });
    this._sbBox(alongX ? x + 0.45 : x, y + 0.37, alongX ? z : z + 0.45, alongX ? 0.5 : 0.7, 0.72, alongX ? 0.7 : 0.5, S.cabWood, { raycast: false });
    this._sbBox(alongX ? x - 0.2 : x - face * 0.15, y + 0.98, alongX ? z - face * 0.15 : z - 0.2, alongX ? 0.5 : 0.05, 0.36, alongX ? 0.05 : 0.5, S.black, { raycast: false });
    const chx = alongX ? x : x + face * 0.75, chz = alongX ? z + face * 0.75 : z;
    this._sbBox(chx, y + 0.45, chz, 0.45, 0.08, 0.45, S.fabric[5], { raycast: false });
    this._sbBox(chx + (alongX ? 0 : face * 0.22), y + 0.75, chz + (alongX ? face * 0.22 : 0), alongX ? 0.45 : 0.06, 0.55, alongX ? 0.06 : 0.45, S.fabric[5], { raycast: false });
    this._zc(alongX ? x + 0.45 : x, y + 0.6, alongX ? z : z + 0.45, 'desk', label || '책상 서랍', zone);
  };
  P._fCounter = function (x, y, z, len, alongX, zone, label, type) {
    const S = this._sbM;
    this._sbBox(x, y + 0.5, z, alongX ? len : 0.7, 1.0, alongX ? 0.7 : len, S.cabWood, { collide: true, cover: true });
    this._sbBox(x, y + 1.02, z, alongX ? len + 0.05 : 0.75, 0.05, alongX ? 0.75 : len + 0.05, S.granite, { raycast: false });
    this._sbBox(alongX ? x - len * 0.3 : x, y + 1.18, alongX ? z : z - len * 0.3, 0.42, 0.26, 0.36, S.black, { raycast: false });
    this._zc(alongX ? x - len * 0.3 : x, y + 1.0, alongX ? z : z - len * 0.3, type || 'register', label || '계산대', zone);
  };
  P._fToolcab = function (x, y, z, zone, label) {
    const S = this._sbM;
    this._sbBox(x, y + 0.55, z, 1.0, 1.1, 0.55, S.fireRed, { collide: true });
    for (let k = 0; k < 5; k++) this._sbBox(x, y + 0.2 + k * 0.2, z, 1.02, 0.02, 0.57, S.steel, { raycast: false, castShadow: false });
    this._sbBox(x, y + 1.12, z, 1.02, 0.04, 0.57, S.black, { raycast: false });
    this._zc(x, y + 1.0, z, 'toolcab', label || '공구 캐비닛', zone);
  };
  P._fMedcart = function (x, y, z, zone, label) {
    const S = this._sbM;
    this._sbBox(x, y + 0.5, z, 0.7, 0.9, 0.5, S.enamel, { collide: true });
    this._sbBox(x, y + 0.98, z, 0.74, 0.04, 0.54, S.steel, { raycast: false });
    this._sbBox(x, y + 0.75, z + 0.26, 0.3, 0.3, 0.01, S.fireRed, { raycast: false, castShadow: false });
    this._zc(x, y + 0.9, z, 'medcart', label || '의료 카트', zone);
  };
  P._fBunk = function (x, y, z, alongX, zone, label) {
    const S = this._sbM;
    const w = alongX ? 2.0 : 0.95, d = alongX ? 0.95 : 2.0;
    for (const yy of [0.35, 1.45]) {
      this._sbBox(x, y + yy, z, w, 0.12, d, S.steel, { collide: yy < 1, raycast: yy < 1 });
      this._sbBox(x, y + yy + 0.12, z, w - 0.1, 0.12, d - 0.1, S.olive, { raycast: false });
    }
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this._sbBox(x + ox * (w / 2 - 0.03), y + 0.9, z + oz * (d / 2 - 0.03), 0.05, 1.8, 0.05, S.steel, { raycast: false });
    if (label) {
      const fx = alongX ? x : x + 0.75, fz = alongX ? z + 0.75 : z;
      this._sbBox(fx, y + 0.2, fz, alongX ? 0.8 : 0.45, 0.4, alongX ? 0.45 : 0.8, S.olive, { collide: true });
      this._zc(fx, y + 0.4, fz, 'locker', label, zone);
    }
  };
  P._fTable = function (x, y, z, w, d, mat) {
    const S = this._sbM;
    this._sbBox(x, y + 0.74, z, w, 0.05, d, mat || S.lightWood, { collide: true });
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this._sbBox(x + ox * (w / 2 - 0.08), y + 0.37, z + oz * (d / 2 - 0.08), 0.06, 0.72, 0.06, S.trimDark, { raycast: false, castShadow: false });
  };

  // =====================================================================
  // 산 지형 · 나선 흙길 · 바위 · 산기슭 캠프
  // =====================================================================
  P._sbTerrainH = function (x, z) {
    const r = Math.sqrt(x * x + z * z);
    if (r >= MTN.R1) return 0;
    if (r <= MTN.R0) return MTN.H;
    const t = (r - MTN.R0) / (MTN.R1 - MTN.R0);
    const s = 1 - t * t * (3 - 2 * t);
    const a = Math.atan2(z, x);
    const n = 0.05 * Math.sin(a * 5 + t * 4) + 0.035 * Math.sin(a * 3 - 1.3 + t * 2.5);
    return MTN.H * s * (1 + n * Math.sin(Math.PI * t));
  };
  // 산과 광선의 교점 (지형을 따라 걸음 → 이분법). 없으면 -1
  P._sbMtnRay = function (o, d, maxT) {
    const R = MTN.R1;
    const A = d.x * d.x + d.z * d.z;
    let t0 = 0, t1 = maxT;
    if (A > 1e-9) {
      const Bq = o.x * d.x + o.z * d.z, Cq = o.x * o.x + o.z * o.z - R * R;
      const disc = Bq * Bq - A * Cq;
      if (disc <= 0) return -1;
      const sq = Math.sqrt(disc);
      t0 = Math.max(0, (-Bq - sq) / A);
      t1 = Math.min(maxT, (-Bq + sq) / A);
      if (t0 >= t1) return -1;
    } else if (o.x * o.x + o.z * o.z > R * R) return -1;
    let t = t0;
    let y = o.y + d.y * t;
    let h = this._sbTerrainH(o.x + d.x * t, o.z + d.z * t);
    if (y < h) return -1;
    for (let it = 0; it < 300 && t < t1; it++) {
      const tn = Math.min(t1, t + Math.max(0.8, (y - h) / 1.7));
      const yn = o.y + d.y * tn, hn = this._sbTerrainH(o.x + d.x * tn, o.z + d.z * tn);
      if (yn < hn) {
        let lo = t, hi = tn;
        for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (o.y + d.y * m < this._sbTerrainH(o.x + d.x * m, o.z + d.z * m)) hi = m; else lo = m; }
        return hi;
      }
      t = tn; y = yn; h = hn;
    }
    return -1;
  };
  // 나선 길 위 한 점 (u: 0 = 산기슭 → 1 = 정상 입구)
  const spiralAt = (u) => { const a = SPIRAL.a0 + u * SPIRAL.turns * Math.PI * 2; const r = SPIRAL.r0 + (SPIRAL.r1 - SPIRAL.r0) * u; return [Math.cos(a) * r, Math.sin(a) * r, a, r]; };
  // 점 (x,z) 가 나선 길에서 얼마나 떨어졌는지 (반지름 차이 근사)
  const spiralDist = (x, z) => {
    const r = Math.hypot(x, z);
    let a = Math.atan2(z, x) - SPIRAL.a0;
    a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let best = Infinity;
    for (let k = 0; k <= SPIRAL.turns; k++) {
      const u = (a + k * Math.PI * 2) / (SPIRAL.turns * Math.PI * 2);
      if (u < 0 || u > 1) continue;
      best = Math.min(best, Math.abs(r - (SPIRAL.r0 + (SPIRAL.r1 - SPIRAL.r0) * u)));
    }
    return best;
  };

  P._sbMountain = function (rng) {
    const S = this._sbM;
    const H = (x, z) => this._sbTerrainH(x, z);
    // ---- 지형 메시 (3m 격자, 산 둘레 밖은 땅 아래로) ----
    const R = MTN.R1 + 6, step = 3, N = Math.ceil((R * 2) / step);
    const pos = new Float32Array((N + 1) * (N + 1) * 3), col = new Float32Array((N + 1) * (N + 1) * 3), uv = new Float32Array((N + 1) * (N + 1) * 2);
    const idx = [];
    const cA = new THREE.Color(0xc4cdb0), cB = new THREE.Color(0x8f9a70), cRock = new THREE.Color(0x9a948a), cDirt = new THREE.Color(0xa08c6c), tmp = new THREE.Color();
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const x = -R + i * step, z = -R + j * step;
        const r = Math.hypot(x, z);
        const h = H(x, z);
        const k = j * (N + 1) + i;
        pos[k * 3] = x; pos[k * 3 + 1] = r > MTN.R1 + 2 ? -0.4 : h + 0.03; pos[k * 3 + 2] = z;
        uv[k * 2] = x / 6; uv[k * 2 + 1] = -z / 6;
        const sl = Math.min(1, (Math.abs(H(x + 1.5, z) - H(x - 1.5, z)) + Math.abs(H(x, z + 1.5) - H(x, z - 1.5))) / 3 / 0.55);
        const hn = h / MTN.H;
        tmp.copy(cA).lerp(cB, Math.min(1, hn * 1.4 + (Math.sin(x * 0.07) * Math.sin(z * 0.06)) * 0.25 + 0.15));
        tmp.lerp(cRock, Math.max(0, sl - 0.55) * 1.6 + Math.max(0, hn - 0.85) * 2.5);
        if (spiralDist(x, z) < 4.5 && r > MTN.R0 && r < MTN.R1) tmp.lerp(cDirt, 0.5);
        col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b;
      }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -R + (i + 0.5) * step, z = -R + (j + 0.5) * step;
      if (Math.hypot(x, z) > MTN.R1 + 4) continue;
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d2 = c + 1;
      idx.push(a, c, b, b, c, d2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: S.lawn.map, vertexColors: true, roughness: 1 });
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    this.scene.add(mesh);
    this._sbMtnMesh = mesh;

    // ---- 나선 흙길 (지형 위에 얇게) ----
    const half = 3.2;
    const L = 2 * Math.PI * ((SPIRAL.r0 + SPIRAL.r1) / 2) * SPIRAL.turns;
    const n = Math.ceil(L / 3);
    const rp = [], ru = [], ri = [];
    for (let k = 0; k <= n; k++) {
      const u = k / n;
      const [cx, cz, a] = spiralAt(u);
      const nx = Math.cos(a), nz = Math.sin(a); // 반지름 방향 = 길의 옆 방향
      for (const s of [-1, 1]) {
        const x = cx + nx * half * s, z = cz + nz * half * s;
        rp.push(x, H(x, z) + 0.07, z);
        ru.push(s < 0 ? 0 : 1, (u * L) / 5);
      }
      if (k < n) { const o = k * 2; ri.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
      if (k % 7 === 3) this.spawnPoints.push({ x: cx, y: H(cx, cz), z: cz, isRooftop: false, zone: 'tower' });
    }
    // 정상 입구까지 짧은 직선 + 산기슭 → 고속도로 연결
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2));
    rg.setIndex(ri);
    rg.computeVertexNormals();
    const road = new THREE.Mesh(rg, S.dirtRoad);
    road.receiveShadow = true;
    road.matrixAutoUpdate = false;
    this.scene.add(road);
    this._sbBox(0, MTN.H + 0.06, 24, 6.4, 0.04, 12, S.gravel, { raycast: false, castShadow: false });
    this._sbRuralRoad(0, MTN.R1 - 4, 0, HWY - 9, 7);

    // ---- 바위 ----
    for (let i = 0; i < 70; i++) {
      const a = rng() * Math.PI * 2, r = MTN.R0 + 8 + rng() * (MTN.R1 - MTN.R0 - 14);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (spiralDist(x, z) < 6) continue;
      const s = 0.8 + rng() * 2.4;
      this._placeGeo(this.geo.rubble, x, H(x, z) + s * 0.25, z, s, s * 0.7, s * 1.1, rng() * 6, S.rock);
      const y = H(x, z);
      this._addCollider(x - s * 0.7, x + s * 0.7, y - 1, y + s * 0.8, z - s * 0.7, z + s * 0.7, 'rock');
      this._addRayAABB(x - s * 0.7, x + s * 0.7, y - 1, y + s * 0.8, z - s * 0.7, z + s * 0.7);
    }
    // ---- 산 숲 (길 · 정상 · 캠프는 비움) ----
    let cnt = 0;
    for (let i = 0; i < 1500 && cnt < 760; i++) {
      const r = Math.sqrt(rng() * (182 * 182 - 34 * 34) + 34 * 34), a = rng() * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) > 198 || Math.abs(z) > 198) continue;
      if (spiralDist(x, z) < 7.5) continue;
      if (Math.abs(x) < 8 && z > 160) continue; // 진입로
      if (x > -62 && x < -6 && z > 168) continue; // 산기슭 캠프
      if (r < 40 && Math.abs(x) < 10 && z > 0) continue; // 정상 입구
      this._sbTree(x, z, rng, r < 110 || rng() < 0.4 ? 'pine' : 'leaf', true);
      cnt++;
    }
    // ---- 산기슭 캠프 (진입로 옆) ----
    const cz = 188;
    this._sbTent(-48, cz, true, 'tower', rng);
    this._sbTent(-34, cz + 1, true, 'tower', rng);
    this._buildMilitaryTruck(-20, cz - 2, Math.PI / 2 + 0.2);
    for (const [x, z] of [[-55, 178], [-12, 178]]) this._buildSandbagBunker(x, z, 0, 4);
    this._fCrate(-27, 0, 197, 1.0, 'tower', '캠프 보급 상자');
    this._fAmmo(-41, 0, 197, true, 'tower', '캠프 탄약 상자');
    this._sbPlain(-40, 1.0, 172, 7, 2, 0.2, this._sbSignMat('송신타워 ▲ 위험 구역', '#7a1010', '#ffffff'));
    this._sbBox(-43, 0.6, 172.2, 0.15, 1.2, 0.15, S.trimDark, { raycast: false });
    this._sbBox(-37, 0.6, 172.2, 0.15, 1.2, 0.15, S.trimDark, { raycast: false });
    this._zfRect(-55, 182, -15, 198, 0.02, 4, 'tower', rng);
  };

  // =====================================================================
  // 정상: 격자 송신탑 · 장비동 · 벙커 · 무기 (가장 위험 · 가장 많은 무기)
  // =====================================================================
  P._sbLattice = function (cx, y0, cz, H, b0, b1, segs, matA, matB) {
    const S = this._sbM;
    const hw = (h) => b0 + (b1 - b0) * (h / H);
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [sx, sz] of C) this._sbBeam(cx + sx * hw(0), y0, cz + sz * hw(0), cx + sx * hw(H), y0 + H, cz + sz * hw(H), Math.max(0.22, b0 * 0.07), matA);
    for (let k = 0; k < segs; k++) {
      const h0 = (k * H) / segs, h1 = ((k + 1) * H) / segs;
      const mat = Math.floor(k / 2) % 2 === 0 ? matA : (matB || matA);
      const w0 = hw(h0), w1 = hw(h1);
      for (let e = 0; e < 4; e++) {
        const [ax, az] = C[e], [bx, bz] = C[(e + 1) % 4];
        this._sbBeam(cx + ax * w1, y0 + h1, cz + az * w1, cx + bx * w1, y0 + h1, cz + bz * w1, 0.12, mat, false);
        this._sbBeam(cx + ax * w0, y0 + h0, cz + az * w0, cx + bx * w1, y0 + h1, cz + bz * w1, 0.09, mat, false);
        this._sbBeam(cx + bx * w0, y0 + h0, cz + bz * w0, cx + ax * w1, y0 + h1, cz + az * w1, 0.09, mat, false);
      }
    }
  };

  P._sbTowerCompound = function (rng) {
    const S = this._sbM;
    const Y = MTN.H;
    const Z = 'tower';
    this._sbBox(0, Y + 0.04, 0, 40, 0.08, 40, S.gravel, { raycast: false, castShadow: false, walkable: false });
    // 철조망 울타리 (남쪽 정문)
    this._sbChainFence(-19, -19, 19, -19, Y, 2.6);
    this._sbChainFence(-19, -19, -19, 19, Y, 2.6);
    this._sbChainFence(19, -19, 19, 19, Y, 2.6);
    this._sbChainFence(-19, 19, -3.5, 19, Y, 2.6);
    this._sbChainFence(3.5, 19, 19, 19, Y, 2.6);
    this._sbBox(5.6, Y + 1.3, 20.2, 4.2, 2.6, 0.08, S.chain, { collide: false, raycast: false, castShadow: false }); // 열린 정문 한쪽
    this._sbPlain(0, Y + 3.2, 19.1, 7.4, 0.9, 0.12, this._sbSignMat('송신소 — 관계자 외 출입 금지', '#e8e4d8', '#7a1010'));
    for (const sx of [-3.6, 3.6]) this._sbBox(sx, Y + 1.8, 19.1, 0.15, 3.6, 0.15, S.steel, { collide: true });
    // ---- 송신탑 (높이 74m · 빨강/흰색 띠 · 꼭대기 항공 경고등) ----
    const TH = 74;
    this._sbBox(0, Y + 0.15, 0, 11, 0.3, 11, S.concrete, { collide: true, walkable: true });
    this._sbLattice(0, Y + 0.3, 0, TH, 4.6, 0.9, 18, S.towerRed, S.towerWhite);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      this._addCollider(sx * 4.6 - 0.5, sx * 4.6 + 0.5, Y, Y + 10, sz * 4.6 - 0.5, sz * 4.6 + 0.5, 'wall');
      this._addRayAABB(sx * 4.6 - 0.4, sx * 4.6 + 0.4, Y, Y + 40, sz * 4.6 - 0.4, sz * 4.6 + 0.4);
    }
    const top = Y + 0.8 + TH;
    this._sbBox(0, top + 0.2, 0, 2.6, 0.4, 2.6, S.steel, { raycast: false });
    this._placeGeo(new THREE.CylinderGeometry(0.12, 0.2, 14, 6), 0, top + 7, 0, 1, 1, 1, 0, S.towerWhite);
    this._sbBox(0, top + 14.3, 0, 0.6, 0.6, 0.6, S.redLamp, { raycast: false, castShadow: false });
    for (const hh of [TH * 0.33, TH * 0.66, TH]) {
      const w = 4.6 + (0.9 - 4.6) * (hh / TH);
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this._sbBox(sx * (w + 0.25), Y + 0.8 + hh, sz * (w + 0.25), 0.45, 0.45, 0.45, S.redLamp, { raycast: false, castShadow: false });
    }
    // 안테나 접시 · 패널
    const dish = new THREE.CylinderGeometry(1, 0.6, 0.5, 14);
    for (const [hh, a] of [[38, 0.3], [46, 2.2], [54, 4.1], [30, 5.2]]) {
      const w = 4.6 + (0.9 - 4.6) * (hh / TH) + 0.9;
      this._placeGeoEuler(dish, Math.cos(a) * w, Y + 0.8 + hh, Math.sin(a) * w, 1.3, 1, 1.3, 0, -a, Math.PI / 2, S.towerWhite);
    }
    for (let k = 0; k < 4; k++) { const hh = 60 + (k % 2) * 4, a = k * Math.PI / 2 + 0.4, w = 1.9; this._sbBeam(Math.cos(a) * w, Y + hh, Math.sin(a) * w, Math.cos(a) * w, Y + hh + 3, Math.sin(a) * w, 0.5, S.towerWhite); }
    // 사다리 (한쪽 다리)
    this._sbBeam(4.9, Y + 0.8, 4.9, 1.2, Y + TH, 1.2, 0.08, S.steel, false);

    // ---- 장비동 (서쪽 · 남쪽 문) : 무기 보관 ----
    const b = this._sbBld({ x: -10.5, z: -9, w: 13, d: 9, y0: Y, fh: 3.4, wall: S.concrete, inner: S.paint[1], floor: S.concrete, doors: [{ s: 's', o: 3.5, w: 1.6 }, { s: 'e', o: 1.5, w: 1.2 }], win: { step: 4, w: 1.1, y0: 1.7, y1: 2.5, sides: ['n', 'w'] }, mm: '#7f1d1d' });
    const fy = b.fy(0);
    for (const xx of [-15.5, -13, -10.5]) this._fGunrack(xx, fy, -13.1, true, 1, Z, '송신소 무기 거치대');
    this._fGunrack(-16.6, fy, -9.6, false, 1, Z, '송신소 무기 거치대');
    for (const xx of [-15.2, -13.4]) this._fAmmo(xx, fy, -5.2, true, Z, '송신소 탄약 상자');
    this._fCrate(-11, fy, -5.4, 0.9, Z, '무기 상자');
    this._fCrate(-8.8, fy, -5.4, 0.9, Z, '무기 상자');
    this._fDesk(-5.6, fy, -10.5, false, -1, Z, '통신 장비 책상');
    this._sbBox(-7.5, fy + 1.0, -12.9, 1.6, 2.0, 0.6, S.black, { collide: true });
    this._fLockers(-16.6, fy, -6.4, 3, false, 1, Z, '송신소 사물함');
    this._zfRect(-15, -12, -7, -7.5, fy + 0.01, 4, Z, rng);
    // ---- 콘크리트 벙커 (동쪽) + 모래주머니 ----
    const k = this._sbBld({ x: 10, z: -10, w: 11, d: 7.5, y0: Y, fh: 3.0, wall: S.concrete, inner: S.concrete, floor: S.concrete, doors: [{ s: 's', o: -3, w: 1.4 }], win: { step: 3, w: 1.6, y0: 1.5, y1: 1.85, sides: ['n', 'e'] }, mm: '#7f1d1d', T: 0.6 });
    const ky = k.fy(0);
    for (const xx of [7, 10, 13]) this._fGunrack(xx, ky, -13.1, true, 1, Z, '벙커 무기 거치대');
    this._fGunrack(14.6, ky, -9.5, false, -1, Z, '벙커 무기 거치대');
    for (const [xx, zz] of [[9.5, -7.3], [12, -7.3]]) this._fAmmo(xx, ky, zz, true, Z, '벙커 탄약 상자');
    this._fCrate(13.8, ky, -7.3, 0.8, Z, '벙커 군용 상자');
    this._zfRect(6, -12, 14, -8, ky + 0.01, 3, Z, rng);
    for (const [x, z, rot] of [[-9, 16.5, 0], [9, 16.5, 0], [-16.5, -1, Math.PI / 2], [16.5, -1, Math.PI / 2], [0, -16.5, 0]]) this._sbSandbagsAt(x, Y, z, rot);
    // ---- 마당: 보급 상자 더미 · 발전기 · 험비 · 헬기장 ----
    for (const [x, z] of [[-15, 2], [-15, 6], [15, 2.6], [15.5, 6.5], [-4, 15], [4.5, 15.5]]) this._fCrate(x, Y, z, 1.0, Z, rng() < 0.5 ? '군용 보급 상자' : '무기 상자');
    for (const [x, z] of [[-14.5, 11], [15, 11], [-6, -16]]) this._fAmmo(x, Y, z, true, Z, '탄약 상자');
    this._sbBox(13, Y + 0.8, 0.5, 2.6, 1.6, 1.4, S.olive, { collide: true, cover: true });
    this._sbBox(13, Y + 1.65, 0.5, 2.0, 0.1, 1.0, S.black, { raycast: false });
    this._zc(13, Y + 1.6, 0.5, 'toolcab', '발전기 공구함', Z);
    this._sbHumvee(-12, Y, 14.5, 0.3);
    this._placeGeo(new THREE.CylinderGeometry(1, 1, 1, 24), 9, Y + 0.09, 9.5, 4.2, 0.1, 4.2, 0, S.concrete, false);
    for (const [ox, w, d] of [[-1.2, 0.5, 3.4], [1.2, 0.5, 3.4], [0, 2.4, 0.5]]) this._sbBox(9 + ox, Y + 0.15, 9.5, w, 0.02, d, S.white, { raycast: false, castShadow: false });
    // 철조망 안 투광등
    for (const [x, z] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) {
      this._sbBox(x, Y + 3, z, 0.18, 6, 0.18, S.trimDark, { collide: true });
      this._sbBox(x, Y + 6.1, z, 0.8, 0.3, 0.5, S.steel, { raycast: false });
    }
    this._zfRect(-16, -2, 16, 16, Y + 0.08, 8, Z, rng);
    this.supplyDropZones.push({ x: 4, z: 6 });
  };

  // 모래주머니 벽 (높이 y 기준)
  P._sbSandbagsAt = function (x, y, z, rot) {
    const M = this.mats.sandbag;
    const isRot = Math.abs(Math.sin(rot)) > 0.7;
    for (let row = 0; row < 4; row++) {
      const count = 4 - (row % 2);
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * 0.78;
        this._placeGeo(this.geo.unitBox, isRot ? x : x + off, y + 0.13 + row * 0.25, isRot ? z + off : z, isRot ? 0.45 : 0.75, 0.26, isRot ? 0.75 : 0.45, 0, M);
      }
    }
    const bw = isRot ? 0.6 : 3.2, bd = isRot ? 3.2 : 0.6;
    this._addRayAABB(x - bw / 2, x + bw / 2, y, y + 1.05, z - bd / 2, z + bd / 2);
    this._addCollider(x - bw / 2, x + bw / 2, y, y + 1.05, z - bd / 2, z + bd / 2, 'sandbag');
    this.coverPoints.push({ x, y, z, radius: 2.3 });
  };

  // 철망 울타리 (축 정렬 구간) · y 기준 높이
  P._sbChainFence = function (x0, z0, x1, z1, y, h = 2.4, gaps) {
    const S = this._sbM;
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const a = alongX ? Math.min(x0, x1) : Math.min(z0, z1), b = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
    const f = alongX ? z0 : x0;
    for (const [p, q] of splitSpans(a, b, gaps, 3)) {
      const m = (p + q) / 2, L = q - p;
      if (alongX) this._sbBox(m, y + h / 2, f, L, h, 0.04, S.chain, { collide: true, raycast: false, castShadow: false });
      else this._sbBox(f, y + h / 2, m, 0.04, h, L, S.chain, { collide: true, raycast: false, castShadow: false });
      const n = Math.max(1, Math.round(L / 3));
      for (let i = 0; i <= n; i++) {
        const t = p + (i / n) * L;
        this._sbBox(alongX ? t : f, y + h / 2 + 0.05, alongX ? f : t, 0.08, h + 0.1, 0.08, S.steel, { raycast: false });
      }
      if (alongX) this._sbBox(m, y + h + 0.05, f, L, 0.05, 0.05, S.steel, { raycast: false, castShadow: false });
      else this._sbBox(f, y + h + 0.05, m, 0.05, 0.05, L, S.steel, { raycast: false, castShadow: false });
    }
  };

  // =====================================================================
  // 고속도로 (4차로 · 중앙 분리대 · 가드레일 · 버려진 차 정체)
  // =====================================================================
  P._sbHighway = function (axis, c, rng) {
    const S = this._sbM;
    const box = (u, y, v, lu, h, lv, mat, o) => (axis === 'x' ? this._sbBox(u, y, c + v, lu, h, lv, mat, o) : this._sbBox(c + v, y, u, lv, h, lu, mat, o));
    const Lw = WH * 2 + 40;
    box(0, 0.025, 0, Lw, 0.05, 18, S.asphalt, { raycast: false, castShadow: false });
    if (axis === 'x') this._sbOccMark(-WH, c - 13, WH, c + 13); else this._sbOccMark(c - 13, -WH, c + 13, WH);
    const segs = [[-WH - 20, -HWY - 10], [-HWY + 10, HWY - 10], [HWY + 10, WH + 20]];
    const noLine = { raycast: false, castShadow: false };
    for (const [a, b] of segs) {
      const m = (a + b) / 2, len = b - a;
      for (const v of [-0.85, 0.85]) box(m, 0.054, v, len, 0.005, 0.12, S.yellow, noLine);
      for (const v of [-8.3, 8.3]) box(m, 0.054, v, len, 0.005, 0.15, S.white, noLine);
      for (let u = a + 4; u < b - 4; u += 12) for (const v of [-4.6, 4.6]) box(u, 0.054, v, 3, 0.005, 0.14, S.white, noLine);
      // 중앙 분리대 (가끔 끊김)
      for (let u = a + 3; u < b - 3;) {
        const e = Math.min(b - 3, u + 140 + rng() * 40);
        box((u + e) / 2, 0.4, 0, e - u, 0.8, 0.55, S.curb, { collide: true });
        box((u + e) / 2, 0.86, 0, e - u, 0.12, 0.3, S.curb, { raycast: false });
        u = e + 12;
      }
      // 가드레일 (군데군데 끊김: 옆 마을 · 숲으로 나갈 수 있게)
      for (const v of [-9.5, 9.5]) {
        const line = c + v;
        const cuts = (this._sbJunc || []).filter((j) => Math.abs((axis === 'x' ? j[1] : j[0]) - line) < 14).map((j) => (axis === 'x' ? j[0] : j[1]));
        for (const [sa, sb] of splitSpans(a + 2, b - 2, cuts, 9)) {
          for (let u = sa; u < sb - 1;) {
            const e = Math.min(sb, u + 70 + rng() * 40);
            box((u + e) / 2, 0.62, v, e - u, 0.3, 0.1, S.steel, { collide: true });
            for (let p = u; p <= e; p += 5) box(p, 0.35, v + Math.sign(v) * 0.1, 0.12, 0.7, 0.12, S.trimDark, { raycast: false });
            u = e + 9;
          }
        }
      }
      // 버려진 차 · 정체 · 불탄 버스
      const carCols = [0x7a1f1f, 0x1f3a5f, 0x2e2e2e, 0xb8b8b0, 0x3f5f3a, 0x8a6a2a, 0xdcdcd6, 0x4a2a5a, 0x1f1c1a];
      for (let u = a + 8; u < b - 8; u += 14 + rng() * 34) {
        const jam = rng() < 0.25 ? 3 : 1;
        for (let q = 0; q < jam; q++) {
          const v = [-6.4, -2.6, 2.6, 6.4][Math.floor(rng() * 4)];
          const uu = u + q * 6.5;
          if (uu > b - 6) break;
          const dirA = v > 0 ? 1 : -1;
          const yaw0 = axis === 'x' ? (dirA > 0 ? Math.PI / 2 : -Math.PI / 2) : (dirA > 0 ? 0 : Math.PI);
          const x = axis === 'x' ? uu : c + v, z = axis === 'x' ? c + v : uu;
          if (rng() < 0.05) { this._buildBurntBus(x, z, axis !== 'x'); continue; }
          this._buildAbandonedCar(x, z, yaw0 + (rng() - 0.5) * (rng() < 0.2 ? 1.4 : 0.25), carCols[Math.floor(rng() * carCols.length)]);
          if (rng() < 0.15) box(uu + 2, 0.06, v * 0.8, 2.6, 0.005, 2.6, S.blood, noLine);
        }
      }
      for (let u = a + 10; u < b - 10; u += 24) for (const v of [-4.5, 4.5]) this.spawnPoints.push({ x: axis === 'x' ? u : c + v, y: 0, z: axis === 'x' ? c + v : u, isRooftop: false, zone: 'highway' });
    }
    // 표지판 (머리 위 녹색 간판)
    const signs = axis === 'x'
      ? (c < 0 ? [[-300, '메이플 힐 ←  · 시가지 →'], [80, '송신타워 ↓  · 공장 ↑']] : [[-120, '포트 하일랜드 기지 ↓'], [300, '오크데일 ↓  · 파인 크릭 ↑']])
      : (c < 0 ? [[-300, '시더 밸리 ←  · 메이플 힐 ↑'], [330, '블랙록 교도소 ←']] : [[-300, '리버턴 시가지 →'], [80, '파인 크릭 →  · 송신타워 ←']]);
    for (const [u, text] of signs) {
      for (const v of [-9.9, 9.9]) box(u, 3.4, v, 0.3, 6.8, 0.3, S.steel, { collide: true });
      box(u, 6.6, 0, 0.3, 0.3, 20, S.steel, { raycast: false });
      const sm = this._sbSignMat(text, '#1f6b3a', '#ffffff', 768, 128);
      for (const side of [-1, 1]) {
        const gx = axis === 'x' ? u + side * 0.2 : c, gz = axis === 'x' ? c : u + side * 0.2;
        const g = new THREE.BoxGeometry(11, 1.9, 0.08);
        const mtx = new THREE.Matrix4().makeTranslation(gx, 5.6, gz);
        mtx.multiply(new THREE.Matrix4().makeRotationY((axis === 'x' ? Math.PI / 2 : 0) + (side < 0 ? Math.PI : 0)));
        this._batch(g, mtx, sm, false);
      }
    }
  };

  // 시골길 (축 정렬 · 보도 없음)
  P._sbRuralRoad = function (x0, z0, x1, z1, w = 8) {
    const S = this._sbM;
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const L = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const nl = { raycast: false, castShadow: false };
    if (alongX) {
      this._sbBox(cx, 0.024, cz, L, 0.04, w, S.asphalt, nl);
      for (let u = Math.min(x0, x1) + 2; u < Math.max(x0, x1) - 2; u += 8) this._sbBox(u, 0.046, cz, 3.5, 0.005, 0.12, S.yellow, nl);
      for (const s of [-1, 1]) this._sbBox(cx, 0.046, cz + s * (w / 2 - 0.3), L, 0.005, 0.1, S.white, nl);
      this._sbOccMark(x0, cz - w / 2 - 3, x1, cz + w / 2 + 3);
      for (let u = Math.min(x0, x1) + 8; u < Math.max(x0, x1) - 8; u += 20) this.spawnPoints.push({ x: u, y: 0, z: cz, isRooftop: false });
    } else {
      this._sbBox(cx, 0.024, cz, w, 0.04, L, S.asphalt, nl);
      for (let u = Math.min(z0, z1) + 2; u < Math.max(z0, z1) - 2; u += 8) this._sbBox(cx, 0.046, u, 0.12, 0.005, 3.5, S.yellow, nl);
      for (const s of [-1, 1]) this._sbBox(cx + s * (w / 2 - 0.3), 0.046, cz, 0.1, 0.005, L, S.white, nl);
      this._sbOccMark(cx - w / 2 - 3, z0, cx + w / 2 + 3, z1);
      for (let u = Math.min(z0, z1) + 8; u < Math.max(z0, z1) - 8; u += 20) this.spawnPoints.push({ x: cx, y: 0, z: u, isRooftop: false });
    }
  };

  // =====================================================================
  // 숲 (가벼운 저폴리 나무 · 그림자 · 줄기 충돌)
  // =====================================================================
  P._sbTree = function (x, z, rng, kind, collide) {
    const S = this._sbM;
    const y = this._sbTerrainH(x, z);
    if (kind === 'pine') {
      const h = 7 + rng() * 7, r = h * (0.22 + rng() * 0.06);
      this._placeGeo(this.geo.trunk, x, y - 0.3, z, 1.4, h * 0.45, 1.4, 0, S.bark);
      const m = rng() < 0.5 ? S.pine : S.pine2;
      this._placeGeo(this.geo.cone, x, y + h * 0.18, z, r, h * 0.55, r, rng() * 6, m);
      this._placeGeo(this.geo.cone, x, y + h * 0.5, z, r * 0.7, h * 0.5, r * 0.7, rng() * 6, m);
    } else {
      const h = 5 + rng() * 4, r = 2.2 + rng() * 1.6;
      this._placeGeo(this.geo.trunk, x, y - 0.3, z, 1.6, h * 0.75, 1.6, 0, S.bark);
      const m = [S.leafLow, S.leafLow2, S.leafLow, S.leafAut][Math.floor(rng() * 4)];
      this._placeGeo(this.geo.crown, x, y + h * 0.75, z, r, r * 0.85, r, rng() * 6, m);
      this._placeGeo(this.geo.crown, x + (rng() - 0.5) * r, y + h * 0.95, z + (rng() - 0.5) * r, r * 0.7, r * 0.6, r * 0.7, rng() * 6, m);
    }
    if (collide) {
      this._addCollider(x - 0.3, x + 0.3, y - 0.5, y + 4, z - 0.3, z + 0.3, 'tree');
      this._addRayAABB(x - 0.25, x + 0.25, y, y + 5, z - 0.25, z + 0.25);
    }
  };
  P._sbForest = function (rng) {
    const sp = 9.5;
    let n = 0;
    for (let z = -WH + 4; z < WH - 4; z += sp) {
      for (let x = -WH + 4; x < WH - 4; x += sp) {
        const px = x + (rng() - 0.5) * sp * 0.9, pz = z + (rng() - 0.5) * sp * 0.9;
        if (Math.hypot(px, pz) < MTN.R1 + 6) continue; // 산은 따로
        if (this._sbOccAt(px, pz)) continue;
        // 잎 · 줄기가 건물에 걸치지 않게 둘레(3m)도 비어 있어야 함
        if (this._sbOccAt(px + 3, pz) || this._sbOccAt(px - 3, pz) || this._sbOccAt(px, pz + 3) || this._sbOccAt(px, pz - 3)) continue;
        if (px > 224 && pz < -224) continue; // 시가지
        // 빈터(초원)가 군데군데 남도록 저주파 잡음으로 솎음
        const dn = Math.sin(px * 0.021 + 1.3) * Math.sin(pz * 0.017 - 0.7) + Math.sin(px * 0.007 - pz * 0.009) * 0.6;
        if (dn < -0.15 || rng() < 0.25) continue;
        this._sbTree(px, pz, rng, rng() < 0.55 ? 'pine' : 'leaf', true);
        n++;
      }
    }
    this._sbForestCount = n;
  };

  // =====================================================================
  // 차량 · 소품 (상자 조합 → 정적 배치)
  // =====================================================================
  // parts: [w, h, d, px, py, pz, color(or material), noRay?]  · wheels: [px, pz, r]
  P._sbVeh = function (x, z, rot, parts, wheels, len, wid, h, y = 0, cover = 3.2) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rot;
    for (const p of parts) {
      const mat = p[6] && p[6].isMaterial ? p[6] : this._mat(p[6], 0.6, 0.3);
      const m = new THREE.Mesh(new THREE.BoxGeometry(p[0], p[1], p[2]), mat);
      m.position.set(p[3], p[4], p[5]);
      if (p[8]) m.rotation.set(p[8][0] || 0, p[8][1] || 0, p[8][2] || 0);
      if (p[7]) m.userData.noRay = true;
      g.add(m);
    }
    const tire = this._mat(0x18181b, 0.9, 0.05);
    for (const [wx, wz, r] of wheels || []) {
      const wg = this._sbWheel || (this._sbWheel = new THREE.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2));
      const m = new THREE.Mesh(wg, tire);
      m.scale.set(0.3, r, r);
      m.position.set(wx, r, wz);
      m.userData.noRay = true;
      g.add(m);
    }
    this._bakeGroup(g);
    const isH = Math.abs(Math.sin(rot)) > 0.7;
    const bw = isH ? len : wid, bd = isH ? wid : len;
    this._addCollider(x - bw / 2, x + bw / 2, y, y + h, z - bd / 2, z + bd / 2, 'vehicle');
    this.coverPoints.push({ x, y, z, radius: cover });
  };
  P._sbHumvee = function (x, y, z, rot) {
    const c = 0x4d5536;
    this._sbVeh(x, z, rot, [[2.3, 0.9, 4.7, 0, 0.95, 0, c], [2.2, 0.75, 2.2, 0, 1.75, 0.2, c], [2.0, 0.55, 0.05, 0, 1.75, -0.92, 0x161d24, true], [0.6, 0.5, 0.6, 0, 2.35, 0.4, c], [0.1, 0.1, 1.0, 0, 2.45, -0.2, 0x111111]], [[-1.05, 1.5, 0.48], [1.05, 1.5, 0.48], [-1.05, -1.5, 0.48], [1.05, -1.5, 0.48]], 4.8, 2.3, 2.2, y);
  };
  P._sbBus = function (x, z, rot, color, burnt) {
    const c = burnt ? 0x2a2522 : color;
    this._sbVeh(x, z, rot, [[2.5, 2.4, 11, 0, 1.65, 0, c], [2.56, 0.8, 9.4, 0, 2.25, 0.4, 0x10151b, true], [2.52, 0.12, 11, 0, 1.0, 0, burnt ? 0x3a2a20 : 0x111111], [2.2, 0.3, 0.1, 0, 2.95, -5.5, 0x111111]], [[-1.15, 3.6, 0.5], [1.15, 3.6, 0.5], [-1.15, -3.6, 0.5], [1.15, -3.6, 0.5]], 11, 2.6, 2.9, 0, 5.5);
  };
  P._sbFireTruck = function (x, z, rot) {
    const S = this._sbM;
    this._sbVeh(x, z, rot, [[2.5, 1.4, 9.4, 0, 1.25, 0.4, S.fireRed], [2.5, 1.3, 2.4, 0, 2.55, -3.3, S.fireRed], [2.3, 0.6, 0.05, 0, 2.7, -4.52, 0x10151b, true], [2.56, 0.2, 9.4, 0, 1.2, 0.4, S.chrome], [1.0, 0.25, 7.2, 0, 2.15, 1.2, S.steel], [0.12, 0.12, 7.2, -0.4, 2.45, 1.2, S.steel], [0.12, 0.12, 7.2, 0.4, 2.45, 1.2, S.steel], [1.6, 0.18, 0.3, 0, 3.3, -3.6, S.redLamp]], [[-1.15, -3.2, 0.55], [1.15, -3.2, 0.55], [-1.15, 2.4, 0.55], [1.15, 2.4, 0.55], [-1.15, 3.6, 0.55], [1.15, 3.6, 0.55]], 9.8, 2.6, 3.3, 0, 5);
  };
  P._sbPoliceCar = function (x, z, rot) {
    const S = this._sbM;
    this._sbVeh(x, z, rot, [[2.1, 0.85, 4.6, 0, 0.65, 0, 0x12161e], [2.12, 0.5, 2.0, 0, 0.75, 0, S.white], [1.85, 0.66, 2.2, 0, 1.38, -0.15, 0x161d24], [1.88, 0.1, 2.0, 0, 1.74, -0.15, S.white], [1.3, 0.14, 0.3, 0, 1.86, -0.15, S.redLamp], [0.65, 0.14, 0.3, 0.33, 1.865, -0.15, 0x2040ff]], [[-1.02, 1.4, 0.36], [1.02, 1.4, 0.36], [-1.02, -1.4, 0.36], [1.02, -1.4, 0.36]], 4.6, 2.1, 1.9);
  };
  P._sbSemi = function (x, z, rot, color) {
    this._sbVeh(x, z, rot, [[2.5, 2.4, 2.6, 0, 1.9, -6.0, color], [2.2, 0.7, 0.05, 0, 2.4, -7.32, 0x10151b, true], [2.6, 2.8, 11.5, 0, 2.4, 1.2, 0xd8d8d2], [2.4, 0.4, 13.5, 0, 0.75, 0, 0x222222]], [[-1.15, -6.0, 0.52], [1.15, -6.0, 0.52], [-1.15, 4.5, 0.52], [1.15, 4.5, 0.52], [-1.15, 5.8, 0.52], [1.15, 5.8, 0.52]], 14.4, 2.6, 3.9, 0, 6);
  };
  P._sbForklift = function (x, z, rot) {
    const S = this._sbM;
    this._sbVeh(x, z, rot, [[1.2, 1.0, 2.0, 0, 0.8, 0.2, S.crane], [1.1, 0.08, 1.4, 0, 2.2, 0.4, 0x222222], [0.08, 1.4, 0.08, -0.5, 1.5, 0.9, 0x222222], [0.08, 1.4, 0.08, 0.5, 1.5, 0.9, 0x222222], [0.1, 2.6, 0.1, -0.35, 1.35, -0.85, 0x222222], [0.1, 2.6, 0.1, 0.35, 1.35, -0.85, 0x222222], [0.15, 0.06, 1.1, -0.3, 0.15, -1.4, 0x222222], [0.15, 0.06, 1.1, 0.3, 0.15, -1.4, 0x222222]], [[-0.55, -0.4, 0.32], [0.55, -0.4, 0.32], [-0.55, 0.8, 0.28], [0.55, 0.8, 0.28]], 3.2, 1.3, 2.3, 0, 1.8);
  };
  P._sbExcavator = function (x, z, rot) {
    const S = this._sbM;
    this._sbVeh(x, z, rot, [[2.8, 0.8, 4.2, 0, 0.45, 0, 0x2a2a2a], [2.6, 1.3, 3.0, 0, 1.5, 0.3, S.crane], [1.2, 1.4, 1.4, -0.6, 2.8, -0.5, S.crane], [1.1, 0.6, 0.05, -0.6, 2.9, -1.22, 0x10151b, true], [0.5, 0.5, 4.0, 0.6, 2.9, -2.6, S.crane, false, [-0.5, 0, 0]], [0.45, 0.45, 2.8, 0.6, 2.4, -5.3, S.crane, false, [0.9, 0, 0]], [1.4, 0.8, 0.9, 0.6, 0.9, -6.2, 0x333333]], [], 7.4, 2.8, 3.4, 0, 4);
  };
  P._sbMixer = function (x, z, rot) {
    const S = this._sbM;
    this._sbVeh(x, z, rot, [[2.4, 2.0, 2.2, 0, 1.6, -3.0, 0xdcdcd6], [2.0, 0.6, 0.05, 0, 2.0, -4.12, 0x10151b, true], [2.4, 0.4, 8.2, 0, 0.75, 0, 0x2a2a2a], [2.2, 2.2, 4.6, 0, 2.3, 1.2, S.orange, false, [0.2, 0, 0]]], [[-1.1, -3.0, 0.52], [1.1, -3.0, 0.52], [-1.1, 1.6, 0.52], [1.1, 1.6, 0.52], [-1.1, 2.9, 0.52], [1.1, 2.9, 0.52]], 8.4, 2.5, 3.5, 0, 4.5);
  };
  P._sbHeli = function (x, y, z, rot, burnt) {
    const c = burnt ? 0x24221f : 0x4a5233;
    this._sbVeh(x, z, rot, [[2.4, 2.2, 5.6, 0, 1.4, 0, c, false, [0, 0, 0.35]], [1.9, 1.0, 0.05, 0, 1.9, -2.82, 0x10151b, true], [0.5, 0.6, 6.5, 0.3, 1.9, 5.8, c, false, [0, 0.12, 0.35]], [0.15, 1.6, 1.0, 0.6, 2.8, 8.8, c], [0.3, 0.08, 11, 0.3, 2.7, -0.5, 0x222222, true, [0.1, 0.6, 0]], [0.3, 0.08, 9, 0.3, 2.6, 1.0, 0x222222, true, [-0.15, 2.2, 0.2]], [0.12, 0.12, 4.2, -1.3, 0.12, 0, 0x222222], [0.12, 0.12, 4.2, 1.3, 0.12, 0, 0x222222]], [], 6.0, 2.6, 2.6, y, 4);
  };

  // 군용 텐트 (alongX: 긴 쪽이 x) · 앞쪽은 열린 입구
  P._sbTent = function (x, z, alongX, zone, rng, y = 0) {
    const S = this._sbM;
    const L = 8, Wd = 5, wh = 1.4, rise = 1.7;
    const w = alongX ? L : Wd, d = alongX ? Wd : L;
    this._sbBox(x, y + 0.06, z, w, 0.12, d, S.planks, { walkable: true, raycast: false, castShadow: false });
    // 옆벽 (긴 쪽)
    if (alongX) { for (const s of [-1, 1]) this._sbBox(x, y + wh / 2, z + s * Wd / 2, L, wh, 0.05, S.tent, { collide: true }); }
    else { for (const s of [-1, 1]) this._sbBox(x + s * Wd / 2, y + wh / 2, z, 0.05, wh, L, S.tent, { collide: true }); }
    // 지붕 (박공)
    const g = this._sbRoofGeo(L, Wd, rise, 0.25);
    const m = new THREE.Matrix4().makeTranslation(x, y + wh, z);
    if (!alongX) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    this._batch(g, m, S.tent, true);
    // 뒤쪽 끝벽 (박공 삼각 + 아래 사각) · 앞쪽은 열림
    const gb = this._sbGableGeo(L, Wd, rise);
    const mb = new THREE.Matrix4().makeTranslation(alongX ? x - L / 2 : x, y + wh, alongX ? z : z - L / 2);
    if (alongX) mb.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); else mb.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    this._batch(gb, mb, S.tent, true);
    if (alongX) this._sbBox(x - L / 2, y + wh / 2, z, 0.05, wh, Wd, S.tent, { collide: true }); else this._sbBox(x, y + wh / 2, z - L / 2, Wd, wh, 0.05, S.tent, { collide: true });
    this._addRayAABB(x - w / 2, x + w / 2, y + wh, y + wh + rise, z - d / 2, z + d / 2);
    // 야전 침대 · 상자
    for (const s of [-1, 1]) {
      const cx = alongX ? x - 1.2 : x + s * 1.4, cz = alongX ? z + s * 1.4 : z - 1.2;
      this._sbBox(cx, y + 0.4, cz, alongX ? 2.0 : 0.8, 0.1, alongX ? 0.8 : 2.0, S.olive, { collide: true });
    }
    const bx = alongX ? x - 3.2 : x, bz = alongX ? z : z - 3.2;
    if (rng() < 0.5) this._fAmmo(bx, y, bz, !alongX, zone, '텐트 탄약 상자'); else this._fCrate(bx, y, bz, 0.7, zone, '텐트 보급 상자');
    this._zf(alongX ? x + 1.5 : x, y + 0.13, alongX ? z : z + 1.5, zone);
    this.sbNoGrass.push({ x0: x - w / 2 - 0.5, x1: x + w / 2 + 0.5, z0: z - d / 2 - 0.5, z1: z + d / 2 + 0.5 });
    this._sbOccMark(x - w / 2 - 1, z - d / 2 - 1, x + w / 2 + 1, z + d / 2 + 1);
  };

  // 간판 상자 (앞뒤 면에 텍스처 한 장 그대로)
  P._sbPlain = function (x, y, z, w, h, d, mat, rotY = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z);
    this._batch(g, m, mat, false);
  };

  // 감시탑 (다리 4 · 모래주머니 · 지붕) — 올라갈 수는 없음
  P._sbWatchtower = function (x, z, hgt, matLeg, y = 0) {
    const S = this._sbM;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      this._sbBeam(x + sx * 1.9, y, z + sz * 1.9, x + sx * 1.5, y + hgt, z + sz * 1.5, 0.25, matLeg);
      this._addCollider(x + sx * 1.7 - 0.2, x + sx * 1.7 + 0.2, y, y + hgt, z + sz * 1.7 - 0.2, z + sz * 1.7 + 0.2, 'wall');
    }
    for (const yy of [hgt * 0.35, hgt * 0.7]) {
      this._sbBeam(x - 1.8, y + yy, z - 1.8, x + 1.8, y + yy, z + 1.8, 0.1, matLeg, false);
      this._sbBeam(x + 1.8, y + yy, z - 1.8, x - 1.8, y + yy, z + 1.8, 0.1, matLeg, false);
    }
    this._sbBox(x, y + hgt + 0.1, z, 3.8, 0.2, 3.8, S.planks, { collide: true });
    for (const [ox, oz, w, d] of [[0, -1.8, 3.8, 0.4], [0, 1.8, 3.8, 0.4], [-1.8, 0, 0.4, 3.8], [1.8, 0, 0.4, 3.8]]) this._sbBox(x + ox, y + hgt + 0.65, z + oz, w, 0.9, d, this.mats.sandbag, { collide: true });
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this._sbBox(x + sx * 1.75, y + hgt + 1.9, z + sz * 1.75, 0.12, 2.6, 0.12, matLeg, { raycast: false });
    this._sbBox(x, y + hgt + 3.25, z, 4.4, 0.15, 4.4, S.corr[1], { raycast: true });
  };

  // =====================================================================
  // 주유소 (toRoad: 도로가 있는 z 방향 부호)
  // =====================================================================
  P._sbGasStation = function (x, z, toRoad, rng, name) {
    const S = this._sbM, Z = 'gas';
    this._sbBox(x, 0.035, z, 44, 0.07, 36, S.concrete, { walkable: true, raycast: false, castShadow: false });
    this.sbNoGrass.push({ x0: x - 22, x1: x + 22, z0: z - 18, z1: z + 18 });
    this._sbOccMark(x - 24, z - 20, x + 24, z + 20);
    const cz = z + toRoad * 7;
    // 캐노피 · 주유기
    for (const ox of [-9, 9]) for (const oz of [-3.5, 3.5]) this._sbBox(x + ox, 2.6, cz + oz, 0.45, 5.2, 0.45, S.white, { collide: true });
    this._sbBox(x, 5.5, cz, 24, 0.7, 11, S.white, { collide: false, raycast: true });
    this._sbBox(x, 5.5, cz + toRoad * 5.52, 24, 0.5, 0.05, S.fireRed, { raycast: false });
    this._sbBox(x, 5.5, cz - toRoad * 5.52, 24, 0.5, 0.05, S.fireRed, { raycast: false });
    this._sbBox(x, 5.14, cz, 23.6, 0.02, 10.6, S.ceiling, { raycast: false, castShadow: false });
    for (const ox of [-6, 0, 6]) {
      this._sbBox(x + ox, 0.15, cz, 1.4, 0.3, 4.6, S.curb, { collide: false, walkable: true });
      for (const oz of [-1.2, 1.2]) {
        this._sbBox(x + ox, 1.0, cz + oz, 0.9, 1.7, 0.6, S.paperW, { collide: true, cover: true });
        this._sbBox(x + ox, 1.35, cz + oz, 0.92, 0.4, 0.62, S.fireRed, { raycast: false });
      }
    }
    // 매장
    const sz = z - toRoad * 10;
    const b = this._sbBld({ x, z: sz, w: 18, d: 10, fh: 3.6, wall: S.brick, inner: S.paint[4], floor: S.tile, doors: [{ s: toRoad < 0 ? 'n' : 's', o: -4, w: 1.8 }, { s: toRoad < 0 ? 's' : 'n', o: 2, w: 1.0 }], shop: { side: toRoad < 0 ? 'n' : 's', step: 3.4, w: 2.6 }, win: { sides: ['e', 'w'], step: 4, w: 1.2 }, mm: '#b45309' });
    const y = b.fy(0);
    const front = sz + toRoad * 4.6, back = sz - toRoad * 4.2;
    this._fCounter(x - 6.5, y, front - toRoad * 1.6, 3.0, true, Z, '주유소 계산대');
    for (const ox of [-2, 1.5, 5]) this._fShelf(x + ox, y, sz - toRoad * 0.3, 3.6, false, Z, ['과자 진열대', '통조림 진열대', '생활용품 진열대'][Math.floor(rng() * 3)], 'martshelf', 1.6);
    for (const ox of [-7.5, -5.6, -3.7]) { this._sbBox(x + ox, y + 1.0, back, 1.8, 2.0, 0.8, S.steel, { collide: true }); this._sbBox(x + ox, y + 1.05, back + toRoad * 0.41, 1.6, 1.8, 0.02, S.glass, { raycast: false, castShadow: false }); this._zc(x + ox, y + 1.1, back + toRoad * 0.3, 'fridge', '음료 냉장고', Z); }
    this._fShelf(x + 7.6, y, back + toRoad * 0.2, 2.2, true, Z, '창고 선반', 'shelf', 2.0);
    this._zfRect(x - 6, front - toRoad * 3, x + 6, sz, y + 0.01, 3, Z, rng);
    // 기둥 간판 · 공기 주입기 · 차
    const px = x + 19, pz = z + toRoad * 15;
    this._sbBox(px, 4.5, pz, 0.4, 9, 0.4, S.steel, { collide: true });
    this._sbPlain(px, 8.6, pz, 4.6, 1.4, 0.3, this._sbSignMat(name || '주유소', '#b01c18', '#ffffff'));
    this._sbBox(x + 14, 0.7, sz, 0.6, 1.4, 0.5, S.fireRed, { collide: true });
    this._zc(x + 14, 1.2, sz + toRoad * 0.4, 'toolbox', '정비 공구함', Z);
    if (rng() < 0.7) this._buildAbandonedCar(x - 6 + rng() * 2, cz + 3, Math.PI / 2 + (rng() - 0.5) * 0.4, 0x7a1f1f);
    this._buildAbandonedCar(x + 4, cz - 3.2, -Math.PI / 2, 0xdcdcd6);
    this.spawnPoints.push({ x, y: 0, z: cz, isRooftop: false });
  };

  // =====================================================================
  // 소방서 (남쪽 차고문 2 · 사무실 · 숙소 · 호스 탑)
  // =====================================================================
  P._sbFireStation = function (x, z) {
    const S = this._sbM, Z = 'fire', rng = this.rng;
    this._sbBox(x, 0.035, z + 20, 32, 0.07, 22, S.concrete, { walkable: true, raycast: false, castShadow: false });
    this._sbOccMark(x - 16, z + 9, x + 16, z + 42);
    const b = this._sbBld({ x, z, w: 30, d: 22, fh: 5.2, wall: S.brick, inner: S.paint[2], floor: S.concrete, doors: [{ s: 's', o: -11, w: 4.6, h: 4.4 }, { s: 's', o: -4, w: 4.6, h: 4.4 }, { s: 's', o: 9, w: 1.4 }, { s: 'n', o: -8, w: 1.4 }], win: { step: 3.6, w: 1.4, y0: 1.2, y1: 2.6, sides: ['e', 'n', 'w'] }, mm: '#b91c1c' });
    const y = b.fy(0);
    const { x0, x1, z0, z1 } = b;
    // 차고 | 사무실 칸막이
    this._sbPart(false, x + 2, z0, z1, y, 5.04, [hDoor(z - 3, 1.2, y, 2.3)], S.paint[2]);
    this._sbPart(true, z + 0, x + 2, x1, y, 5.04, [hDoor(x + 6, 1.0, y, 2.2)], S.paint[2]);
    // 소방차 (차고 안 하나 · 앞마당 하나)
    this._sbFireTruck(x - 11, z - 0.5, 0);
    this._sbFireTruck(x - 4, z + 16, 0.1);
    // 차고: 방화복 사물함 · 공구 · 의료
    this._fLockers(x0 + 0.5, y, z - 4, 8, false, 1, Z, '방화복 사물함');
    this._fToolcab(x - 7.5, y, z0 + 0.6, Z, '소방 공구 캐비닛');
    this._fShelf(x - 2.5, y, z0 + 0.5, 3, true, Z, '소방 장비 선반', 'shelf', 2.0);
    this._fMedcart(x - 0.6, y, z0 + 1.0, Z, '구급 장비 카트');
    for (let k = 0; k < 4; k++) this._sbBox(x0 + 0.4, y + 1.6, z + 4 + k * 1.2, 0.3, 0.9, 0.9, S.fireRed, { raycast: false });
    // 숙소 (북쪽): 2층 침대 + 관물함
    for (const ox of [4.5, 8.5, 12.5]) this._fBunk(x + ox, y, z0 + 1.4, true, Z, '대원 관물함');
    this._fDesk(x + 12.8, y, z - 3.2, false, -1, Z, '숙소 책상');
    // 사무실 · 주방 (남쪽)
    this._fDesk(x + 5, y, z + 4, true, 1, Z, '소방서 사무실 책상');
    this._fDesk(x + 9, y, z + 4, true, 1, Z, '출동 일지 책상');
    this._sbBox(x1 - 0.6, y + 0.95, z + 9.6, 0.86, 1.9, 0.78, S.steel, { collide: true });
    this._zc(x1 - 0.7, y + 1.0, z + 9.6, 'fridge', '소방서 냉장고', Z);
    this._sbBox(x1 - 0.5, y + 0.45, z + 7.2, 0.62, 0.9, 2.6, S.cabinet, { collide: true });
    this._zc(x1 - 0.6, y + 0.6, z + 7.2, 'cabinet', '주방 수납장', Z);
    this._fTable(x + 6, y, z + 8.5, 2.0, 1.0);
    this._zfRect(x - 13, z - 8, x - 1, z + 9, y + 0.01, 4, Z, rng);
    this._zfRect(x + 3, z + 2, x + 13, z + 10, y + 0.01, 2, Z, rng);
    // 호스 건조탑 · 간판
    this._sbBox(x1 - 2.5, 7, z0 - 2.5, 4.4, 14, 4.4, S.brick, { collide: true, cover: true });
    this._sbBox(x1 - 2.5, 14.2, z0 - 2.5, 4.8, 0.4, 4.8, S.concrete, { raycast: false });
    this._sbPlain(x - 7.5, 5.0, z1 + 0.25, 10, 1.1, 0.1, this._sbSignMat('파인 크릭 소방서', '#f0ece0', '#9a1410'));
    this._sbRuralRoad(x - 7.5, z1 + 22, x - 7.5, z1 + 29, 9);
  };

  // =====================================================================
  // 초등학교 (복도 + 교실 · 보건실 · 도서실 · 운동장)
  // =====================================================================
  P._sbSchool = function (x, z, rng) {
    const S = this._sbM, Z = 'school';
    const b = this._sbBld({ x, z, w: 56, d: 24, fh: 3.8, wall: S.brick, inner: S.paint[5], floor: S.tile, doors: [{ s: 's', o: 0, w: 2.4 }, { s: 'e', o: 0, w: 1.6 }, { s: 'w', o: 0, w: 1.6 }], win: { step: 3.7, w: 2.0, y0: 0.9, y1: 2.6, sides: ['n', 's'] }, mm: '#a16207' });
    const y = b.fy(0), H = 3.64;
    const { x0, x1, z0, z1 } = b;
    const rw = 56 / 5;
    const rc = (k) => x0 + rw * (k + 0.5);
    // 복도 벽 (교실마다 문)
    this._sbPart(true, z - 2, x0, x1, y, H, [0, 1, 2, 3, 4].map((k) => hDoor(rc(k) + 3.5, 1.1, y, 2.3)), S.paint[5]);
    this._sbPart(true, z + 2, x0, x1, y, H, [0, 1, 3, 4].map((k) => hDoor(rc(k) - 3.5, 1.1, y, 2.3)).concat([hDoor(rc(2), 2.4, y, 2.5)]), S.paint[5]);
    for (let k = 1; k < 5; k++) {
      this._sbPart(false, x0 + rw * k, z0, z - 2, y, H, [], S.paint[5]);
      this._sbPart(false, x0 + rw * k, z + 2, z1, y, H, [], S.paint[5]);
    }
    // 교실: 칠판 · 교사 책상 · 학생 책상 · 책장
    const classroom = (k, north) => {
      const cx = rc(k), cz = north ? (z0 + z - 2) / 2 : (z + 2 + z1) / 2;
      const wallX = x0 + rw * k + 0.22;
      this._sbBox(wallX, y + 1.5, cz, 0.04, 1.2, 4.4, S.chalk, { raycast: false, castShadow: false });
      this._fDesk(wallX + 1.6, y, cz, false, -1, Z, '교사용 책상');
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const dx = cx - 1.5 + i * 2.2, dz = cz - 2.2 + j * 2.2;
        this._sbBox(dx, y + 0.68, dz, 0.9, 0.05, 0.6, S.lightWood, { collide: true });
        this._sbBox(dx, y + 0.34, dz, 0.8, 0.66, 0.08, S.steel, { raycast: false, castShadow: false });
        this._sbBox(dx + 0.55, y + 0.42, dz, 0.4, 0.06, 0.4, S.navy, { raycast: false, castShadow: false });
      }
      const bx = x0 + rw * (k + 1) - 0.4;
      this._sbBox(bx, y + 1.0, cz, 0.36, 2.0, 1.6, S.darkWood, { collide: true });
      this._sbBox(bx - 0.19, y + 1.0, cz, 0.01, 1.9, 1.5, S.books, { raycast: false, castShadow: false });
      this._zc(bx - 0.3, y + 1.0, cz, 'bookshelf', '교실 책장', Z);
      this._zf(cx + 2.5, y + 0.01, cz + (north ? 2.5 : -2.5), Z);
    };
    classroom(0, true); classroom(1, true); classroom(2, true);
    classroom(0, false); classroom(1, false); classroom(3, false); classroom(4, false);
    // 보건실 (북쪽 4번째)
    const nz = (z0 + z - 2) / 2;
    this._sbBox(rc(3) - 2, y + 0.3, nz - 2, 2.0, 0.5, 0.9, S.bedding, { collide: true });
    this._sbBox(rc(3) + 4.6, y + 1.2, z0 + 0.4, 1.4, 1.6, 0.4, S.enamel, { collide: true });
    this._zc(rc(3) + 4.6, y + 1.4, z0 + 0.6, 'medcab', '보건실 약장', Z);
    this._fMedcart(rc(3) + 2, y, z0 + 0.8, Z, '보건실 의료 카트');
    this._fDesk(rc(3) - 2, y, nz + 2, true, 1, Z, '보건 교사 책상');
    // 도서실 (북쪽 5번째)
    for (const ox of [-3.5, -1, 1.5, 4]) { this._sbBox(rc(4) + ox, y + 1.0, nz, 0.4, 2.0, 4.6, S.darkWood, { collide: true }); this._sbBox(rc(4) + ox + 0.21, y + 1.0, nz, 0.01, 1.9, 4.4, S.books, { raycast: false, castShadow: false }); this._zc(rc(4) + ox + 0.3, y + 1.0, nz, 'bookshelf', '도서실 서가', Z); }
    // 현관 로비 (남쪽 가운데): 행정실 데스크
    this._fCounter(rc(2) + 3, y, z + 6, 3.2, false, Z, '행정실 서랍', 'desk');
    // 복도 사물함
    for (const ox of [-13.5, -2.1, 9.1, 20.3]) this._fLockers(x + ox, y, z - 1.7, 6, true, 1, Z, '학생 사물함');
    this._zfRect(x0 + 2, z - 1.5, x1 - 2, z + 1.5, y + 0.01, 4, Z, rng);
    // 바깥: 국기 게양대 · 스쿨버스 · 운동장
    this._sbBox(x - 10, 5, z1 + 6, 0.15, 10, 0.15, S.steel, { collide: true });
    this._sbBox(x - 9.2, 9.2, z1 + 6, 1.4, 0.9, 0.02, S.white, { raycast: false });
    this._sbBus(x + 12, z1 + 9, Math.PI / 2, 0xe8b014, false);
    this._sbBox(x, 0.03, z1 + 9, 56, 0.06, 14, S.concrete, { walkable: true, raycast: false, castShadow: false });
    this._sbBox(x, 0.02, z0 - 16, 50, 0.04, 26, S.dirt, { raycast: false, castShadow: false });
    for (const ex of [-24, 24]) { for (const ez of [-2, 2]) this._sbBox(x + ex, 1.1, z0 - 16 + ez, 0.12, 2.2, 0.12, S.white, { collide: true }); this._sbBox(x + ex, 2.2, z0 - 16, 0.12, 0.12, 4.1, S.white, { raycast: false }); }
    this._sbOccMark(x - 30, z0 - 30, x + 30, z1 + 18);
    this._sbPlain(x, 4.4, z1 + 0.25, 12, 1.0, 0.1, this._sbSignMat('링컨 초등학교', '#f0ece0', '#1d3a6a'));
  };

  // 교회 (뾰족 지붕 · 종탑)
  P._sbChurch = function (x, z) {
    const S = this._sbM, Z = 'house', rng = this.rng;
    const b = this._sbBld({ x, z, w: 24, d: 13, fh: 5.0, wall: S.siding[0], inner: S.paint[4], floor: S.hardwood, doors: [{ s: 'n', o: -6, w: 2.0, h: 3.0 }], win: { step: 3.6, w: 1.2, y0: 1.4, y1: 3.8, sides: ['n', 's'] }, parapet: false, mm: '#e5e7eb' });
    const y = b.fy(0);
    const rg = this._sbRoofGeo(24, 13, 4.5, 0.6);
    this._batch(rg, new THREE.Matrix4().makeTranslation(x, 5.24, z), S.shingle[2], true);
    for (const sx of [-1, 1]) { const m = new THREE.Matrix4().makeTranslation(x + sx * 12, 5.24, z); if (sx < 0) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); this._batch(this._sbGableGeo(24, 13, 4.5), m, S.siding[0], true); }
    this._sbBox(x - 13.5, 7, z, 3.4, 14, 3.4, S.siding[0], { collide: true, cover: true });
    this._placeGeo(new THREE.ConeGeometry(2.6, 6, 4).translate(0, 3, 0), x - 13.5, 14, z, 1, 1, 1, Math.PI / 4, S.shingle[2]);
    for (let r = 0; r < 5; r++) for (const s of [-1, 1]) this._sbBox(x - 6 + r * 3.2, y + 0.45, z + s * 2.6, 2.4, 0.5, 0.5, S.darkWood, { collide: true });
    this._sbBox(x + 10, y + 0.5, z, 1.4, 1.0, 3, S.white, { collide: true });
    this._zc(x + 10, y + 0.9, z, 'cabinet', '성물함', Z);
    this._sbBox(x + 11.2, y + 0.6, z - 5, 0.5, 1.2, 1.2, S.darkWood, { collide: true });
    this._zc(x + 11, y + 0.8, z - 5, 'drawer', '헌금함 서랍', Z);
    this._zfRect(x - 8, z - 1, x + 6, z + 1, y + 0.01, 3, Z, rng);
  };

  // 식당 (작은 다이너)
  P._sbDiner = function (x, z, rng) {
    const S = this._sbM, Z = 'mart';
    const b = this._sbBld({ x, z, w: 16, d: 10, fh: 3.6, wall: S.siding[1], inner: S.paint[3], floor: S.tile, doors: [{ s: 'n', o: 3, w: 1.6 }, { s: 's', o: -5, w: 1.0 }], shop: { side: 'n', step: 3.2, w: 2.4 }, mm: '#0e7490' });
    const y = b.fy(0);
    this._fCounter(x + 2, y, z + 1.2, 7, true, Z, '식당 계산대');
    for (const ox of [-6, -3]) { this._fTable(x + ox, y, z - 2.8, 1.2, 0.9); this._fTable(x + ox, y, z + 3.2, 1.2, 0.9); }
    this._sbBox(x + 6.6, y + 0.95, z + 4.2, 1.6, 1.9, 0.8, S.steel, { collide: true });
    this._zc(x + 6.6, y + 1.0, z + 3.9, 'fridge', '업소용 냉장고', Z);
    this._sbBox(x + 3, y + 0.45, z + 4.4, 3, 0.9, 0.62, S.steel, { collide: true });
    this._zc(x + 3, y + 0.6, z + 4.2, 'cabinet', '주방 찬장', Z);
    this._zc(x + 0.8, y + 0.7, z + 4.3, 'sink', '주방 싱크대', Z);
    this._zfRect(x - 6, z - 1.5, x + 4, z, y + 0.01, 2, Z, rng);
    this._sbPlain(x, 4.4, z - 5.3, 8, 1.0, 0.1, this._sbSignMat('로지스 다이너', '#0e7490', '#ffffff'));
  };

  // =====================================================================
  // 경찰서 (2층 · 무기고 · 유치장 · 증거물실)
  // =====================================================================
  P._sbPolice = function (x, z, rng) {
    const S = this._sbM, Z = 'police';
    this._sbBox(x, 0.035, z + 22, 32, 0.07, 22, S.asphalt, { walkable: true, raycast: false, castShadow: false });
    this._sbOccMark(x - 16, z + 10, x + 16, z + 34);
    const b = this._sbBld({ x, z, w: 30, d: 22, floors: 2, fh: 3.6, wall: S.brick, inner: S.paint[1], floor: S.tile, upFloor: S.carpet[1], doors: [{ s: 's', o: -4, w: 2.0 }, { s: 'w', o: 6, w: 1.2 }], win: { step: 3.4, w: 1.4 }, mm: '#1d4ed8' });
    const { x0, x1, z0, z1 } = b;
    const y = b.fy(0), y2 = b.fy(1);
    const xs = x1 - 6; // 계단 홀 경계
    // 1층
    this._sbPart(false, xs, z0, z1, y, 3.44, [hDoor(z1 - 4, 1.2, y, 2.3), hDoor(z0 + 7.5, 1.2, y, 2.3)], S.paint[1]);
    this._sbPart(true, z1 - 8, x0, xs, y, 3.44, [hDoor(x - 8, 1.1, y, 2.3), hDoor(x + 3, 1.1, y, 2.3)], S.paint[1]);
    this._sbPart(false, x - 3, z0, z1 - 8, y, 3.44, [], S.paint[1]);
    this._fCounter(x - 4, y, z1 - 3.2, 6, true, Z, '접수대 서랍', 'desk');
    // 무기고 (서쪽 뒤)
    for (const ox of [-13, -10.4, -7.8]) this._fGunrack(x + ox, y, z0 + 0.45, true, 1, Z, '경찰서 무기고 거치대');
    this._fGunrack(x0 + 0.45, y, z - 2.5, false, 1, Z, '경찰서 무기고 거치대');
    for (const ox of [-13, -11.2]) this._fAmmo(x + ox, y, z1 - 9.0, true, Z, '경찰 탄약 상자');
    this._fLockers(x - 3.5, y, z - 3, 4, false, -1, Z, '경찰 장비 사물함');
    this._zfRect(x - 13, z0 + 2, x - 5, z1 - 10, y + 0.01, 3, Z, rng);
    // 사무실 + 유치장 (동쪽 뒤)
    this._fDesk(x + 1, y, z0 + 2.5, true, 1, Z, '형사과 책상');
    this._fDesk(x + 1, y, z0 + 6.5, true, 1, Z, '형사과 책상');
    const cx0 = xs - 4.2;
    for (let k = 0; k <= 14; k++) this._sbBox(cx0 + k * 0.28, y + 1.3, z0 + 4.5, 0.04, 2.6, 0.04, S.bars, { raycast: false, castShadow: false });
    this._sbBox(cx0 + 2.6, y + 1.3, z0 + 4.5, 2.4, 2.6, 0.08, S.glass, { collide: true, raycast: false, castShadow: false });
    this._sbBox(xs - 0.6, y + 0.3, z0 + 1.2, 0.8, 0.4, 1.9, S.steel, { collide: true });
    this._zf(cx0 + 1, y + 0.01, z0 + 2, Z);
    // 2층: 사무실 · 사물함실 · 증거물실
    this._sbPart(false, xs, z0, z1, y2, 3.6, [hDoor(z0 + 8.5, 1.2, y2, 2.3), hDoor(z1 - 4, 1.2, y2, 2.3)], S.paint[1]);
    this._sbPart(true, z0 + 7, x0, x - 3, y2, 3.6, [hDoor(x - 6, 1.1, y2, 2.3)], S.paint[1]);
    this._sbPart(false, x - 3, z0, z0 + 7, y2, 3.6, [], S.paint[1]);
    for (const [ox, oz] of [[-10, 3], [-6, 3], [-10, 7], [-6, 7], [2, 3], [2, 7]]) this._fDesk(x + ox, y2, z + oz, true, 1, Z, '경찰서 사무실 책상');
    this._fShelf(x - 9, y2, z0 + 0.5, 5, true, Z, '증거물 보관 선반', 'shelf', 2.0);
    this._fCrate(x - 13, y2, z0 + 4, 0.8, Z, '압수품 상자');
    this._fCrate(x - 5, y2, z0 + 4.5, 0.8, Z, '압수품 상자');
    this._fLockers(x + 3, y2, z0 + 0.5, 8, true, 1, Z, '경찰 개인 사물함');
    this._zfRect(x - 12, z, x + 4, z1 - 2, y2 + 0.01, 3, Z, rng);
    // 바깥: 순찰차 · 바리케이드 · 간판
    this._sbPoliceCar(x - 9, z1 + 7, Math.PI / 2);
    this._sbPoliceCar(x + 3, z1 + 8, -Math.PI / 2 + 0.3);
    this._sbPoliceCar(x + 10, z1 + 12, 0.2);
    for (let k = -2; k <= 2; k++) { this._sbBox(x + k * 1.9, 0.55, z1 + 18, 1.6, 0.18, 0.12, S.white, { collide: true }); this._sbBox(x + k * 1.9, 0.75, z1 + 18, 1.6, 0.12, 0.13, S.yellow, { raycast: false }); }
    this._sbPlain(x - 4, 3.2, z1 + 0.25, 9, 0.9, 0.1, this._sbSignMat('시더 밸리 경찰서', '#1d3a6a', '#ffffff'));
  };

  // =====================================================================
  // 대형 마트 (진열대 통로 · 계산대 · 약국 · 창고 · 주차장)
  // =====================================================================
  P._sbMart = function (x, z, rng) {
    const S = this._sbM, Z = 'mart';
    const b = this._sbBld({ x, z, w: 50, d: 34, fh: 5.5, wall: S.concrete, inner: S.paint[4], floor: S.tile, doors: [{ s: 's', o: -2, w: 2.8 }, { s: 's', o: -16, w: 2.0 }, { s: 'n', o: 18, w: 3.0, h: 3.0 }], shop: { side: 's', step: 4.0, w: 3.2 }, win: null, mm: '#0369a1' });
    const { x0, x1, z0, z1 } = b;
    const y = b.fy(0);
    const zb = z0 + 8; // 창고 경계
    this._sbPart(true, zb, x0, x1, y, 5.34, [hDoor(x - 12, 2.2, y, 2.6), hDoor(x + 12, 2.2, y, 2.6)], S.paint[4]);
    const labels = ['통조림 진열대', '과자 진열대', '생활용품 진열대', '캠핑용품 진열대', '음료 진열대', '세제 · 위생용품 진열대', '의약품 진열대'];
    for (let k = 0; k < 7; k++) {
      const sx = x - 18 + k * 5.5;
      this._fShelf(sx - 0.35, y, z + 0.5, 13, false, Z, labels[k], 'martshelf', 1.9);
      this._fShelf(sx + 0.35, y, z + 0.5, 13, false, Z, labels[(k + 3) % 7], 'martshelf', 1.9);
    }
    for (let k = 0; k < 5; k++) { const fz = zb + 2 + k * 2.2; this._sbBox(x0 + 0.6, y + 1.0, fz, 0.8, 2.0, 2.0, S.steel, { collide: true }); this._sbBox(x0 + 1.02, y + 1.05, fz, 0.02, 1.8, 1.8, S.glass, { raycast: false, castShadow: false }); this._zc(x0 + 0.9, y + 1.1, fz, 'fridge', '냉장 진열장', Z); }
    for (let k = 0; k < 4; k++) this._fCounter(x - 14 + k * 5, y, z1 - 4.5, 2.4, false, Z, '마트 계산대');
    // 약국 코너 (동쪽 앞)
    this._fCounter(x1 - 5, y, z1 - 7, 4, true, Z, '약국 조제실 서랍', 'medcab');
    this._fShelf(x1 - 0.6, y, z1 - 7, 4, false, Z, '약국 진열장', 'medcab', 2.0);
    // 창고
    for (const [ox, oz] of [[-20, -14], [-17, -14.5], [-8, -13.5], [3, -14], [8, -14.2], [18, -14]]) this._fCrate(x + ox, y, z + oz, 1.0, Z, '창고 상자');
    this._fShelf(x - 1, y, z0 + 0.6, 8, true, Z, '창고 선반', 'shelf', 2.4);
    this._fShelf(x + 14, y, z0 + 0.6, 6, true, Z, '창고 선반', 'shelf', 2.4);
    this._sbForklift(x + 20, z0 + 4, Math.PI / 2);
    this._zfRect(x - 20, z - 6, x + 18, z + 7, y + 0.01, 8, Z, rng);
    this._zfRect(x - 20, z0 + 2, x + 20, zb - 1, y + 0.01, 3, Z, rng);
    // 간판 · 주차장 · 카트
    this._sbPlain(x - 2, 6.4, z1 + 0.3, 14, 1.8, 0.12, this._sbSignMat('프레시 마트', '#1f7a3a', '#ffffff'));
    this._sbBox(x, 0.03, z1 + 12, 50, 0.06, 22, S.asphalt, { walkable: true, raycast: false, castShadow: false });
    for (let k = 0; k < 12; k++) for (const pz of [z1 + 6, z1 + 18]) this._sbBox(x - 22 + k * 4, 0.065, pz, 0.12, 0.005, 5, S.white, { raycast: false, castShadow: false });
    this._sbOccMark(x - 26, z1, x + 26, z1 + 24);
    for (let k = 0; k < 7; k++) if (rng() < 0.7) this._buildAbandonedCar(x - 20 + k * 6.5, k % 2 ? z1 + 6 : z1 + 18, rng() < 0.5 ? 0 : Math.PI, [0x7a1f1f, 0x1f3a5f, 0x2e2e2e, 0xb8b8b0][k % 4]);
    for (let k = 0; k < 4; k++) this._sbBox(x + 14 + k * 0.9, 0.55, z1 + 3, 0.6, 0.9, 1.0, S.chrome, { collide: true });
  };

  // =====================================================================
  // 북쪽: 공장 단지
  // =====================================================================
  P._sbFactory = function (rng) {
    const S = this._sbM, Z = 'factory';
    const fx0 = -200, fx1 = -32, fz0 = -482, fz1 = -252;
    this._sbBox((fx0 + fx1) / 2, 0.012, (fz0 + fz1) / 2, fx1 - fx0, 0.02, fz1 - fz0, S.yard, { raycast: false, castShadow: false });
    this._sbOccMark(fx0 - 2, fz0 - 2, fx1 + 2, fz1 + 2);
    this._sbChainFence(fx0, fz0, fx1, fz0, 0, 2.6);
    this._sbChainFence(fx0, fz0, fx0, fz1, 0, 2.6);
    this._sbChainFence(fx1, fz0, fx1, fz1, 0, 2.6);
    this._sbChainFence(fx0, fz1, fx1, fz1, 0, 2.6, [-115]);
    this._sbRuralRoad(-115, fz1, -115, -224, 9);
    this._sbPlain(-123, 2.6, fz1 + 0.5, 6, 1.2, 0.1, this._sbSignMat('해밀턴 제작소', '#2a3a4a', '#ffffff'));
    // ---- 본관 공장동 ----
    const hx = -130, hz = -405;
    const b = this._sbBld({ x: hx, z: hz, w: 64, d: 34, fh: 11, wall: S.corr[1], inner: S.corr[0], floor: S.concrete, roofMat: S.corr[0], doors: [{ s: 's', o: 0, w: 6, h: 6 }, { s: 's', o: 20, w: 1.4 }, { s: 'n', o: -20, w: 1.4 }, { s: 'e', o: 0, w: 5, h: 5 }], win: { step: 6, w: 3.2, y0: 7.2, y1: 9.6 }, parapet: false, mm: '#57534e' });
    const y = b.fy(0);
    for (const cx of [-146, -130, -114]) for (const cz of [-414, -396]) this._sbBox(cx, 5.5, cz, 0.5, 11, 0.5, S.steel, { collide: true, cover: true });
    for (const cz of [-421.5, -388.5]) this._sbBox(hx, 9.2, cz + (cz < hz ? 0.5 : -0.5), 64, 0.4, 0.4, S.crane, { raycast: false });
    this._sbBox(-140, 9.6, hz, 0.8, 0.8, 33, S.crane, { raycast: false });
    this._sbBox(-140, 8.6, hz - 3, 1.2, 1.2, 1.2, S.trimDark, { raycast: false });
    // 기계 줄 · 컨베이어
    for (const [mx, mz] of [[-155, -416], [-145, -416], [-122, -416], [-155, -394], [-145, -394], [-122, -394], [-108, -394]]) {
      this._sbBox(mx, y + 1.2, mz, 4.2, 2.4, 2.6, S.corr[3], { collide: true, cover: true });
      this._sbBox(mx, y + 2.6, mz, 2.0, 0.4, 1.4, S.trimDark, { raycast: false });
      this._sbBox(mx + 2.2, y + 1.4, mz, 0.2, 0.8, 0.6, S.yellow, { raycast: false });
    }
    for (const [a, c] of [[-158, -134], [-126, -102]]) { this._sbBox((a + c) / 2, y + 0.55, hz, c - a, 1.1, 1.3, S.trimDark, { collide: true }); this._sbBox((a + c) / 2, y + 1.12, hz, c - a, 0.04, 1.2, S.steel, { raycast: false }); }
    // 공구 · 부품 · 작업대
    for (const oz of [-12, -8, -4]) this._fToolcab(b.x0 + 0.6, y, hz + oz, Z, '공장 공구 캐비닛');
    this._sbBox(b.x0 + 0.8, y + 0.85, hz + 6, 1.2, 0.08, 4, S.lightWood, { collide: true });
    this._zc(b.x0 + 0.9, y + 1.0, hz + 6, 'toolbox', '작업대 공구함', Z);
    this._fShelf(hx - 10, y, b.z1 - 0.6, 6, true, Z, '부품 선반', 'shelf', 2.6);
    this._fShelf(hx + 8, y, b.z1 - 0.6, 6, true, Z, '부품 선반', 'shelf', 2.6);
    for (const [ox, oz] of [[-26, 4], [-24.4, 4.4], [-2, 11], [0, 11.3], [16, -11]]) this._fCrate(hx + ox, y, hz + oz, 1.1, Z, '부품 상자');
    // 사무실 (북동 모서리)
    const ox0 = b.x1 - 12, oz1 = b.z0 + 9;
    this._sbPart(false, ox0, b.z0, oz1, y, 3.2, [hDoor(b.z0 + 6.5, 1.0, y, 2.2)], S.paint[0]);
    this._sbPart(true, oz1, ox0, b.x1, y, 3.2, [], S.paint[0]);
    this._sbBox((ox0 + b.x1) / 2, y + 3.25, (b.z0 + oz1) / 2, 12, 0.1, 9, S.ceiling, { collide: true });
    this._fDesk(ox0 + 3, y, b.z0 + 3, true, 1, Z, '공장장 책상');
    this._fDesk(ox0 + 7, y, b.z0 + 3, true, 1, Z, '경리 책상');
    this._fLockers(b.x1 - 0.5, y, b.z0 + 5, 6, false, -1, Z, '작업자 사물함');
    this._sbBox(ox0 + 0.3, y + 1.4, b.z0 + 2, 0.2, 0.6, 0.5, S.enamel, { raycast: false });
    this._zc(ox0 + 0.5, y + 1.4, b.z0 + 2, 'medcab', '구급함', Z);
    this._zfRect(b.x0 + 4, hz - 8, b.x1 - 14, hz + 12, y + 0.01, 8, Z, rng);
    // ---- 창고 (팔레트 랙) ----
    const w = this._sbBld({ x: -70, z: -300, w: 36, d: 22, fh: 8, wall: S.corr[2], inner: S.corr[0], floor: S.concrete, roofMat: S.corr[0], doors: [{ s: 's', o: -6, w: 5, h: 5 }, { s: 'w', o: 0, w: 1.4 }], win: { step: 6, w: 2.6, y0: 5.6, y1: 7.2, sides: ['n', 'e'] }, parapet: false, mm: '#78716c' });
    for (const rz of [-307, -300.5]) this._fShelf(-72, w.fy(0), rz, 26, true, Z, '창고 팔레트 랙', 'shelf', 4.2);
    this._sbForklift(-58, -294, 0.4);
    for (const [ox, oz] of [[-82, -294], [-80.4, -293.6], [-64, -293]]) this._fCrate(ox, w.fy(0), oz, 1.2, Z, '팔레트 상자');
    this._zfRect(-86, -296, -54, -292, w.fy(0) + 0.01, 4, Z, rng);
    // ---- 굴뚝 · 탱크 · 배관 · 컨테이너 ----
    const brickR = this._mat(0x8a4a3a, 0.9, 0.05);
    for (const [cx, cz, hh] of [[-185, -462, 44], [-172, -464, 36]]) {
      this._placeGeo(new THREE.CylinderGeometry(1.7, 2.5, hh, 14).translate(0, hh / 2, 0), cx, 0, cz, 1, 1, 1, 0, brickR);
      for (const by of [hh - 2, hh - 5]) this._placeGeo(new THREE.CylinderGeometry(1.85, 1.9, 0.8, 14), cx, by, cz, 1, 1, 1, 0, by > hh - 3 ? S.white : S.fireRed);
      this._addCollider(cx - 2.3, cx + 2.3, 0, hh, cz - 2.3, cz + 2.3, 'wall');
      this._addRayAABB(cx - 2.0, cx + 2.0, 0, hh, cz - 2.0, cz + 2.0);
    }
    this._sbBox(-178, 2.5, -452, 14, 5, 8, S.brick, { collide: true, cover: true });
    const tank = new THREE.CylinderGeometry(1, 1, 1, 20);
    for (const [cx, cz] of [[-70, -458], [-55, -458], [-40, -458]]) {
      this._placeGeo(tank, cx, 5, cz, 5, 10, 5, 0, S.towerWhite);
      this._placeGeo(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), cx, 10, cz, 5, 1.6, 5, 0, S.towerWhite);
      this._addCollider(cx - 4.4, cx + 4.4, 0, 11, cz - 4.4, cz + 4.4, 'wall');
      this._addRayAABB(cx - 4.2, cx + 4.2, 0, 11, cz - 4.2, cz + 4.2);
      this._sbBox(cx, 5, cz + 5.1, 0.6, 10, 0.08, S.steel, { raycast: false });
    }
    this._sbBeam(-70, 7, -452, -98, 7, -420, 0.6, S.steel);
    this._sbBeam(-55, 6, -452, -98, 6, -414, 0.6, S.steel);
    for (const [cx, cz] of [[-70, -440], [-84, -430]]) this._sbBox(cx, 3.5, cz, 0.4, 7, 0.4, S.steel, { collide: true });
    for (let i = 0; i < 8; i++) this._buildContainer(-56 + (i % 2) * 7, -372 + Math.floor(i / 2) * 9, false, rng, 0);
    this._buildContainer(-56, -372, false, rng, 2.6);
    this._sbSemi(-100, -330, 0.15, 0x1f3a5f);
    this._sbSemi(-160, -300, Math.PI / 2, 0x7a1f1f);
    this._sbForklift(-140, -380, 1.2);
    for (let i = 0; i < 5; i++) this._fCrate(-178 + i * 1.6, 0, -330 + (i % 2) * 1.4, 1.1, Z, i % 2 ? '야적장 상자' : null);
    this._buildOilDrumCluster(-160, -345, 3);
    this._buildTireStack(-150, -340, rng);
    this.spawnPoints.push({ x: -115, y: 0, z: -340, isRooftop: false }, { x: -80, y: 0, z: -420, isRooftop: false }, { x: -170, y: 0, z: -380, isRooftop: false });
  };

  // =====================================================================
  // 북쪽: 공사 현장 (골조 5층 · 타워크레인 2 · 비계)
  // =====================================================================
  P._sbCrane = function (x, z, H, dx, dz, L) {
    const S = this._sbM;
    this._sbBox(x, 0.6, z, 5, 1.2, 5, S.concrete, { collide: true, cover: true });
    this._sbLattice(x, 1.2, z, H, 1.0, 1.0, 14, S.crane);
    this._addCollider(x - 1.2, x + 1.2, 0, H, z - 1.2, z + 1.2, 'wall');
    this._addRayAABB(x - 1.1, x + 1.1, 0, H, z - 1.1, z + 1.1);
    const top = H + 1.2;
    this._sbBox(x, top + 0.6, z, 3, 1.2, 3, S.crane, { raycast: false });
    this._sbBox(x + dz * 1.8, top - 0.6, z - dx * 1.8, 1.6, 1.8, 1.6, S.paperW, { raycast: false });
    // 지브 (삼각 트러스)
    const px = -dz, pz = dx;
    const tipX = x + dx * L, tipZ = z + dz * L;
    const yb = top + 1.3, yt = top + 2.9;
    for (const s of [-0.7, 0.7]) this._sbBeam(x + px * s, yb, z + pz * s, tipX + px * s, yb, tipZ + pz * s, 0.16, S.crane, false);
    this._sbBeam(x, yt, z, tipX, yt - 0.8, tipZ, 0.16, S.crane, false);
    const n = Math.floor(L / 3);
    for (let k = 0; k < n; k++) {
      const t0 = (k / n) * L, t1 = ((k + 1) / n) * L;
      for (const s of [-0.7, 0.7]) this._sbBeam(x + dx * t0 + px * s, yb, z + dz * t0 + pz * s, x + dx * t1, yt - 0.8 * (t1 / L), z + dz * t1, 0.08, S.crane, false);
    }
    // 반대쪽 지브 + 콘크리트 추
    const cL = L * 0.32;
    for (const s of [-0.7, 0.7]) this._sbBeam(x + px * s, yb, z + pz * s, x - dx * cL + px * s, yb, z - dz * cL + pz * s, 0.2, S.crane, false);
    this._sbBox(x - dx * (cL - 2), yb - 1.2, z - dz * (cL - 2), Math.abs(dx) > 0.5 ? 3 : 2.4, 2.2, Math.abs(dx) > 0.5 ? 2.4 : 3, S.concrete, { raycast: false });
    this._sbBeam(x, top + 7, z, x, top, z, 0.3, S.crane, false);
    this._sbBeam(x, top + 7, z, tipX, yt - 0.8, tipZ, 0.05, S.trimDark, false);
    this._sbBeam(x, top + 7, z, x - dx * cL, yb, z - dz * cL, 0.05, S.trimDark, false);
    // 훅
    const hx = x + dx * L * 0.62, hz = z + dz * L * 0.62;
    this._sbBeam(hx, yb, hz, hx, 14, hz, 0.04, S.trimDark, false);
    this._sbBox(hx, 13.5, hz, 0.8, 1.0, 0.5, S.crane, { raycast: false });
  };
  P._sbConstruction = function (rng) {
    const S = this._sbM, Z = 'construction';
    const cx0 = 2, cx1 = 112, cz0 = -462, cz1 = -262;
    this._sbBox((cx0 + cx1) / 2, 0.014, (cz0 + cz1) / 2, cx1 - cx0, 0.02, cz1 - cz0, S.dirt, { raycast: false, castShadow: false });
    this._sbOccMark(cx0 - 2, cz0 - 2, cx1 + 2, cz1 + 2);
    // 합판 가림막 (남쪽 정문)
    const hoard = (a, b2, f, alongX, gaps) => {
      for (const [p, q] of splitSpans(a, b2, gaps, 5)) {
        if (alongX) this._sbBox((p + q) / 2, 1.2, f, q - p, 2.4, 0.08, S.privacy, { collide: true });
        else this._sbBox(f, 1.2, (p + q) / 2, 0.08, 2.4, q - p, S.privacy, { collide: true });
      }
    };
    hoard(cx0, cx1, cz0, true); hoard(cx0, cx1, cz1, true, [55]); hoard(cz0, cz1, cx0, false); hoard(cz0, cz1, cx1, false);
    this._sbRuralRoad(55, cz1, 55, -224, 9);
    this._sbPlain(64, 1.6, cz1 + 0.1, 6, 1.4, 0.06, this._sbSignMat('공사 중 — 안전제일', '#f2c230', '#151515'));
    // ---- 골조 건물 (5층) ----
    const bx = 50, bz = -395, W = 30, D = 20, FH = 3.4, NF = 5;
    const x0 = bx - W / 2, x1 = bx + W / 2, z0 = bz - D / 2, z1 = bz + D / 2;
    const hx0 = x1 - 3.4, hx1 = x1 - 2.1, hz0 = bz - 2.7, hz1 = bz + 2.7; // 계단 구멍
    this._sbBox(bx, 0.15, bz, W, 0.3, D, S.concrete, { walkable: true, collide: false, raycast: false, minimap: true, minimapColor: '#a8a29e' });
    for (let f = 1; f <= NF; f++) {
      const yt = f * FH;
      const xe = f === NF ? x0 + W * 0.6 : x1; // 꼭대기층은 절반만
      const slab = (ax, cx2, az, cz2) => { if (cx2 - ax < 0.05 || cz2 - az < 0.05) return; this._sbBox((ax + cx2) / 2, yt - 0.15, (az + cz2) / 2, cx2 - ax, 0.3, cz2 - az, S.concrete, { walkable: true, collide: true, tag: 'floor' }); };
      if (f < NF) { slab(x0, hx0, z0, z1); slab(hx1, x1, z0, z1); slab(hx0, hx1, z0, hz0); slab(hx0, hx1, hz1, z1); }
      else slab(x0, xe, z0, z1);
      // 안전 난간 (아래층 몇 곳만)
      if (f <= 3) { this._sbBox(bx, yt + 1.0, z0 + 0.1, W, 0.08, 0.08, S.yellow, { raycast: false }); this._sbBox(bx, yt + 0.5, z0 + 0.1, W, 1.0, 0.04, S.glass, { collide: true, raycast: false, castShadow: false }); }
      if (f < NF) this._sbBox(hx0 - 0.05, yt + 0.5, bz, 0.06, 1.0, hz1 - hz0, S.yellow, { collide: true, raycast: false });
    }
    // 기둥 (꼭대기는 철근이 삐죽)
    for (let f = 0; f < NF; f++) {
      const yb = f === 0 ? 0.3 : f * FH, yt = (f + 1) * FH - 0.3;
      for (let i = 0; i <= 5; i++) for (const cz of [z0 + 0.3, bz, z1 - 0.3]) {
        const cxx = x0 + 0.3 + i * (W - 0.6) / 5;
        if (f === NF - 1 && cxx > x0 + W * 0.6) { this._sbBox(cxx, yb + 0.7, cz, 0.5, 1.4, 0.5, S.concrete, { collide: true }); for (const [rx, rz] of [[-0.15, -0.15], [0.15, 0.15]]) this._sbBox(cxx + rx, yb + 2.0, cz + rz, 0.04, 1.4, 0.04, S.rust, { raycast: false }); continue; }
        this._sbBox(cxx, (yb + yt) / 2, cz, 0.5, yt - yb, 0.5, S.concrete, { collide: true, cover: f === 0 });
      }
    }
    // 계단 (같은 자리에 층마다 · 남→북으로 오름)
    for (let f = 0; f < NF - 1; f++) {
      const ylo = f === 0 ? 0.3 : f * FH, yhi = (f + 1) * FH;
      this._addRamp((hx0 + hx1) / 2, bz, 1.25, hz1 - hz0, ylo, yhi, 'z', -1, S.concrete);
    }
    // 1~2층 벽돌 벽 일부
    for (const [a, c2, f] of [[x0, x0 + 12, 0], [x0 + 16, x1, 0], [x0, x0 + 8, 1]]) this._sbBox((a + c2) / 2, f * FH + 0.3 + 1.4, z1 - 0.1, c2 - a, 2.8, 0.25, S.brick, { collide: true, cover: true });
    this._sbBox(x0 + 0.1, 1.7, bz, 0.25, 2.8, D, S.brick, { collide: true, cover: true });
    // 층마다 자재 · 공구
    for (let f = 0; f < NF; f++) {
      const yy = f === 0 ? 0.3 : f * FH;
      const ox = x0 + 4 + rng() * 10;
      this._sbBox(ox, yy + 0.4, bz + 5, 1.6, 0.8, 1.0, S.lightWood, { collide: true });
      this._zc(ox, yy + 0.8, bz + 5, f % 2 ? 'toolbox' : 'boxes', f % 2 ? '현장 공구 상자' : '자재 상자', Z);
      this._zf(x0 + 6 + rng() * 14, yy + 0.01, bz - 4 + rng() * 3, Z);
    }
    // 비계 (남쪽 면) · 발판은 각 층 높이
    for (let i = 0; i <= 15; i++) for (const sz of [z1 + 0.6, z1 + 1.9]) this._sbBox(x0 + i * 2, 8.6, sz, 0.06, 17.2, 0.06, S.steel, { raycast: false });
    for (let f = 1; f <= 4; f++) {
      this._sbBox(bx, f * FH - 0.03, z1 + 0.98, W, 0.06, 1.96, S.planks, { walkable: true, collide: true, tag: 'floor' });
      for (const sz of [z1 + 0.6, z1 + 1.9]) this._sbBox(bx, f * FH + 1.0, sz, W, 0.05, 0.05, S.steel, { raycast: false });
      this._sbBox(bx, f * FH + 0.5, z1 + 1.95, W, 1.0, 0.03, S.glass, { collide: true, raycast: false, castShadow: false });
    }
    // ---- 크레인 2 ----
    this._sbCrane(18, -330, 46, 1, 0, 40);
    this._sbCrane(96, -440, 40, 0, 1, 34);
    // ---- 자재 · 장비 ----
    for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) this._sbBox(30 + i * 1.2, 0.1 + k * 0.06, -300 + (k % 2) * 0.1, 0.05, 0.05, 6, S.rust, { raycast: false });
    this._addCollider(29, 35, 0, 0.5, -303, -297, 'wall');
    this._buildConcretePipe(70, -300, true);
    this._buildConcretePipe(74, -306, true);
    for (const [px, pz] of [[88, -305], [96, -300]]) { this._placeGeo(this.geo.cone, px, 0, pz, 4.2, 2.6, 4.2, 0, S.sand); this._addCollider(px - 2.5, px + 2.5, 0, 1.6, pz - 2.5, pz + 2.5, 'wall'); }
    this._sbExcavator(80, -345, 0.8);
    this._sbMixer(30, -355, Math.PI / 2 + 0.2);
    for (let i = 0; i < 3; i++) { this._sbBox(104 + i * 1.6, 1.25, -275, 1.3, 2.5, 1.3, S.navy, { collide: true }); this._sbBox(104 + i * 1.6, 2.55, -275, 1.35, 0.1, 1.35, S.white, { raycast: false }); }
    for (let i = 0; i < 3; i++) { this._sbBox(12 + i * 2.2, 0.55, -440, 1.2, 1.1, 1.2, S.brick, { collide: true }); this._sbBox(12 + i * 2.2, 0.06, -440, 1.4, 0.12, 1.4, S.lightWood, { raycast: false }); }
    // 현장 사무실
    const o = this._sbBld({ x: 86, z: -280, w: 10, d: 5, fh: 2.8, wall: S.corr[3], inner: S.paint[0], floor: S.planks, doors: [{ s: 's', o: -2.5, w: 1.0 }], win: { step: 3.2, w: 1.2, y0: 1.0, y1: 2.0, sides: ['s', 'n'] }, parapet: false, mm: '#a16207' });
    this._fDesk(83, o.fy(0), -281.3, true, 1, Z, '현장 사무실 책상');
    this._fToolcab(89.5, o.fy(0), -282.1, Z, '현장 공구 캐비닛');
    this._fLockers(90.6, o.fy(0), -279.5, 2, false, -1, Z, '안전장비 사물함');
    this._sbBox(81.5, o.fy(0) + 0.6, -278.3, 0.8, 1.2, 0.5, S.cabWood, { collide: true });
    this._zc(81.5, o.fy(0) + 0.9, -278.6, 'drawer', '설계 도면 서랍', Z);
    this._zf(86, o.fy(0) + 0.01, -279.5, Z);
    this.spawnPoints.push({ x: 55, y: 0, z: -320, isRooftop: false }, { x: 30, y: 0, z: -420, isRooftop: false });
  };

  // =====================================================================
  // 북쪽: 숲 속 제재소
  // =====================================================================
  P._sbLumber = function (rng) {
    const S = this._sbM, Z = 'lumber';
    const lx0 = 128, lx1 = 202, lz0 = -470, lz1 = -262;
    this._sbBox((lx0 + lx1) / 2, 0.013, (lz0 + lz1) / 2, lx1 - lx0, 0.02, lz1 - lz0, S.dirt, { raycast: false, castShadow: false });
    this._sbOccMark(lx0, lz0, lx1, lz1);
    this._sbRuralRoad(165, lz1, 165, -224, 8);
    // 제재 창고 (기둥 위 지붕만)
    const sx = 165, sz = -400;
    for (let i = 0; i <= 6; i++) for (const oz of [-7, 7]) this._sbBox(sx - 15 + i * 5, 3, sz + oz, 0.3, 6, 0.3, S.darkWood, { collide: true });
    this._sbBox(sx, 6.15, sz, 31, 0.3, 15, S.corr[2], { raycast: true });
    this._sbBox(sx, 0.08, sz, 30, 0.16, 14, S.planks, { walkable: true, raycast: false, castShadow: false });
    this._sbBox(sx - 2, 0.6, sz, 12, 0.9, 1.6, S.steel, { collide: true, cover: true });
    this._placeGeoEuler(new THREE.CylinderGeometry(0.9, 0.9, 0.04, 24), sx - 2, 1.3, sz, 1, 1, 1, Math.PI / 2, 0, 0, S.chrome);
    this._placeGeoEuler(new THREE.CylinderGeometry(0.35, 0.35, 8, 10), sx + 4, 1.4, sz, 1, 1, 1, 0, 0, Math.PI / 2, S.bark2);
    this._fToolcab(sx - 13.5, 0.16, sz - 5.5, Z, '제재소 공구 캐비닛');
    this._sbBox(sx + 12, 0.85, sz - 5.5, 2.5, 0.08, 1.0, S.lightWood, { collide: true });
    this._zc(sx + 12, 1.0, sz - 5.5, 'toolbox', '작업대 공구함', Z);
    this._zfRect(sx - 12, sz - 4, sx + 12, sz + 4, 0.17, 4, Z, rng);
    // 통나무 더미
    const logG = new THREE.CylinderGeometry(0.4, 0.4, 9, 9);
    const endG = new THREE.CircleGeometry(0.4, 9);
    for (const [px, pz] of [[140, -440], [140, -425], [190, -440], [190, -425], [140, -360], [190, -355]]) {
      let n = 0;
      for (let r = 0; r < 4; r++) for (let k = 0; k < 5 - r; k++) {
        const ox = (k - (4 - r) / 2) * 0.82, oy = 0.4 + r * 0.7;
        this._placeGeoEuler(logG, px, oy, pz + ox, 1, 1, 1, 0, 0, Math.PI / 2, S.bark2);
        for (const e of [-4.5, 4.5]) this._placeGeoEuler(endG, px + e + Math.sign(e) * 0.01, oy, pz + ox, 1, 1, 1, 0, e > 0 ? Math.PI / 2 : -Math.PI / 2, 0, S.logEnd, false);
        n++;
      }
      this._addCollider(px - 4.5, px + 4.5, 0, 2.8, pz - 2.1, pz + 2.1, 'wall');
      this._addRayAABB(px - 4.5, px + 4.5, 0, 2.8, pz - 2.1, pz + 2.1);
      this.coverPoints.push({ x: px, y: 0, z: pz, radius: 4 });
    }
    // 판재 더미
    for (let i = 0; i < 8; i++) {
      const px = 150 + (i % 4) * 9, pz = -330 + Math.floor(i / 4) * 12;
      const hgt = 0.8 + rng() * 1.2;
      this._sbBox(px, hgt / 2 + 0.1, pz, 5, hgt, 1.6, S.planks, { collide: true, cover: true, walkable: true });
      this._sbBox(px, 0.05, pz, 5.2, 0.1, 1.2, S.darkWood, { raycast: false });
    }
    // 사무실 오두막
    const o = this._sbBld({ x: 186, z: -290, w: 9, d: 6, fh: 3.0, wall: S.siding[2], inner: S.paint[2], floor: S.hardwood, doors: [{ s: 'w', o: 0, w: 1.0 }], win: { step: 3, w: 1.0, y0: 1.0, y1: 2.0 }, mm: '#92400e' });
    const y = o.fy(0);
    this._fDesk(187, y, -291.8, true, 1, Z, '제재소 사무 책상');
    this._fLockers(189.9, y, -289, 3, false, -1, Z, '작업복 사물함');
    this._sbBox(184, y + 0.95, -287.6, 0.7, 1.9, 0.6, S.steel, { collide: true });
    this._zc(184, y + 1.0, -287.9, 'fridge', '오두막 냉장고', Z);
    this._sbBox(183, y + 0.6, -292.4, 1.2, 1.2, 0.5, S.cabWood, { collide: true });
    this._zc(183, y + 0.9, -292.1, 'cabinet', '사무실 캐비닛', Z);
    this._zf(186, y + 0.01, -289.5, Z);
    // 통나무 트럭 · 지게차
    this._sbVeh(165, -300, 0.1, [[2.5, 2.2, 2.6, 0, 1.9, -5.0, 0x6a2a1a], [2.2, 0.7, 0.05, 0, 2.4, -6.32, 0x10151b, true], [2.5, 0.4, 10, 0, 1.0, 1.0, 0x222222], [0.2, 1.8, 0.2, -1.1, 2.0, -2.5, 0x222222], [0.2, 1.8, 0.2, 1.1, 2.0, -2.5, 0x222222], [0.2, 1.8, 0.2, -1.1, 2.0, 5.5, 0x222222], [0.2, 1.8, 0.2, 1.1, 2.0, 5.5, 0x222222]], [[-1.1, -5, 0.52], [1.1, -5, 0.52], [-1.1, 3.6, 0.52], [1.1, 3.6, 0.52], [-1.1, 5, 0.52], [1.1, 5, 0.52]], 12.6, 2.6, 3.0);
    for (let k = 0; k < 5; k++) this._placeGeoEuler(logG, 165 + (k - 2) * 0.82 * Math.cos(0.1), 1.65 + (k % 2) * 0.6, -299 + (k - 2) * 0.08, 1, 1.1, 1, Math.PI / 2, 0.1, 0, S.bark2);
    this._sbForklift(175, -360, -0.6);
    this.spawnPoints.push({ x: 165, y: 0, z: -380, isRooftop: false }, { x: 165, y: 0, z: -440, isRooftop: false });
  };

  // =====================================================================
  // 남쪽: 군부대 (HESCO 방벽 · 막사 · 텐트 · 무기고 · 헬기장)
  // =====================================================================
  P._sbMilitary = function (rng) {
    const S = this._sbM, Z = 'military';
    const mx0 = -182, mx1 = 22, mz0 = 262, mz1 = 442;
    this._sbBox((mx0 + mx1) / 2, 0.013, (mz0 + mz1) / 2, mx1 - mx0, 0.02, mz1 - mz0, S.gravel, { raycast: false, castShadow: false });
    this._sbOccMark(mx0 - 3, mz0 - 3, mx1 + 3, mz1 + 3);
    // HESCO 방벽 (북쪽 정문)
    for (let x = mx0 + 1.7; x < mx1 - 1; x += 3.36) { if (Math.abs(x + 80) > 7) this._buildHesco(x, mz0, false); this._buildHesco(x, mz1, false); }
    for (let z = mz0 + 1.7; z < mz1 - 1; z += 3.36) { this._buildHesco(mx0, z, true); this._buildHesco(mx1, z, true); }
    this._sbRuralRoad(-80, HWY + 9, -80, mz0 + 30, 9);
    for (const sx of [-1, 1]) { this._sbBox(-80 + sx * 6.5, 2.5, mz0, 0.5, 5, 0.5, S.olive, { collide: true }); }
    this._sbBox(-80, 4.9, mz0, 13.5, 0.4, 0.4, S.olive, { raycast: false });
    this._sbPlain(-80, 5.8, mz0 - 0.3, 9, 1.2, 0.1, this._sbSignMat('포트 하일랜드 기지', '#3a4428', '#f0ece0'));
    this._sbBox(-75, 0.55, mz0 + 6, 0.2, 1.1, 0.2, S.white, { collide: true });
    this._sbBox(-78.5, 1.05, mz0 + 6, 7, 0.12, 0.12, S.fireRed, { raycast: false });
    for (const [x, z] of [[-92, mz0 + 8], [-68, mz0 + 8], [-92, mz0 + 16]]) this._buildSandbagBunker(x, z, 0, 4);
    // 감시탑
    for (const [x, z] of [[mx0 + 5, mz0 + 5], [mx1 - 5, mz0 + 5], [mx0 + 5, mz1 - 5], [mx1 - 5, mz1 - 5]]) this._sbWatchtower(x, z, 6, S.olive);
    // 텐트 2줄
    for (let i = 0; i < 4; i++) for (const tz of [300, 318]) this._sbTent(-162 + i * 12, tz, false, Z, rng);
    // 막사 2동
    for (const bz of [298, 326]) {
      const b = this._sbBld({ x: -30, z: bz, w: 26, d: 9, fh: 3.2, wall: S.corr[3], inner: S.paint[3], floor: S.planks, doors: [{ s: 'w', o: 0, w: 1.4 }, { s: 'e', o: 0, w: 1.4 }], win: { step: 3.6, w: 1.4, y0: 1.1, y1: 2.2, sides: ['n', 's'] }, parapet: false, mm: '#4d5b3a' });
      const y = b.fy(0);
      for (let k = 0; k < 5; k++) for (const s of [-1, 1]) this._fBunk(-40 + k * 5, y, bz + s * 3.3, true, Z, k % 2 === 0 ? '병사 관물대' : null);
      this._fLockers(-30, y, bz, 6, true, 1, Z, '병사 사물함');
      this._zfRect(-42, bz - 1.5, -18, bz + 1.5, y + 0.01, 3, Z, rng);
    }
    // 지휘소
    const hq = this._sbBld({ x: -80, z: 382, w: 20, d: 12, fh: 3.4, wall: S.corr[3], inner: S.paint[1], floor: S.planks, doors: [{ s: 'n', o: 0, w: 1.6 }], win: { step: 4, w: 1.4, sides: ['e', 'w', 's'] }, mm: '#4d5b3a' });
    const hy = hq.fy(0);
    this._fTable(-80, hy, 383, 3.2, 1.8, S.darkWood);
    this._sbBox(-80, hy + 0.78, 383, 3.0, 0.01, 1.6, S.art, { raycast: false, castShadow: false });
    for (const [ox, oz] of [[-7, -3], [-7, 2], [6, -3]]) this._fDesk(-80 + ox, hy, 382 + oz, true, 1, Z, '지휘소 책상');
    this._fGunrack(-80 + 9.5, hy, 385, false, -1, Z, '지휘소 무기 거치대');
    this._sbBox(-80, hy + 0.6, 387.4, 1.6, 1.2, 0.5, S.olive, { collide: true });
    this._zc(-80, hy + 1.0, 387.1, 'drawer', '작전 서류함', Z);
    this._zfRect(-88, 378, -72, 386, hy + 0.01, 3, Z, rng);
    // 무기고
    const ar = this._sbBld({ x: -140, z: 382, w: 14, d: 8, fh: 3.2, wall: S.concrete, inner: S.concrete, floor: S.concrete, doors: [{ s: 'n', o: 3, w: 1.6 }], win: null, mm: '#4d5b3a', T: 0.5 });
    const ay = ar.fy(0);
    for (const ox of [-5, -2.4, 0.2]) this._fGunrack(-140 + ox, ay, 385.4, true, -1, Z, '부대 무기고 거치대');
    this._fGunrack(-146.4, ay, 381.5, false, 1, Z, '부대 무기고 거치대');
    this._fGunrack(-133.6, ay, 382.5, false, -1, Z, '부대 무기고 거치대');
    for (const [ox, oz] of [[-4, -1.2], [-1.5, -1.2], [3, 2.6]]) this._fAmmo(-140 + ox, ay, 382 + oz, true, Z, '부대 탄약 상자');
    this._fCrate(-134.5, ay, 380, 0.9, Z, '군용 무기 상자');
    this._zfRect(-145, 379.5, -135, 384, ay + 0.01, 3, Z, rng);
    // 의무 텐트 (의료 카트)
    this._sbTent(-118, 382, true, Z, rng);
    this._fMedcart(-116, 0.12, 382, Z, '야전 의무 카트');
    // 헬기장 · 추락한 헬기
    this._placeGeo(new THREE.CylinderGeometry(1, 1, 1, 28), -10, 0.06, 410, 9, 0.1, 9, 0, S.concrete, false);
    for (const [ox, oz, w, d] of [[-2.4, 0, 0.8, 6], [2.4, 0, 0.8, 6], [0, 0, 4, 0.8]]) this._sbBox(-10 + ox, 0.12, 410 + oz, w, 0.02, d, S.white, { raycast: false, castShadow: false });
    this._sbHeli(8, 0, 398, 0.9, true);
    this._sbBox(9, 0.02, 400, 6, 0.005, 6, S.charred, { raycast: false, castShadow: false });
    // 차량
    for (const x of [-124, -112, -100]) this._buildMilitaryTruck(x, 352, 0);
    this._sbHumvee(-62, 0, 352, 0.1);
    this._sbHumvee(-52, 0, 353, -0.15);
    this._buildDestroyedAPC(-160, 425, 0.6);
    for (let i = 0; i < 4; i++) this._buildContainer(-168 + (i % 2) * 7, 345 + Math.floor(i / 2) * 9, false, rng, 0);
    this._buildCrateStack(-60, 420, rng);
    this._buildCrateStack(-40, 425, rng);
    for (const [x, z] of [[-150, 352], [-40, 410]]) { this._fCrate(x, 0, z, 1.0, Z, '군용 보급 상자'); this._fAmmo(x + 2, 0, z, true, Z, '야적 탄약 상자'); }
    // 국기 게양대 · 연병장
    this._sbBox(-96, 6, 285, 0.16, 12, 0.16, S.steel, { collide: true });
    this._sbBox(-95.1, 11.2, 285, 1.6, 1.0, 0.02, S.white, { raycast: false });
    this.spawnPoints.push({ x: -80, y: 0, z: 340, isRooftop: false }, { x: -140, y: 0, z: 330, isRooftop: false }, { x: -20, y: 0, z: 380, isRooftop: false });
  };

  // =====================================================================
  // 북동: 폐허가 된 시가지 (고층 빌딩 · 1층 상가 · 부서진 거리)
  // =====================================================================
  P._sbCity = function (rng) {
    const S = this._sbM, Z = 'city';
    const XS = [250, 320, 390, 460], ZS = [-250, -320, -390, -460];
    const RW = 14, SW = 4;
    const cx0 = 224, cx1 = WH, cz0 = -WH, cz1 = -224;
    const nl = { raycast: false, castShadow: false };
    // 바닥 (인도 색 콘크리트) + 도로
    this._sbBox((cx0 + cx1) / 2, 0.012, (cz0 + cz1) / 2, cx1 - cx0, 0.02, cz1 - cz0, S.yard, nl);
    this._sbOccMark(cx0, cz0, cx1, cz1);
    for (const z of ZS) {
      this._sbBox((cx0 + cx1) / 2, 0.03, z, cx1 - cx0, 0.04, RW, S.asphalt, nl);
      for (const [a, b] of splitSpans(cx0, cx1, XS, RW / 2)) { for (const o of [-0.15, 0.15]) this._sbBox((a + b) / 2, 0.052, z + o, b - a, 0.005, 0.1, S.yellow, nl); for (let u = a + 2; u < b - 2; u += 9) for (const o of [-3.5, 3.5]) this._sbBox(u, 0.052, z + o, 3, 0.005, 0.12, S.white, nl); }
      for (const s of [-1, 1]) for (const [a, b] of splitSpans(cx0, cx1, XS, RW / 2 + SW)) this._sbBox((a + b) / 2, 0.1, z + s * (RW / 2 + SW / 2), b - a, 0.16, SW, S.curb, { raycast: false, walkable: true, castShadow: false });
      for (let x = cx0 + 8; x < cx1 - 8; x += 18) this.spawnPoints.push({ x, y: 0, z: z + (rng() - 0.5) * 6, isRooftop: false, zone: Z });
    }
    for (const x of XS) {
      this._sbBox(x, 0.031, (cz0 + cz1) / 2, RW, 0.04, cz1 - cz0, S.asphalt, nl);
      for (const [a, b] of splitSpans(cz0, cz1, ZS, RW / 2)) { for (const o of [-0.15, 0.15]) this._sbBox(x + o, 0.052, (a + b) / 2, 0.1, 0.005, b - a, S.yellow, nl); for (let u = a + 2; u < b - 2; u += 9) for (const o of [-3.5, 3.5]) this._sbBox(x + o, 0.052, u, 0.12, 0.005, 3, S.white, nl); }
      for (const s of [-1, 1]) for (const [a, b] of splitSpans(cz0, cz1, ZS, RW / 2 + SW)) this._sbBox(x + s * (RW / 2 + SW / 2), 0.1, (a + b) / 2, SW, 0.16, b - a, S.curb, { raycast: false, walkable: true, castShadow: false });
      for (let z = cz0 + 8; z < cz1 - 8; z += 18) this.spawnPoints.push({ x: x + (rng() - 0.5) * 6, y: 0, z, isRooftop: false, zone: Z });
      // 횡단보도
      for (const z of ZS) for (const s of [-1, 1]) for (let k = -5; k <= 5; k++) { this._sbBox(x + k * 1.2, 0.055, z + s * (RW / 2 + 1.5), 0.6, 0.005, 2.6, S.white, nl); this._sbBox(x + s * (RW / 2 + 1.5), 0.055, z + k * 1.2, 2.6, 0.005, 0.6, S.white, nl); }
    }
    // 블록 (안쪽 사각형)
    const bxs = [[261, 309], [331, 379], [401, 449], [471, 532]], bzs = [[-309, -261], [-379, -331], [-449, -401], [-532, -471]];
    const kinds = {};
    kinds['1,1'] = 'plaza'; kinds['2,2'] = 'collapsed'; kinds['0,3'] = 'parking'; kinds['3,1'] = 'parking';
    kinds['0,0'] = 'quad'; kinds['1,0'] = 'tower'; kinds['2,0'] = 'quad'; kinds['3,0'] = 'tower';
    kinds['0,1'] = 'tower'; kinds['2,1'] = 'tower'; kinds['0,2'] = 'quad'; kinds['1,2'] = 'tower'; kinds['3,2'] = 'quad';
    kinds['1,3'] = 'quad'; kinds['2,3'] = 'tower'; kinds['3,3'] = 'quad';
    const shopKinds = ['store', 'pharmacy', 'cafe', 'office', 'gunshop', 'store', 'hardware', 'office'];
    let shopI = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const [a, b] = bxs[i], [c, d] = bzs[j];
      const k = kinds[`${i},${j}`];
      const mx = (a + b) / 2, mz = (c + d) / 2, bw = b - a, bd = d - c;
      if (k === 'tower') {
        const w = Math.min(bw - 6, 26 + rng() * 10), dd = Math.min(bd - 6, 26 + rng() * 10);
        const h = 40 + rng() * 44;
        this._sbHighrise(mx, mz, w, dd, h, rng() < 0.55 ? S.fGlass : S.fConc[Math.floor(rng() * 4)], 'lobby', rng);
      } else if (k === 'quad') {
        for (const qx of [-1, 1]) for (const qz of [-1, 1]) {
          const w = bw / 2 - 3, dd = bd / 2 - 3;
          const h = 9 + rng() * 26;
          const mat = rng() < 0.5 ? S.fBrick[Math.floor(rng() * 2)] : S.fConc[Math.floor(rng() * 4)];
          // 가게 문은 바깥(길) 쪽
          this._sbHighrise(mx + qx * (bw / 4), mz + qz * (bd / 4), w, dd, h, mat, shopKinds[shopI++ % shopKinds.length], rng, qz > 0 ? 's' : 'n', qx > 0 ? 'e' : 'w');
        }
      } else if (k === 'plaza') {
        this._sbBox(mx, 0.04, mz, bw, 0.06, bd, S.curb, { raycast: false, walkable: true, castShadow: false });
        this._placeGeo(new THREE.CylinderGeometry(1, 1, 1, 24), mx, 0.45, mz, 5, 0.9, 5, 0, S.concrete);
        this._placeGeo(new THREE.CylinderGeometry(1, 1, 1, 24), mx, 0.92, mz, 4.6, 0.04, 4.6, 0, S.water, false);
        this._addCollider(mx - 4, mx + 4, 0, 0.9, mz - 4, mz + 4, 'wall');
        for (const [ox, oz] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) if (window.UrbanFPS.Foliage) { this._leafTree(mx + ox, mz + oz, rng, 'oak', 'dark'); this._addCollider(mx + ox - 0.3, mx + ox + 0.3, 0, 4, mz + oz - 0.3, mz + oz + 0.3, 'tree'); }
        this._sbHeli(mx + 10, 0, mz - 8, 2.2, true);
        for (const [x, z, r] of [[mx - 10, mz + 10, 0], [mx - 13, mz + 7, Math.PI / 2]]) this._buildSandbagBunker(x, z, r, 4);
        this._fAmmo(mx - 11, 0, mz + 12, true, Z, '버려진 탄약 상자');
        this._fCrate(mx - 7, 0, mz + 11, 0.9, Z, '방위군 보급 상자');
        for (let q = 0; q < 6; q++) this._sbBox(mx - 18 + q * 7, 0.3, mz + (q % 2 ? 20 : -20), 2.2, 0.45, 0.6, S.darkWood, { collide: true });
      } else if (k === 'collapsed') {
        this._buildCollapsedLot(mx - 10, mz - 10, rng);
        this._buildCollapsedLot(mx + 10, mz + 8, rng);
        for (let q = 0; q < 6; q++) this._buildDebrisPile(mx + (rng() - 0.5) * 36, mz + (rng() - 0.5) * 36, rng, q % 2 === 0);
        // 반쯤 남은 빌딩 뼈대 (층 바닥 몇 장)
        for (let f = 1; f <= 4; f++) this._sbBox(mx + 12, f * 3.6 - 0.15, mz - 12, 16 - f * 2, 0.3, 14, S.concrete, { collide: true, walkable: true });
        for (const [ox, oz] of [[5, -18], [19, -18], [5, -6], [19, -6]]) this._sbBox(mx + ox, 7, mz + oz, 0.6, 14 - (ox > 10 ? 4 : 0), 0.6, S.concrete, { collide: true });
        this._addRamp(mx + 4.3, mz - 12, 1.4, 8, 0, 3.6, 'z', -1, S.concrete);
        this._zf(mx + 12, 3.61, mz - 12, Z);
        this._zf(mx + 12, 7.21, mz - 12, Z);
        this._fCrate(mx + 13, 3.6, mz - 10, 0.8, Z, '잔해 속 상자');
      } else if (k === 'parking') {
        this._sbBox(mx, 0.035, mz, bw, 0.05, bd, S.asphalt, nl);
        for (let q = 0; q < 10; q++) for (const pz of [mz - 10, mz + 10]) this._sbBox(mx - bw / 2 + 4 + q * (bw - 8) / 9, 0.064, pz, 0.12, 0.005, 5, S.white, nl);
        for (let q = 0; q < 12; q++) { const burnt = rng() < 0.4; this._buildAbandonedCar(mx - bw / 2 + 5 + rng() * (bw - 10), mz + (q % 2 ? -10 : 10) + (rng() - 0.5) * 3, (rng() < 0.5 ? 0 : Math.PI) + (rng() - 0.5) * 0.5, burnt ? 0x1f1c1a : [0x7a1f1f, 0x1f3a5f, 0x2e2e2e, 0xb8b8b0][q % 4]); }
        this._buildBurntBus(mx, mz, false);
      }
    }
    // 거리: 불탄 차 · 버스 · 바리케이드 · 잔해 · 검문소
    const carCols = [0x1f1c1a, 0x1f1c1a, 0x7a1f1f, 0x2e2e2e, 0xb8b8b0, 0x1f3a5f];
    for (const z of ZS) for (let x = cx0 + 6; x < cx1 - 6; x += 12 + rng() * 18) {
      if (XS.some((q) => Math.abs(q - x) < 9)) continue;
      const v = (rng() < 0.5 ? -1 : 1) * (2 + rng() * 3);
      this._buildAbandonedCar(x, z + v, (v > 0 ? Math.PI / 2 : -Math.PI / 2) + (rng() - 0.5) * 1.0, carCols[Math.floor(rng() * carCols.length)]);
    }
    for (const x of XS) for (let z = cz0 + 6; z < cz1 - 6; z += 14 + rng() * 20) {
      if (ZS.some((q) => Math.abs(q - z) < 9)) continue;
      const v = (rng() < 0.5 ? -1 : 1) * (2 + rng() * 3);
      if (rng() < 0.08) { this._buildBurntBus(x + v, z, true); continue; }
      this._buildAbandonedCar(x + v, z, (v > 0 ? 0 : Math.PI) + (rng() - 0.5) * 1.0, carCols[Math.floor(rng() * carCols.length)]);
    }
    for (let q = 0; q < 14; q++) {
      const onX = rng() < 0.5;
      const x = onX ? cx0 + 20 + rng() * (cx1 - cx0 - 40) : XS[Math.floor(rng() * 4)] + (rng() - 0.5) * 8;
      const z = onX ? ZS[Math.floor(rng() * 4)] + (rng() - 0.5) * 8 : cz0 + 20 + rng() * (cz1 - cz0 - 40);
      this._buildDebrisPile(x, z, rng, rng() < 0.3);
    }
    // 방위군 검문소 (교차로 하나)
    const ckx = 390, ckz = -320;
    for (const [ox, oz, along] of [[-5, -9, false], [5, -9, false], [-9, 5, true], [-9, -5, true]]) this._buildJerseyBarrier(ckx + ox, ckz + oz, along);
    this._buildSandbagBunker(ckx + 8, ckz + 8, 0, 4);
    this._buildMilitaryTruck(ckx + 4, ckz + 3, 0.6);
    this._buildHedgehogs(ckx - 3, ckz + 9, rng);
    this._fAmmo(ckx + 6, 0, ckz + 9.5, true, Z, '검문소 탄약 상자');
    this._fCrate(ckx + 10, 0, ckz + 6, 0.9, Z, '검문소 보급 상자');
    this._sbPoliceCar(320, -395, 0.8);
    this._sbPoliceCar(323, -385, 2.2);
    // 꺼진 가로등
    for (const z of ZS) for (let x = cx0 + 14; x < cx1; x += 34) for (const s of [-1, 1]) {
      if (XS.some((q) => Math.abs(q - x) < 10)) continue;
      const lz = z + s * (RW / 2 + 0.6);
      this._sbBox(x, 3.6, lz, 0.16, 7.2, 0.16, S.trimDark, { collide: true });
      this._sbBox(x, 7.1, lz - s * 1.0, 0.14, 0.12, 2.0, S.trimDark, { raycast: false });
    }
  };

  // 고층 빌딩: 1층(4.6m)은 들어갈 수 있는 상가 · 로비, 그 위는 통짜 외벽
  P._sbHighrise = function (x, z, w, d, h, mat, kind, rng, sideZ, sideX) {
    const S = this._sbM, Z = 'city';
    const GF = 4.6;
    const dz = sideZ || 's', dx = sideX || 'e';
    const doors = kind === 'lobby' ? [{ s: 'n', o: 0, w: 2.4 }, { s: 's', o: 0, w: 2.4 }, { s: 'e', o: 0, w: 2.0 }, { s: 'w', o: 0, w: 2.0 }] : [{ s: dz, o: (dx === 'e' ? 1 : -1) * (w / 4), w: 1.8 }, { s: dx, o: 0, w: 1.4 }];
    const b = this._sbBld({ x, z, w, d, fh: GF, wall: S.granite, inner: S.paint[Math.floor(rng() * 6)], floor: S.tile, doors, shop: { side: kind === 'lobby' ? 's' : dz, step: 4.2, w: 3.2 }, win: { step: 4.2, w: 2.6, y0: 0.6, y1: 3.4 }, roof: false, mm: '#334155' });
    // 윗부분
    const uh = h - GF;
    this._sbBox(x, GF + uh / 2, z, w + 0.6, uh, d + 0.6, mat, { collide: true, cover: false });
    this._sbBox(x, GF + 0.1, z, w + 1.4, 0.4, d + 1.4, S.concrete, { raycast: false });
    this._sbBox(x, h + 0.25, z, w + 0.9, 0.5, d + 0.9, S.concrete, { raycast: false });
    // 옥상: 냉방기 · 물탱크
    for (let q = 0; q < 3; q++) this._sbBox(x + (rng() - 0.5) * (w - 6), h + 1.1, z + (rng() - 0.5) * (d - 6), 2.4, 1.2, 1.6, S.steel, { raycast: false });
    if (rng() < 0.6) { this._placeGeo(new THREE.CylinderGeometry(1.6, 1.6, 3, 12), x + w * 0.25, h + 3.5, z - d * 0.25, 1, 1, 1, 0, S.darkWood); for (const [ox, oz] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) this._sbBox(x + w * 0.25 + ox, h + 1.25, z - d * 0.25 + oz, 0.15, 2, 0.15, S.trimDark, { raycast: false }); }
    // 1층 실내
    const y = b.fy(0);
    const ix0 = b.x0 + 0.6, ix1 = b.x1 - 0.6, iz0 = b.z0 + 0.6, iz1 = b.z1 - 0.6;
    if (kind === 'lobby') {
      this._fCounter(x, y, z - 2, 4, true, Z, '로비 안내 데스크', 'desk');
      for (const ox of [-3, 3]) this._sbBox(x + ox, y + 1.3, b.z0 + 0.2, 1.8, 2.6, 0.1, S.chrome, { raycast: false });
      for (const [ox, oz] of [[-w / 3, -d / 3], [w / 3, d / 3], [w / 3, -d / 3]]) this._fCrate(x + ox, y, z + oz, 0.8, Z, '사무용품 상자', 'boxes');
      this._sbBox(x - w / 3, y + 0.4, z + d / 3, 0.8, 0.8, 0.8, S.pot, { collide: true });
      this._zfRect(ix0, iz0, ix1, iz1, y + 0.01, 3, Z, rng);
      return;
    }
    const zf = dz === 's' ? iz1 - 1.5 : iz0 + 1.5; // 가게 앞쪽
    const zb = dz === 's' ? iz0 + 0.4 : iz1 - 0.4; // 가게 안쪽 벽
    if (kind === 'store' || kind === 'hardware') {
      this._fCounter(x - (dx === 'e' ? 1 : -1) * w / 4, y, zf, 2.4, true, Z, kind === 'store' ? '편의점 계산대' : '철물점 계산대');
      for (const ox of [-w / 4, 0, w / 4]) this._fShelf(x + ox, y, z, Math.min(8, d - 8), false, Z, kind === 'store' ? '편의점 진열대' : '철물점 공구 진열대', kind === 'store' ? 'martshelf' : 'toolcab', 1.8);
      this._fShelf(x, y, zb, w - 4, true, Z, '벽면 선반', 'shelf', 2.2);
    } else if (kind === 'pharmacy') {
      this._fCounter(x, y, zf - (dz === 's' ? 2 : -2), 4, true, Z, '약국 계산대');
      this._fShelf(x, y, zb, w - 4, true, Z, '약국 의약품 선반', 'medcab', 2.2);
      this._fShelf(x - w / 4, y, z, Math.min(6, d - 8), false, Z, '건강식품 진열대', 'martshelf', 1.6);
    } else if (kind === 'cafe') {
      this._fCounter(x, y, zb + (dz === 's' ? 1.6 : -1.6), 5, true, Z, '카페 계산대');
      this._sbBox(x + w / 3, y + 1.0, zb, 1.6, 2.0, 0.8, S.steel, { collide: true });
      this._zc(x + w / 3, y + 1.0, zb + (dz === 's' ? 0.4 : -0.4), 'fridge', '카페 냉장고', Z);
      for (const [ox, oz] of [[-w / 4, 0], [w / 4, 0], [0, (dz === 's' ? 3 : -3)]]) this._fTable(x + ox, y, z + oz, 1.0, 1.0);
    } else if (kind === 'gunshop') {
      this._fCounter(x, y, z, w - 6, true, Z, '총포사 진열 계산대');
      for (const ox of [-w / 3, 0, w / 3]) this._fGunrack(x + ox, y, zb, true, dz === 's' ? 1 : -1, Z, '총포사 진열대');
      this._fAmmo(x - w / 4, y, zf, true, Z, '총포사 탄약 상자');
      this._fShelf(dx === 'e' ? ix0 + 0.4 : ix1 - 0.4, y, z, Math.min(6, d - 8), false, Z, '사냥용품 진열대', 'shelf', 2.0);
    } else {
      for (const [ox, oz] of [[-w / 4, -d / 5], [w / 4, -d / 5], [-w / 4, d / 5], [w / 4, d / 5]]) this._fDesk(x + ox, y, z + oz, true, 1, Z, '사무실 책상');
      this._fShelf(x, y, zb, Math.min(6, w - 4), true, Z, '서류 캐비닛', 'drawer', 2.0);
    }
    this._zfRect(ix0 + 1, Math.min(zf, z), ix1 - 1, Math.max(zf, z), y + 0.01, 2, Z, rng);
  };

  // =====================================================================
  // 남서: 블랙록 교도소 (높은 담 · 감시탑 · 2층 감방동 3 · 관리동/무기고 · 운동장)
  // =====================================================================
  P._sbPrison = function (rng) {
    const S = this._sbM, Z = 'prison';
    const px0 = -500, px1 = -255, pz0 = 255, pz1 = 500, gx = -377;
    this._sbOccMark(px0 - 6, pz0 - 6, px1 + 6, pz1 + 6);
    // 담 (6m) + 철조망
    const wallRun = (a, b, f, alongX, gaps) => {
      for (const [p, q] of splitSpans(a, b, gaps, 6)) {
        if (alongX) this._sbBox((p + q) / 2, 3, f, q - p, 6, 0.8, S.prisonWall, { collide: true, cover: true, minimap: true, minimapColor: '#9ca3af' });
        else this._sbBox(f, 3, (p + q) / 2, 0.8, 6, q - p, S.prisonWall, { collide: true, cover: true, minimap: true, minimapColor: '#9ca3af' });
        if (alongX) this._sbBox((p + q) / 2, 6.25, f, q - p, 0.5, 0.5, S.bars, { raycast: false }); else this._sbBox(f, 6.25, (p + q) / 2, 0.5, 0.5, q - p, S.bars, { raycast: false });
      }
    };
    wallRun(px0, px1, pz0, true, [gx]); wallRun(px0, px1, pz1, true); wallRun(pz0, pz1, px0, false); wallRun(pz0, pz1, px1, false);
    // 정문 (반쯤 열린 철문) · 경비 초소
    this._sbBox(gx + 7, 2.2, pz0 - 0.8, 6, 4.4, 0.2, S.bars, { collide: true });
    this._sbBox(gx - 4, 3, pz0 + 8, 3, 3, 3, S.prisonWall, { collide: true });
    this._sbPlain(gx, 7.2, pz0 - 0.6, 12, 1.4, 0.12, this._sbSignMat('블랙록 주립 교도소', '#3a3a3a', '#f0ece0'));
    this._sbRuralRoad(gx, HWY + 9, gx, pz0, 10);
    this._sbBox(gx, 0.025, (pz0 + pz1) / 2, 10, 0.04, pz1 - pz0 - 4, S.asphalt, { raycast: false, castShadow: false });
    for (const pz of [320, 395]) this._sbBox((px0 + px1) / 2, 0.026, pz, px1 - px0 - 4, 0.04, 6, S.asphalt, { raycast: false, castShadow: false });
    // 바깥 주차장 · 부서진 호송 버스
    this._sbBox(-430, 0.03, 238, 60, 0.05, 20, S.asphalt, { walkable: true, raycast: false, castShadow: false });
    this._sbOccMark(-462, 226, -398, 250);
    for (let k = 0; k < 8; k++) if (rng() < 0.75) this._buildAbandonedCar(-455 + k * 7, 238 + (rng() - 0.5) * 2, rng() < 0.5 ? 0 : Math.PI, [0x2e2e2e, 0xb8b8b0, 0x1f3a5f, 0x1f1c1a][k % 4]);
    this._sbBus(gx - 12, pz0 - 14, 0.7, 0xdcdcd6, false);
    this._sbPoliceCar(gx + 9, pz0 - 12, 2.6);
    // 감시탑
    for (const [x, z] of [[px0 + 4, pz0 + 4], [px1 - 4, pz0 + 4], [px0 + 4, pz1 - 4], [px1 - 4, pz1 - 4], [px0 + 4, 377], [px1 - 4, 377], [gx, pz1 - 4]]) this._sbWatchtower(x, z, 9, S.prisonWall);
    // 관리동 (무기고 · 상황실)
    const ad = this._sbBld({ x: -440, z: 285, w: 34, d: 16, fh: 3.6, wall: S.prisonWall, inner: S.paint[1], floor: S.tile, doors: [{ s: 'e', o: 0, w: 1.6 }, { s: 'n', o: 8, w: 1.4 }], win: { step: 4, w: 1.2, y0: 1.3, y1: 2.3 }, mm: '#6b7280' });
    const ay = ad.fy(0);
    this._sbPart(false, -440, ad.z0, ad.z1, ay, 3.44, [hDoor(288, 1.2, ay, 2.3)], S.paint[1]);
    for (const ox of [-454, -451.4, -448.8, -446.2]) this._fGunrack(ox, ay, ad.z0 + 0.45, true, 1, Z, '교도소 무기고 거치대');
    for (const [ox, oz] of [[-454, 290], [-450, 290.5]]) this._fAmmo(ox, ay, oz, true, Z, '교도소 탄약 상자');
    this._fLockers(-441, ay, 290, 4, false, -1, Z, '교도관 장비함');
    this._fCrate(-445, ay, 291.5, 0.8, Z, '진압 장비 상자');
    for (const [ox, oz] of [[-434, 281], [-428, 281], [-434, 288]]) this._fDesk(ox, ay, oz, true, 1, Z, '상황실 책상');
    this._sbBox(-426, ay + 1.0, ad.z0 + 0.45, 4, 2.0, 0.5, S.black, { collide: true });
    this._sbBox(-428, ay + 0.6, 291.6, 1.6, 1.2, 0.5, S.cabWood, { collide: true });
    this._zc(-428, ay + 0.9, 291.3, 'drawer', '수감자 기록 서랍', Z);
    this._zfRect(-455, 280, -425, 290, ay + 0.01, 5, Z, rng);
    // 의무동 · 직원실
    const inf = this._sbBld({ x: -315, z: 285, w: 30, d: 14, fh: 3.6, wall: S.prisonWall, inner: S.paint[1], floor: S.tile, doors: [{ s: 'w', o: 0, w: 1.6 }, { s: 'n', o: -6, w: 1.4 }], win: { step: 4, w: 1.2, y0: 1.3, y1: 2.3 }, mm: '#6b7280' });
    const iy = inf.fy(0);
    this._sbPart(false, -312, inf.z0, inf.z1, iy, 3.44, [hDoor(285, 1.2, iy, 2.3)], S.paint[1]);
    for (const ox of [-327, -324, -318]) { this._sbBox(ox, iy + 0.35, 280, 0.95, 0.5, 2.0, S.bedding, { collide: true }); }
    this._fMedcart(-327, iy, 290, Z, '의무실 의료 카트');
    this._fMedcart(-320, iy, 290.5, Z, '의무실 의료 카트');
    this._sbBox(-314, iy + 1.2, 291.3, 1.4, 1.6, 0.4, S.enamel, { collide: true });
    this._zc(-314, iy + 1.4, 291.0, 'medcab', '의무실 약장', Z);
    this._fLockers(-301.2, iy, 283, 6, false, -1, Z, '교도관 사물함');
    this._sbBox(-306, iy + 0.95, 291.3, 0.86, 1.9, 0.7, S.steel, { collide: true });
    this._zc(-306, iy + 1.0, 291.0, 'fridge', '직원실 냉장고', Z);
    this._fTable(-306, iy, 285, 2.0, 1.0);
    this._zfRect(-328, 282, -302, 288, iy + 0.01, 4, Z, rng);
    // 감방동 3
    this._sbCellBlock(-440, 355, rng, 'A');
    this._sbCellBlock(-315, 355, rng, 'B');
    this._sbCellBlock(-440, 440, rng, 'C');
    // 운동장 (철망 · 농구장 · 벤치)
    this._sbChainFence(-342, 418, -288, 418, 0, 3.6, [-315]);
    this._sbChainFence(-342, 466, -288, 466, 0, 3.6);
    this._sbChainFence(-342, 418, -342, 466, 0, 3.6);
    this._sbChainFence(-288, 418, -288, 466, 0, 3.6);
    this._sbBox(-315, 0.03, 448, 28, 0.05, 15, S.asphalt, { raycast: false, castShadow: false });
    for (const ex of [-13, 13]) { this._sbBox(-315 + ex, 1.6, 448, 0.15, 3.2, 0.15, S.steel, { collide: true }); this._sbBox(-315 + ex * 0.94, 3.1, 448, 0.05, 1.0, 1.6, S.white, { raycast: false }); }
    for (let k = 0; k < 4; k++) this._sbBox(-335 + k * 6, 0.25, 425, 3, 0.45, 0.6, S.steel, { collide: true });
    this._sbBox(-300, 0.4, 428, 2, 0.4, 0.8, S.black, { collide: true });
    // 식당동
    const mh = this._sbBld({ x: -315, z: 485, w: 30, d: 14, fh: 3.6, wall: S.prisonWall, inner: S.paint[3], floor: S.tile, doors: [{ s: 'w', o: 0, w: 1.8 }, { s: 'n', o: 0, w: 1.8 }], win: { step: 4, w: 1.2, y0: 1.5, y1: 2.3, sides: ['n', 's'] }, mm: '#6b7280' });
    const my = mh.fy(0);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) this._fTable(-325 + c * 7, my, 481 + r * 3.2, 4.4, 1.0, S.steel);
    this._fCounter(-305, my, 485, 8, false, Z, '배식대 서랍', 'cabinet');
    this._sbBox(-301.4, my + 0.95, 481, 0.9, 1.9, 2.4, S.steel, { collide: true });
    this._zc(-301.8, my + 1.0, 481, 'fridge', '식당 냉장고', Z);
    this._fShelf(-303, my, 491.2, 4, true, Z, '식료품 선반', 'shelf', 2.0);
    this._zfRect(-327, 480, -310, 490, my + 0.01, 3, Z, rng);
    // 불탄 차 · 잔해
    this._buildAbandonedCar(-360, 330, 1.2, 0x1f1c1a);
    this._buildDebrisPile(-380, 400, rng, false);
    this.spawnPoints.push({ x: gx, y: 0, z: 320, isRooftop: false, zone: Z }, { x: gx, y: 0, z: 395, isRooftop: false, zone: Z }, { x: -315, y: 0, z: 440, isRooftop: false, zone: Z }, { x: -440, y: 0, z: 395, isRooftop: false, zone: Z });
  };

  // 2층 감방동 (가운데 복도/아트리움 · 양쪽 감방 11칸 × 2층 · 동쪽 끝 계단)
  P._sbCellBlock = function (cx, cz, rng, tag) {
    const S = this._sbM, Z = 'prison';
    const W = 46, D = 18, FH = 3.4, T = 0.4;
    const x0 = cx - W / 2, x1 = cx + W / 2, z0 = cz - D / 2, z1 = cz + D / 2;
    this._sbBox(cx, 0.08, cz, W + T, 0.16, D + T, S.concrete, { walkable: true, raycast: false, minimap: true, minimapColor: '#6b7280', castShadow: false });
    this.sbNoGrass.push({ x0: x0 - 1, x1: x1 + 1, z0: z0 - 1, z1: z1 + 1 });
    // 외벽 (좁은 창 · 양 끝 문)
    for (let f = 0; f < 2; f++) {
      const yb = f === 0 ? 0.16 : FH, hh = f === 0 ? FH - 0.16 : FH;
      const slits = [];
      for (let c = x0 + 3.3; c < x1 - 1; c += 3.4) slits.push(hWin(c, 0.5, yb + 1.7, yb + 2.7));
      this._sbWall(true, z0, x0 - T / 2, x1 + T / 2, yb, hh, slits, S.prisonWall, S.paint[0], T, -1);
      this._sbWall(true, z1, x0 - T / 2, x1 + T / 2, yb, hh, slits, S.prisonWall, S.paint[0], T, 1);
      this._sbWall(false, x0, z0 + T / 2, z1 - T / 2, yb, hh, f === 0 ? [hDoor(cz, 2.0, yb, 2.5)] : [], S.prisonWall, S.paint[0], T, -1);
      this._sbWall(false, x1, z0 + T / 2, z1 - T / 2, yb, hh, f === 0 ? [hDoor(cz + 5.5, 1.6, yb, 2.4)] : [], S.prisonWall, S.paint[0], T, 1);
    }
    this._sbBox(cx, 2 * FH + 0.12, cz, W + T, 0.24, D + T, S.concrete, { collide: true });
    this._sbBox(cx, 2 * FH - 0.005, cz, W, 0.01, D, S.ceiling, { raycast: false, castShadow: false });
    this._sbPlain(x0 - 0.3, 3.0, cz, 0.1, 1.0, 3, this._sbSignMat(`${tag}동`, '#3a3a3a', '#f0ece0', 256, 128));
    // 위층 바닥 (감방 + 복도 난간 통로 · 가운데는 뚫림)
    const cellW = 3.4, nC = 11, cs = x0 + 1.6, xe = cs + nC * cellW;
    const hx0 = xe + 2.6, hx1 = xe + 3.9, hz0 = cz - 2.7, hz1 = cz + 2.7;
    const slab = (ax, bx, az, bz) => {
      if (bx - ax < 0.05 || bz - az < 0.05) return;
      this._sbBox((ax + bx) / 2, FH - 0.1, (az + bz) / 2, bx - ax, 0.2, bz - az, S.concrete, { walkable: true, collide: true, tag: 'floor' });
      this._sbBox((ax + bx) / 2, FH - 0.205, (az + bz) / 2, bx - ax, 0.01, bz - az, S.ceiling, { raycast: false, castShadow: false });
    };
    slab(x0, xe, cz + 1.6, z1); slab(x0, xe, z0, cz - 1.6); slab(x0, cs, cz - 1.6, cz + 1.6);
    slab(xe, hx0, z0, z1); slab(hx1, x1, z0, z1); slab(hx0, hx1, z0, hz0); slab(hx0, hx1, hz1, z1);
    for (const s of [-1, 1]) {
      this._sbBox((cs + xe) / 2, FH + 1.0, cz + s * 1.6, xe - cs, 0.07, 0.07, S.bars, { raycast: false });
      this._sbBox((cs + xe) / 2, FH + 0.5, cz + s * 1.6, xe - cs, 1.0, 0.03, S.glass, { collide: true, raycast: false, castShadow: false });
      for (let x = cs; x <= xe; x += 1.2) this._sbBox(x, FH + 0.5, cz + s * 1.6, 0.04, 1.0, 0.04, S.bars, { raycast: false, castShadow: false });
    }
    this._sbBox(hx0 - 0.03, FH + 0.5, cz, 0.06, 1.0, hz1 - hz0, S.bars, { collide: true, raycast: false });
    this._sbBox((hx0 + hx1) / 2, FH + 0.5, hz1 + 0.03, hx1 - hx0, 1.0, 0.06, S.bars, { collide: true, raycast: false });
    // 계단 (남 → 북으로 오름)
    this._addRamp((hx0 + hx1) / 2, cz, 1.25, hz1 - hz0, 0.16, FH, 'z', -1, S.concrete);
    this._sbBox((hx0 + hx1) / 2, 0.16 + 0.75, cz - 1.35, 1.25, 1.5, 2.7, S.prisonWall, { collide: true });
    // 감방
    for (let f = 0; f < 2; f++) {
      const yb = f === 0 ? 0.16 : FH;
      for (const s of [-1, 1]) {
        const zf = cz + s * 3, zb = cz + s * (D / 2 - T / 2);
        const zm = (zf + zb) / 2, dl = Math.abs(zb - zf);
        for (let k = 0; k <= nC; k++) this._sbBox(cs + k * cellW, yb + (FH - (f === 0 ? 0.16 : 0)) / 2, zm, 0.16, FH - (f === 0 ? 0.16 : 0.2), dl, S.prisonWall, { collide: true });
        for (let k = 0; k < nC; k++) {
          const xa = cs + k * cellW + 0.08, xb = xa + cellW - 0.16;
          const dA = xa + 0.25, dB = xa + 1.25; // 열린 감방 문
          // 쇠창살 (충돌은 문 자리 빼고 판 하나)
          for (let bx2 = xa + 0.1; bx2 < xb; bx2 += 0.2) { if (bx2 > dA && bx2 < dB) continue; this._sbBox(bx2, yb + 1.3, zf, 0.035, 2.6, 0.035, S.bars, { raycast: false, castShadow: false }); }
          this._sbBox((xa + xb) / 2, yb + 2.62, zf, xb - xa, 0.08, 0.08, S.bars, { raycast: false, castShadow: false });
          this._sbBox((dB + xb) / 2, yb + 1.3, zf, xb - dB, 2.6, 0.06, S.glass, { collide: true, raycast: false, castShadow: false });
          this._sbBox((xa + dA) / 2, yb + 1.3, zf, dA - xa, 2.6, 0.06, S.glass, { collide: true, raycast: false, castShadow: false });
          this._sbBox(dB, yb + 1.3, zf + s * 0.45, 0.035, 2.6, 0.9, S.bars, { raycast: false, castShadow: false });
          // 침대 · 변기 · 선반
          const ccx = (xa + xb) / 2;
          this._sbBox(ccx - 0.8, yb + 0.45, zb - s * 1.1, 0.85, 0.12, 2.0, S.steel, { collide: true });
          this._sbBox(ccx - 0.8, yb + 0.56, zb - s * 1.1, 0.8, 0.1, 1.9, S.paperW, { raycast: false });
          this._sbBox(ccx + 0.95, yb + 0.25, zb - s * 0.45, 0.5, 0.5, 0.55, S.chrome, { collide: true });
          if (rng() < 0.32) { this._sbBox(ccx + 0.9, yb + 1.5, zb - s * 0.2, 0.9, 0.1, 0.35, S.steel, { raycast: false }); this._zc(ccx + 0.9, yb + 1.5, zb - s * 0.35, 'drawer', '감방 사물함', Z); }
          if (rng() < 0.3) this._zf(ccx + 0.3, yb + 0.01, zf + s * 1.2, Z);
          if (rng() < 0.12) this._sbBox(ccx, yb + 0.012, zm, 1.2, 0.004, 1.2, S.blood, { raycast: false, castShadow: false });
        }
      }
    }
    // 동쪽 끝: 교도관 초소
    this._fDesk(xe + 1.5, 0.16, z1 - 2, true, -1, Z, `${tag}동 교도관 책상`);
    this._fLockers(x1 - 0.5, 0.16, z0 + 2.4, 4, false, -1, Z, '교도관 사물함');
    this._zfRect(cs + 1, cz - 1.2, xe - 1, cz + 1.2, 0.17, 4, Z, rng);
    this._zfRect(cs + 1, cz + 1.8, xe - 1, cz + 2.8, FH + 0.01, 2, Z, rng);
  };
})();
