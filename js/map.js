window.UrbanFPS = window.UrbanFPS || {};

(function () {
  // ---------- Deterministic RNG (same city layout every session) ----------
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Uniform spatial hash for colliders / walkables / ray boxes ----------
  const GRID_ORIGIN = -264;
  const GRID_CELL = 8;
  const GRID_N = 66;
  const EMPTY = [];

  function gIdx(v) {
    const i = Math.floor((v - GRID_ORIGIN) / GRID_CELL);
    return i < 0 ? 0 : i >= GRID_N ? GRID_N - 1 : i;
  }

  class SpatialGrid {
    constructor() {
      this.cells = new Array(GRID_N * GRID_N);
      this.stamp = 1;
    }
    insert(item) {
      const x0 = gIdx(item.minX), x1 = gIdx(item.maxX);
      const z0 = gIdx(item.minZ), z1 = gIdx(item.maxZ);
      for (let ix = x0; ix <= x1; ix++) {
        for (let iz = z0; iz <= z1; iz++) {
          const k = ix * GRID_N + iz;
          (this.cells[k] || (this.cells[k] = [])).push(item);
        }
      }
    }
    // 동적 구조물 제거용
    remove(item) {
      const x0 = gIdx(item.minX), x1 = gIdx(item.maxX);
      const z0 = gIdx(item.minZ), z1 = gIdx(item.maxZ);
      for (let ix = x0; ix <= x1; ix++) {
        for (let iz = z0; iz <= z1; iz++) {
          const arr = this.cells[ix * GRID_N + iz];
          if (!arr) continue;
          const i = arr.indexOf(item);
          if (i >= 0) arr.splice(i, 1);
        }
      }
    }
    cellAt(x, z) {
      return this.cells[gIdx(x) * GRID_N + gIdx(z)] || EMPTY;
    }
    query(minX, maxX, minZ, maxZ, out) {
      out.length = 0;
      const s = ++this.stamp;
      const x0 = gIdx(minX), x1 = gIdx(maxX);
      const z0 = gIdx(minZ), z1 = gIdx(maxZ);
      for (let ix = x0; ix <= x1; ix++) {
        for (let iz = z0; iz <= z1; iz++) {
          const list = this.cells[ix * GRID_N + iz];
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const it = list[i];
            if (it._qs !== s) {
              it._qs = s;
              out.push(it);
            }
          }
        }
      }
      return out;
    }
  }

  // Day / Dusk / Night palettes for smooth transitions
  const PALETTE = {
    day: { sky: 0x777d85, fog: 0.0045, hemi: 0.85, hemiCol: 0xd2d7de, sun: 0.92, sunCol: 0xeef1f5, sunPos: [85, 140, 60] },
    dusk: { sky: 0x7d5248, fog: 0.006, hemi: 0.48, hemiCol: 0xd99a74, sun: 0.62, sunCol: 0xff9b5c, sunPos: [170, 45, 40] },
    night: { sky: 0x0b1018, fog: 0.0082, hemi: 0.22, hemiCol: 0x3a4a66, sun: 0.14, sunCol: 0x8ea6d8, sunPos: [-70, 150, -90] }
  };

  const GROUND_ENTRY = { ground: true };

  // ---------- City layout (3×3 city blocks ≈ half the area of the old 4×4 layout) ----------
  const MAP_HALF = 164;            // 328m × 328m
  const BLOCKS = [-100, 0, 100];   // city block centers (each block 74m × 74m)
  const ROADS = [-50, 50];         // inner avenues (26m wide)
  const RING = 150;                // ring road center line
  const LINES = [-RING, ...ROADS, RING];
  window.UrbanFPS.PLAYER_SPAWN = { x: 0, z: 50 };

  // ---------- 맵 선택 (메뉴에서 고르면 저장 후 새로고침) ----------
  let MAP_THEME = 'city';
  try {
    const v = localStorage.getItem('urbanops-map');
    if (v === 'iraq' || v === 'afghan') MAP_THEME = 'iraq';
    else if (v === 'normandy') MAP_THEME = 'normandy';
  } catch (e) { /* 저장소 사용 불가 */ }
  window.UrbanFPS.MAP_THEME = MAP_THEME;
  // 노르망디: 해변 물가(상륙정 앞)에서 시작
  if (MAP_THEME === 'normandy') window.UrbanFPS.PLAYER_SPAWN = { x: 0, z: 113 };
  // 노르망디: 흐린 아침 하늘 · 바다 안개
  const PALETTE_NORMANDY = {
    day: { sky: 0x9aa3aa, fog: 0.0040, hemi: 0.82, hemiCol: 0xd6dce0, sun: 0.78, sunCol: 0xf2efe6, sunPos: [-60, 140, 90] },
    dusk: { sky: 0x7d6a62, fog: 0.0050, hemi: 0.5, hemiCol: 0xc8a890, sun: 0.6, sunCol: 0xf0a070, sunPos: [170, 40, 60] },
    night: { sky: 0x0b111c, fog: 0.0062, hemi: 0.24, hemiCol: 0x3d4a66, sun: 0.16, sunCol: 0x93a8d8, sunPos: [-70, 150, -90] }
  };
  const IQ_ROADS = [-90, 0, 90];   // 이라크 맵 도로 (가운데 = 아스팔트 간선도로, 바깥 = 흙길)
  // 이라크: 먼지 낀 옅은 하늘 · 강한 햇빛 · 모래 안개
  const PALETTE_IRAQ = {
    day: { sky: 0x8f9194, fog: 0.0036, hemi: 0.78, hemiCol: 0xe2d6c0, sun: 0.92, sunCol: 0xfbecd4, sunPos: [90, 150, 50] },
    dusk: { sky: 0x8e5c3c, fog: 0.0048, hemi: 0.5, hemiCol: 0xe0a070, sun: 0.7, sunCol: 0xff9a50, sunPos: [170, 40, 40] },
    night: { sky: 0x0c1220, fog: 0.006, hemi: 0.24, hemiCol: 0x3d4a66, sun: 0.16, sunCol: 0x93a8d8, sunPos: [-70, 150, -90] }
  };

  window.UrbanFPS.UrbanMap = class UrbanMap {
    constructor(scene) {
      this.scene = scene;
      this.colliders = [];
      this.walkableSurfaces = [];
      this.raycastTargets = []; // legacy (unused: use map.raycast / map.isSegmentBlocked)
      this.coverPoints = [];
      this.spawnPoints = [];
      this.supplyDropZones = [];
      this.buildingBlocks2D = [];
      this.buildings = [];

      this.streetLights = [];
      this.nightPointLights = [];
      this.m2Emplacements = [];
      this.elevatorPanels = [];

      this.itemSpawnSpots = [];
      this.worldPickups = [];

      this.isNight = false;
      this.isNvg = false;
      this.nightBlend = 0; // 0 = day, 1 = night (smoothly animated)
      this.mapHalfSize = MAP_HALF;

      this.colliderBands = [];
      this.walkGrid = new SpatialGrid();
      this.rayGrid = new SpatialGrid();
      this._rayStamp = 1;
      this._qOut = [];
      this._hitAxis = 0;
      this._hitSign = 0;

      this._batches = new Map();
      this._matCache = {};
      this._labelCache = {};
      this._tmpM = new THREE.Matrix4();
      this._tmpQ = new THREE.Quaternion();
      this._tmpE = new THREE.Euler();
      this._tmpV = new THREE.Vector3();
      this._tmpS = new THREE.Vector3();
      this._colA = new THREE.Color();
      this._colB = new THREE.Color();

      this.geo = {
        unitBox: new THREE.BoxGeometry(1, 1, 1),
        trunk: new THREE.CylinderGeometry(0.16, 0.24, 1, 7).translate(0, 0.5, 0),
        crown: new THREE.IcosahedronGeometry(1, 0),
        cone: new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0),
        rubble: new THREE.DodecahedronGeometry(1, 0),
        drum: new THREE.CylinderGeometry(0.34, 0.34, 1.05, 12),
        manhole: new THREE.CylinderGeometry(0.48, 0.48, 0.03, 12)
      };

      this.rng = mulberry32(20261129);
      this.textures = this._createProceduralTextures();
      this.mats = this._createMaterials();

      this.theme = MAP_THEME;
      this.palette = this.theme === 'iraq' ? PALETTE_IRAQ : this.theme === 'normandy' ? PALETTE_NORMANDY : PALETTE;

      this._buildSkyAndLighting();
      if (this.theme === 'iraq') {
        this._buildIraqMap();
      } else if (this.theme === 'normandy') {
        this._buildNormandyMap();
      } else {
        this._defineDropZones();
        this._buildGroundAndDetails();
        this._buildCityPerimeterAndSkyline();
        this._buildCityBlocks();
        this._buildRoadCover();
        this._buildStreetlightsAndTrees();
        this._buildRoadSpawnPoints();
      }
      this._finalizeBatches();
      this._buildNavGrid();
    }

    // =====================================================================
    // Textures & materials
    // =====================================================================
    _createProceduralTextures() {
      const makeCanvasTex = (w, h, drawFn, repeatX = 1, repeatY = 1) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        drawFn(ctx, w, h);
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        return tex;
      };

      const asphalt = makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#2b2f35';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 8500; i++) {
          const v = 32 + Math.floor(Math.random() * 28);
          ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = 'rgba(12,14,18,0.28)';
          ctx.beginPath();
          ctx.arc(Math.random() * w, Math.random() * h, 14 + Math.random() * 22, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(12,14,17,0.65)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 12; i++) {
          ctx.beginPath();
          let x = Math.random() * w;
          let y = Math.random() * h;
          ctx.moveTo(x, y);
          for (let s = 0; s < 6; s++) {
            x += (Math.random() - 0.5) * 60;
            y += (Math.random() - 0.5) * 60;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }, 52, 52);

      const concrete = makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#7b8087';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 2500; i++) {
          const v = 104 + Math.floor(Math.random() * 34);
          ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.strokeStyle = 'rgba(50,54,60,0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, w, h);
      }, 4, 4);

      const interiorWall = makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#6c7178';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 1600; i++) {
          const v = 96 + Math.floor(Math.random() * 24);
          ctx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
        }
        ctx.fillStyle = '#4c5158';
        ctx.fillRect(0, h - 20, w, 20);
      }, 1, 1);

      const brickWall = makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#68483e';
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 16) {
          const offset = (y / 16) % 2 === 0 ? 0 : 16;
          ctx.fillStyle = 'rgba(35,24,20,0.35)';
          ctx.fillRect(0, y, w, 2);
          for (let x = offset; x < w; x += 32) {
            const t = Math.random() * 18 - 9;
            ctx.fillStyle = `rgb(${104 + t},${72 + t * 0.6},${62 + t * 0.5})`;
            ctx.fillRect(x + 1, y + 2, 30, 13);
          }
        }
      }, 2, 2);

      const crate = makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#785a38';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#4a351e';
        ctx.lineWidth = 14;
        ctx.strokeRect(7, 7, w - 14, h - 14);
        ctx.beginPath();
        ctx.moveTo(14, 14);
        ctx.lineTo(w - 14, h - 14);
        ctx.moveTo(w - 14, 14);
        ctx.lineTo(14, h - 14);
        ctx.stroke();
      }, 1, 1);

      const grass = makeCanvasTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#3d5a2e';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 1400; i++) {
          const g = 70 + Math.floor(Math.random() * 40);
          ctx.fillStyle = `rgb(${40 + Math.floor(Math.random() * 20)},${g},${30 + Math.floor(Math.random() * 15)})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
      }, 3, 3);

      return { asphalt, concrete, interiorWall, brickWall, crate, grass };
    }

    _createMaterials() {
      const t = this.textures;
      const M = (p) => new THREE.MeshStandardMaterial(p);
      return {
        floor: M({ map: t.concrete, color: 0x676c73, roughness: 0.9 }),
        stair: M({ color: 0x52575e, roughness: 0.85 }),
        sidewalk: M({ map: t.concrete, roughness: 0.9 }),
        walls: {
          concrete: M({ map: t.interiorWall, roughness: 0.85 }),
          brick: M({ map: t.brickWall, roughness: 0.88 }),
          tower: M({ map: t.concrete, color: 0x565e69, roughness: 0.78 }),
          glass: M({ map: t.concrete, color: 0x3e5568, roughness: 0.4, metalness: 0.4 }),
          beige: M({ map: t.concrete, color: 0xb3a58a, roughness: 0.86 }),
          white: M({ map: t.concrete, color: 0xc4c8ce, roughness: 0.84 }),
          darkBrick: M({ map: t.brickWall, color: 0x8d7a70, roughness: 0.9 }),
          school: M({ map: t.brickWall, color: 0xb88c72, roughness: 0.86 }),
          mart: M({ map: t.concrete, color: 0x738599, roughness: 0.82 }),
          perimeter: M({ map: t.concrete, color: 0x52575e, roughness: 0.9 })
        },
        wood: M({ color: 0x6b4c30, roughness: 0.78 }),
        metal: M({ color: 0x3b424c, roughness: 0.5, metalness: 0.5 }),
        cloth: M({ color: 0x46525e, roughness: 0.9 }),
        board: M({ color: 0x224231, roughness: 0.85 }),
        boxRed: M({ color: 0x9c4221, roughness: 0.8 }),
        boxBlue: M({ color: 0x2b6cb0, roughness: 0.8 }),
        barrier: M({ map: t.concrete, color: 0x9ca3af, roughness: 0.92 }),
        crate: M({ map: t.crate, roughness: 0.85 }),
        sandbag: M({ color: 0x8f805e, roughness: 0.95 }),
        rubble: M({ color: 0x5c6066, roughness: 0.95 }),
        hedge: M({ color: 0x2f4a26, roughness: 0.95 }),
        grass: M({ map: t.grass, roughness: 0.98 }),
        trunk: M({ color: 0x4a3426, roughness: 0.95 }),
        leaves: M({ color: 0x3c5e2c, roughness: 0.9 }),
        leavesDark: M({ color: 0x2c4a24, roughness: 0.9 }),
        leavesAutumn: M({ color: 0x8a6a2a, roughness: 0.9 }),
        conifer: M({ color: 0x23402a, roughness: 0.92 }),
        pole: M({ color: 0x2a2f36, metalness: 0.65, roughness: 0.45 }),
        bulb: M({ color: 0xe2e8f0, emissive: 0x000000 }),
        stripe: M({ color: 0xc9a035, roughness: 0.85 }),
        white: M({ color: 0xcbd5e1, roughness: 0.88 }),
        manhole: M({ color: 0x35393e, metalness: 0.7, roughness: 0.6 }),
        skyline: M({ color: 0x454b54, roughness: 0.95 }),
        elevPanel: M({ color: 0xfacc15, emissive: 0x6b5200, roughness: 0.5 }),
        elevShaft: M({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 }),
        water: M({ color: 0x3b6e8f, roughness: 0.2, metalness: 0.3 })
      };
    }

    _mat(color, roughness = 0.8, metalness = 0.1) {
      const k = `${color}_${roughness}_${metalness}`;
      if (!this._matCache[k]) {
        this._matCache[k] = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      }
      return this._matCache[k];
    }

    // =====================================================================
    // Static geometry batching (merges thousands of boxes into few draw calls)
    // =====================================================================
    _batch(geometry, matrix, material, castShadow = true) {
      const e = matrix.elements;
      const chunkX = Math.floor((e[12] + 264) / 110);
      const chunkZ = Math.floor((e[14] + 264) / 110);
      const key = `${material.uuid}|${castShadow ? 1 : 0}|${chunkX},${chunkZ}`;
      let b = this._batches.get(key);
      if (!b) {
        b = { material, castShadow, items: [] };
        this._batches.set(key, b);
      }
      b.items.push({ g: geometry, m: matrix.clone() });
    }

    _batchBox(x, y, z, w, h, d, material, castShadow = true) {
      this._tmpM.makeScale(w, h, d).setPosition(x, y, z);
      this._batch(this.geo.unitBox, this._tmpM, material, castShadow);
    }

    _finalizeBatches() {
      const v = new THREE.Vector3();
      const n = new THREE.Vector3();
      const nm = new THREE.Matrix3();
      for (const b of this._batches.values()) {
        let vCount = 0;
        let iCount = 0;
        for (const it of b.items) {
          const pc = it.g.attributes.position.count;
          vCount += pc;
          iCount += it.g.index ? it.g.index.count : pc;
        }
        const pos = new Float32Array(vCount * 3);
        const nor = new Float32Array(vCount * 3);
        const uv = new Float32Array(vCount * 2);
        const idx = new Uint32Array(iCount);
        let vo = 0;
        let io = 0;
        for (const it of b.items) {
          const g = it.g;
          const P = g.attributes.position;
          const N = g.attributes.normal;
          const U = g.attributes.uv;
          nm.getNormalMatrix(it.m);
          for (let i = 0; i < P.count; i++) {
            v.fromBufferAttribute(P, i).applyMatrix4(it.m);
            const o3 = (vo + i) * 3;
            pos[o3] = v.x; pos[o3 + 1] = v.y; pos[o3 + 2] = v.z;
            if (N) {
              n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
              nor[o3] = n.x; nor[o3 + 1] = n.y; nor[o3 + 2] = n.z;
            }
            if (U) {
              uv[(vo + i) * 2] = U.getX(i);
              uv[(vo + i) * 2 + 1] = U.getY(i);
            }
          }
          if (g.index) {
            const I = g.index.array;
            for (let k = 0; k < I.length; k++) idx[io + k] = I[k] + vo;
            io += I.length;
          } else {
            for (let k = 0; k < P.count; k++) idx[io + k] = vo + k;
            io += P.count;
          }
          vo += P.count;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        geo.setIndex(new THREE.BufferAttribute(idx, 1));
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, b.material);
        mesh.castShadow = b.castShadow;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        this.scene.add(mesh);
      }
      this._batches.clear();
    }

    // Bake a temporary THREE.Group (vehicle etc.) into static batches + ray boxes
    _bakeGroup(group, raycast = true) {
      group.updateMatrixWorld(true);
      group.traverse((o) => {
        if (!o.isMesh) return;
        this._batch(o.geometry, o.matrixWorld, o.material, true);
        if (raycast && !o.userData.noRay) this._addRayMesh(o);
      });
    }

    // =====================================================================
    // Ray boxes (custom fast raycasting through spatial grid)
    // =====================================================================
    _addRayAABB(minX, maxX, minY, maxY, minZ, maxZ) {
      const e = { minX, maxX, minY, maxY, minZ, maxZ, inv: null, _rs: 0 };
      this.rayGrid.insert(e);
      return e;
    }

    _addRayMesh(mesh) {
      const g = mesh.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox;
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      bb.getSize(size);
      bb.getCenter(center);
      size.x = Math.max(size.x, 0.02);
      size.y = Math.max(size.y, 0.02);
      size.z = Math.max(size.z, 0.02);
      const local = new THREE.Matrix4().makeTranslation(center.x, center.y, center.z).scale(size);
      const world = mesh.matrixWorld.clone().multiply(local);
      const inv = world.clone().invert();
      const wb = bb.clone().applyMatrix4(mesh.matrixWorld);
      const e = {
        minX: wb.min.x, maxX: wb.max.x, minY: wb.min.y, maxY: wb.max.y, minZ: wb.min.z, maxZ: wb.max.z,
        inv: Float64Array.from(inv.elements), _rs: 0
      };
      this.rayGrid.insert(e);
    }

    _addRayOBBFromMatrix(worldMatrix) {
      // worldMatrix maps the unit box (-0.5..0.5) to world
      const inv = worldMatrix.clone().invert();
      const wb = new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)).applyMatrix4(worldMatrix);
      const e = {
        minX: wb.min.x, maxX: wb.max.x, minY: wb.min.y, maxY: wb.max.y, minZ: wb.min.z, maxZ: wb.max.z,
        inv: Float64Array.from(inv.elements), _rs: 0
      };
      this.rayGrid.insert(e);
      return e;
    }

    _slab(ox, oy, oz, dx, dy, dz, minX, maxX, minY, maxY, minZ, maxZ, maxT) {
      let tmin = -Infinity;
      let tmax = maxT;
      let axis = -1;
      let sign = 0;
      // X
      if (dx > -1e-12 && dx < 1e-12) {
        if (ox < minX || ox > maxX) return -1;
      } else {
        const inv = 1 / dx;
        let t1 = (minX - ox) * inv;
        let t2 = (maxX - ox) * inv;
        let sg = -1;
        if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; sg = 1; }
        if (t1 > tmin) { tmin = t1; axis = 0; sign = sg; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return -1;
      }
      // Y
      if (dy > -1e-12 && dy < 1e-12) {
        if (oy < minY || oy > maxY) return -1;
      } else {
        const inv = 1 / dy;
        let t1 = (minY - oy) * inv;
        let t2 = (maxY - oy) * inv;
        let sg = -1;
        if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; sg = 1; }
        if (t1 > tmin) { tmin = t1; axis = 1; sign = sg; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return -1;
      }
      // Z
      if (dz > -1e-12 && dz < 1e-12) {
        if (oz < minZ || oz > maxZ) return -1;
      } else {
        const inv = 1 / dz;
        let t1 = (minZ - oz) * inv;
        let t2 = (maxZ - oz) * inv;
        let sg = -1;
        if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; sg = 1; }
        if (t1 > tmin) { tmin = t1; axis = 2; sign = sg; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return -1;
      }
      if (axis < 0 || tmin < 0) return -1; // origin inside box or box behind -> ignore (like back-face culling)
      this._hitAxis = axis;
      this._hitSign = sign;
      return tmin;
    }

    _rayEntry(e, o, d, maxT) {
      const t = this._slab(o.x, o.y, o.z, d.x, d.y, d.z, e.minX, e.maxX, e.minY, e.maxY, e.minZ, e.maxZ, maxT);
      if (!e.inv) return t;
      // World AABB hit (or origin inside AABB) -> precise OBB test in local unit space
      if (t < 0) {
        const inside = o.x >= e.minX && o.x <= e.maxX && o.y >= e.minY && o.y <= e.maxY && o.z >= e.minZ && o.z <= e.maxZ;
        if (!inside) return -1;
      }
      const m = e.inv;
      const lox = m[0] * o.x + m[4] * o.y + m[8] * o.z + m[12];
      const loy = m[1] * o.x + m[5] * o.y + m[9] * o.z + m[13];
      const loz = m[2] * o.x + m[6] * o.y + m[10] * o.z + m[14];
      const ldx = m[0] * d.x + m[4] * d.y + m[8] * d.z;
      const ldy = m[1] * d.x + m[5] * d.y + m[9] * d.z;
      const ldz = m[2] * d.x + m[6] * d.y + m[10] * d.z;
      return this._slab(lox, loy, loz, ldx, ldy, ldz, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, maxT);
    }

    // Returns nearest environment hit {distance, point, normal} or null.  dir must be normalized.
    raycast(origin, dir, far = 360, anyHit = false) {
      let bestT = far;
      let best = null;
      let bestAxis = 1;
      let bestSign = 1;

      if (dir.y < -1e-6) {
        const t = -origin.y / dir.y;
        if (t > 0 && t < bestT) {
          bestT = t;
          best = GROUND_ENTRY;
          if (anyHit) return true;
        }
      }

      let ix = Math.floor((origin.x - GRID_ORIGIN) / GRID_CELL);
      let iz = Math.floor((origin.z - GRID_ORIGIN) / GRID_CELL);
      if (ix >= 0 && ix < GRID_N && iz >= 0 && iz < GRID_N) {
        const stepX = dir.x >= 0 ? 1 : -1;
        const stepZ = dir.z >= 0 ? 1 : -1;
        const adx = Math.abs(dir.x);
        const adz = Math.abs(dir.z);
        const tDeltaX = adx > 1e-9 ? GRID_CELL / adx : Infinity;
        const tDeltaZ = adz > 1e-9 ? GRID_CELL / adz : Infinity;
        let tMaxX = adx > 1e-9 ? ((GRID_ORIGIN + (ix + (stepX > 0 ? 1 : 0)) * GRID_CELL) - origin.x) / dir.x : Infinity;
        let tMaxZ = adz > 1e-9 ? ((GRID_ORIGIN + (iz + (stepZ > 0 ? 1 : 0)) * GRID_CELL) - origin.z) / dir.z : Infinity;
        const s = ++this._rayStamp;
        let tEnter = 0;
        const cells = this.rayGrid.cells;
        while (tEnter <= bestT) {
          const list = cells[ix * GRID_N + iz];
          if (list) {
            for (let i = 0; i < list.length; i++) {
              const e = list[i];
              if (e._rs === s) continue;
              e._rs = s;
              const t = this._rayEntry(e, origin, dir, bestT);
              if (t >= 0 && t < bestT) {
                bestT = t;
                best = e;
                bestAxis = this._hitAxis;
                bestSign = this._hitSign;
                if (anyHit) return true;
              }
            }
          }
          if (tMaxX < tMaxZ) {
            tEnter = tMaxX;
            tMaxX += tDeltaX;
            ix += stepX;
          } else {
            tEnter = tMaxZ;
            tMaxZ += tDeltaZ;
            iz += stepZ;
          }
          if (ix < 0 || ix >= GRID_N || iz < 0 || iz >= GRID_N) break;
        }
      }

      if (anyHit) return false;
      if (!best) return null;

      const point = new THREE.Vector3().copy(origin).addScaledVector(dir, bestT);
      const normal = new THREE.Vector3(0, 1, 0);
      if (best !== GROUND_ENTRY) {
        if (best.inv) {
          const m = best.inv;
          normal.set(m[bestAxis], m[4 + bestAxis], m[8 + bestAxis]).multiplyScalar(bestSign).normalize();
        } else {
          normal.set(0, 0, 0);
          normal.setComponent(bestAxis, bestSign);
        }
      }
      return { distance: bestT, point, normal };
    }

    isSegmentBlocked(from, to) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dz = to.z - from.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < 0.4) return false;
      this._tmpV.set(dx / dist, dy / dist, dz / dist);
      return this.raycast(from, this._tmpV, dist - 0.35, true) === true;
    }

    // =====================================================================
    // Sky, lighting, smooth day/night
    // =====================================================================
    _buildSkyAndLighting() {
      this.hemiLight = new THREE.HemisphereLight(0xd2d7de, this.theme === 'iraq' ? 0x6e5a40 : this.theme === 'normandy' ? 0x4a5038 : 0x3b3d40, 0.85);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xeef1f5, 0.92);
      this.sunLight.position.set(85, 140, 60);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 2048;
      this.sunLight.shadow.mapSize.height = 2048;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 420;
      // 그림자 카메라가 플레이어를 따라다니도록 범위를 좁혀 해상도 향상 (약 3배 선명)
      const d = 75;
      this.sunLight.shadow.normalBias = 0.03;
      this.scene.add(this.sunLight.target);
      this._shadowFocus = new THREE.Vector3(0, 0, 0);
      this.fogScale = 1;
      this.modeTint = null;
      this.modeTintAmt = 0;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0006;
      this.scene.add(this.sunLight);

      this.scene.background = new THREE.Color(this.palette.day.sky);
      this.scene.fog = new THREE.FogExp2(this.palette.day.sky, this.palette.day.fog);

      for (let i = 0; i < 6; i++) {
        const pl = new THREE.PointLight(0xffb85c, 0, 32, 1.4);
        this.scene.add(pl);
        this.nightPointLights.push(pl);
      }

      // Stars & moon for night
      const starPos = new Float32Array(900 * 3);
      for (let i = 0; i < 900; i++) {
        const th = Math.random() * Math.PI * 2;
        const ph = Math.random() * Math.PI * 0.45;
        const r = 520;
        starPos[i * 3] = Math.cos(th) * Math.sin(ph) * r;
        starPos[i * 3 + 1] = Math.cos(ph) * r * 0.6 + 60;
        starPos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
        color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0, depthWrite: false
      }));
      this.scene.add(this.stars);

      this.moon = new THREE.Mesh(
        new THREE.SphereGeometry(16, 18, 12),
        new THREE.MeshBasicMaterial({ color: 0xf1f5f9, fog: false, transparent: true, opacity: 0 })
      );
      this.moon.position.set(-230, 330, -340);
      this.scene.add(this.moon);

      this.applyAtmosphere();
    }

    setNightMode(isNight, instant = false) {
      this.isNight = isNight;
      if (instant) this.nightBlend = isNight ? 1 : 0;
      this.applyAtmosphere();
    }

    setNightVision(nvgOn) {
      this.isNvg = nvgOn;
      this.applyAtmosphere();
    }

    setThermal(on) {
      this.isThermal = on;
      this.applyAtmosphere();
    }

    // 그림자 카메라를 플레이어 주변으로 이동 (텍셀 단위로 스냅해 그림자 떨림 방지)
    updateShadowFocus(pos) {
      const texel = (75 * 2) / this.sunLight.shadow.mapSize.width;
      const fx = Math.round(pos.x / texel) * texel;
      const fz = Math.round(pos.z / texel) * texel;
      if (Math.abs(fx - this._shadowFocus.x) < 0.001 && Math.abs(fz - this._shadowFocus.z) < 0.001) return;
      this._shadowFocus.set(fx, 0, fz);
      this.sunLight.position.copy(this._shadowFocus).add(this._sunOffset);
      this.sunLight.target.position.copy(this._shadowFocus);
      this.sunLight.target.updateMatrixWorld();
    }

    // 모드별 분위기
    setModeAtmosphere(mode) {
      if (mode === 'zombie') {
        this.fogScale = 1.9;
        this.modeTint = new THREE.Color(0x4a4f3a);
        this.modeTintAmt = 0.45;
      } else if (mode === 'alien') {
        this.fogScale = 1.15;
        this.modeTint = new THREE.Color(0x5b3a7a);
        this.modeTintAmt = 0.5;
      } else if (mode === 'range') {
        this.fogScale = 0.28;
        this.modeTint = new THREE.Color(0x8fb4d9);
        this.modeTintAmt = 0.35;
      } else {
        this.fogScale = 1;
        this.modeTint = null;
        this.modeTintAmt = 0;
      }
      this.applyAtmosphere();
    }

    isTransitioning() {
      return this.nightBlend > 0.001 && this.nightBlend < 0.999;
    }

    getTimeLabel() {
      if (this.nightBlend <= 0.02) return 'DAYLIGHT';
      if (this.nightBlend >= 0.98) return 'NIGHT OPS';
      return this.isNight ? 'DUSK → NIGHT' : 'DAWN → DAY';
    }

    updateAtmosphere(dt) {
      const target = this.isNight ? 1 : 0;
      if (this.nightBlend !== target) {
        const step = dt / 7.0; // ~7 second sunset / sunrise
        this.nightBlend = target > this.nightBlend
          ? Math.min(target, this.nightBlend + step)
          : Math.max(target, this.nightBlend - step);
        this.applyAtmosphere();
      }
    }

    applyAtmosphere() {
      const b = this.nightBlend;
      let A, B, t;
      const PAL = this.palette || PALETTE;
      if (b < 0.5) { A = PAL.day; B = PAL.dusk; t = b * 2; } else { A = PAL.dusk; B = PAL.night; t = (b - 0.5) * 2; }
      const lerp = (x, y) => x + (y - x) * t;

      const sky = this._colA.setHex(A.sky).lerp(this._colB.setHex(B.sky), t);
      let fogD = lerp(A.fog, B.fog);
      let hemiI = lerp(A.hemi, B.hemi);
      let sunI = lerp(A.sun, B.sun);
      const hemiCol = new THREE.Color(A.hemiCol).lerp(new THREE.Color(B.hemiCol), t);
      const sunCol = new THREE.Color(A.sunCol).lerp(new THREE.Color(B.sunCol), t);

      if (this.isNvg) {
        const nvSky = new THREE.Color(0x628c6c).lerp(new THREE.Color(0x1f3d28), b);
        sky.copy(nvSky);
        fogD = 0.0045 + (0.0042 - 0.0045) * b;
        hemiI = 1.25 - 0.1 * b;
        hemiCol.setHex(b > 0.5 ? 0x88ffaa : 0xd2d7de);
        sunI = 0.92 - 0.37 * b;
      }

      // 열감지(백열): 환경은 차갑고 균일한 어두운 회색 → 체온을 가진 대상만 밝게 보이도록
      if (this.isThermal) {
        sky.setHex(0x262626);
        fogD = 0.0065;
        hemiI = 0.66;
        hemiCol.setHex(0x7a7a7a);
        sunI = 0.14;
      }
      // 모드별 대기 색 (좀비: 탁한 녹갈색 안개 / 외계인: 보랏빛 하늘)
      if (this.modeTint && !this.isNvg && !this.isThermal) {
        sky.lerp(this.modeTint, this.modeTintAmt);
        hemiCol.lerp(this.modeTint, this.modeTintAmt * 0.5);
      }
      this.scene.background.copy(sky);
      this.scene.fog.color.copy(sky);
      this.scene.fog.density = fogD * (this.fogScale || 1);
      this.hemiLight.intensity = hemiI;
      this.hemiLight.color.copy(hemiCol);
      this.sunLight.intensity = sunI;
      this.sunLight.color.copy(sunCol);
      this._sunOffset = this._sunOffset || new THREE.Vector3();
      this._sunOffset.set(lerp(A.sunPos[0], B.sunPos[0]), lerp(A.sunPos[1], B.sunPos[1]), lerp(A.sunPos[2], B.sunPos[2]));
      const f = this._shadowFocus || new THREE.Vector3();
      this.sunLight.position.copy(f).add(this._sunOffset);
      this.sunLight.target.position.copy(f);

      const starA = Math.max(0, Math.min(1, (b - 0.55) / 0.45));
      this.stars.material.opacity = starA * (this.isNvg ? 0.5 : 1);
      this.moon.material.opacity = starA;
      this.stars.visible = starA > 0.01 && !this.isThermal;
      this.moon.visible = starA > 0.01 && !this.isThermal;

      const lampOn = b > 0.45;
      this.mats.bulb.emissive.setHex(lampOn ? 0xffbb55 : 0x000000);
      this.mats.bulb.emissiveIntensity = lampOn ? 1.8 * Math.min(1, (b - 0.45) * 4) : 0;
    }

    updateNightStreetlights(playerPos) {
      const lights = this.nightPointLights;
      if (this.nightBlend <= 0.45) {
        for (const pl of lights) pl.intensity = 0;
        return;
      }
      // Partial selection of the nearest N lamps (no full sort each frame)
      const n = lights.length;
      const bestD = new Array(n).fill(Infinity);
      const bestL = new Array(n).fill(null);
      for (const sl of this.streetLights) {
        const d = (sl.x - playerPos.x) ** 2 + (sl.z - playerPos.z) ** 2;
        if (d >= bestD[n - 1]) continue;
        let k = n - 1;
        while (k > 0 && bestD[k - 1] > d) {
          bestD[k] = bestD[k - 1];
          bestL[k] = bestL[k - 1];
          k--;
        }
        bestD[k] = d;
        bestL[k] = sl;
      }
      // 열감지 중에는 가시광 조명이 의미 없으므로 가로등 빛을 크게 줄임 (램프 자체의 열만 약간)
      const inten = 2.1 * Math.min(1, (this.nightBlend - 0.45) * 4) * (this.isThermal ? 0.12 : 1);
      for (let i = 0; i < n; i++) {
        const sl = bestL[i];
        if (sl) {
          lights[i].position.set(sl.x, sl.y - 0.5, sl.z);
          lights[i].intensity = inten;
        } else {
          lights[i].intensity = 0;
        }
      }
    }

    // =====================================================================
    // Primitive placement helpers
    // =====================================================================
    _addCollider(minX, maxX, minY, maxY, minZ, maxZ, tag = 'wall') {
      const c = { minX, maxX, minY, maxY, minZ, maxZ, tag };
      this.colliders.push(c);
      // Height-banded grids (6m bands) so tall towers don't slow down street-level checks
      const b0 = Math.max(0, Math.floor(minY / 6));
      const b1 = Math.max(b0, Math.floor(maxY / 6));
      for (let b = b0; b <= b1; b++) {
        if (!this.colliderBands[b]) this.colliderBands[b] = new SpatialGrid();
        this.colliderBands[b].insert(c);
      }
      return c;
    }

    _addBox(x, y, z, w, h, d, material, options = {}) {
      this._batchBox(x, y, z, w, h, d, material, options.castShadow !== false);

      if (options.raycast !== false) {
        this._addRayAABB(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2);
      }

      if (options.collide !== false) {
        this._addCollider(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2, options.tag || 'wall');
      }

      if (options.walkable) {
        const topY = y + h / 2;
        const s = {
          minX: x - w / 2, maxX: x + w / 2,
          minZ: z - d / 2, maxZ: z + d / 2,
          maxTopY: topY,
          getY: () => topY
        };
        this.walkableSurfaces.push(s);
        this.walkGrid.insert(s);
      }

      if (options.minimap) {
        this.buildingBlocks2D.push({
          x: x - w / 2, z: z - d / 2, w, d,
          color: options.minimapColor || '#475569'
        });
      }

      if (options.cover) {
        this.coverPoints.push({ x, y: y - h / 2, z, radius: Math.max(w, d) * 0.5 + 1.0 });
      }
    }

    _addRamp(x, z, w, d, lowY, highY, axis, dirSign, material) {
      const rise = highY - lowY;
      const run = axis === 'z' ? d : w;
      const length = Math.hypot(rise, run);
      const angle = Math.atan2(rise, run);

      this._tmpE.set(0, 0, 0);
      if (axis === 'z') this._tmpE.x = dirSign > 0 ? -angle : angle;
      else this._tmpE.z = dirSign > 0 ? angle : -angle;
      this._tmpQ.setFromEuler(this._tmpE);
      this._tmpV.set(x, (lowY + highY) / 2 - 0.1, z);
      this._tmpS.set(axis === 'x' ? length : w, 0.24, axis === 'z' ? length : d);
      this._tmpM.compose(this._tmpV, this._tmpQ, this._tmpS);
      this._batch(this.geo.unitBox, this._tmpM, material, true);
      this._addRayOBBFromMatrix(this._tmpM);

      const minX = x - w / 2;
      const maxX = x + w / 2;
      const minZ = z - d / 2;
      const maxZ = z + d / 2;

      const s = {
        minX, maxX, minZ, maxZ, maxTopY: highY,
        getY: (px, pz) => {
          let tt = 0;
          if (axis === 'z') tt = dirSign > 0 ? (pz - minZ) / d : (maxZ - pz) / d;
          else tt = dirSign > 0 ? (px - minX) / w : (maxX - px) / w;
          tt = Math.max(0, Math.min(1, tt));
          return lowY + tt * rise;
        }
      };
      this.walkableSurfaces.push(s);
      this.walkGrid.insert(s);
    }

    _placeGeo(geometry, x, y, z, sx, sy, sz, rotY, material, castShadow = true) {
      this._tmpE.set(0, rotY, 0);
      this._tmpQ.setFromEuler(this._tmpE);
      this._tmpV.set(x, y, z);
      this._tmpS.set(sx, sy, sz);
      this._tmpM.compose(this._tmpV, this._tmpQ, this._tmpS);
      this._batch(geometry, this._tmpM, material, castShadow);
    }

    // =====================================================================
    // Ground, roads, perimeter
    // =====================================================================
    _defineDropZones() {
      this.supplyDropZones = [];
      for (const ix of LINES) {
        for (const iz of LINES) this.supplyDropZones.push({ x: ix, z: iz });
      }
    }

    _buildGroundAndDetails() {
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(520, 520),
        new THREE.MeshStandardMaterial({ map: this.textures.asphalt, roughness: 0.92, metalness: 0.05 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.scene.add(ground);

      const M = this.mats;
      const roads = LINES;
      const nearLine = (v) => LINES.some((l) => Math.abs(v - l) < 12);
      const ext = MAP_HALF - 6;
      for (const roadX of roads) {
        for (let z = -ext; z <= ext; z += 7) {
          if (nearLine(z)) continue;
          this._batchBox(roadX, 0.015, z, 0.28, 0.02, 3.2, M.stripe, false);
        }
      }
      for (const roadZ of roads) {
        for (let x = -ext; x <= ext; x += 7) {
          if (nearLine(x)) continue;
          this._batchBox(x, 0.015, roadZ, 3.2, 0.02, 0.28, M.stripe, false);
        }
      }

      for (const ix of ROADS) {
        for (const iz of ROADS) {
          for (let i = -6; i <= 6; i += 2.2) {
            this._batchBox(ix + i, 0.015, iz + 11, 0.9, 0.02, 3.2, M.white, false);
            this._batchBox(ix + i, 0.015, iz - 11, 0.9, 0.02, 3.2, M.white, false);
            this._batchBox(ix + 11, 0.015, iz + i, 3.2, 0.02, 0.9, M.white, false);
            this._batchBox(ix - 11, 0.015, iz + i, 3.2, 0.02, 0.9, M.white, false);
          }
        }
      }

      for (let z = -MAP_HALF + 20; z <= MAP_HALF - 20; z += 32) {
        for (const x of [-54, -46, 46, 54]) {
          this._placeGeo(this.geo.manhole, x, 0.016, z, 1, 1, 1, 0, M.manhole, false);
        }
      }

      const rng = this.rng;
      for (let i = 0; i < 160; i++) {
        const rx = (rng() - 0.5) * (MAP_HALF * 1.9);
        const rz = (rng() - 0.5) * (MAP_HALF * 1.9);
        const s = 0.28 + rng() * 0.35;
        this._placeGeo(this.geo.rubble, rx, 0.14, rz, s * 1.2, s * 0.55, s, rng() * 6, M.rubble, false);
      }

      for (const qx of BLOCKS) {
        for (const qz of BLOCKS) {
          this._addBox(qx, 0.05, qz, 74, 0.1, 74, M.sidewalk, { collide: false, castShadow: false, raycast: true });
        }
      }
    }

    _buildCityPerimeterAndSkyline() {
      const wallMat = this.mats.walls.perimeter;
      const h = 8;
      const s = this.mapHalfSize;
      this._addBox(0, h / 2, -s, s * 2, h, 2.5, wallMat, { minimap: true, minimapColor: '#334155' });
      this._addBox(0, h / 2, s, s * 2, h, 2.5, wallMat, { minimap: true, minimapColor: '#334155' });
      this._addBox(-s, h / 2, 0, 2.5, h, s * 2, wallMat, { minimap: true, minimapColor: '#334155' });
      this._addBox(s, h / 2, 0, 2.5, h, s * 2, wallMat, { minimap: true, minimapColor: '#334155' });

      // 배경 스카이라인: 원형이 아니라 "사각형 고리"에 배치해 맵 모서리 안쪽으로 들어오지 않게
      // (기존 원형 배치는 대각선에서 외곽벽보다 안쪽에 놓여 통과되는 거대한 상자가 보였음)
      for (let i = 0; i < 72; i++) {
        const angle = (i / 72) * Math.PI * 2;
        const sh = 40 + (i * 17) % 90;
        const sw = 18 + (i * 7) % 18;
        const ring = MAP_HALF + 22 + sw / 2 + (i % 4) * 26;
        const cs = Math.cos(angle);
        const sn = Math.sin(angle);
        const k = ring / Math.max(Math.abs(cs), Math.abs(sn));
        this._batchBox(cs * k, sh / 2, sn * k, sw, sh, sw, this.mats.skyline, false);
      }
    }

    // =====================================================================
    // Furniture & enterable buildings
    // =====================================================================
    _addFurniture(type, x, y, z, rotY = 0) {
      const M = this.mats;
      if (type === 'desk') {
        this._addBox(x, y + 0.72, z, 1.5, 0.08, 0.8, M.wood, { collide: true });
        this._addBox(x - 0.65, y + 0.35, z, 0.08, 0.7, 0.7, M.metal, { collide: false, raycast: false });
        this._addBox(x + 0.65, y + 0.35, z, 0.08, 0.7, 0.7, M.metal, { collide: false, raycast: false });
        const cz = z + (Math.cos(rotY) >= 0 ? 0.68 : -0.68);
        this._addBox(x, y + 0.44, cz, 0.46, 0.06, 0.46, M.cloth, { collide: false, raycast: false });
        this._addBox(x, y + 0.72, cz + (Math.cos(rotY) >= 0 ? 0.2 : -0.2), 0.46, 0.5, 0.06, M.cloth, { collide: false, raycast: false });
      } else if (type === 'shelf') {
        this._addBox(x, y + 1.0, z, 2.8, 2.0, 0.7, M.metal, { collide: true, cover: true });
        this._addBox(x - 0.7, y + 1.35, z, 0.5, 0.4, 0.5, M.boxRed, { collide: false, raycast: false });
        this._addBox(x + 0.6, y + 1.35, z, 0.5, 0.4, 0.5, M.boxBlue, { collide: false, raycast: false });
      } else if (type === 'chalkboard') {
        this._addBox(x, y + 1.8, z, 3.6, 1.4, 0.08, M.board, { collide: false });
      } else if (type === 'locker') {
        this._addBox(x, y + 1.05, z, 1.8, 2.1, 0.55, M.metal, { collide: true, cover: true });
      } else if (type === 'table') {
        this._addBox(x, y + 0.76, z, 1.8, 0.08, 1.0, M.wood, { collide: true });
      } else if (type === 'sofa') {
        this._addBox(x, y + 0.35, z, 2.0, 0.7, 0.8, M.cloth, { collide: true, cover: true });
        this._addBox(x, y + 0.75, z + 0.32, 2.0, 0.5, 0.16, M.cloth, { collide: false, raycast: true });
      } else if (type === 'bookcase') {
        // Against a wall, thin along X
        this._addBox(x, y + 1.0, z, 0.45, 2.0, 1.8, M.wood, { collide: true, cover: true });
        for (const sy of [0.45, 0.95, 1.45]) {
          this._addBox(x - 0.05, y + sy + 0.15, z, 0.36, 0.28, 1.6, sy === 0.95 ? M.boxBlue : M.boxRed, { collide: false, raycast: false, castShadow: false });
        }
      } else if (type === 'cabinet') {
        // Row of filing cabinets (chest-high cover)
        this._addBox(x, y + 0.65, z, 2.1, 1.3, 0.6, M.metal, { collide: true, cover: true });
        for (const dx of [-0.7, 0, 0.7]) this._addBox(x + dx, y + 1.0, z - 0.31, 0.5, 0.04, 0.02, M.pole, { collide: false, raycast: false, castShadow: false });
      } else if (type === 'counter') {
        this._addBox(x, y + 0.5, z, 2.6, 1.0, 0.7, M.wood, { collide: true, cover: true });
        this._addBox(x, y + 1.02, z, 2.7, 0.05, 0.8, M.metal, { collide: false, raycast: true });
      } else if (type === 'overturnedTable') {
        // Table knocked on its side = improvised cover
        this._addBox(x, y + 0.55, z, 1.8, 1.0, 0.1, M.wood, { collide: true, cover: true });
        this._addBox(x - 0.75, y + 0.4, z + 0.38, 0.08, 0.08, 0.7, M.wood, { collide: false, raycast: false });
        this._addBox(x + 0.75, y + 0.4, z + 0.38, 0.08, 0.08, 0.7, M.wood, { collide: false, raycast: false });
      } else if (type === 'boxes') {
        this._addBox(x, y + 0.45, z, 1.0, 0.9, 1.0, M.crate, { collide: true, cover: true });
        this._addBox(x + 0.9, y + 0.35, z + 0.2, 0.8, 0.7, 0.8, M.crate, { collide: true });
        this._addBox(x + 0.2, y + 1.2, z + 0.05, 0.7, 0.6, 0.7, M.crate, { collide: false, raycast: true });
      } else if (type === 'debris') {
        // Indoor debris from shelling (ceiling chunks)
        this._addBox(x, y + 0.3, z, 1.6, 0.6, 1.2, M.rubble, { collide: true, cover: true });
        this._placeGeo(this.geo.rubble, x + 0.7, y + 0.45, z - 0.4, 0.6, 0.45, 0.55, 0.7, M.rubble);
        this._placeGeo(this.geo.rubble, x - 0.6, y + 0.35, z + 0.5, 0.5, 0.35, 0.5, 1.9, M.rubble);
        this._placeGeo(this.geo.unitBox, x + 0.1, y + 0.75, z, 0.04, 0.04, 1.6, 0.5, M.pole);
      }
    }

    // Structural concrete pillar spanning one floor (indoor cover)
    _addPillar(x, baseY, z, h, mat) {
      this._addBox(x, baseY + h / 2, z, 0.62, h, 0.62, mat || this.mats.barrier, { cover: true });
    }

    _buildEnterableBuilding(cx, cz, w, d, floors, wallMat, options = {}) {
      const floorH = options.floorH || (floors >= 8 ? 3.8 : 4.0);
      const wallT = 0.5;
      const floorMat = this.mats.floor;
      const stairMat = this.mats.stair;

      this._addBox(cx, 0.08, cz, w, 0.16, d, floorMat, {
        collide: false, walkable: true, minimap: true, castShadow: false,
        minimapColor: options.minimapColor || (floors >= 18 ? '#5b6b80' : floors >= 10 ? '#4b596b' : floors >= 5 ? '#435063' : '#3b4757')
      });

      const addWallWithDoor = (wx, wz, span, alongZ, baseY) => {
        const doorW = 3.2;
        const doorH = 2.85;
        const seg = (span - doorW) / 2;
        if (alongZ) {
          this._addBox(wx, baseY + floorH / 2, wz - (doorW / 2 + seg / 2), wallT, floorH, seg, wallMat);
          this._addBox(wx, baseY + floorH / 2, wz + (doorW / 2 + seg / 2), wallT, floorH, seg, wallMat);
          this._addBox(wx, baseY + doorH + (floorH - doorH) / 2, wz, wallT, floorH - doorH, doorW, wallMat);
        } else {
          this._addBox(wx - (doorW / 2 + seg / 2), baseY + floorH / 2, wz, seg, floorH, wallT, wallMat);
          this._addBox(wx + (doorW / 2 + seg / 2), baseY + floorH / 2, wz, seg, floorH, wallT, wallMat);
          this._addBox(wx, baseY + doorH + (floorH - doorH) / 2, wz, doorW, floorH - doorH, wallT, wallMat);
        }
      };

      const addWallWithWindow = (wx, wz, span, alongZ, baseY) => {
        const winW = Math.min(4.6, span * 0.42);
        const sillH = 1.0;
        const topH = 1.05;
        const seg = (span - winW) / 2;
        if (alongZ) {
          this._addBox(wx, baseY + floorH / 2, wz - (winW / 2 + seg / 2), wallT, floorH, seg, wallMat);
          this._addBox(wx, baseY + floorH / 2, wz + (winW / 2 + seg / 2), wallT, floorH, seg, wallMat);
          this._addBox(wx, baseY + sillH / 2, wz, wallT, sillH, winW, wallMat);
          this._addBox(wx, baseY + floorH - topH / 2, wz, wallT, topH, winW, wallMat);
        } else {
          this._addBox(wx - (winW / 2 + seg / 2), baseY + floorH / 2, wz, seg, floorH, wallT, wallMat);
          this._addBox(wx + (winW / 2 + seg / 2), baseY + floorH / 2, wz, seg, floorH, wallT, wallMat);
          this._addBox(wx, baseY + sillH / 2, wz, winW, sillH, wallT, wallMat);
          this._addBox(wx, baseY + floorH - topH / 2, wz, winW, topH, wallT, wallMat);
        }
      };

      const stairW = 2.8;
      const stairX = cx + w / 2 - stairW / 2 - 0.35;
      // 본 바닥이 계단 칸 바로 옆까지 이어지도록 (기존 0.35m 틈 제거)
      const mainDeckW = w - stairW - 0.35;
      const mainDeckX = cx - (w - mainDeckW) / 2;

      // 앞/뒷벽은 벽 두께만큼 더 길게 → 옆벽과 모서리에서 맞물려 세로 틈새가 생기지 않음
      const fbSpan = w + wallT;
      for (let f = 0; f < floors; f++) {
        const baseY = f * floorH;
        if (f === 0) {
          addWallWithDoor(cx, cz + d / 2, fbSpan, false, baseY);
          addWallWithDoor(cx, cz - d / 2, fbSpan, false, baseY);
          if (options.sideDoors) {
            addWallWithDoor(cx - w / 2, cz, d, true, baseY);
            addWallWithDoor(cx + w / 2, cz, d, true, baseY);
          } else {
            addWallWithWindow(cx - w / 2, cz, d, true, baseY);
            addWallWithWindow(cx + w / 2, cz, d, true, baseY);
          }
        } else {
          addWallWithWindow(cx, cz + d / 2, fbSpan, false, baseY);
          addWallWithWindow(cx, cz - d / 2, fbSpan, false, baseY);
          addWallWithWindow(cx - w / 2, cz, d, true, baseY);
          addWallWithWindow(cx + w / 2, cz, d, true, baseY);
        }

        const nextY = (f + 1) * floorH;
        this._addBox(mainDeckX, nextY - 0.14, cz, mainDeckW, 0.28, d, floorMat, {
          walkable: true, collide: true, tag: 'floor'
        });
        this._addBox(stairX, nextY - 0.14, cz - d / 2 + 2.2, stairW, 0.28, 4.4, floorMat, {
          walkable: true, collide: true, tag: 'floor'
        });
        // 계단 칸과 오른쪽 벽 사이 틈 메우기
        this._addBox(cx + w / 2 - 0.175, nextY - 0.14, cz, 0.35, 0.28, d, floorMat, {
          walkable: true, collide: true, tag: 'floor', minimap: false
        });

        const rampZStart = cz + d / 2 - 1.8;
        const rampZEnd = cz - d / 2 + 4.4;
        const rampD = rampZStart - rampZEnd;
        const rampCenterZ = (rampZStart + rampZEnd) / 2;
        this._addRamp(stairX, rampCenterZ, stairW - 0.2, rampD, baseY + 0.12, nextY, 'z', -1, stairMat);

        if (!options.noFurniture) {
          const fy = f === 0 ? 0.16 : baseY;
          // Structural pillars on every floor (cover inside rooms)
          if (w >= 12.5 && d >= 12.5) {
            this._addPillar(cx - w * 0.36, fy, cz + d * 0.3, floorH - 0.3, this.mats.barrier);
            if (floors < 8) this._addPillar(cx - w * 0.36, fy, cz - d * 0.3, floorH - 0.3, this.mats.barrier); // (elevator corner stays clear)
          }
          if (f < 3 || f % 2 === 0) {
            // Deterministic per-building/floor variety
            const hsh = Math.abs(Math.round(cx * 13.7 + cz * 7.3 + f * 31));
            this._addFurniture('desk', cx - w * 0.22, fy, cz - 1.5, 0);
            if (w >= 14 && f % 2 === 0) this._addFurniture('table', cx - w * 0.18, fy, cz + 2.2, 0);
            else this._addFurniture('sofa', cx - w * 0.2, fy, cz + 2.6, 0);
            if (hsh % 2 === 0) this._addFurniture('bookcase', cx - w / 2 + 0.6, fy, cz + d * 0.28, 0);
            else this._addFurniture('cabinet', cx - w * 0.3, fy, cz + d / 2 - 0.65, 0);
            const centerItems = ['overturnedTable', 'debris', 'boxes', 'counter', 'overturnedTable', 'debris'];
            this._addFurniture(centerItems[hsh % centerItems.length], cx + Math.min(1.4, w / 2 - 4.6), fy, cz - d * 0.25, 0);
          }
        }

        if (f === 0 || f === 1 || f === floors - 1 || (f > 0 && f % 6 === 0)) {
          this.itemSpawnSpots.push({ x: cx - 2.5, y: baseY + 0.2, z: cz + 1.5 });
        }
      }

      const roofY = floors * floorH;
      const paraH = 1.05;
      this._addBox(cx, roofY + paraH / 2, cz + d / 2, w * 0.72, paraH, 0.4, wallMat, { cover: true });
      this._addBox(cx, roofY + paraH / 2, cz - d / 2, w * 0.72, paraH, 0.4, wallMat, { cover: true });
      this._addBox(cx - w / 2, roofY + paraH / 2, cz, 0.4, paraH, d * 0.72, wallMat, { cover: true });
      this._addBox(cx + w / 2, roofY + paraH / 2, cz, 0.4, paraH, d * 0.72, wallMat, { cover: true });
      this._addBox(cx - 2.4, roofY + 0.75, cz - 1.6, 2.2, 1.5, 1.8, stairMat, { cover: true });
      if (floors >= 10) {
        // Rooftop water tank / antenna mast for skyline silhouette
        this._addBox(cx + 1.5, roofY + 1.4, cz + 2.0, 2.4, 2.8, 2.4, this.mats.metal, { cover: true });
        this._addBox(cx - 3.5, roofY + 4.5, cz + 3.5, 0.18, 9, 0.18, this.mats.pole, { collide: false });
      }

      if (options.rooftopSpawn !== false && floors <= 10) {
        this.spawnPoints.push({
          x: cx - 1.8,
          y: roofY + 0.1,
          z: cz + 1.5,
          isRooftop: true,
          isSniperSpot: floors >= 3,
          bounds: { minX: cx - w / 2 + 1.2, maxX: cx + w / 2 - 1.2, minZ: cz - d / 2 + 1.2, maxZ: cz + d / 2 - 1.2 }
        });
      }

      if (floors >= 8) {
        const stops = [{ name: '1층 로비', y: 0.16 }];
        for (let f = 5; f < floors - 1; f += 5) stops.push({ name: `${f + 1}층`, y: f * floorH + 0.05 });
        stops.push({ name: `옥상 (${floors}F)`, y: roofY + 0.05 });
        const ex = cx - w / 2 + 1.8;
        const ez = cz - d / 2 + 1.8;
        const label = `${floors}층 빌딩 엘리베이터 (${stops.map((s) => s.name.split(' ')[0]).join(' ↔ ')})`;
        for (const st of stops) {
          this.elevatorPanels.push({ x: ex, y: st.y, z: ez, floors: stops, label });
          this._addBox(ex - 0.55, st.y + 1.25, ez - 0.55, 0.32, 0.5, 0.32, this.mats.elevPanel, { collide: false, raycast: false, castShadow: false });
        }
        this._addBox(cx - w / 2 + 1.2, roofY / 2, cz - d / 2 + 1.2, 0.4, roofY, 0.4, this.mats.elevShaft, { collide: false });
      }

      const b = { cx, cz, w, d, floors, floorH, roofY, name: options.name || null, kind: options.kind || 'normal' };
      this.buildings.push(b);
      return b;
    }

    // Wide enterable buildings: 대형마트 / 쇼핑몰 / 물류창고 (shelving aisles, pillars, 4 entrances)
    _buildWideBuilding(cx, cz, w, d, kind) {
      const W = this.mats.walls;
      const cfg = {
        mart: { floors: 2, floorH: 4.6, mat: W.mart, color: '#0369a1', name: '대형마트' },
        mall: { floors: 3, floorH: 4.6, mat: W.glass, color: '#6d28d9', name: '쇼핑몰' },
        warehouse: { floors: 1, floorH: 6.5, mat: W.perimeter, color: '#78716c', name: '물류창고' }
      }[kind];
      const wallMat = cfg.mat;
      this._buildEnterableBuilding(cx, cz, w, d, cfg.floors, wallMat, {
        floorH: cfg.floorH, minimapColor: cfg.color, rooftopSpawn: true, noFurniture: true,
        sideDoors: true, name: cfg.name, kind
      });

      for (let f = 0; f < cfg.floors; f++) {
        const baseY = f === 0 ? 0.16 : f * cfg.floorH;
        // Pillars
        if (w >= 26) {
          for (const px of [cx - w / 4, cx + w / 4 - 2]) {
            for (const pz of d >= 26 ? [cz - d / 4, cz + d / 4] : [cz]) {
              if (Math.abs(pz - cz) < 2 && Math.abs(px - cx) < 3) continue;
              this._addBox(px, baseY + cfg.floorH / 2, pz, 0.7, cfg.floorH, 0.7, wallMat, { cover: true });
            }
          }
        }
        // Aisles
        for (let sx = cx - w / 2 + 3; sx <= cx + w / 2 - 6; sx += 4.6) {
          if (Math.abs(sx - cx) < 3) continue;
          for (let sz = cz - d / 2 + 2.6; sz <= cz + d / 2 - 2.6; sz += 3.6) {
            if (Math.abs(sz - cz) < 1.8) continue;
            if (Math.abs(sx - (cx - w / 4)) < 1.8 || Math.abs(sx - (cx + w / 4 - 2)) < 1.8) {
              if (w >= 26) continue; // keep pillar lanes free
            }
            if (kind === 'warehouse') {
              const h = 1.6 + ((Math.abs(Math.round(sx * 7 + sz * 3)) % 3) * 0.8);
              this._addBox(sx, baseY + h / 2, sz, 2.4, h, 1.4, this.mats.crate, { cover: true });
            } else if (kind === 'mall' && f > 0 && (Math.round(sx + sz) % 3 === 0)) {
              this._addFurniture('sofa', sx, baseY, sz);
            } else {
              this._addFurniture('shelf', sx, baseY, sz);
            }
          }
        }
        this.itemSpawnSpots.push(
          { x: cx - w / 4 + 1.5, y: baseY + 0.05, z: cz + 0.5 },
          { x: cx + 1.5, y: baseY + 0.05, z: cz - d / 4 }
        );
      }
      this.spawnPoints.push({ x: cx - 2, y: 0.16, z: cz, isRooftop: false });
    }

    _buildSchool(cx, cz) {
      const w = 22;
      const d = 16;
      this._buildEnterableBuilding(cx, cz, w, d, 3, this.mats.walls.school, {
        minimapColor: '#854d0e', rooftopSpawn: true, floorH: 4.0, noFurniture: true, name: '학교', kind: 'school'
      });
      for (const floorY of [0.16, 4.0]) {
        for (let dx = -7; dx <= 1; dx += 4) {
          this._addFurniture('desk', cx + dx, floorY, cz - 3.5, 0);
          this._addFurniture('desk', cx + dx, floorY, cz - 0.3, 0);
        }
        this._addFurniture('chalkboard', cx - 5, floorY, cz - d / 2 + 0.45, 0);
        this._addFurniture('locker', cx - 8.0, floorY, cz + 5.2, 0);
        this._addFurniture('locker', cx - 4.5, floorY, cz + 5.2, 0);
      }
      this.itemSpawnSpots.push({ x: cx - 5, y: 0.2, z: cz + 2 }, { x: cx + 2, y: 4.2, z: cz }, { x: cx - 2, y: 8.2, z: cz + 1 });
    }

    _buildMart(cx, cz) {
      const w = 22;
      const d = 16;
      this._buildEnterableBuilding(cx, cz, w, d, 2, this.mats.walls.mart, {
        floorH: 4.6, minimapColor: '#0369a1', rooftopSpawn: true, noFurniture: true, name: '마트', kind: 'mart'
      });
      for (const floorY of [0.16, 4.6]) {
        this._addFurniture('shelf', cx - 6, floorY, cz - 3.5);
        this._addFurniture('shelf', cx - 6, floorY, cz + 1.5);
        this._addFurniture('shelf', cx + 1, floorY, cz - 3.5);
        this._addFurniture('shelf', cx + 1, floorY, cz + 1.5);
      }
      this._addFurniture('table', cx - 5, 0.16, cz + 5.6);
      this._addFurniture('table', cx + 4.5, 0.16, cz + 5.6);
      this.itemSpawnSpots.push({ x: cx - 3, y: 0.2, z: cz - 1 }, { x: cx + 4, y: 0.2, z: cz + 4 }, { x: cx - 2, y: 4.8, z: cz });
    }

    _addM2Emplacement(x, y, z, baseYaw) {
      const meshData = window.UrbanFPS.createM2BrowningMesh();
      meshData.group.position.set(x, y, z);
      meshData.head.rotation.y = baseYaw;
      this.scene.add(meshData.group);
      this.m2Emplacements.push({ x, y, z, baseYaw, meshData, ammo: 200, maxAmmo: 200, cooldown: 0 });
    }

    // =====================================================================
    // City generator: 3×3 city blocks × 4×4 lots + wide marts / malls / warehouses
    // =====================================================================
    _buildCityBlocks() {
      const rng = this.rng;
      const OFF = [-27.75, -9.25, 9.25, 27.75];
      const W = this.mats.walls;
      const lowMats = [W.concrete, W.brick, W.beige, W.white, W.darkBrick];
      const highMats = [W.tower, W.glass, W.white, W.tower];
      const reserved = new Set();
      const key = (qx, qz, r, c) => `${qx},${qz},${r},${c}`;
      const free = (qx, qz, cells) => cells.every(([r, c]) => !reserved.has(key(qx, qz, r, c)));
      const take = (qx, qz, cells) => cells.forEach(([r, c]) => reserved.add(key(qx, qz, r, c)));

      // Central block: 2×2 shopping mall surrounded by 4 M2 strongpoints
      const m2Slots = new Set([key(0, 0, 0, 0), key(0, 0, 0, 3), key(0, 0, 3, 0), key(0, 0, 3, 3)]);
      take(0, 0, [[1, 1], [1, 2], [2, 1], [2, 2]]);
      this._buildWideBuilding(0, 0, 33, 33, 'mall');

      // School & mart (named landmarks)
      take(-100, 100, [[1, 1], [1, 2]]);
      this._buildSchool(-100, 100 + OFF[1]);
      take(100, 100, [[1, 1], [1, 2]]);
      this._buildMart(100, 100 + OFF[1]);

      // Every other block gets 1-2 additional wide buildings
      for (const qx of BLOCKS) {
        for (const qz of BLOCKS) {
          if (qx === 0 && qz === 0) continue;
          const wantMall = rng() < 0.35;
          let placed = 0;
          for (let attempt = 0; attempt < 12 && placed < (wantMall ? 1 : 2); attempt++) {
            const r = Math.floor(rng() * 3);
            const c = Math.floor(rng() * 3);
            if (wantMall && placed === 0) {
              const cells = [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]];
              if (!free(qx, qz, cells)) continue;
              take(qx, qz, cells);
              this._buildWideBuilding(qx + (OFF[c] + OFF[c + 1]) / 2, qz + (OFF[r] + OFF[r + 1]) / 2, 33, 33, 'mall');
              placed++;
              continue;
            }
            const kind = rng() < 0.55 ? 'mart' : 'warehouse';
            if (rng() < 0.5) {
              const cells = [[r, c], [r, c + 1]];
              if (!free(qx, qz, cells)) continue;
              take(qx, qz, cells);
              this._buildWideBuilding(qx + (OFF[c] + OFF[c + 1]) / 2, qz + OFF[r], 33, 15, kind);
            } else {
              const cells = [[r, c], [r + 1, c]];
              if (!free(qx, qz, cells)) continue;
              take(qx, qz, cells);
              this._buildWideBuilding(qx + OFF[c], qz + (OFF[r] + OFF[r + 1]) / 2, 15, 33, kind);
            }
            placed++;
          }
        }
      }

      for (const qx of BLOCKS) {
        for (const qz of BLOCKS) {
          const downtown = qx === 0 && qz === 0;
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
              const k = key(qx, qz, r, c);
              if (reserved.has(k)) continue;
              const x = qx + OFF[c];
              const z = qz + OFF[r];

              if (m2Slots.has(k)) {
                const b = this._buildEnterableBuilding(x, z, 15, 15, 4, W.tower, { rooftopSpawn: true });
                const facePosZ = z > 0; // face outward toward the avenues
                this._addM2Emplacement(x - 1.5, b.floorH + 0.15, facePosZ ? z + 7.5 - 1.1 : z - 7.5 + 1.1, facePosZ ? Math.PI : 0);
                continue;
              }

              if (rng() < 0.33) {
                this._buildOpenLot(x, z, rng);
                continue;
              }

              const hr = rng();
              let floors;
              if (hr < (downtown ? 0.18 : 0.34)) floors = 2 + Math.floor(rng() * 3);
              else if (hr < (downtown ? 0.48 : 0.72)) floors = 5 + Math.floor(rng() * 4);
              else if (hr < (downtown ? 0.8 : 0.93)) floors = 10 + Math.floor(rng() * 7);
              else floors = 18 + Math.floor(rng() * 8);

              let w = 12 + rng() * 3.5;
              let d = 12 + rng() * 3.5;
              if (floors >= 10) {
                w = Math.max(w, 14);
                d = Math.max(d, 14);
              }
              const mat = floors >= 10 ? highMats[Math.floor(rng() * highMats.length)] : lowMats[Math.floor(rng() * lowMats.length)];
              this._buildEnterableBuilding(x, z, w, d, floors, mat, { rooftopSpawn: true });
            }
          }
        }
      }
    }

    _buildOpenLot(x, z, rng) {
      const t = rng();
      const M = this.mats;
      if (t < 0.24) {
        // Park: grass, hedges (low cover), trees, fountain
        this._addBox(x, 0.115, z, 15, 0.03, 15, M.grass, { collide: false, raycast: false, castShadow: false, minimap: true, minimapColor: '#2f4a26' });
        this._addBox(x - 4.5, 0.55, z - 7, 5, 0.9, 0.9, M.hedge, { cover: true });
        this._addBox(x + 4.5, 0.55, z + 7, 5, 0.9, 0.9, M.hedge, { cover: true });
        this._addBox(x - 7, 0.55, z + 3.5, 0.9, 0.9, 5, M.hedge, { cover: true });
        this._addBox(x + 7, 0.55, z - 3.5, 0.9, 0.9, 5, M.hedge, { cover: true });
        this._addBox(x, 0.45, z, 3.2, 0.7, 3.2, M.barrier, { cover: true });
        this._addBox(x, 0.82, z, 2.6, 0.06, 2.6, M.water, { collide: false, raycast: false, castShadow: false });
        const spots = [[-4.5, -3.5], [4.5, 3.5], [-4, 4.5], [4, -4.5], [0, -5.5], [5.5, 0]];
        const count = 3 + Math.floor(rng() * 4);
        for (let i = 0; i < count; i++) {
          const s = spots[i];
          this._buildTree(x + s[0] + (rng() - 0.5), z + s[1] + (rng() - 0.5), rng);
        }
      } else if (t < 0.4) {
        // Parking lot with abandoned cars
        const colors = [0x3b4d5e, 0x6b3a3a, 0x4b5548, 0x52525b, 0x374151, 0x5b4a42, 0x7c6f5a, 0x1f2937];
        const n = 2 + Math.floor(rng() * 3);
        for (let i = 0; i < n; i++) {
          this._buildAbandonedCar(x - 5 + i * 3.4, z + (rng() - 0.5) * 3, (rng() < 0.5 ? 0 : Math.PI) + (rng() - 0.5) * 0.3, colors[Math.floor(rng() * colors.length)]);
        }
        this._addBox(x, 0.62, z - 6, 4.2, 1.25, 0.9, M.barrier, { cover: true, minimap: true, minimapColor: '#788496' });
        if (rng() < 0.5) this._buildOilDrumCluster(x + 5.5, z + 5, 3);
      } else if (t < 0.56) {
        // Military checkpoint: sandbags, crates, armored vehicle
        this._buildSandbagBunker(x - 3, z - 5, 0);
        this._buildSandbagBunker(x + 4, z + 5.5, Math.PI / 2);
        this._buildCrateStack(x + 4.5, z - 4.5, rng);
        if (rng() < 0.5) this._buildDestroyedTank(x - 2, z + 1.5, rng() * Math.PI);
        else this._buildDestroyedAPC(x - 2, z + 1.5, Math.PI / 2 + (rng() - 0.5) * 0.4);
      } else if (t < 0.76) {
        // Collapsed building: broken walls, fallen slabs, rebar pillars
        this._buildCollapsedLot(x, z, rng);
      } else if (t < 0.88) {
        // Container yard
        this._buildContainer(x - 3.2, z - 2, true, rng);
        this._buildContainer(x + 3.2, z + 1.5, true, rng);
        if (rng() < 0.6) this._buildContainer(x - 3.2, z - 2, true, rng, 2.6);
        this._buildHesco(x, z - 7, false);
        this._buildTireStack(x + 5.5, z - 6, rng);
      } else {
        // Rubble field
        this._buildDebrisPile(x - 3, z + 3, rng, true);
        this._buildBrokenPillar(x + 4, z - 4, 2 + rng() * 2.5);
        for (let i = 0; i < 4; i++) {
          const w = 1.4 + rng() * 2.2;
          const h = 0.8 + rng() * 1.4;
          const d = 1.4 + rng() * 2.2;
          this._addBox(x + (rng() - 0.5) * 11, h / 2, z + (rng() - 0.5) * 11, w, h, d, M.rubble, { cover: true, minimap: true, minimapColor: '#5c6066' });
        }
        this._buildOilDrumCluster(x + (rng() - 0.5) * 6, z + (rng() - 0.5) * 6, 2);
        this._buildAbandonedCar(x + (rng() - 0.5) * 4, z + (rng() - 0.5) * 4, rng() * 0.5, 0x1c1e21);
      }
      this.itemSpawnSpots.push({ x: x + 1.5, y: 0.1, z: z - 1.5 });
      this.spawnPoints.push({ x, y: 0, z, isRooftop: false });
    }

    _buildTree(x, z, rng) {
      const M = this.mats;
      const conifer = rng() < 0.3;
      const h = 2.4 + rng() * 1.6;
      this._placeGeo(this.geo.trunk, x, 0, z, 1, h, 1, 0, M.trunk);
      this._addRayAABB(x - 0.25, x + 0.25, 0, h, z - 0.25, z + 0.25);
      this._addCollider(x - 0.3, x + 0.3, 0, h, z - 0.3, z + 0.3, 'tree');
      if (conifer) {
        const ch = 3.6 + rng() * 2;
        this._placeGeo(this.geo.cone, x, h * 0.55, z, 1.7, ch, 1.7, rng() * 3, M.conifer);
      } else {
        const leafMat = rng() < 0.15 ? M.leavesAutumn : rng() < 0.5 ? M.leaves : M.leavesDark;
        const r = 1.6 + rng() * 0.8;
        this._placeGeo(this.geo.crown, x, h + r * 0.55, z, r, r * 0.85, r, rng() * 3, leafMat);
        this._placeGeo(this.geo.crown, x + 0.5, h + r * 1.15, z - 0.3, r * 0.7, r * 0.6, r * 0.7, rng() * 3, leafMat);
      }
      this.buildingBlocks2D.push({ x: x - 1.2, z: z - 1.2, w: 2.4, d: 2.4, color: '#25401f' });
    }

    // =====================================================================
    // Vehicles & cover objects (baked into static batches)
    // =====================================================================
    _vehicleFootprint(x, z, rotY, len, wid, height, tag, color, coverR) {
      const isH = Math.abs(Math.sin(rotY)) > 0.7;
      const bw = isH ? len : wid;
      const bd = isH ? wid : len;
      this._addCollider(x - bw / 2, x + bw / 2, 0, height, z - bd / 2, z + bd / 2, tag);
      this.buildingBlocks2D.push({ x: x - bw / 2, z: z - bd / 2, w: bw, d: bd, color });
      this.coverPoints.push({ x, y: 0, z, radius: coverR });
    }

    _buildDestroyedTank(x, z, rotY) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const armorMat = this._mat(0x3b4235, 0.78, 0.35);
      const scorchMat = this._mat(0x1c1e21, 0.92, 0.2);
      const trackMat = this._mat(0x222528, 0.88, 0.1);

      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.15, 6.4), armorMat);
      hull.position.y = 0.85;
      const trackL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 6.6), trackMat);
      trackL.position.set(-1.55, 0.5, 0);
      const trackR = trackL.clone();
      trackR.position.x = 1.55;
      const turret = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 3.1), scorchMat);
      turret.position.set(0, 1.75, -0.2);
      turret.rotation.y = 0.45;
      turret.rotation.z = 0.08;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.6, 10), scorchMat);
      barrel.rotation.x = Math.PI / 2 + 0.12;
      barrel.rotation.z = -0.42;
      barrel.position.set(0.9, 1.75, -2.5);
      g.add(hull, trackL, trackR, turret, barrel);
      this._bakeGroup(g);
      this._vehicleFootprint(x, z, rotY, 6.6, 3.6, 2.2, 'tank', '#4d5d43', 4.0);
    }

    _buildDestroyedAPC(x, z, rotY) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const hullMat = this._mat(0x4b5148, 0.75, 0.3);
      const tireMat = this._mat(0x16181b, 0.9, 0.05);

      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.35, 5.8), hullMat);
      hull.position.y = 1.1;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 1.0), hullMat);
      nose.position.set(0, 0.85, -3.2);
      nose.rotation.x = 0.5;
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 0.55, 8), hullMat);
      turret.position.set(0, 2.0, -0.5);
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), tireMat);
      gun.rotation.x = Math.PI / 2;
      gun.position.set(0, 2.05, -1.6);
      g.add(hull, nose, turret, gun);
      const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 12);
      wheelGeo.rotateZ(Math.PI / 2);
      for (const wz of [-1.9, -0.65, 0.65, 1.9]) {
        for (const wx of [-1.35, 1.35]) {
          const w = new THREE.Mesh(wheelGeo, tireMat);
          w.position.set(wx, 0.48, wz);
          w.userData.noRay = true;
          g.add(w);
        }
      }
      this._bakeGroup(g);
      this._vehicleFootprint(x, z, rotY, 5.8, 2.9, 2.2, 'apc', '#64748b', 3.6);
    }

    _buildMilitaryTruck(x, z, rotY) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const bodyMat = this._mat(0x4a5238, 0.8, 0.2);
      const canvasMat = this._mat(0x5d6447, 0.95, 0.0);
      const tireMat = this._mat(0x16181b, 0.9, 0.05);
      const glassMat = this._mat(0x161d24, 0.2, 0.6);

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.5, 7.0), bodyMat);
      chassis.position.y = 0.85;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.6, 1.9), bodyMat);
      cab.position.set(0, 1.9, -2.4);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.6, 0.05), glassMat);
      windshield.position.set(0, 2.25, -3.36);
      windshield.userData.noRay = true;
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.1, 4.6), canvasMat);
      cargo.position.set(0, 2.15, 0.95);
      g.add(chassis, cab, windshield, cargo);
      const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.36, 12);
      wheelGeo.rotateZ(Math.PI / 2);
      for (const wz of [-2.4, 1.2, 2.5]) {
        for (const wx of [-1.15, 1.15]) {
          const w = new THREE.Mesh(wheelGeo, tireMat);
          w.position.set(wx, 0.52, wz);
          w.userData.noRay = true;
          g.add(w);
        }
      }
      this._bakeGroup(g);
      this._vehicleFootprint(x, z, rotY, 7.2, 2.5, 3.2, 'truck', '#5d6447', 4.0);
    }

    _buildAbandonedCar(x, z, rotY, colorHex) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const bodyMat = this._mat(colorHex, 0.55, 0.35);
      const glassMat = this._mat(0x161d24, 0.2, 0.6);
      const tireMat = this._mat(0x18181b, 0.9, 0.05);

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.4), bodyMat);
      chassis.position.y = 0.65;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.68, 2.2), glassMat);
      cabin.position.set(0, 1.38, -0.15);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, 2.0), bodyMat);
      roof.position.set(0, 1.74, -0.15);
      g.add(chassis, cabin, roof);
      const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
      wheelGeo.rotateZ(Math.PI / 2);
      for (const [wx, wy, wz] of [[-1.02, 0.36, 1.35], [1.02, 0.36, 1.35], [-1.02, 0.36, -1.35], [1.02, 0.36, -1.35]]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, wy, wz);
        w.userData.noRay = true;
        g.add(w);
      }
      this._bakeGroup(g);
      this._vehicleFootprint(x, z, rotY, 4.4, 2.1, 1.8, 'vehicle', '#64748b', 3.1);
    }

    _buildSandbagBunker(x, z, rotY = 0) {
      const isRot = Math.abs(Math.sin(rotY)) > 0.7;
      const M = this.mats.sandbag;
      for (let row = 0; row < 4; row++) {
        const count = 4 - (row % 2);
        for (let i = 0; i < count; i++) {
          const off = (i - (count - 1) / 2) * 0.78;
          const bx = isRot ? x : x + off;
          const bz = isRot ? z + off : z;
          this._placeGeo(this.geo.unitBox, bx, 0.13 + row * 0.25, bz, isRot ? 0.45 : 0.75, 0.26, isRot ? 0.75 : 0.45, 0, M);
        }
      }
      const bw = isRot ? 0.6 : 3.2;
      const bd = isRot ? 3.2 : 0.6;
      this._addRayAABB(x - bw / 2, x + bw / 2, 0, 1.05, z - bd / 2, z + bd / 2);
      this._addCollider(x - bw / 2, x + bw / 2, 0, 1.05, z - bd / 2, z + bd / 2, 'sandbag');
      this.buildingBlocks2D.push({ x: x - bw / 2, z: z - bd / 2, w: bw, d: bd, color: '#a1936b' });
      this.coverPoints.push({ x, y: 0, z, radius: 2.3 });
    }

    // 폭발하는 빨간 연료 드럼통 (경고 띠 · 화염 표지 · 뚜껑 마개)
    _addExplosiveDrum(x, z) {
      if (!this.explosiveDrums) this.explosiveDrums = [];
      if (!this._drumMats) {
        this._drumMats = {
          red: new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.5, metalness: 0.45 }),
          rim: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45, metalness: 0.6 }),
          label: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 }),
          black: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 })
        };
      }
      const M = this._drumMats;
      const g = new THREE.Group();
      const body = new THREE.Mesh(this.geo.drum, M.red);
      body.position.y = 0.525;
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);
      for (const y of [0.04, 0.36, 0.69, 1.02]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.018, 6, 20), M.rim);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        g.add(ring);
      }
      // 노란 경고 표지 (앞뒤)
      for (const a of [0, Math.PI]) {
        const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.343, 0.343, 0.2, 12, 1, true, a - 0.5, 1.0), M.label);
        lab.position.y = 0.53;
        g.add(lab);
        const mark = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.07, 12, 1, true, a - 0.14, 0.28), M.black);
        mark.position.y = 0.53;
        g.add(mark);
      }
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8), M.rim);
      cap.position.set(0.18, 1.06, 0.05);
      g.add(cap);
      g.position.set(x, 0, z);
      g.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(g);
      const ray = this._addRayAABB(x - 0.34, x + 0.34, 0, 1.05, z - 0.34, z + 0.34);
      const collider = this._addCollider(x - 0.38, x + 0.38, 0, 1.08, z - 0.38, z + 0.38, 'drum');
      this.explosiveDrums.push({ x, z, group: g, hp: 26, alive: true, handle: { ray, collider, navCells: [] } });
    }

    // 점 p 에 맞닿은 살아있는 폭발 드럼통
    explosiveDrumAt(p, tol = 0.12) {
      if (!this.explosiveDrums) return null;
      for (const d of this.explosiveDrums) {
        if (!d.alive) continue;
        if (Math.hypot(p.x - d.x, p.z - d.z) < 0.38 + tol && p.y > -0.1 && p.y < 1.15 + tol) return d;
      }
      return null;
    }

    // 드럼통 제거 (폭발 후): 메시·충돌·사격 판정 삭제
    removeExplosiveDrum(d) {
      d.alive = false;
      this.scene.remove(d.group);
      this.removeDynamicBox(d.handle);
    }

    _buildOilDrumCluster(x, z, count = 2) {
      const drumColors = [0x992b2b, 0x3f5236, 0x992b2b, 0x3b4d63, 0x7c5a2b, 0x992b2b];
      const offsets = [[0, 0], [0.76, 0.35], [-0.42, 0.72]];
      for (let i = 0; i < Math.min(count, 3); i++) {
        const dx = x + offsets[i][0];
        const dz = z + offsets[i][1];
        const color = drumColors[(Math.abs(Math.round(x + z)) + i) % drumColors.length];
        if (color === 0x992b2b) {
          // 빨간 드럼통 = 인화성 연료통: 개별 메시로 두고 피해를 받으면 폭발
          this._addExplosiveDrum(dx, dz);
          continue;
        }
        const mat = this._mat(color, 0.62, 0.45);
        this._placeGeo(this.geo.drum, dx, 0.525, dz, 1, 1, 1, 0, mat);
        this._addRayAABB(dx - 0.34, dx + 0.34, 0, 1.05, dz - 0.34, dz + 0.34);
        this._addCollider(dx - 0.38, dx + 0.38, 0, 1.08, dz - 0.38, dz + 0.38, 'drum');
      }
      this.coverPoints.push({ x, y: 0, z, radius: 1.8 });
      this.buildingBlocks2D.push({ x: x - 0.7, z: z - 0.7, w: 1.4, d: 1.4, color: '#b45309' });
    }

    _buildCrateStack(x, z, rng) {
      const M = this.mats.crate;
      this._addBox(x, 0.85, z, 1.7, 1.7, 1.7, M, { cover: true, minimap: true, minimapColor: '#926c44' });
      this._addBox(x + 1.75, 0.85, z + 0.1, 1.7, 1.7, 1.7, M, { cover: true, minimap: true, minimapColor: '#926c44' });
      if (rng() < 0.6) this._addBox(x + 0.8, 2.55, z, 1.6, 1.7, 1.6, M, { cover: false });
    }

    _placeGeoEuler(geometry, x, y, z, sx, sy, sz, rx, ry, rz, material, castShadow = true) {
      this._tmpE.set(rx, ry, rz);
      this._tmpQ.setFromEuler(this._tmpE);
      this._tmpV.set(x, y, z);
      this._tmpS.set(sx, sy, sz);
      this._tmpM.compose(this._tmpV, this._tmpQ, this._tmpS);
      this._batch(geometry, this._tmpM, material, castShadow);
    }

    // ---------- New cover types ----------
    // Shipping container (corrugated steel, 6m) — large hard cover
    _buildContainer(x, z, alongZ, rng, baseY = 0) {
      const colors = [0x9a3b2a, 0x2f5d8a, 0x3f6b3a, 0xb07a2a, 0x6b6f76, 0x7a2f4a];
      const mat = this._mat(colors[Math.floor(rng() * colors.length)], 0.7, 0.35);
      const rib = this._mat(0x1f2328, 0.8, 0.3);
      const L = 6.1;
      const W = 2.44;
      const H = 2.6;
      const w = alongZ ? W : L;
      const d = alongZ ? L : W;
      this._addBox(x, baseY + H / 2, z, w, H, d, mat, { walkable: true, minimap: true, minimapColor: '#8a5a3a' });
      // Corrugation ribs on the long sides
      for (let i = 0; i < 12; i++) {
        const o = -L / 2 + 0.3 + i * ((L - 0.6) / 11);
        if (alongZ) {
          this._batchBox(x - W / 2 - 0.02, baseY + H / 2, z + o, 0.05, H * 0.92, 0.12, mat);
          this._batchBox(x + W / 2 + 0.02, baseY + H / 2, z + o, 0.05, H * 0.92, 0.12, mat);
        } else {
          this._batchBox(x + o, baseY + H / 2, z - W / 2 - 0.02, 0.12, H * 0.92, 0.05, mat);
          this._batchBox(x + o, baseY + H / 2, z + W / 2 + 0.02, 0.12, H * 0.92, 0.05, mat);
        }
      }
      // Door end: locking bars
      for (const o of [-0.5, 0.5]) {
        if (alongZ) this._batchBox(x + o, baseY + H / 2, z + L / 2 + 0.04, 0.06, H * 0.9, 0.06, rib);
        else this._batchBox(x + L / 2 + 0.04, baseY + H / 2, z + o, 0.06, H * 0.9, 0.06, rib);
      }
      if (baseY === 0) this.coverPoints.push({ x, y: 0, z, radius: 4.2 });
    }

    // Hesco bastion (wire-mesh sand-filled gabions)
    _buildHesco(x, z, alongZ) {
      const sand = this._mat(0xb49a6a, 0.95, 0.0);
      const wire = this._mat(0x3a3f45, 0.6, 0.6);
      for (let i = -1; i <= 1; i++) {
        const bx = alongZ ? x : x + i * 1.12;
        const bz = alongZ ? z + i * 1.12 : z;
        this._batchBox(bx, 0.68, bz, 1.08, 1.36, 1.08, sand);
        this._batchBox(bx, 1.37, bz, 1.12, 0.04, 1.12, wire);
        for (const e of [-0.54, 0.54]) {
          this._batchBox(bx + (alongZ ? e : 0), 0.68, bz + (alongZ ? 0 : e), alongZ ? 0.03 : 1.1, 1.36, alongZ ? 1.1 : 0.03, wire);
        }
      }
      const w = alongZ ? 1.12 : 3.36;
      const d = alongZ ? 3.36 : 1.12;
      this._addRayAABB(x - w / 2, x + w / 2, 0, 1.38, z - d / 2, z + d / 2);
      this._addCollider(x - w / 2, x + w / 2, 0, 1.38, z - d / 2, z + d / 2, 'hesco');
      this.buildingBlocks2D.push({ x: x - w / 2, z: z - d / 2, w, d, color: '#b49a6a' });
      this.coverPoints.push({ x, y: 0, z, radius: 2.6 });
    }

    // Large concrete drainage pipes lying on the road
    _buildConcretePipe(x, z, alongZ) {
      if (!this.geo.pipe) this.geo.pipe = new THREE.CylinderGeometry(0.85, 0.85, 2.4, 16, 1, true);
      if (!this.geo.pipeRing) this.geo.pipeRing = new THREE.RingGeometry(0.62, 0.85, 16);
      const mat = this.mats.barrier;
      // 내벽은 안쪽 면을 렌더링(BackSide), 양 끝은 고리로 막아 벽 두께가 보이게 (반투명해 보이던 문제 수정)
      if (!this._pipeInnerMat) this._pipeInnerMat = new THREE.MeshStandardMaterial({ color: 0x45484c, roughness: 0.95, metalness: 0, side: THREE.BackSide });
      if (!this._pipeEndMat) {
        this._pipeEndMat = mat.clone();
        this._pipeEndMat.side = THREE.DoubleSide;
      }
      const inner = this._pipeInnerMat;
      for (const off of [-0.95, 0.95]) {
        const px = alongZ ? x + off : x;
        const pz = alongZ ? z : z + off;
        // cylinder axis = Y by default -> rotate to lie along X or Z
        this._placeGeoEuler(this.geo.pipe, px, 0.85, pz, 1, 1, 1, alongZ ? Math.PI / 2 : 0, 0, alongZ ? 0 : Math.PI / 2, mat);
        this._placeGeoEuler(this.geo.pipe, px, 0.85, pz, 0.74, 1.0, 0.74, alongZ ? Math.PI / 2 : 0, 0, alongZ ? 0 : Math.PI / 2, inner, false);
        for (const end of [-1.2, 1.2]) {
          if (alongZ) this._placeGeoEuler(this.geo.pipeRing, px, 0.85, pz + end, 1, 1, 1, 0, 0, 0, this._pipeEndMat, false);
          else this._placeGeoEuler(this.geo.pipeRing, px + end, 0.85, pz, 1, 1, 1, 0, Math.PI / 2, 0, this._pipeEndMat, false);
        }
      }
      const w = alongZ ? 3.6 : 2.4;
      const d = alongZ ? 2.4 : 3.6;
      this._addRayAABB(x - w / 2, x + w / 2, 0, 1.7, z - d / 2, z + d / 2);
      this._addCollider(x - w / 2, x + w / 2, 0, 1.7, z - d / 2, z + d / 2, 'pipe');
      this.buildingBlocks2D.push({ x: x - w / 2, z: z - d / 2, w, d, color: '#9ca3af' });
      this.coverPoints.push({ x, y: 0, z, radius: 2.8 });
    }

    // Czech hedgehog anti-tank obstacles (partial cover)
    _buildHedgehogs(x, z, rng) {
      const steel = this._mat(0x34383d, 0.55, 0.75);
      const n = 2 + Math.floor(rng() * 2);
      for (let i = 0; i < n; i++) {
        const hx = x + (i - (n - 1) / 2) * 2.0;
        const hz = z + (rng() - 0.5) * 1.2;
        const ry = rng() * Math.PI;
        this._placeGeoEuler(this.geo.unitBox, hx, 0.7, hz, 0.14, 1.9, 0.14, Math.PI / 4, ry, 0, steel);
        this._placeGeoEuler(this.geo.unitBox, hx, 0.7, hz, 0.14, 1.9, 0.14, -Math.PI / 4, ry, 0, steel);
        this._placeGeoEuler(this.geo.unitBox, hx, 0.7, hz, 1.9, 0.14, 0.14, 0, ry, Math.PI / 4, steel);
        this._addRayAABB(hx - 0.35, hx + 0.35, 0, 1.3, hz - 0.35, hz + 0.35);
        this._addCollider(hx - 0.6, hx + 0.6, 0, 1.3, hz - 0.6, hz + 0.6, 'hedgehog');
      }
      this.buildingBlocks2D.push({ x: x - n, z: z - 0.8, w: n * 2, d: 1.6, color: '#4b5563' });
      this.coverPoints.push({ x, y: 0, z, radius: 2.2 });
    }

    // Stacked tires
    _buildTireStack(x, z, rng) {
      if (!this.geo.tire) this.geo.tire = new THREE.TorusGeometry(0.36, 0.14, 8, 16).rotateX(Math.PI / 2);
      const rubber = this._mat(0x151618, 0.95, 0.05);
      const stacks = 2 + Math.floor(rng() * 2);
      for (let s = 0; s < stacks; s++) {
        const sx = x + (s - (stacks - 1) / 2) * 1.05;
        const n = 3 + Math.floor(rng() * 3);
        for (let i = 0; i < n; i++) this._placeGeo(this.geo.tire, sx, 0.14 + i * 0.27, z, 1, 1, 1, rng() * 3, rubber);
        const h = n * 0.27 + 0.02;
        this._addRayAABB(sx - 0.48, sx + 0.48, 0, h, z - 0.48, z + 0.48);
        this._addCollider(sx - 0.5, sx + 0.5, 0, h, z - 0.5, z + 0.5, 'tires');
      }
      this.buildingBlocks2D.push({ x: x - stacks * 0.55, z: z - 0.5, w: stacks * 1.1, d: 1.0, color: '#27272a' });
      this.coverPoints.push({ x, y: 0, z, radius: 2.0 });
    }

    // Burnt-out city bus (long hard cover)
    _buildBurntBus(x, z, alongZ) {
      const rotY = alongZ ? 0 : Math.PI / 2;
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const scorch = this._mat(0x2a2522, 0.95, 0.25);
      const paint = this._mat(0x8a5a22, 0.8, 0.3);
      const glass = this._mat(0x0b0c0e, 0.4, 0.4);
      const tire = this._mat(0x111214, 0.95, 0.05);
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 11), scorch);
      body.position.y = 1.65;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.5, 8), paint);
      stripe.position.set(0, 1.0, 1.0);
      const windows = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.8, 9.6), glass);
      windows.position.set(0, 2.2, 0.3);
      windows.userData.noRay = true;
      g.add(body, stripe, windows);
      const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.36, 12);
      wheelGeo.rotateZ(Math.PI / 2);
      for (const wz of [-3.8, 3.4]) {
        for (const wx of [-1.15, 1.15]) {
          const w = new THREE.Mesh(wheelGeo, tire);
          w.position.set(wx, 0.5, wz);
          w.userData.noRay = true;
          g.add(w);
        }
      }
      this._bakeGroup(g);
      this._vehicleFootprint(x, z, rotY, 11, 2.6, 2.9, 'bus', '#57534e', 5.5);
    }

    // Dumpster
    _buildDumpster(x, z, alongZ) {
      const green = this._mat(0x2f4f3a, 0.7, 0.45);
      const w = alongZ ? 1.2 : 1.9;
      const d = alongZ ? 1.9 : 1.2;
      this._addBox(x, 0.65, z, w, 1.3, d, green, { cover: true, minimap: true, minimapColor: '#2f4f3a' });
      this._placeGeoEuler(this.geo.unitBox, x, 1.42, z, w + 0.05, 0.05, d * 0.55, alongZ ? 0 : -0.5, 0, alongZ ? 0.5 : 0, this._mat(0x1f2a22, 0.7, 0.4));
    }

    // Debris pile from collapsed facades (rubble + slab + rebar)
    _buildDebrisPile(x, z, rng, withPillar = false) {
      const M = this.mats;
      this._addBox(x, 0.55, z, 2.6, 1.1, 2.0, M.rubble, { cover: true, minimap: true, minimapColor: '#5c6066' });
      for (let i = 0; i < 5; i++) {
        const s = 0.4 + rng() * 0.5;
        this._placeGeo(this.geo.rubble, x + (rng() - 0.5) * 2.6, 0.9 + rng() * 0.3, z + (rng() - 0.5) * 2.0, s, s * 0.7, s, rng() * 6, M.rubble);
      }
      this._placeGeoEuler(this.geo.unitBox, x + 0.4, 1.1, z - 0.2, 2.2, 0.22, 1.4, 0.35, rng() * 3, 0.2, M.barrier);
      for (let i = 0; i < 3; i++) {
        this._placeGeoEuler(this.geo.unitBox, x + (rng() - 0.5) * 1.6, 1.4, z + (rng() - 0.5) * 1.2, 0.04, 1.4, 0.04, (rng() - 0.5) * 1.2, 0, (rng() - 0.5) * 1.2, M.pole);
      }
      if (withPillar) this._buildBrokenPillar(x + 1.9, z + 1.3, 1.6 + rng() * 2.2);
      this.coverPoints.push({ x, y: 0, z, radius: 2.4 });
    }

    // Broken concrete column with exposed rebar
    _buildBrokenPillar(x, z, h) {
      const M = this.mats;
      this._addBox(x, h / 2, z, 0.75, h, 0.75, M.barrier, { cover: true, minimap: true, minimapColor: '#6b7280' });
      this._placeGeo(this.geo.rubble, x + 0.1, h + 0.05, z - 0.05, 0.45, 0.3, 0.42, 0.8, M.rubble);
      for (const [rx, rz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) {
        this._placeGeoEuler(this.geo.unitBox, x + rx, h + 0.35, z + rz, 0.035, 0.75, 0.035, rx * 0.8, 0, rz * 0.8, M.pole);
      }
      this._placeGeo(this.geo.rubble, x + 0.7, 0.25, z + 0.3, 0.55, 0.4, 0.5, 2.1, M.rubble);
    }

    // Collapsed building lot
    _buildCollapsedLot(x, z, rng) {
      const M = this.mats;
      const W = this.mats.walls;
      const wallMat = [W.concrete, W.brick, W.beige, W.darkBrick][Math.floor(rng() * 4)];
      this._addBox(x, 0.15, z, 14, 0.3, 14, M.floor, { collide: false, walkable: true, castShadow: false, minimap: true, minimapColor: '#4b4f55' });
      // Two broken outer walls (irregular height)
      for (let i = 0; i < 6; i++) {
        const h = 1.2 + rng() * (i < 3 ? 5.5 : 3.0);
        this._addBox(x - 6.6 + i * 2.2 + 1.1, h / 2 + 0.3, z - 6.7, 2.2, h, 0.5, wallMat, { cover: true });
      }
      for (let i = 0; i < 5; i++) {
        const h = 0.9 + rng() * 4.0;
        if (i === 2) continue; // breach gap
        this._addBox(x - 6.7, h / 2 + 0.3, z - 4.4 + i * 2.2, 0.5, h, 2.2, wallMat, { cover: true });
      }
      // Fallen floor slab leaning on the rubble (visual tilt, low collider)
      this._placeGeoEuler(this.geo.unitBox, x + 1.5, 1.4, z + 0.5, 6.5, 0.3, 4.5, 0, 0.3, 0.38, M.floor);
      this._addRayAABB(x - 1.5, x + 4.5, 0.3, 2.6, z - 1.6, z + 2.6);
      this._addCollider(x - 1.0, x + 4.0, 0.3, 1.8, z - 1.4, z + 2.4, 'slab');
      this.coverPoints.push({ x: x + 1.5, y: 0, z: z + 0.5, radius: 3.5 });
      // Remaining pillars & debris
      this._buildBrokenPillar(x - 3, z + 4.5, 2.5 + rng() * 3);
      this._buildBrokenPillar(x + 4.5, z - 4, 1.5 + rng() * 2);
      this._buildDebrisPile(x - 2.5, z - 2.5, rng, false);
      this._buildDebrisPile(x + 4, z + 5, rng, false);
    }

    _buildJerseyBarrier(x, z, alongZ) {
      const M = this.mats.barrier;
      const w = alongZ ? 0.9 : 3.8;
      const d = alongZ ? 3.8 : 0.9;
      this._addBox(x, 0.35, z, w, 0.7, d, M, { cover: true, minimap: true, minimapColor: '#788496' });
      this._addBox(x, 0.95, z, alongZ ? 0.45 : 3.8, 0.5, alongZ ? 3.8 : 0.45, M, {});
    }

    // Scatter vehicles, armor, barriers & sandbags along every road
    _buildRoadCover() {
      const rng = this.rng;
      const placed = [];
      const sp = window.UrbanFPS.PLAYER_SPAWN;
      const clear = [...this.supplyDropZones.map((z) => ({ x: z.x, z: z.z, r: 8 })), { x: sp.x, z: sp.z, r: 13 }];
      const carColors = [0x3b4d5e, 0x6b3a3a, 0x4b5548, 0x52525b, 0x374151, 0x5b4a42, 0x7c6f5a, 0x1f2937, 0x8b8f94, 0x2c3e50];
      const crossings = LINES;
      const ext = MAP_HALF - 18;

      const isFree = (px, pz) => {
        for (const c of clear) if (Math.hypot(px - c.x, pz - c.z) < c.r) return false;
        for (const p of placed) if (Math.hypot(px - p.x, pz - p.z) < 6.2) return false;
        return true;
      };

      const place = (px, pz, alongZ) => {
        const base = alongZ ? 0 : Math.PI / 2;
        const sideways = rng() < 0.15;
        const rotY = base + (sideways ? Math.PI / 2 : 0) + (rng() - 0.5) * 0.5;
        const t = rng();
        if (t < 0.24) this._buildAbandonedCar(px, pz, rotY, carColors[Math.floor(rng() * carColors.length)]);
        else if (t < 0.3) this._buildMilitaryTruck(px, pz, rotY);
        else if (t < 0.37) this._buildDestroyedTank(px, pz, rotY);
        else if (t < 0.44) this._buildDestroyedAPC(px, pz, rotY);
        else if (t < 0.48) this._buildBurntBus(px, pz, alongZ);
        else if (t < 0.54) this._buildJerseyBarrier(px, pz, sideways ? !alongZ : alongZ);
        else if (t < 0.6) this._buildSandbagBunker(px, pz, rng() < 0.5 ? 0 : Math.PI / 2);
        else if (t < 0.64) this._buildOilDrumCluster(px, pz, 2 + Math.floor(rng() * 2));
        else if (t < 0.68) this._buildCrateStack(px, pz, rng);
        else if (t < 0.73) this._buildContainer(px, pz, alongZ, rng);
        else if (t < 0.78) this._buildHesco(px, pz, sideways ? alongZ : !alongZ);
        else if (t < 0.82) this._buildConcretePipe(px, pz, rng() < 0.5);
        else if (t < 0.86) this._buildHedgehogs(px, pz, rng);
        else if (t < 0.89) this._buildTireStack(px, pz, rng);
        else if (t < 0.92) this._buildDumpster(px, pz, alongZ);
        else this._buildDebrisPile(px, pz, rng, true);
        placed.push({ x: px, z: pz });
      };

      const nearCrossing = (v) => crossings.some((c) => Math.abs(v - c) < 13);

      for (const X of crossings) {
        for (let z = -ext; z <= ext; z += 10 + rng() * 5) {
          if (nearCrossing(z) && rng() < 0.6) continue;
          const lane = rng() < 0.5 ? -1 : 1;
          const px = X + lane * (2.5 + rng() * 4.2);
          if (isFree(px, z)) place(px, z, true);
        }
      }
      for (const Z of crossings) {
        for (let x = -ext; x <= ext; x += 10 + rng() * 5) {
          if (nearCrossing(x) && rng() < 0.6) continue;
          const lane = rng() < 0.5 ? -1 : 1;
          const pz = Z + lane * (2.5 + rng() * 4.2);
          if (isFree(x, pz)) place(x, pz, false);
        }
      }

      for (const p of placed) {
        if (rng() < 0.3) this.itemSpawnSpots.push({ x: p.x + 2.8, y: 0.1, z: p.z + 1.5 });
      }
    }

    _buildStreetlightsAndTrees() {
      const M = this.mats;
      const rng = this.rng;
      const addLamp = (x, z, ax, az) => {
        this._addBox(x, 3.0, z, 0.22, 6.0, 0.22, M.pole, { collide: true, raycast: true });
        this._addBox(x + ax * 0.75, 5.9, z + az * 0.75, ax !== 0 ? 1.5 : 0.24, 0.14, az !== 0 ? 1.5 : 0.24, M.pole, { collide: false, raycast: false });
        const bx = x + ax * 1.25;
        const bz = z + az * 1.25;
        this._batchBox(bx, 5.8, bz, ax !== 0 ? 0.45 : 0.24, 0.1, az !== 0 ? 0.45 : 0.24, M.bulb, false);
        this.streetLights.push({ x: bx, y: 5.8, z: bz });
      };
      const roads = ROADS;
      const nearRoad = (v, list, r) => list.some((c) => Math.abs(v - c) < r);
      const ext = MAP_HALF - 26;
      const off = 10.5;

      for (const X of roads) {
        for (let z = -ext; z <= ext; z += 32) {
          if (nearRoad(z, LINES, 14)) continue;
          addLamp(X - off, z, 1, 0);
          addLamp(X + off, z, -1, 0);
          const tz = z + 16;
          if (tz < ext && !nearRoad(tz, LINES, 15)) {
            this._buildTree(X - off - 1.3, tz, rng);
            this._buildTree(X + off + 1.3, tz, rng);
          }
        }
      }
      for (const Z of roads) {
        for (let x = -ext; x <= ext; x += 32) {
          if (nearRoad(x, LINES, 14)) continue;
          addLamp(x, Z - off, 0, 1);
          addLamp(x, Z + off, 0, -1);
          const tx = x + 16;
          if (tx < ext && !nearRoad(tx, LINES, 15)) {
            this._buildTree(tx, Z - off - 1.3, rng);
            this._buildTree(tx, Z + off + 1.3, rng);
          }
        }
      }
      // Ring road lamps & trees (inner side of the ring)
      const ringIn = RING - 11;
      for (let v = -ext; v <= ext; v += 36) {
        if (nearRoad(v, LINES, 14)) continue;
        addLamp(ringIn, v, 1, 0);
        addLamp(-ringIn, v, -1, 0);
        addLamp(v, ringIn, 0, 1);
        addLamp(v, -ringIn, 0, -1);
        const tv = v + 18;
        if (tv < ext && !nearRoad(tv, LINES, 15)) {
          this._buildTree(ringIn - 1.3, tv, rng);
          this._buildTree(-ringIn + 1.3, tv, rng);
          this._buildTree(tv, ringIn - 1.3, rng);
          this._buildTree(tv, -ringIn + 1.3, rng);
        }
      }
    }

    _buildRoadSpawnPoints() {
      const ext = MAP_HALF - 16;
      for (const X of LINES) {
        for (let z = -ext; z <= ext; z += 17) {
          this.spawnPoints.push({ x: X + (Math.round(z) % 2 === 0 ? 3 : -3), y: 0, z, isRooftop: false });
        }
      }
      for (const Z of LINES) {
        for (let x = -ext; x <= ext; x += 17) {
          this.spawnPoints.push({ x, y: 0, z: Z + (Math.round(x) % 2 === 0 ? 3 : -3), isRooftop: false });
        }
      }
      for (const X of LINES) {
        for (let z = -ext; z <= ext; z += 34) this.itemSpawnSpots.push({ x: X + 8.5, y: 0.1, z });
      }
    }

    // =====================================================================
    // 이라크 맵 (사막 도시)
    //  콘크리트 담장 집 · 수크(시장) 거리 · 푸른 돔 모스크 · 옛 정부 청사 · 미군 전진기지(FOB, T-월)
    //  대추야자 숲 · 수로와 밭 · 폐허 · 전봇대
    //  맵 가장자리는 모래 둔덕과 야자수, 그 너머는 평평한 사막 지평선과 낮은 메사
    // =====================================================================
    _buildIraqMap() {
      this._createIraqAssets();
      this._iqRects = []; // 도로 엄폐물이 들어가면 안 되는 구역
      this.supplyDropZones = [];
      for (const x of IQ_ROADS) for (const z of IQ_ROADS) this.supplyDropZones.push(x === 0 && z === 0 ? { x: 0, z: -30 } : { x, z }); // (0,0)은 로터리
      this.supplyDropZones.push({ x: 116, z: 140 }); // FOB 헬기장

      this._iqGroundAndRoads();
      this._iqPerimeterAndMountains();
      this._iqBazaar();
      this._iqMosque(36, -52);
      this._iqFort(-124, -124);
      this._iqFOB(127, 127);
      this._iqVillages();
      this._iqRoadCover();
      this._iqSpawnPoints();
    }

    _createIraqAssets() {
      const tex = (w, h, draw, rx = 1, ry = 1) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        draw(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rx, ry);
        return t;
      };
      const R = Math.random;
      const sand = tex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#b39a74';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 16000; i++) {
          const v = R() * 40 - 20;
          ctx.fillStyle = `rgb(${179 + v},${154 + v * 0.9},${116 + v * 0.8})`;
          ctx.fillRect(R() * w, R() * h, 2, 2);
        }
        for (let i = 0; i < 12; i++) {
          ctx.fillStyle = R() < 0.5 ? 'rgba(120,98,70,0.16)' : 'rgba(215,195,160,0.18)';
          ctx.beginPath();
          ctx.arc(R() * w, R() * h, 20 + R() * 60, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 260; i++) { // 자갈
          const v = R() * 40;
          ctx.fillStyle = `rgb(${118 + v},${106 + v},${92 + v})`;
          const s = 2 + R() * 4;
          ctx.fillRect(R() * w, R() * h, s, s * 0.8);
        }
      }, 60, 60);
      // 도로: 햇볕에 바랜 회색 아스팔트 + 가장자리에 쌓이고 얇게 덮인 모래 (가로 = 도로 폭, 세로 = 길이 방향)
      const road = tex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#74716b';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) { // 골재 알갱이
          const v = R() * 36 - 18;
          ctx.fillStyle = `rgb(${114 + v},${111 + v},${105 + v})`;
          ctx.fillRect(R() * w, R() * h, 1 + R() * 1.5, 1 + R() * 1.5);
        }
        for (let i = 0; i < 10; i++) { // 바랜 얼룩 · 땜질 자국
          const x = R() * w;
          const y = R() * h;
          ctx.fillStyle = R() < 0.6 ? 'rgba(150,146,138,0.16)' : 'rgba(55,53,50,0.2)';
          ctx.fillRect(x, y, 15 + R() * 40, 10 + R() * 30);
        }
        ctx.strokeStyle = 'rgba(55,52,48,0.5)'; // 균열
        ctx.lineWidth = 1;
        for (let i = 0; i < 7; i++) {
          let x = R() * w;
          let y = R() * h;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 22; y += R() * 14; ctx.lineTo(x, y); }
          ctx.stroke();
        }
        // 희미하게 남은 중앙 점선
        ctx.fillStyle = 'rgba(190,184,168,0.25)';
        ctx.fillRect(w / 2 - 2, 20, 4, 90);
        ctx.fillRect(w / 2 - 2, 148, 4, 90);
        // 얇게 깔린 모래 먼지 (전체)
        for (let i = 0; i < 2500; i++) {
          ctx.fillStyle = `rgba(${150 + R() * 16},${132 + R() * 12},${100 + R() * 10},${0.08 + R() * 0.14})`;
          ctx.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2);
        }
        // 바람에 밀린 모래 줄 (비스듬히)
        for (let i = 0; i < 6; i++) {
          const y = R() * h;
          const g = ctx.createLinearGradient(0, y, 0, y + 18);
          g.addColorStop(0, 'rgba(150,132,100,0)');
          g.addColorStop(0.5, 'rgba(150,132,100,0.14)');
          g.addColorStop(1, 'rgba(150,132,100,0)');
          ctx.fillStyle = g;
          ctx.save();
          ctx.translate(w / 2, y);
          ctx.rotate((R() - 0.5) * 0.5);
          ctx.fillRect(-w * 0.35, -9, w * 0.7, 18);
          ctx.restore();
        }
        // 양쪽 가장자리에 쌓인 모래 (길이 방향으로 이어지도록 주기 함수로 굴곡)
        for (let y = 0; y < h; y++) {
          const t = (y / h) * Math.PI * 2;
          for (const side of [0, 1]) {
            const ph = side * 1.7;
            const depth = 30 + 14 * Math.sin(t * 2 + ph) + 8 * Math.sin(t * 5 + ph * 2) + 4 * Math.sin(t * 11);
            const g = side === 0 ? ctx.createLinearGradient(0, 0, depth, 0) : ctx.createLinearGradient(w, 0, w - depth, 0);
            g.addColorStop(0, 'rgba(152,134,102,0.7)');
            g.addColorStop(0.55, 'rgba(152,134,102,0.3)');
            g.addColorStop(1, 'rgba(152,134,102,0)');
            ctx.fillStyle = g;
            if (side === 0) ctx.fillRect(0, y, depth, 1); else ctx.fillRect(w - depth, y, depth, 1);
          }
        }
      }, 1, 1);
      const mud = tex(256, 256, (ctx, w, h) => { // (이름 유지) 회반죽 바른 콘크리트 블록 벽
        ctx.fillStyle = '#cdbb98';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 5000; i++) {
          const v = R() * 26 - 13;
          ctx.fillStyle = `rgb(${205 + v},${187 + v},${152 + v})`;
          ctx.fillRect(R() * w, R() * h, 2, 2);
        }
        ctx.strokeStyle = 'rgba(120,104,80,0.16)'; // 희미한 블록 줄눈
        ctx.lineWidth = 1;
        for (let y = 0; y < h; y += 32) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
          for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke(); }
        }
        for (let i = 0; i < 8; i++) { // 벗겨진 회반죽 · 얼룩
          ctx.fillStyle = R() < 0.5 ? 'rgba(150,132,104,0.22)' : 'rgba(110,98,82,0.14)';
          ctx.fillRect(R() * w, R() * h, 18 + R() * 50, 8 + R() * 26);
        }
        for (let i = 0; i < 25; i++) { // 총탄 자국
          ctx.fillStyle = 'rgba(70,62,52,0.5)';
          ctx.beginPath(); ctx.arc(R() * w, R() * h, 1 + R() * 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(110,92,66,0.3)'; // 아래쪽 먼지
        ctx.fillRect(0, h - 20, w, 20);
      }, 2, 2);

      const M = (p) => new THREE.MeshStandardMaterial(p);
      this.iq = {
        sand: M({ map: sand, color: 0x8c8070, roughness: 1 }),
        road: M({ map: road, color: 0xdedbd6, roughness: 0.96 }),
        roadEW: null,
        wall: M({ map: mud, roughness: 0.92 }),
        wallDark: M({ map: mud, color: 0xd8c3a0, roughness: 0.92 }),
        wallLight: M({ map: mud, color: 0xfff8ec, roughness: 0.9 }),
        wallOchre: M({ map: mud, color: 0xe8c08a, roughness: 0.92 }),
        plaster: M({ map: mud, color: 0xfffaf0, roughness: 0.88 }),
        dome: M({ color: 0x2f6fb0, roughness: 0.35, metalness: 0.3 }),
        tile: M({ color: 0x3d8fc0, roughness: 0.4, metalness: 0.2 }),
        asphalt: M({ map: this.textures.asphalt, color: 0xc9bfae, roughness: 0.95 }),
        concrete: M({ map: this.textures.concrete, color: 0xd6d0c2, roughness: 0.92 }),
        gates: [0x2f6b4a, 0x2c4f7c, 0x7a2f2f, 0x5a5f66].map((c) => M({ color: c, roughness: 0.6, metalness: 0.4 })),
        tankBlack: M({ color: 0x1e2022, roughness: 0.6 }),
        tankWhite: M({ color: 0xe8e6e0, roughness: 0.6 }),
        dish: M({ color: 0xd8d8d4, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }),
        ac: M({ color: 0xc9c7c0, roughness: 0.6, metalness: 0.3 }),
        palmTrunk: M({ color: 0x6b5638, roughness: 1 }),
        palmLeaf: M({ color: 0x4f6b2e, roughness: 0.9, side: THREE.DoubleSide }),
        palmLeafDry: M({ color: 0x8a7a45, roughness: 0.95, side: THREE.DoubleSide }),
        sign: [0x1f5f8a, 0xb0302a, 0x2f7a3a, 0xd9a52a].map((c) => M({ color: c, roughness: 0.6 })),
        gold: M({ color: 0xc9a23a, roughness: 0.35, metalness: 0.75 }),
        beam: M({ color: 0x5a4026, roughness: 0.9 }),
        rock: M({ color: 0x8c7b66, roughness: 1, flatShading: true }),
        rockDark: M({ color: 0x6d604f, roughness: 1, flatShading: true }),
        soil: M({ color: 0x5e4a33, roughness: 1 }),
        wheat: M({ color: 0xbca55a, roughness: 0.95 }),
        greens: M({ color: 0x5f7f34, roughness: 0.95 }),
        poppyLeaf: M({ color: 0x6f8f4a, roughness: 0.95 }),
        poppy: M({ color: 0xc4313a, roughness: 0.8 }),
        poplar: M({ color: 0x55743a, roughness: 0.9 }),
        leaves: M({ color: 0x5f7d38, roughness: 0.9 }),
        leavesDust: M({ color: 0x7c8650, roughness: 0.92 }),
        shrub: M({ color: 0x6f6a45, roughness: 1 }),
        hay: M({ color: 0xc7ab62, roughness: 1 }),
        stone: M({ color: 0x8f8679, roughness: 0.95 }),
        pot: M({ color: 0x9c5a35, roughness: 0.85 }),
        dark: M({ color: 0x241c14, roughness: 1 }),
        tent: M({ color: 0x9c8b62, roughness: 0.95 }),
        cloths: [0x8b2e2e, 0x2c4f7c, 0x3f6b3a, 0x8a6a2a, 0x6b2a52, 0xb0743a].map((c) => M({ color: c, roughness: 0.95, side: THREE.DoubleSide })),
        carpets: [0x7a1f22, 0x2a3f6b, 0x6b2a52, 0x8a3a1a].map((c) => M({ color: c, roughness: 0.95 })),
        fruits: [0xd9822b, 0xb8282e, 0x6f9a2a, 0xd9b23a].map((c) => M({ color: c, roughness: 0.7 }))
      };
      // 건물 바닥 · 지붕 · 계단: 모래빛 콘크리트
      this.mats.floor = M({ map: this.textures.concrete, color: 0xd9ccb2, roughness: 0.95 });
      this.mats.stair = M({ map: this.textures.concrete, color: 0xbfb197, roughness: 0.95 });
      // 흙길 · 아스팔트: 길이 방향으로 텍스처 반복 (세로 길 / 가로 길용 따로)
      road.repeat.set(1, 40);
      // 가로 길: 같은 그림을 90° 돌린 캔버스 (모래가 도로 양옆에 오도록)
      const rc = document.createElement('canvas');
      rc.width = road.image.height;
      rc.height = road.image.width;
      const rctx = rc.getContext('2d');
      rctx.translate(rc.width, 0);
      rctx.rotate(Math.PI / 2);
      rctx.drawImage(road.image, 0, 0);
      const roadEW = new THREE.CanvasTexture(rc);
      roadEW.wrapS = roadEW.wrapT = THREE.RepeatWrapping;
      roadEW.repeat.set(40, 1);
      this.iq.roadEW = M({ map: roadEW, color: 0xdedbd6, roughness: 0.96 });
      const asNS = this.textures.asphalt.clone();
      asNS.needsUpdate = true;
      asNS.repeat.set(2, 60);
      const asEW = this.textures.asphalt.clone();
      asEW.needsUpdate = true;
      asEW.repeat.set(60, 2);
      this.iq.asphaltNS = M({ map: asNS, color: 0xa8a090, roughness: 0.95 });
      this.iq.asphaltEW = M({ map: asEW, color: 0xa8a090, roughness: 0.95 });
      // 먼 메사·구릉: 꼭짓점을 흔들어 울퉁불퉁하게
      const mg = new THREE.ConeGeometry(1, 1, 10, 4).translate(0, 0.5, 0);
      const p = mg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y > 0.02 && y < 0.98) {
          const k = 1 + (this.rng() - 0.5) * 0.35;
          p.setX(i, p.getX(i) * k);
          p.setZ(i, p.getZ(i) * k);
          p.setY(i, y + (this.rng() - 0.5) * 0.06);
        }
      }
      mg.computeVertexNormals();
      this.geo.mountain = mg;
      this.geo.afCyl = new THREE.CylinderGeometry(1, 1, 1, 16).translate(0, 0.5, 0);
      this.geo.dome = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      this.geo.ball = new THREE.SphereGeometry(1, 8, 6);
    }

    // 장식 상자 (충돌·사격 판정 없음)
    // 반군 깃발 (깃대 꼭대기 x,y,z 에서 rotY 방향으로 휘날림)
    _iqFlag(x, y, z, rotY, size = 1.6) {
      if (!this._flagMat) {
        this._flagMat = new THREE.MeshStandardMaterial({ map: window.UrbanFPS.getInsurgentFlagTex(), roughness: 0.9, side: THREE.DoubleSide });
        const geo = new THREE.PlaneGeometry(1, 0.625, 14, 1);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) { // 바람에 접힌 물결
          const u = pos.getX(i) + 0.5;
          pos.setZ(i, Math.sin(u * 7.5) * 0.06 * u);
          pos.setY(i, pos.getY(i) - u * u * 0.06);
        }
        geo.computeVertexNormals();
        geo.translate(0.5, -0.3125, 0);
        this._flagGeo = geo;
      }
      const m = new THREE.Mesh(this._flagGeo, this._flagMat);
      m.position.set(x, y, z);
      m.rotation.y = rotY;
      m.scale.setScalar(size);
      m.castShadow = true;
      this.scene.add(m);
    }

    // 옥상 깃대 + 깃발
    _iqRoofFlag(x, roofY, z, rotY) {
      this._addBox(x, roofY + 1.6, z, 0.08, 3.2, 0.08, this.mats.pole, { collide: false, raycast: false });
      this._iqFlag(x, roofY + 3.15, z, rotY, 1.5);
    }

    _iqDeco(x, y, z, w, h, d, mat, shadow = false) {
      this._batchBox(x, y, z, w, h, d, mat, shadow);
    }

    // ---------------- 땅 · 도로 · 잡목 · 전봇대 ----------------
    _iqGroundAndRoads() {
      const A = this.iq;
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), A.sand);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.scene.add(ground);

      const s = this.mapHalfSize;
      for (const R of IQ_ROADS) {
        const w = R === 0 ? 12 : 9;
        // 모든 도로: 바랜 아스팔트 + 얇은 모래
        this._addBox(R, 0.012, 0, w, 0.024, s * 2, A.road, { collide: false, raycast: false, castShadow: false, minimap: true, minimapColor: '#5a5650' });
        this._addBox(0, 0.015, R, s * 2, 0.03, w, A.roadEW, { collide: false, raycast: false, castShadow: false, minimap: true, minimapColor: '#5a5650' });
      }
      // 간선도로 옆 전봇대 + 늘어진 전선 (바자르 구간 제외)
      const poles = [];
      for (let v = -s + 12; v <= s - 12; v += 24) {
        if (Math.abs(v) > 26) poles.push([7.6, v], [v, -7.6]);
      }
      for (const [x, z] of poles) {
        this._addBox(x, 4.0, z, 0.24, 8, 0.24, this._mat(0x5a4a38, 0.9, 0.05), { collide: true });
        this._iqDeco(x, 7.6, z, x === 7.6 ? 1.8 : 0.12, 0.12, x === 7.6 ? 0.12 : 1.8, this._mat(0x3a3028, 0.9, 0.05));
      }
      const wire = this._mat(0x1a1a1a, 0.8, 0.1);
      for (let v = -s + 12; v < s - 12; v += 24) {
        if (Math.abs(v) <= 26 || Math.abs(v + 24) <= 26) continue;
        for (const o of [-0.8, 0.8]) {
          this._iqDeco(7.6 + o, 7.45, v + 12, 0.03, 0.03, 24, wire);
          this._iqDeco(v + 12, 7.45, -7.6 + o, 24, 0.03, 0.03, wire);
        }
      }
      const rng = this.rng;
      for (let i = 0; i < 260; i++) {
        const x = (rng() - 0.5) * s * 1.9;
        const z = (rng() - 0.5) * s * 1.9;
        const k = 0.2 + rng() * 0.35;
        this._placeGeo(this.geo.rubble, x, 0.08, z, k * 1.2, k * 0.5, k, rng() * 6, A.stone, false);
      }
      for (let i = 0; i < 180; i++) { // 마른 가시덤불
        const x = (rng() - 0.5) * s * 1.9;
        const z = (rng() - 0.5) * s * 1.9;
        if (IQ_ROADS.some((r) => Math.abs(x - r) < 7 || Math.abs(z - r) < 7)) continue;
        const k = 0.35 + rng() * 0.4;
        this._placeGeo(this.geo.crown, x, k * 0.4, z, k, k * 0.6, k, rng() * 6, A.shrub, false);
      }
    }

    // ---------------- 외곽 모래 둔덕 + 야자숲 + 먼 메사 ----------------
    _iqPerimeterAndMountains() {
      const A = this.iq;
      const s = this.mapHalfSize;
      const rng = this.rng;
      // 보이지 않는 외곽 벽 (도시 맵과 같은 위치)
      for (const [x, z, w, d] of [[0, -s, s * 2, 2.5], [0, s, s * 2, 2.5], [-s, 0, 2.5, s * 2], [s, 0, 2.5, s * 2]]) {
        this._addCollider(x - w / 2, x + w / 2, 0, 12, z - d / 2, z + d / 2, 'wall');
        this._addRayAABB(x - w / 2, x + w / 2, 0, 12, z - d / 2, z + d / 2);
        this.buildingBlocks2D.push({ x: x - w / 2, z: z - d / 2, w, d, color: '#5a4a38' });
      }
      const berm = new THREE.MeshStandardMaterial({ map: A.sand.map, color: 0xcdb991, roughness: 1, flatShading: true });
      for (const side of [0, 1, 2, 3]) {
        for (let t = -s - 12; t <= s + 12; t += 5 + rng() * 3) {
          // 모래 둔덕 (낮고 넓게)
          const r = 5 + rng() * 3;
          const o = s + 5 + rng() * 2;
          const x = side < 2 ? t : (side === 2 ? -o : o);
          const z = side < 2 ? (side === 0 ? -o : o) : t;
          this._placeGeo(this.geo.rubble, x, 0.2, z, r, 2.2 + rng() * 1.4, r, rng() * 6, berm, false);
        }
        // 둔덕 너머 야자숲
        for (let t = -s - 30; t <= s + 30; t += 7 + rng() * 6) {
          const o = s + 14 + rng() * 40;
          const x = side < 2 ? t : (side === 2 ? -o : o);
          const z = side < 2 ? (side === 0 ? -o : o) : t;
          this._iqPalm(x, z, rng, false);
        }
      }
      // 먼 사막 지평선: 납작한 메사와 낮은 구릉 (눈 없음)
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2 + (rng() - 0.5) * 0.12;
        const dist = 360 + rng() * 140;
        const h = 10 + rng() * 22;
        const r = 50 + rng() * 60;
        this._placeGeo(this.geo.mountain, Math.cos(a) * dist, -1, Math.sin(a) * dist, r, h, r * (0.6 + rng() * 0.5), rng() * 6, rng() < 0.5 ? A.rock : A.rockDark, false);
        if (rng() < 0.5) {
          const a2 = a + 0.05;
          this._placeGeo(this.geo.afCyl, Math.cos(a2) * (dist + 30), 0, Math.sin(a2) * (dist + 30), r * 0.5, h * 1.1, r * 0.35, rng() * 6, A.rock, false);
        }
      }
    }

    // 대추야자: 살짝 기운 줄기 + 아래로 처진 잎 (collide: 줄기 충돌)
    _iqPalm(x, z, rng, collide = true) {
      const A = this.iq;
      const h = 6 + rng() * 4;
      const lean = (rng() - 0.5) * 0.18;
      const lr = rng() * Math.PI * 2;
      const tx = x + Math.sin(lean) * h * Math.cos(lr);
      const tz = z + Math.sin(lean) * h * Math.sin(lr);
      this._placeGeoEuler(this.geo.afCyl, x, 0, z, 0.24, h, 0.24, lean * Math.sin(lr), 0, -lean * Math.cos(lr), A.palmTrunk);
      for (let k = 0; k < 4; k++) this._placeGeo(this.geo.afCyl, x + (tx - x) * (k + 1) / 5, h * (k + 1) / 5, z + (tz - z) * (k + 1) / 5, 0.28, 0.12, 0.28, 0, A.palmTrunk);
      const n = 9;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rng() * 0.3;
        const droop = 0.35 + rng() * 0.35;
        const L = 2.6 + rng() * 0.8;
        const dry = k % 4 === 0;
        this._placeGeoEuler(this.geo.unitBox, tx + Math.cos(a) * L * 0.45, h - Math.sin(droop) * L * 0.45 + 0.1, tz + Math.sin(a) * L * 0.45,
          L, 0.04, 0.42, 0, -a, -droop, dry ? A.palmLeafDry : A.palmLeaf);
      }
      this._placeGeo(this.geo.ball, tx, h - 0.25, tz, 0.35, 0.4, 0.35, 0, A.palmTrunk);
      if (collide) {
        this._addRayAABB(x - 0.25, x + 0.25, 0, h, z - 0.25, z + 0.25);
        this._addCollider(x - 0.3, x + 0.3, 0, h, z - 0.3, z + 0.3, 'tree');
        this.buildingBlocks2D.push({ x: x - 1.2, z: z - 1.2, w: 2.4, d: 2.4, color: '#3d5226' });
      }
    }

    // ---------------- 나무 ----------------
    _iqTree(x, z, rng, kind = 'fruit') {
      const A = this.iq;
      if (kind === 'palm' || kind === 'poplar') {
        this._iqPalm(x, z, rng, true);
        return;
      } else {
        const h = 1.7 + rng() * 0.8;
        const r = 1.7 + rng() * 0.8;
        const mat = rng() < 0.4 ? A.leavesDust : A.leaves;
        this._placeGeo(this.geo.trunk, x, 0, z, 0.9, h, 0.9, 0, this.mats.trunk);
        this._placeGeo(this.geo.crown, x, h + r * 0.45, z, r, r * 0.75, r, rng() * 3, mat);
        this._placeGeo(this.geo.crown, x + 0.4, h + r * 0.95, z - 0.3, r * 0.65, r * 0.5, r * 0.65, rng() * 3, mat);
      }
      this._addRayAABB(x - 0.22, x + 0.22, 0, 2.4, z - 0.22, z + 0.22);
      this._addCollider(x - 0.28, x + 0.28, 0, 2.4, z - 0.28, z + 0.28, 'tree');
      this.buildingBlocks2D.push({ x: x - 1.1, z: z - 1.1, w: 2.2, d: 2.2, color: '#3d5226' });
    }

    _iqLamp(x, z, h = 4.6) {
      this._addBox(x, h / 2, z, 0.16, h, 0.16, this.mats.pole, { collide: true, raycast: true });
      this._iqDeco(x, h + 0.05, z, 0.5, 0.08, 0.5, this.mats.pole);
      this._batchBox(x, h - 0.08, z, 0.3, 0.1, 0.3, this.mats.bulb, false);
      this.streetLights.push({ x, y: h - 0.1, z });
    }

    // ---------------- 콘크리트 집 (진입 가능) ----------------
    _iqHouse(cx, cz, w, d, floors, mat, rng, opts = {}) {
      const A = this.iq;
      const b = this._buildEnterableBuilding(cx, cz, w, d, floors, mat, {
        noFurniture: true, floorH: 3.6, kind: opts.kind || 'house', name: opts.name || null,
        minimapColor: opts.minimapColor || '#8d7350', sideDoors: opts.sideDoors
      });
      b.mapColor = opts.mapColor || null;
      // 문 위 콘크리트 차양 · 벽걸이 에어컨 실외기 · 층 경계 띠
      for (const sz of [-1, 1]) {
        this._iqDeco(cx, 3.0, cz + sz * (d / 2 + 0.45), 3.8, 0.12, 0.7, A.concrete, true);
        for (let f = 0; f < floors; f++) {
          if (rng() < 0.6) this._iqDeco(cx - w / 2 + 1.4, f * 3.6 + 2.3, cz + sz * (d / 2 + 0.5), 0.85, 0.6, 0.5, A.ac);
          if (f > 0) this._iqDeco(cx, f * 3.6, cz + sz * (d / 2 + 0.27), w + 0.3, 0.16, 0.06, A.concrete);
        }
      }
      // 옥상: 물탱크 · 위성 안테나 접시
      const tx = cx - w / 2 + 1.6;
      const tz = cz + d / 2 - 1.6;
      this._iqDeco(tx, b.roofY + 0.25, tz, 1.3, 0.5, 1.3, this.mats.metal);
      this._placeGeo(this.geo.afCyl, tx, b.roofY + 0.5, tz, 0.6, 1.1, 0.6, 0, rng() < 0.5 ? A.tankBlack : A.tankWhite);
      this._addCollider(tx - 0.65, tx + 0.65, b.roofY, b.roofY + 1.6, tz - 0.65, tz + 0.65, 'wall');
      this._addRayAABB(tx - 0.6, tx + 0.6, b.roofY, b.roofY + 1.6, tz - 0.6, tz + 0.6);
      if (rng() < 0.7) {
        const dx = cx - w / 2 + 1.3;
        const dz = cz - d / 2 + 1.3;
        this._iqDeco(dx, b.roofY + 0.4, dz, 0.06, 0.8, 0.06, this.mats.pole);
        this._placeGeoEuler(this.geo.dome, dx, b.roofY + 0.85, dz + 0.1, 0.45, 0.14, 0.45, -1.1, 0, 0, A.dish);
      }
      // 실내: 카펫 · 방석 · 물항아리 · (1층) 상자 엄폐물
      for (let f = 0; f < floors; f++) {
        const y = f === 0 ? 0.16 : f * 3.6;
        const carpet = A.carpets[Math.floor(rng() * A.carpets.length)];
        this._iqDeco(cx - w * 0.15, y + 0.012, cz, w * 0.42, 0.02, d * 0.45, carpet);
        this._iqDeco(cx - w / 2 + 0.6, y + 0.17, cz, 0.6, 0.3, d * 0.5, A.cloths[Math.floor(rng() * A.cloths.length)]);
        this._placeGeo(this.geo.afCyl, cx - w / 2 + 0.7, y, cz - d / 2 + 0.8, 0.28, 0.55, 0.28, 0, A.pot);
        this._placeGeo(this.geo.afCyl, cx - w / 2 + 1.3, y, cz - d / 2 + 0.7, 0.22, 0.42, 0.22, 0, A.pot);
        if (f === 0 && rng() < 0.6) this._addFurniture('boxes', cx - w * 0.25, y, cz + d * 0.22, 0);
      }
      return b;
    }

    // ---------------- 담장 집 (콘크리트 블록 담 + 철문 + 마당) ----------------
    //  gate: 's'(+z) 'n'(-z) 'e'(+x) 'w'(-x) — 문이 난 쪽
    _iqQala(cx, cz, S, gate, rng, opts = {}) {
      const A = this.iq;
      const H = opts.h || 2.8;
      const T = 0.5;
      const half = S / 2;
      const gw = 4.6;
      const G = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[gate];
      const Rv = [G[1], -G[0]];
      const W = (lx, lz) => [cx + lx * Rv[0] + lz * G[0], cz + lx * Rv[1] + lz * G[1]];
      const dims = (sx, sz) => [Math.abs(Rv[0]) * sx + Math.abs(G[0]) * sz, Math.abs(Rv[1]) * sx + Math.abs(G[1]) * sz];
      const box = (lx, y, lz, sx, h, sz, mat, o = {}) => {
        const [x, z] = W(lx, lz);
        const [w, d] = dims(sx, sz);
        this._addBox(x, y, z, w, h, d, mat, o);
      };
      const deco = (lx, y, lz, sx, h, sz, mat) => {
        const [x, z] = W(lx, lz);
        const [w, d] = dims(sx, sz);
        this._iqDeco(x, y, z, w, h, d, mat);
      };
      const wallMat = opts.wallMat || A.wallDark;
      const wallO = { minimap: true, minimapColor: '#6f5a3d' };
      this._iqRects.push({ x0: cx - half - 1, x1: cx + half + 1, z0: cz - half - 1, z1: cz + half + 1 });

      // 담: 뒤 · 양옆 · 문 쪽(가운데 문 구멍)
      box(0, H / 2, -half + T / 2, S, H, T, wallMat, wallO);
      box(-half + T / 2, H / 2, 0, T, H, S, wallMat, wallO);
      box(half - T / 2, H / 2, 0, T, H, S, wallMat, wallO);
      const segL = half - gw / 2;
      box(-(gw / 2 + segL / 2), H / 2, half - T / 2, segL, H, T, wallMat, wallO);
      box(gw / 2 + segL / 2, H / 2, half - T / 2, segL, H, T, wallMat, wallO);
      // 담 윗단 콘크리트 갓돌 · 기둥(4m 간격) · 문기둥 · 열린 철문
      for (const [lx, lz, sx, sz] of [[0, -half + T / 2, S, T], [-half + T / 2, 0, T, S], [half - T / 2, 0, T, S]]) deco(lx, H + 0.05, lz, sx + 0.1, 0.1, sz + 0.14, A.concrete);
      for (let t = -half + 0.35; t <= half - 0.3; t += 4) {
        deco(t, H / 2, -half + T / 2, 0.55, H + 0.15, T + 0.12, wallMat);
        deco(-half + T / 2, H / 2, t, T + 0.12, H + 0.15, 0.55, wallMat);
        deco(half - T / 2, H / 2, t, T + 0.12, H + 0.15, 0.55, wallMat);
      }
      for (const sx of [-1, 1]) box(sx * (gw / 2 + 0.3), (H + 0.6) / 2, half - T / 2, 0.6, H + 0.6, T + 0.2, wallMat);
      for (const sx of [-1, 1]) deco(sx * (gw / 2 + 0.3), H + 0.68, half - T / 2, 0.75, 0.16, T + 0.35, A.concrete);
      const gateMat = A.gates[Math.floor(rng() * A.gates.length)];
      box(gw / 2 - 0.1, 1.2, half - T - 1.15, 0.08, 2.4, 2.25, gateMat);
      box(-gw / 4 - 0.05, 1.2, half - T / 2 - 0.05, gw / 2 - 0.1, 2.4, 0.08, gateMat);

      // 집 (뒤쪽 담에 붙여서)
      const hd = 12;
      const lz = -half + 1.6 + hd / 2;
      // (집 계단이 z 방향이라 세계 z 깊이가 12m 이상이어야 함 → 동/서 문 칼라는 넓은 집 1채 + 창고)
      const sideGate = gate === 'e' || gate === 'w';
      const houses = S < 24 ? [[0, S * 0.55]]
        : sideGate ? [[-S * 0.12, Math.max(12, Math.min(16, S * 0.5))]]
          : [[-S * 0.18, Math.min(14, S * 0.45)], [S * 0.27, S * 0.3]];
      if (opts.houses === 1) houses.length = 1;
      if (sideGate && S >= 24 && opts.houses !== 1) {
        box(S * 0.3, 1.3, -half + 1.6 + 2.5, S * 0.22, 2.6, 5, A.wall, { cover: true, minimap: true, minimapColor: '#8d7350' });
        deco(S * 0.3, 2.62, -half + 1.6 + 2.5, S * 0.22 + 0.4, 0.06, 5.4, A.beam);
      }
      for (const [lx, hw] of houses) {
        const [x, z] = W(lx, lz);
        const [w, d] = dims(hw, hd);
        const fr = rng();
        const floors = opts.floors || (fr < 0.65 ? 2 : fr < 0.82 ? 3 : 1);
        this._iqHouse(x, z, w, d, floors, rng() < 0.5 ? A.wall : A.wallLight, rng);
      }

      // 마당: 야자수 · 발전기 · 화덕(탄누르) · 블록 더미 · 엄폐 상자
      const cy0 = -half + 1.6 + hd + 1.0;
      const cmid = (cy0 + half) / 2;
      const tp = W(-half + 3.5, half - 3.5);
      this._iqTree(tp[0], tp[1], rng, 'palm');
      const wp = W(half - 3.5, cy0 + 1.6);
      this._iqGenerator(wp[0], wp[1]);
      const tn = W(-half + 3, cy0 + 1.2);
      this._placeGeo(this.geo.afCyl, tn[0], 0, tn[1], 0.6, 0.9, 0.6, 0, A.pot);
      this._addCollider(tn[0] - 0.6, tn[0] + 0.6, 0, 0.9, tn[1] - 0.6, tn[1] + 0.6, 'wall');
      this._addRayAABB(tn[0] - 0.6, tn[0] + 0.6, 0, 0.9, tn[1] - 0.6, tn[1] + 0.6);
      const hp = W(half - 3.5, half - 3.5);
      for (let k = 0; k < 3; k++) this._iqDeco(hp[0] + (k - 1) * 0.42, 0.5 + (k % 2) * 0.2, hp[1], 0.4, 1.0 + (k % 2) * 0.4, 2.2, A.concrete, true);
      this._addCollider(hp[0] - 1.3, hp[0] + 1.3, 0, 1.4, hp[1] - 1.2, hp[1] + 1.2, 'wall');
      this._addRayAABB(hp[0] - 1.3, hp[0] + 1.3, 0, 1.4, hp[1] - 1.2, hp[1] + 1.2);
      this.coverPoints.push({ x: hp[0], y: 0, z: hp[1], radius: 2.0 });
      const cp = W(-2.5, cmid);
      this._addFurniture('boxes', cp[0], 0, cp[1], 0);
      const sp = W(2.5, cmid);
      this.spawnPoints.push({ x: sp[0], y: 0, z: sp[1], isRooftop: false });
      const ip = W(0, cy0 + 1);
      this.itemSpawnSpots.push({ x: ip[0], y: 0.1, z: ip[1] });
      // 담에 걸어 둔 카펫
      const cw = W(half - T - 0.06, cmid);
      const [cwW, cwD] = dims(0.04, 2.2);
      this._iqDeco(cw[0], H - 0.9, cw[1], cwW, 1.6, cwD, A.carpets[Math.floor(rng() * A.carpets.length)]);
    }

    // 마당 발전기 + 연료통 (이라크 주택가의 흔한 풍경)
    _iqGenerator(x, z) {
      const A = this.iq;
      this._iqDeco(x, 0.55, z, 1.6, 1.1, 0.9, this._mat(0x3f5f3a, 0.6, 0.35), true);
      this._iqDeco(x, 1.12, z, 1.65, 0.06, 0.95, this.mats.metal);
      this._iqDeco(x + 0.5, 1.4, z, 0.1, 0.5, 0.1, A.dark);
      this._placeGeo(this.geo.afCyl, x - 1.3, 0, z, 0.3, 0.9, 0.3, 0, this._mat(0x2f5d8a, 0.6, 0.3));
      this._addCollider(x - 1.6, x + 0.85, 0, 1.1, z - 0.5, z + 0.5, 'wall');
      this._addRayAABB(x - 1.6, x + 0.85, 0, 1.1, z - 0.5, z + 0.5);
      this.coverPoints.push({ x, y: 0, z, radius: 1.6 });
    }

    // ---------------- 수크(시장) 거리 (중앙 동서 도로 양옆) ----------------
    _iqBazaar() {
      const A = this.iq;
      const rng = this.rng;
      const mats = [A.wall, A.wallLight, A.plaster, A.wallOchre];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this._iqRects.push({ x0: sx > 0 ? 8 : -78, x1: sx > 0 ? 78 : -8, z0: sz > 0 ? 5 : -23, z1: sz > 0 ? 23 : -5 });
      for (const hx of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const x = hx * (16 + i * 13.5);
          for (const side of [-1, 1]) {
            const cz = side * 15;
            const fr = rng();
            const floors = fr < 0.7 ? 2 : fr < 0.85 ? 3 : 1;
            this._iqHouse(x, cz, 12, 12, floors, mats[Math.floor(rng() * mats.length)], rng, { minimapColor: '#9a7b52' });
            // 가게 간판 (문 위)
            this._iqDeco(x + 1.2, 3.3, side * (8.75 - 0.05), 5.5, 0.6, 0.08, A.sign[Math.floor(rng() * A.sign.length)]);
            this._iqDeco(x + 1.2, 3.3, side * (8.75 - 0.1), 4.6, 0.18, 0.02, this.mats.white);
            // 차양: 기둥 2개 + 도로 쪽으로 기운 천
            const zc = side * 7.65;
            for (const px of [-5.3, 5.3]) this._addBox(x + px, 1.4, side * 6.35, 0.14, 2.8, 0.14, A.beam, { collide: true, raycast: false });
            this._placeGeoEuler(this.geo.unitBox, x, 2.75, zc, 11.6, 0.06, 3.0, -0.16 * side, 0, 0, A.cloths[Math.floor(rng() * A.cloths.length)]);
            // 좌판 + 물건
            const sx = x - 3.6;
            this._addBox(sx, 0.45, side * 7.3, 3.2, 0.9, 1.1, A.beam, { cover: true });
            for (let k = 0; k < 7; k++) {
              const fm = A.fruits[Math.floor(rng() * A.fruits.length)];
              this._placeGeo(this.geo.ball, sx - 1.2 + k * 0.4, 1.0, side * 7.3 + (rng() - 0.5) * 0.5, 0.17, 0.15, 0.17, 0, fm, false);
            }
            if (rng() < 0.5) { // 자루 · 수레
              for (let k = 0; k < 3; k++) this._placeGeo(this.geo.unitBox, x + 2.5 + k * 0.7, 0.3, side * 7.6, 0.6, 0.6, 0.5, rng() * 0.4, this.mats.sandbag);
              this._addCollider(x + 2.1, x + 4.3, 0, 0.6, side * 7.6 - 0.3, side * 7.6 + 0.3, 'sandbag');
              this._addRayAABB(x + 2.1, x + 4.3, 0, 0.6, side * 7.6 - 0.3, side * 7.6 + 0.3);
            } else {
              this._iqDeco(x + 3.4, 1.6, side * 8.85, 1.6, 2.2, 0.04, A.carpets[Math.floor(rng() * A.carpets.length)]);
            }
            if (i % 2 === 0) this._iqLamp(x + 6.75, side * 6.6, 4.4);
          }
        }
      }
      // 사거리 로터리 (원형 화단 + 동상이 끌어내려진 기념비 받침)
      this._placeGeo(this.geo.afCyl, 0, 0, 0, 2.6, 0.5, 2.6, 0, A.stone);
      this._addCollider(-2.4, 2.4, 0, 0.5, -2.4, 2.4, 'wall');
      this._addRayAABB(-2.4, 2.4, 0, 0.5, -2.4, 2.4);
      this._addBox(0, 1.3, 0, 2.2, 1.6, 2.2, A.plaster, { collide: true });
      this._placeGeo(this.geo.afCyl, 0, 2.1, 0, 0.55, 4.5, 0.55, 0, A.plaster);
      this._iqDeco(0, 6.75, 0, 1.6, 0.3, 1.6, A.concrete, true);
      this._iqDeco(0.2, 7.05, 0.1, 0.5, 0.3, 0.6, this.mats.metal, true); // 남은 동상 발
      this._addCollider(-0.6, 0.6, 2.1, 6.9, -0.6, 0.6, 'wall');
      this._addRayAABB(-0.6, 0.6, 2.1, 6.9, -0.6, 0.6);
      for (let k = 0; k < 6; k++) { // 화단 야자 잎
        const a = (k / 6) * Math.PI * 2;
        this._placeGeo(this.geo.crown, Math.cos(a) * 1.9, 0.6, Math.sin(a) * 1.9, 0.5, 0.35, 0.5, a, A.leaves, false);
      }
      this.coverPoints.push({ x: 0, y: 0, z: 0, radius: 3.2 });
    }

    // ---------------- 모스크 (푸른 타일 돔 · 첨탑) ----------------
    _iqMosque(cx, cz) {
      const A = this.iq;
      const w = 22;
      const d = 16;
      const b = this._buildEnterableBuilding(cx, cz, w, d, 1, A.plaster, {
        noFurniture: true, floorH: 6, name: '모스크', kind: 'mosque', minimapColor: '#2b7d77', sideDoors: true
      });
      b.mapColor = '#0f766e';
      this._iqRects.push({ x0: cx - w / 2 - 6, x1: cx + w / 2 + 6, z0: cz - d / 2 - 2, z1: cz + d / 2 + 10 });
      const roofY = b.roofY;
      // 돔
      const dx = cx - 4.5;
      const dz = cz + 3.2;
      this._placeGeo(this.geo.afCyl, dx, roofY, dz, 4.3, 1.4, 4.3, 0, A.tile);
      this._placeGeo(this.geo.dome, dx, roofY + 1.4, dz, 4.2, 3.8, 4.2, 0, A.dome);
      this._placeGeo(this.geo.ball, dx, roofY + 5.35, dz, 0.3, 0.3, 0.3, 0, A.gold);
      this._iqDeco(dx, roofY + 6.0, dz, 0.08, 1.1, 0.08, A.gold);
      this._addCollider(dx - 4.3, dx + 4.3, roofY, roofY + 5.2, dz - 4.3, dz + 4.3, 'wall');
      this._addRayAABB(dx - 4.0, dx + 4.0, roofY, roofY + 5.2, dz - 4.0, dz + 4.0);
      // 첨탑
      const mx = cx + w / 2 + 2.4;
      const mz = cz - d / 2 + 2.2;
      this._addBox(mx, 2, mz, 3.2, 4, 3.2, A.plaster, { minimap: true, minimapColor: '#2b7d77' });
      this._placeGeo(this.geo.afCyl, mx, 4, mz, 1.15, 14, 1.15, 0, A.plaster);
      this._placeGeo(this.geo.afCyl, mx, 13.4, mz, 1.9, 0.35, 1.9, 0, A.wallLight);
      this._placeGeo(this.geo.afCyl, mx, 13.75, mz, 1.85, 0.9, 1.85, 0, A.tile);
      this._placeGeo(this.geo.afCyl, mx, 14.65, mz, 1.15, 3.2, 1.15, 0, A.plaster);
      this._placeGeo(this.geo.cone, mx, 17.85, mz, 1.35, 3.0, 1.35, 0, A.dome);
      this._iqDeco(mx, 21.3, mz, 0.08, 0.9, 0.08, A.gold);
      for (let k = 0; k < 6; k++) this._iqDeco(mx, 6 + k * 1.3, mz + 1.16, 0.25, 0.5, 0.04, A.dark); // 작은 창
      this._addCollider(mx - 1.2, mx + 1.2, 4, 21, mz - 1.2, mz + 1.2, 'wall');
      this._addRayAABB(mx - 1.2, mx + 1.2, 4, 21, mz - 1.2, mz + 1.2);
      // 실내: 기둥 2줄 · 큰 카펫 · 미흐랍(벽감)
      this._iqDeco(cx - 1.5, 0.175, cz, w - 6, 0.02, d - 2, A.carpets[1]);
      this._iqDeco(cx - 1.5, 0.18, cz, w - 8, 0.02, d - 4, A.carpets[0]);
      for (const px of [-6, 0]) for (const pz of [-3.5, 3.5]) this._addPillar(cx + px, 0.16, cz + pz, 5.7, A.plaster);
      this._iqDeco(cx - w / 2 + 0.3, 1.8, cz, 0.06, 3.0, 2.2, A.dome);
      // 앞마당 세정 분수
      this._addBox(cx, 0.35, cz + d / 2 + 6, 3.4, 0.7, 3.4, A.stone, { cover: true, minimap: true, minimapColor: '#8f8679' });
      this._iqDeco(cx, 0.71, cz + d / 2 + 6, 2.8, 0.02, 2.8, this.mats.water);
      this.itemSpawnSpots.push({ x: cx + 3, y: 0.2, z: cz + 2 });
    }

    // ---------------- 옛 정부 청사 (높은 담 + 모서리 망루 + 본관) ----------------
    _iqFort(cx, cz) {
      const A = this.iq;
      const rng = this.rng;
      const S = 48;
      const half = S / 2;
      const H = 6;
      const T = 1.6;
      this._iqRects.push({ x0: cx - half - 1, x1: cx + half + 1, z0: cz - half - 1, z1: cz + half + 1 });
      const wallO = { minimap: true, minimapColor: '#6b4f30' };
      const seg = (x0, x1, z0, z1) => { // 축 정렬 벽 한 토막 + 아래 경사 보강 + 성가퀴
        const w = x1 - x0;
        const d = z1 - z0;
        const x = (x0 + x1) / 2;
        const z = (z0 + z1) / 2;
        this._addBox(x, H / 2, z, w, H, d, A.plaster, wallO);
        this._addBox(x, 0.7, z, w + (w > d ? 0 : 0.8), 1.4, d + (d > w ? 0 : 0.8), A.plaster);
        const L = Math.max(w, d);
        for (let t = 0.8; t < L - 0.5; t += 2.0) {
          const mx = w > d ? x0 + t : x;
          const mz = w > d ? z : z0 + t;
          this._addBox(mx, H + 0.4, mz, w > d ? 1.0 : T, 0.8, w > d ? T : 1.0, A.plaster, { collide: false });
        }
      };
      const n = cz - half;
      const sth = cz + half;
      const wst = cx - half;
      const est = cx + half;
      seg(cx - 12, cx + 12, n, n + T);                    // 북
      seg(wst, wst + T, cz - 12, cz + 12);                // 서
      seg(cx - 12, cx - 3, sth - T, sth);                 // 남 (문)
      seg(cx + 3, cx + 12, sth - T, sth);
      seg(est - T, est, cz - 12, cz - 3);                 // 동 (문)
      seg(est - T, est, cz + 3, cz + 12);
      this._addBox(cx, H - 0.6, sth - T / 2, 6, 1.2, T, A.plaster, { collide: true });
      this._addBox(est - T / 2, H - 0.6, cz, T, 1.2, 6, A.plaster, { collide: true });
      // 모서리 탑 (2층, 옥상 진입) + 기관총 2정
      const towers = {};
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        towers[`${sx},${sz}`] = this._iqHouse(cx + sx * 18, cz + sz * 18, 12, 12, 2, A.wallOchre, rng, { kind: 'fort', minimapColor: '#6b4f30', mapColor: '#7c5a35' });
      }
      const tSE = towers['1,1'];
      this._addM2Emplacement(tSE.cx - 1.5, tSE.roofY + 0.15, tSE.cz + 6 - 1.1, Math.PI);
      const tNE = towers['1,-1'];
      this._addM2Emplacement(tNE.cx + 6 - 1.1, tNE.roofY + 0.15, tNE.cz + 1.5, -Math.PI / 2);
      // 내성
      this._iqHouse(cx - 2, cz - 5, 18, 14, 2, A.wallLight, rng, { name: '옛 정부 청사', kind: 'fort', minimapColor: '#7c5a35', mapColor: '#7c5a35' });
      // 정문 옆 벽화 패널 · 깃대
      this._iqDeco(cx - 7.5, 3.2, cz + half + 0.06, 6, 3.4, 0.08, this._mat(0x6b7f8f, 0.8, 0.05));
      this._iqDeco(cx - 7.5, 3.2, cz + half + 0.1, 5.2, 2.6, 0.04, this._mat(0x9a8a6a, 0.85, 0.05));
      this._addBox(cx + 6, 5, cz + half + 2, 0.14, 10, 0.14, this.mats.pole, { collide: true });
      this._iqFlag(cx + 6, 9.9, cz + half + 2, 0, 2.4);
      // 마당
      this._buildDestroyedTank(cx + 6, cz + 10, 0.3);
      this._buildCrateStack(cx - 14, cz + 6, rng);
      this._buildSandbagBunker(cx - 6, cz + 15, 0);
      this._buildOilDrumCluster(cx + 11, cz - 8, 3);
      this.spawnPoints.push({ x: cx + 8, y: 0, z: cz + 3, isRooftop: false }, { x: cx - 12, y: 0, z: cz + 12, isRooftop: false });
      this.itemSpawnSpots.push({ x: cx + 2, y: 0.1, z: cz + 14 });
    }

    // ---------------- 미군 전진기지 FOB ----------------
    _iqHescoLine(x0, z0, x1, z1) {
      const sand = this._mat(0xb49a6a, 0.95, 0.0);
      const wire = this._mat(0x3a3f45, 0.6, 0.6);
      const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      const L = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
      const n = Math.max(1, Math.round(L / 1.12));
      const step = L / n;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) * step;
        const x = alongX ? Math.min(x0, x1) + t : x0;
        const z = alongX ? z0 : Math.min(z0, z1) + t;
        for (let r = 0; r < 2; r++) {
          this._batchBox(x, 0.68 + r * 1.37, z, 1.08, 1.34, 1.08, sand);
          this._batchBox(x, 1.36 + r * 1.37, z, 1.12, 0.04, 1.12, wire);
        }
        this._batchBox(x + (alongX ? 0 : 0.55), 1.37, z + (alongX ? 0.55 : 0), alongX ? step * 0.95 : 0.03, 2.74, alongX ? 0.03 : step * 0.95, wire);
        this._batchBox(x - (alongX ? 0 : 0.55), 1.37, z - (alongX ? 0.55 : 0), alongX ? step * 0.95 : 0.03, 2.74, alongX ? 0.03 : step * 0.95, wire);
      }
      const minX = alongX ? Math.min(x0, x1) : x0 - 0.56;
      const maxX = alongX ? Math.max(x0, x1) : x0 + 0.56;
      const minZ = alongX ? z0 - 0.56 : Math.min(z0, z1);
      const maxZ = alongX ? z0 + 0.56 : Math.max(z0, z1);
      this._addCollider(minX, maxX, 0, 2.76, minZ, maxZ, 'hesco');
      this._addRayAABB(minX, maxX, 0, 2.76, minZ, maxZ);
      this.buildingBlocks2D.push({ x: minX, z: minZ, w: maxX - minX, d: maxZ - minZ, color: '#b49a6a' });
    }

    // T-월 (높이 3.6m 콘크리트 방폭벽 판을 줄지어 세움)
    _iqTWallLine(x0, z0, x1, z1) {
      const A = this.iq;
      const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      const L = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
      const n = Math.max(1, Math.round(L / 1.52));
      const step = L / n;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) * step;
        const x = alongX ? Math.min(x0, x1) + t : x0;
        const z = alongX ? z0 : Math.min(z0, z1) + t;
        const w = alongX ? step - 0.04 : 0.32;
        const d = alongX ? 0.32 : step - 0.04;
        this._iqDeco(x, 1.9, z, w, 3.4, d, A.concrete, true);
        this._iqDeco(x, 0.3, z, alongX ? step - 0.04 : 1.0, 0.6, alongX ? 1.0 : step - 0.04, A.concrete, true);
        this._iqDeco(x, 3.62, z, alongX ? 0.3 : 0.36, 0.08, alongX ? 0.36 : 0.3, this.mats.metal);
      }
      const minX = alongX ? Math.min(x0, x1) : x0 - 0.5;
      const maxX = alongX ? Math.max(x0, x1) : x0 + 0.5;
      const minZ = alongX ? z0 - 0.5 : Math.min(z0, z1);
      const maxZ = alongX ? z0 + 0.5 : Math.max(z0, z1);
      this._addCollider(minX, maxX, 0, 3.6, minZ, maxZ, 'wall');
      this._addRayAABB(minX, maxX, 0, 3.6, minZ, maxZ);
      this.buildingBlocks2D.push({ x: minX, z: minZ, w: maxX - minX, d: maxZ - minZ, color: '#b8b2a4' });
    }

    _iqGuardTower(x, z, rampSign) {
      const wood = this.mats.wood;
      const sb = this.mats.sandbag;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        this._addBox(x + sx * 1.9, 2, z + sz * 1.9, 0.3, 4, 0.3, wood);
        this._addBox(x + sx * 1.9, 5.3, z + sz * 1.9, 0.18, 2.4, 0.18, wood, { collide: false });
      }
      this._addBox(x, 4.0, z, 4.2, 0.2, 4.2, wood, { walkable: true, tag: 'floor', minimap: true, minimapColor: '#7a5a3a' });
      this._addBox(x, 6.55, z, 4.6, 0.15, 4.6, this._mat(0x6b6450, 0.9, 0.1), { collide: false });
      // 모래주머니 난간 (경사로 쪽 제외)
      const ph = 1.0;
      const py = 4.1 + ph / 2;
      if (rampSign !== -1) this._addBox(x, py, z - 1.85, 4.2, ph, 0.5, sb, { cover: true });
      if (rampSign !== 1) this._addBox(x, py, z + 1.85, 4.2, ph, 0.5, sb, { cover: true });
      this._addBox(x - 1.85, py, z, 0.5, ph, 3.2, sb, { cover: true });
      this._addBox(x + 1.85, py, z, 0.5, ph, 3.2, sb, { cover: true });
      this._addRamp(x, z + rampSign * (2.1 + 3.5), 1.6, 7, 0, 4.1, 'z', -rampSign, wood);
      this._batchBox(x, 6.35, z, 0.35, 0.18, 0.35, this.mats.bulb, false);
      this.streetLights.push({ x, y: 6.3, z });
    }

    _iqTent(x, z, w, d) {
      const A = this.iq;
      this._addBox(x, 1.0, z, w, 2.0, d, A.tent, { minimap: true, minimapColor: '#8a7a55', cover: true });
      const ang = 0.5;
      const half = w / 2 / Math.cos(ang);
      for (const s of [-1, 1]) {
        this._placeGeoEuler(this.geo.unitBox, x + s * (w / 4), 2.0 + Math.tan(ang) * w / 4, z, half + 0.1, 0.06, d + 0.2, 0, 0, -s * ang, A.tent);
      }
      this._addRayAABB(x - w / 2, x + w / 2, 2.0, 2.0 + Math.tan(ang) * w / 2, z - d / 2, z + d / 2);
    }

    _iqFOB(cx, cz) {
      const A = this.iq;
      const rng = this.rng;
      const h = 26;
      const x0 = cx - h;
      const x1 = cx + h;
      const z0 = cz - h;
      const z1 = cz + h;
      this._iqRects.push({ x0: x0 - 2, x1: x1 + 2, z0: z0 - 2, z1: z1 + 2 });
      this._iqTWallLine(x0, z0, cx - 4, z0);   // 북 (가운데 문) — T-월
      this._iqTWallLine(cx + 4, z0, x1, z0);
      this._iqHescoLine(x0, z1, x1, z1);       // 남
      this._iqTWallLine(x0, z0, x0, cz - 4);   // 서 (가운데 문) — T-월
      this._iqTWallLine(x0, cz + 4, x0, z1);
      this._iqHescoLine(x1, z0, x1, z1);       // 동
      // 감시탑 4개 (맵 중심 쪽 2개에 기관총)
      this._iqGuardTower(x0 + 3.5, z0 + 3.5, 1);
      this._iqGuardTower(x1 - 3.5, z0 + 3.5, 1);
      this._iqGuardTower(x0 + 3.5, z1 - 3.5, -1);
      this._iqGuardTower(x1 - 3.5, z1 - 3.5, -1);
      this._addM2Emplacement(x0 + 2.9, 4.15, z0 + 2.9, Math.PI / 4);
      this._addM2Emplacement(x1 - 3.5, 4.15, z0 + 2.7, 0);
      this._addM2Emplacement(x0 + 2.7, 4.15, z1 - 3.5, Math.PI / 2);
      // 지휘소 · 막사 텐트 · 컨테이너 · 트럭 · 헬기장
      const hq = this._buildEnterableBuilding(cx + 11, cz - 9, 16, 12, 1, this.mats.walls.beige, { name: 'FOB 지휘소', kind: 'fob', minimapColor: '#5b6b4a' });
      hq.mapColor = '#4d5b3a';
      this._iqTent(cx - 15, cz - 9, 5, 9);
      this._iqTent(cx - 7.5, cz - 9, 5, 9);
      this._buildContainer(cx + 12, cz + 11, false, rng);
      this._buildContainer(cx + 12, cz + 11, false, rng, 2.6);
      this._buildContainer(cx + 12, cz + 17, false, rng);
      this._buildMilitaryTruck(cx + 1, cz + 11, 0);
      this._buildMilitaryTruck(cx + 7, cz + 21, Math.PI / 2);
      const hx = cx - 11;
      const hz = cz + 13;
      this._placeGeo(this.geo.afCyl, hx, 0, hz, 6, 0.06, 6, 0, this.mats.barrier, false);
      this._iqDeco(hx - 1.3, 0.075, hz, 0.6, 0.02, 4.2, this.mats.white);
      this._iqDeco(hx + 1.3, 0.075, hz, 0.6, 0.02, 4.2, this.mats.white);
      this._iqDeco(hx, 0.075, hz, 2.0, 0.02, 0.6, this.mats.white);
      this._buildSandbagBunker(x0 + 6, cz - 7, Math.PI / 2);
      this._buildSandbagBunker(cx - 8, z0 + 6, 0);
      this._buildCrateStack(cx + 13, z0 + 7, rng);
      this._buildOilDrumCluster(cx + 4, z0 + 5, 3);
      this.itemSpawnSpots.push({ x: cx - 4, y: 0.1, z: cz + 4 }, { x: cx + 12, y: 0.1, z: z0 + 10 });
    }

    // ---------------- 밭 · 대추야자 숲 · 폐허 ----------------
    _iqFields(x0, x1, z0, z1, rng) {
      const A = this.iq;
      const pw = 13;
      const pd = 10;
      const overlaps = (ax0, ax1, az0, az1) => this._iqRects.some((r) => ax1 > r.x0 && ax0 < r.x1 && az1 > r.z0 && az0 < r.z1);
      for (let px = x0; px + pw <= x1; px += pw + 1.6) {
        for (let pz = z0; pz + pd <= z1; pz += pd + 1.6) {
          if (overlaps(px, px + pw, pz, pz + pd)) continue;
          const t = rng();
          const kind = t < 0.5 ? 'wheat' : 'greens';
          const cx = px + pw / 2;
          const cz = pz + pd / 2;
          this._addBox(cx, 0.03, cz, pw, 0.06, pd, A.soil, { collide: false, raycast: false, castShadow: false, minimap: true, minimapColor: kind === 'wheat' ? '#7a6a38' : '#3f5a26' });
          const hC = kind === 'wheat' ? 0.95 : kind === 'greens' ? 0.45 : 0.75;
          const mat = kind === 'wheat' ? A.wheat : kind === 'greens' ? A.greens : A.poppyLeaf;
          for (let rz = pz + 0.7; rz < pz + pd - 0.4; rz += 1.05) this._iqDeco(cx, hC / 2, rz, pw - 0.8, hC, 0.6, mat);
          if (kind === 'poppy') {
            for (let k = 0; k < 40; k++) this._iqDeco(px + 0.5 + rng() * (pw - 1), hC + 0.05, pz + 0.5 + rng() * (pd - 1), 0.16, 0.1, 0.16, A.poppy);
          }
          // 밭두렁 물길
          this._iqDeco(cx, 0.05, pz + pd + 0.8, pw + 1.6, 0.04, 0.7, this.mats.water);
        }
      }
      // 가장자리 대추야자 줄
      for (let x = x0 + 2; x < x1 - 2; x += 6 + rng() * 3) {
        if (!overlaps(x - 1, x + 1, z0 - 3, z0 - 1)) this._iqTree(x, z0 - 2, rng, 'palm');
      }
      this.spawnPoints.push({ x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2, isRooftop: false });
    }

    _iqOrchard(cx, cz, w, d, rng) {
      const A = this.iq;
      this._iqRects.push({ x0: cx - w / 2 - 1, x1: cx + w / 2 + 1, z0: cz - d / 2 - 1, z1: cz + d / 2 + 1 });
      const H = 1.3;
      const o = { cover: true, minimap: true, minimapColor: '#6f5a3d' };
      this._addBox(cx, H / 2, cz - d / 2, w, H, 0.6, A.wallDark, o);
      this._addBox(cx - w / 2, H / 2, cz, 0.6, H, d, A.wallDark, o);
      this._addBox(cx + w / 2, H / 2, cz, 0.6, H, d, A.wallDark, o);
      const gl = (w - 4) / 2;
      this._addBox(cx - 2 - gl / 2, H / 2, cz + d / 2, gl, H, 0.6, A.wallDark, o);
      this._addBox(cx + 2 + gl / 2, H / 2, cz + d / 2, gl, H, 0.6, A.wallDark, o);
      for (let x = cx - w / 2 + 3; x < cx + w / 2 - 2; x += 6) { // 대추야자 숲
        for (let z = cz - d / 2 + 3; z < cz + d / 2 - 2; z += 6) this._iqTree(x + (rng() - 0.5) * 1.5, z + (rng() - 0.5) * 1.5, rng, 'palm');
      }
      this.spawnPoints.push({ x: cx + 2.7, y: 0, z: cz + 2.7, isRooftop: false });
      this.itemSpawnSpots.push({ x: cx - 2.7, y: 0.1, z: cz + 0.2 });
    }

    _iqRuins(cx, cz, S, rng) {
      const A = this.iq;
      const half = S / 2;
      this._iqRects.push({ x0: cx - half - 1, x1: cx + half + 1, z0: cz - half - 1, z1: cz + half + 1 });
      const o = { cover: true, minimap: true, minimapColor: '#6f5a3d' };
      // 무너진 담: 각 변을 여러 토막으로 (높이 제각각, 일부는 사라짐)
      for (const side of [0, 1, 2, 3]) {
        for (let t = -half; t < half - 0.5; t += 4) {
          if (rng() < 0.3) continue;
          const len = Math.min(4, half - t);
          const h = 0.8 + rng() * 2.4;
          const c = t + len / 2;
          if (side < 2) this._addBox(cx + c, h / 2, cz + (side === 0 ? -half : half), len, h, 0.9, A.wallDark, o);
          else this._addBox(cx + (side === 2 ? -half : half), h / 2, cz + c, 0.9, h, len, A.wallDark, o);
        }
      }
      // 무너진 집: 낮은 벽 + 기울어진 지붕판 + 흙더미
      this._addBox(cx - 3, 1.3, cz - 4, 9, 2.6, 0.7, A.wall, o);
      this._addBox(cx - 7.2, 0.9, cz - 1, 0.7, 1.8, 6, A.wall, o);
      this._tmpE.set(0.35, 0.2, 0.1);
      this._tmpQ.setFromEuler(this._tmpE);
      this._tmpV.set(cx - 3, 1.2, cz - 1.2);
      this._tmpS.set(8, 0.3, 5);
      this._tmpM.compose(this._tmpV, this._tmpQ, this._tmpS);
      this._batch(this.geo.unitBox, this._tmpM, A.wall, true);
      this._addRayOBBFromMatrix(this._tmpM);
      for (let k = 0; k < 6; k++) {
        const x = cx + (rng() - 0.5) * (S - 6);
        const z = cz + (rng() - 0.5) * (S - 6);
        const r = 0.8 + rng() * 1.3;
        this._placeGeo(this.geo.rubble, x, r * 0.35, z, r * 1.3, r * 0.7, r, rng() * 6, A.wallDark);
        this._addCollider(x - r, x + r, 0, r * 0.9, z - r * 0.8, z + r * 0.8, 'wall');
        this._addRayAABB(x - r, x + r, 0, r * 0.9, z - r * 0.8, z + r * 0.8);
        this.coverPoints.push({ x, y: 0, z, radius: r + 0.8 });
      }
      this._buildAbandonedCar(cx + 4, cz + 4, rng() * 3, 0x2a2622);
      this.spawnPoints.push({ x: cx + 1, y: 0, z: cz + 1, isRooftop: false });
      this.itemSpawnSpots.push({ x: cx - 1, y: 0.1, z: cz + 3 });
    }

    // ---------------- 마을 배치 ----------------
    _iqVillages() {
      const rng = this.rng;
      // 먼저 모든 도로 양옆에 수크 거리처럼 건물을 길게 붙여 세움
      this._iqStreetRows(rng);
      // 이후 구역들은 도로변 건물과 겹치면 건너뜀
      const free = (x, z, hw, hd) => !this._iqRects.some((r) => x + hw > r.x0 && x - hw < r.x1 && z + hd > r.z0 && z - hd < r.z1);
      const Q = (x, z, S, g, o) => { if (free(x, z, S / 2 + 1, S / 2 + 1)) this._iqQala(x, z, S, g, rng, o); };
      const O = (x, z, w, d) => { if (free(x, z, w / 2 + 1, d / 2 + 1)) this._iqOrchard(x, z, w, d, rng); };
      const Ru = (x, z, S) => { if (free(x, z, S / 2 + 1, S / 2 + 1)) this._iqRuins(x, z, S, rng); };
      // 중앙 4구역 (수크 뒤편)
      Q(-64, -56, 30, 'e');
      Q(-27, -58, 28, 'w');
      Q(70, -60, 24, 'w');
      Q(-62, 56, 30, 'e');
      Q(-26, 60, 26, 'w');
      Q(28, 58, 28, 'e');
      Q(66, 56, 28, 'w');
      // 바깥 구역
      Q(-126, -60, 32, 'e');
      O(-126, -22, 30, 22);
      Q(-126, 32, 30, 'e');
      O(-126, 68, 30, 22);
      Q(126, -58, 30, 'w');
      O(126, -22, 30, 22);
      Q(126, 28, 26, 'w');
      Ru(126, 66, 24);
      Q(-60, -126, 30, 's');
      Ru(-22, -126, 24);
      Q(58, -124, 32, 's');
      O(20, -126, 26, 30);
      Q(-58, 126, 30, 'n');
      O(-20, 126, 26, 30);
      Q(60, 126, 30, 'n');
      Ru(22, 126, 24);
      // 모서리 농장 (수로 밭 + 작은 담장 집)
      Q(142, -142, 22, 'n', { houses: 1 });
      Q(-142, 142, 22, 'e', { houses: 1 });
      // 남은 빈터를 단독 주택(대부분 2층)으로 채움 — 밭 구역은 비워 둠
      this._iqFillHouses(rng, [{ x0: 96, x1: 160, z0: -160, z1: -95 }, { x0: -160, x1: -95, z0: 95, z1: 160 }]);
      this._iqFields(98, 158, -158, -97, rng);
      this._iqFields(-158, -97, 97, 158, rng);
    }

    // ---------------- 도로변 연립 건물 (가게 · 집이 길게 이어진 거리) ----------------
    _iqStreetRows(rng) {
      const A = this.iq;
      const mats = [A.wall, A.wallLight, A.plaster, A.wallOchre, A.wallDark];
      const sp = window.UrbanFPS.PLAYER_SPAWN;
      const lim = 150;
      const hit = (x0, x1, z0, z1) => this._iqRects.some((r) => x1 > r.x0 && x0 < r.x1 && z1 > r.z0 && z0 < r.z1);
      // alongX: 동서 도로(z = R) 양옆 줄 / 아니면 남북 도로(x = R) 양옆 줄
      const row = (R, alongX) => {
        const off = R === 0 ? 15 : 14; // 건물 중심 ~ 도로 중심 (정면이 도로에서 8~9m)
        for (const side of [-1, 1]) {
          let n = 0;
          let v = -lim + 7 + rng() * 3;
          while (v <= lim - 7) {
            const w = 12;
            const d = 12;
            const cx = alongX ? v : R + side * off;
            const cz = alongX ? R + side * off : v;
            const x0 = cx - w / 2;
            const x1 = cx + w / 2;
            const z0 = cz - d / 2;
            const z1 = cz + d / 2;
            const step = () => { v += 13.5; n++; if (n % 4 === 0) v += 4 + rng() * 2; }; // 4채마다 골목
            // 교차로 · 보급 낙하지점 · 플레이어 시작점 · 다른 구역은 비움
            const cross = IQ_ROADS.some((q) => Math.abs(v - q) < 16);
            if (cross || hit(x0, x1, z0, z1)
              || this.supplyDropZones.some((q) => Math.hypot(q.x - cx, q.z - cz) < 15)
              || Math.hypot(sp.x - cx, sp.z - cz) < 16) { step(); continue; }
            const fr = rng();
            const floors = fr < 0.6 ? 2 : fr < 0.85 ? 3 : 1;
            const hb = this._iqHouse(cx, cz, w, d, floors, mats[Math.floor(rng() * mats.length)], rng, { sideDoors: !alongX, minimapColor: '#93774f' });
            if (floors >= 2 && (this._roofFlags || 0) < 9 && rng() < 0.09) { // 몇몇 옥상에 깃발
              this._roofFlags = (this._roofFlags || 0) + 1;
              this._iqRoofFlag(cx + w / 2 - 1, hb.roofY, cz - d / 2 + 1, rng() * Math.PI * 2);
            }
            this._iqRects.push({ x0, x1, z0, z1 });
            // 도로 쪽 정면: 가게 간판 · 차양 · 낮은 담 (엄폐물)
            const fz = side * -1; // 도로를 향한 방향
            const face = (along, y, out, lw, h, t, mat) => {
              if (alongX) this._iqDeco(cx + along, y, cz + fz * (d / 2 + out), lw, h, t, mat);
              else this._iqDeco(cx + fz * (w / 2 + out), y, cz + along, t, h, lw, mat);
            };
            const t = rng();
            if (t < 0.45) {
              face(1.2, 3.3, 0.05, 5.5, 0.6, 0.08, A.sign[Math.floor(rng() * A.sign.length)]);
              face(1.2, 3.3, 0.1, 4.6, 0.18, 0.02, this.mats.white);
            }
            if (t > 0.25 && t < 0.6) {
              face(0, 2.7, 1.1, 10.5, 0.06, 2.2, A.cloths[Math.floor(rng() * A.cloths.length)]);
            } else if (t >= 0.75) {
              const lx = alongX ? cx - 3 : cx + fz * (w / 2 + 1.4);
              const lz = alongX ? cz + fz * (d / 2 + 1.4) : cz - 3;
              const [bw, bd] = alongX ? [4.5, 0.35] : [0.35, 4.5];
              this._addBox(lx, 0.6, lz, bw, 1.2, bd, A.wallDark, { cover: true, minimap: true, minimapColor: '#6f5a3d' });
            }
            if (n % 3 === 1) this.itemSpawnSpots.push({ x: cx, y: 0.16, z: cz });
            step();
          }
        }
      };
      for (const R of IQ_ROADS) row(R, true);
      for (const R of IQ_ROADS) row(R, false);
    }

    _iqFillHouses(rng, avoid) {
      const A = this.iq;
      const mats = [A.wall, A.wallLight, A.plaster, A.wallOchre, A.wallDark];
      const sp = window.UrbanFPS.PLAYER_SPAWN;
      const lim = 150;
      const hit = (x0, x1, z0, z1, list) => list.some((r) => x1 > r.x0 && x0 < r.x1 && z1 > r.z0 && z0 < r.z1);
      for (let x = -lim + 8; x <= lim - 8; x += 15) {
        for (let z = -lim + 8; z <= lim - 8; z += 15) {
          const w = 12 + rng() * 2;
          const d = 12 + rng() * 1.5;
          const jx = x + (rng() - 0.5) * 1.5;
          const jz = z + (rng() - 0.5) * 1.5;
          const x0 = jx - w / 2 - 1.8;
          const x1 = jx + w / 2 + 1.8;
          const z0 = jz - d / 2 - 1.8;
          const z1 = jz + d / 2 + 1.8;
          if (Math.abs(x0) > lim || Math.abs(x1) > lim || Math.abs(z0) > lim || Math.abs(z1) > lim) continue;
          if (hit(x0, x1, z0, z1, this._iqRects) || hit(x0, x1, z0, z1, avoid)) continue;
          if (IQ_ROADS.some((r) => (x1 > r - 7.5 && x0 < r + 7.5) || (z1 > r - 7.5 && z0 < r + 7.5))) continue;
          if (this.supplyDropZones.some((q) => Math.hypot(q.x - jx, q.z - jz) < 15)) continue;
          if (Math.hypot(sp.x - jx, sp.z - jz) < 18) continue;
          if (rng() < 0.15) continue; // 가끔 빈터로 남김
          const fr = rng();
          const floors = fr < 0.62 ? 2 : fr < 0.82 ? 3 : 1;
          this._iqHouse(jx, jz, w, d, floors, mats[Math.floor(rng() * mats.length)], rng);
          this._iqRects.push({ x0, x1, z0, z1 });
          // 집 앞 낮은 담 일부 (엄폐물)
          if (rng() < 0.5) this._addBox(jx - w / 4 - 1, 0.6, jz + d / 2 + 1.3, w / 2 - 2, 1.2, 0.35, A.wallDark, { cover: true, minimap: true, minimapColor: '#6f5a3d' });
        }
      }
    }

    // ---------------- 도로 위 엄폐물 (잔해 · 차량 · 검문소) ----------------
    _iqRoadCover() {
      const rng = this.rng;
      const placed = [];
      const sp = window.UrbanFPS.PLAYER_SPAWN;
      const clear = [...this.supplyDropZones.map((z) => ({ x: z.x, z: z.z, r: 9 })), { x: sp.x, z: sp.z, r: 13 }];
      const colors = [0xdedad2, 0xd9822b, 0xe8e4dc, 0x6b4a32, 0x2f4f6f, 0x8a8f94, 0xd9822b, 0xb8a27a]; // 흰색 · 주황 택시 등
      const ext = this.mapHalfSize - 16;
      const isFree = (px, pz) => {
        if (Math.abs(pz) < 24 && Math.abs(px) < 86) return false; // 수크 거리
        for (const c of clear) if (Math.hypot(px - c.x, pz - c.z) < c.r) return false;
        for (const r of this._iqRects) if (px > r.x0 - 3 && px < r.x1 + 3 && pz > r.z0 - 3 && pz < r.z1 + 3) return false;
        for (const p of placed) if (Math.hypot(px - p.x, pz - p.z) < 7) return false;
        return true;
      };
      const place = (px, pz, alongZ) => {
        const rotY = (alongZ ? 0 : Math.PI / 2) + (rng() < 0.15 ? Math.PI / 2 : 0) + (rng() - 0.5) * 0.5;
        const t = rng();
        if (t < 0.24) this._buildAbandonedCar(px, pz, rotY, colors[Math.floor(rng() * colors.length)]);
        else if (t < 0.32) this._buildMilitaryTruck(px, pz, rotY);
        else if (t < 0.42) this._buildDestroyedTank(px, pz, rotY);
        else if (t < 0.52) this._buildDestroyedAPC(px, pz, rotY);
        else if (t < 0.6) this._buildSandbagBunker(px, pz, rng() < 0.5 ? 0 : Math.PI / 2);
        else if (t < 0.66) this._buildOilDrumCluster(px, pz, 2 + Math.floor(rng() * 2));
        else if (t < 0.72) this._buildCrateStack(px, pz, rng);
        else if (t < 0.8) this._buildHesco(px, pz, rng() < 0.5 ? alongZ : !alongZ);
        else if (t < 0.86) this._buildTireStack(px, pz, rng);
        else this._buildDebrisPile(px, pz, rng, false);
        placed.push({ x: px, z: pz });
      };
      for (const R of IQ_ROADS) {
        for (let v = -ext; v <= ext; v += 12 + rng() * 6) {
          const lane = rng() < 0.5 ? -1 : 1;
          const off = lane * (2.5 + rng() * 2.5);
          if (isFree(R + off, v)) place(R + off, v, true);
          const v2 = v + 6;
          if (isFree(v2, R + off)) place(v2, R + off, false);
        }
      }
      for (const p of placed) if (rng() < 0.3) this.itemSpawnSpots.push({ x: p.x + 2.8, y: 0.1, z: p.z + 1.5 });
    }

    _iqSpawnPoints() {
      const ext = this.mapHalfSize - 16;
      for (const R of IQ_ROADS) {
        for (let v = -ext; v <= ext; v += 17) {
          this.spawnPoints.push({ x: R + (Math.round(v) % 2 === 0 ? 3 : -3), y: 0, z: v, isRooftop: false });
          this.spawnPoints.push({ x: v, y: 0, z: R + (Math.round(v) % 2 === 0 ? 3 : -3), isRooftop: false });
        }
        for (let v = -ext; v <= ext; v += 34) this.itemSpawnSpots.push({ x: R + 7, y: 0.1, z: v });
      }
    }

    // =====================================================================
    //  노르망디 (1944년 6월 6일 아침, 흐린 하늘)
    //   남쪽(+z) = 바다 · 상륙정 · 해변 장애물(체코 고슴도치 · 말뚝 지뢰) · 나무 방파제
    //   z≈60 콘크리트 방파제(출구 5곳) → 모래 언덕 · 철조망 → 벙커 · 참호 · 토브룩 진지 · 해안포대
    //   북쪽(-z) 내륙 = 생울타리(보카주) 들판 · 노르망디 석조 마을 · 성당 첨탑 · 농가
    //   플레이어는 물가(상륙정 앞)에서 시작해 내륙으로 진격
    // =====================================================================
    _buildNormandyMap() {
      this._createNormandyAssets();
      this._nmRects = []; // 생울타리 · 장애물이 들어가면 안 되는 구역
      this.supplyDropZones = [
        { x: -70, z: 90 }, { x: 70, z: 90 },
        { x: -100, z: 6 }, { x: 100, z: 6 }, { x: 0, z: -28 },
        { x: -90, z: -60 }, { x: 90, z: -60 }, { x: 0, z: -142 }
      ];
      this._nmGroundSeaBeach();
      this._nmPerimeter();
      this._nmLandingCraft();
      this._nmSeawall();
      this._nmDefenseLine();
      this._nmRoads();
      this._nmVillage();
      this._nmBocage();
      this._nmBeachObstacles();
      this._nmSpawnPoints();
    }

    _createNormandyAssets() {
      const R = Math.random;
      const tex = (w, h, draw, rx = 1, ry = 1) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        draw(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rx, ry);
        return t;
      };
      const speck = (ctx, w, h, n, f) => {
        for (let i = 0; i < n; i++) {
          ctx.fillStyle = f();
          const s = 1 + R() * 2.5;
          ctx.fillRect(R() * w, R() * h, s, s);
        }
      };
      const sand = tex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#b3a78a';
        ctx.fillRect(0, 0, w, h);
        speck(ctx, w, h, 9000, () => { const v = R() * 40 - 20; return `rgb(${176 + v},${164 + v},${136 + v})`; });
        for (let i = 0; i < 10; i++) {
          ctx.fillStyle = 'rgba(110,98,78,0.12)';
          ctx.beginPath();
          ctx.ellipse(R() * w, R() * h, 20 + R() * 40, 6 + R() * 10, R() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }, 60, 18);
      const grass = tex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#4f5b36';
        ctx.fillRect(0, 0, w, h);
        speck(ctx, w, h, 11000, () => { const v = R() * 36 - 18; return R() < 0.15 ? `rgb(${104 + v},${92 + v},${62 + v})` : `rgb(${72 + v},${92 + v},${50 + v})`; });
      }, 140, 140);
      const dirt = tex(128, 256, (ctx, w, h) => {
        ctx.fillStyle = '#6d5c45';
        ctx.fillRect(0, 0, w, h);
        speck(ctx, w, h, 4000, () => { const v = R() * 30 - 15; return `rgb(${112 + v},${96 + v},${74 + v})`; });
        ctx.fillStyle = 'rgba(60,48,34,0.35)'; // 바퀴 자국
        ctx.fillRect(w * 0.26, 0, 10, h);
        ctx.fillRect(w * 0.66, 0, 10, h);
        ctx.fillStyle = 'rgba(80,110,50,0.35)'; // 가운데 풀
        ctx.fillRect(w * 0.44, 0, 12, h);
      }, 1, 1);
      const stone = tex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#8f8673';
        ctx.fillRect(0, 0, w, h);
        let y = 0;
        while (y < h) {
          const bh = 20 + R() * 10;
          let x = -R() * 30;
          while (x < w) {
            const bw = 26 + R() * 30;
            const v = R() * 30 - 15;
            ctx.fillStyle = `rgb(${190 + v},${180 + v},${158 + v})`;
            ctx.fillRect(x + 2, y + 2, bw - 3, bh - 3);
            x += bw;
          }
          y += bh;
        }
        speck(ctx, w, h, 3000, () => `rgba(90,84,70,${0.1 + R() * 0.2})`);
      }, 2, 2);
      const concrete = tex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#8b8a82';
        ctx.fillRect(0, 0, w, h);
        speck(ctx, w, h, 6000, () => { const v = R() * 30 - 15; return `rgb(${132 + v},${130 + v},${122 + v})`; });
        ctx.fillStyle = 'rgba(70,70,64,0.18)'; // 거푸집 줄
        for (let y = 0; y < h; y += 32) ctx.fillRect(0, y, w, 2);
        for (let i = 0; i < 14; i++) { // 빗물 얼룩
          ctx.fillStyle = 'rgba(60,62,56,0.12)';
          ctx.fillRect(R() * w, R() * h * 0.5, 4 + R() * 8, 40 + R() * 90);
        }
      }, 2, 1);
      const slate = tex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#3a3c40';
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 10) {
          for (let x = (y / 10) % 2 ? -8 : 0; x < w; x += 16) {
            const v = R() * 20 - 10;
            ctx.fillStyle = `rgb(${66 + v},${68 + v},${74 + v})`;
            ctx.fillRect(x + 1, y + 1, 14, 8);
          }
        }
      }, 4, 4);
      const hedge = tex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#2f4224';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) {
          const v = R() * 40 - 20;
          ctx.fillStyle = `rgb(${52 + v},${78 + v},${38 + v})`;
          ctx.beginPath();
          ctx.arc(R() * w, R() * h, 2 + R() * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }, 6, 1);
      const M = (o) => new THREE.MeshStandardMaterial(o);
      // 동서 도로용: 같은 그림을 90° 돌린 캔버스 (바퀴 자국이 길 방향으로)
      const rc = document.createElement('canvas');
      rc.width = dirt.image.height;
      rc.height = dirt.image.width;
      const rctx = rc.getContext('2d');
      rctx.translate(rc.width, 0);
      rctx.rotate(Math.PI / 2);
      rctx.drawImage(dirt.image, 0, 0);
      const dirtEW = new THREE.CanvasTexture(rc);
      dirtEW.wrapS = dirtEW.wrapT = THREE.RepeatWrapping;
      dirt.repeat.set(1, 50);
      dirtEW.repeat.set(50, 1);
      this.nm = {
        sand: M({ map: sand, roughness: 1 }),
        wetSand: M({ map: sand, color: 0x8d8574, roughness: 0.55, metalness: 0.05 }),
        grass: M({ map: grass, roughness: 1 }),
        dirt: M({ map: dirt, roughness: 1 }),
        dirtEW: M({ map: dirtEW, roughness: 1 }),
        water: M({ color: 0x3d525b, roughness: 0.22, metalness: 0.25, transparent: true, opacity: 0.9 }),
        foam: M({ color: 0xdfe3df, roughness: 0.9, transparent: true, opacity: 0.5, depthWrite: false }),
        stone: M({ map: stone, roughness: 0.95 }),
        stoneDark: M({ map: stone, color: 0xb3aa98, roughness: 0.95 }),
        stoneLight: M({ map: stone, color: 0xf2ece0, roughness: 0.95 }),
        plaster: M({ color: 0xd9d0bf, roughness: 0.95 }),
        roof: M({ map: slate, roughness: 0.8 }),
        roofRed: M({ map: slate, color: 0xc9866a, roughness: 0.85 }),
        concrete: M({ map: concrete, roughness: 0.95 }),
        concreteDark: M({ map: concrete, color: 0xb8b8b0, roughness: 0.95 }),
        steel: M({ color: 0x3a3936, roughness: 0.55, metalness: 0.55 }),
        rust: M({ color: 0x5b3b27, roughness: 0.85, metalness: 0.2 }),
        wood: M({ color: 0x6b4e32, roughness: 0.9 }),
        woodGray: M({ color: 0x7c7466, roughness: 0.95 }),
        hedge: M({ map: hedge, roughness: 1 }),
        leaves: [0x3f5a2a, 0x4a6630, 0x35502a, 0x56703a].map((c) => M({ color: c, roughness: 1, flatShading: true })),
        boat: M({ color: 0x5c675a, roughness: 0.7, metalness: 0.2 }),
        boatDark: M({ color: 0x3d453b, roughness: 0.75, metalness: 0.2 }),
        wire: M({ color: 0x2b2825, roughness: 0.6, metalness: 0.5 }),
        mine: M({ color: 0x4d4b3b, roughness: 0.6, metalness: 0.4 }),
        crater: M({ color: 0x3b342b, roughness: 1 }),
        shingle: M({ color: 0x86837a, roughness: 1, flatShading: true }),
        dune: M({ map: sand, color: 0xd6cdb0, roughness: 1, flatShading: true }),
        duneGrass: M({ color: 0x77804c, roughness: 1, flatShading: true }),
        earth: M({ color: 0x5a5a3a, roughness: 1, flatShading: true }),
        ship: M({ color: 0x5d646a, roughness: 0.8, metalness: 0.2 }),
        shipDark: M({ color: 0x41474c, roughness: 0.8, metalness: 0.2 }),
        hay: M({ color: 0xc4a75e, roughness: 1 }),
        grave: M({ color: 0xa9a396, roughness: 0.9 }),
        clock: M({ color: 0xe8e2d2, roughness: 0.7 }),
        rock: M({ color: 0x8a8578, roughness: 1, flatShading: true }),
        window: M({ color: 0x2a3038, roughness: 0.3, metalness: 0.3 })
      };
      // 삼각 기둥 (박공지붕): x축 방향 길이 1, 밑변 폭 1.732, 높이 1.5 (밑면 y=0)
      this.geo.prism = new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0.5, 0);
      this.geo.spire = new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0);
      this.geo.nmCyl = new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0);
      this.geo.coil = new THREE.TorusGeometry(0.42, 0.02, 4, 10);
      this.geo.sphere = new THREE.SphereGeometry(1, 12, 8);
    }

    _nmBlocked(x0, x1, z0, z1, m = 0) {
      return this._nmRects.some((r) => x1 + m > r.x0 && x0 - m < r.x1 && z1 + m > r.z0 && z0 - m < r.z1);
    }

    // ---------------- 땅 · 바다 · 해변 ----------------
    _nmGroundSeaBeach() {
      const A = this.nm;
      const rng = this.rng;
      const plane = (w, d, x, y, z, mat) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, y, z);
        m.receiveShadow = true;
        this.scene.add(m);
        return m;
      };
      plane(1600, 1600, 0, 0, 0, A.grass);
      plane(1600, 170, 0, 0.012, 125, A.sand); // 해변 (z 40 ~ 210)
      plane(1600, 18, 0, 0.018, 103, A.wetSand); // 물가 젖은 모래
      plane(1600, 1000, 0, 0.34, 612, A.water); // 바다 (z 112 부터, 발목 깊이)
      for (const [z, w] of [[112.4, 1.4], [116.5, 0.8], [121, 0.6]]) plane(1600, w, 0, 0.36, z, A.foam); // 밀려오는 파도 거품
      // 방파제 뒤 모래 언덕 (풀 덮인 낮은 둔덕)
      for (let x = -this.mapHalfSize - 10; x <= this.mapHalfSize + 10; x += 6 + rng() * 4) {
        const z = 49 + rng() * 6;
        this._placeGeo(this.geo.rubble, x, -0.9, z, 5 + rng() * 3, 2.4 + rng() * 1.2, 3.5 + rng() * 2, rng() * 6, rng() < 0.6 ? A.dune : A.duneGrass, false);
        for (let k = 0; k < 3; k++) this._placeGeo(this.geo.rubble, x + (rng() - 0.5) * 6, 0.3, z + (rng() - 0.5) * 3, 0.5, 0.45, 0.5, rng() * 6, A.duneGrass, false);
      }
      // 포탄 구덩이
      for (let i = 0; i < 46; i++) {
        const beach = i < 22;
        const x = (rng() - 0.5) * 300;
        const z = beach ? 64 + rng() * 44 : -150 + rng() * 160;
        const r = 1.6 + rng() * 2.4;
        this._placeGeo(this.geo.nmCyl, x, 0.005, z, r, 0.02, r, 0, A.crater, false);
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2 + rng();
          this._placeGeo(this.geo.rubble, x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, 0.5 + rng() * 0.4, 0.25, 0.5, rng() * 6, beach ? A.dune : A.earth, false);
        }
      }
    }

    // ---------------- 맵 외곽: 보이지 않는 벽 · 숲 · 해안 절벽 · 먼 바다 함대 ----------------
    _nmPerimeter() {
      const A = this.nm;
      const s = this.mapHalfSize;
      const rng = this.rng;
      for (const [x, z, w, d] of [[0, -s, s * 2, 2.5], [0, s, s * 2, 2.5], [-s, 0, 2.5, s * 2], [s, 0, 2.5, s * 2]]) {
        this._addCollider(x - w / 2, x + w / 2, 0, 12, z - d / 2, z + d / 2, 'wall');
        this._addRayAABB(x - w / 2, x + w / 2, 0, 12, z - d / 2, z + d / 2);
        this.buildingBlocks2D.push({ x: x - w / 2, z: z - d / 2, w, d, color: '#2f3a28' });
      }
      // 북 · 동 · 서 바깥 숲 (해안 쪽은 바위 절벽)
      for (const side of [0, 2, 3]) {
        for (let t = -s - 30; t <= s + 30; t += 5 + rng() * 5) {
          const o = s + 6 + rng() * 40;
          const x = side === 0 ? t : (side === 2 ? -o : o);
          const z = side === 0 ? -o : t;
          if (side !== 0 && z > 40) {
            this._placeGeo(this.geo.rubble, x, -2, z, 8 + rng() * 6, 12 + rng() * 10, 8 + rng() * 6, rng() * 6, A.rock, false);
            continue;
          }
          this._nmTree(x, z, rng, false);
        }
      }
      // 먼 바다: 함대 실루엣 · 방공 기구
      for (let i = 0; i < 14; i++) {
        const x = -420 + i * 62 + (rng() - 0.5) * 30;
        const z = 260 + rng() * 260;
        const L = 40 + rng() * 70;
        this._placeGeo(this.geo.unitBox, x, 2.5, z, L, 5, L * 0.13, 0, A.ship, false);
        this._placeGeo(this.geo.unitBox, x - L * 0.05, 7, z, L * 0.3, 5, L * 0.1, 0, A.shipDark, false);
        this._placeGeo(this.geo.unitBox, x - L * 0.05, 11, z, L * 0.1, 4, L * 0.06, 0, A.shipDark, false);
        if (rng() < 0.6) this._placeGeo(this.geo.unitBox, x + L * 0.3, 5.5, z, L * 0.08, 1.5, L * 0.05, 0, A.shipDark, false); // 포탑
        if (rng() < 0.5) {
          this._placeGeo(this.geo.sphere, x, 48 + rng() * 15, z, 5, 2.2, 2.2, 0, A.ship, false);
          this._placeGeo(this.geo.unitBox, x, 27, z, 0.15, 44, 0.15, 0, A.wire, false);
        }
      }
      // 상륙정 행렬 (먼 바다에서 오는 중)
      for (let i = 0; i < 18; i++) {
        const x = (rng() - 0.5) * 600;
        const z = 150 + rng() * 120;
        this._placeGeo(this.geo.unitBox, x, 0.8, z, 3.4, 1.8, 10, 0, A.boat, false);
      }
    }

    _nmTree(x, z, rng, collide = true) {
      const A = this.nm;
      const h = 5 + rng() * 5;
      this._placeGeo(this.geo.trunk, x, 0, z, 1.3, h, 1.3, rng() * 6, this.mats.trunk);
      const leaf = A.leaves[Math.floor(rng() * A.leaves.length)];
      const r = 2.4 + rng() * 1.8;
      this._placeGeo(this.geo.crown, x, h + r * 0.4, z, r, r * 0.9, r, rng() * 6, leaf);
      this._placeGeo(this.geo.crown, x + (rng() - 0.5) * 2.4, h + r * 0.1, z + (rng() - 0.5) * 2.4, r * 0.75, r * 0.7, r * 0.75, rng() * 6, leaf);
      if (collide) {
        this._addCollider(x - 0.35, x + 0.35, 0, h, z - 0.35, z + 0.35, 'tree');
        this._addRayAABB(x - 0.3, x + 0.3, 0, h, z - 0.3, z + 0.3);
      }
    }

    // ---------------- 상륙정 (LCVP): 해변에 닿아 앞 램프를 내린 상태 ----------------
    _nmLCVP(x, z) {
      const A = this.nm;
      const L = 11;
      const W = 3.6;
      // 바닥 (걸을 수 있음) · 양옆 벽 · 뒤 조타실
      this._addBox(x, 0.3, z, W - 0.3, 0.4, L, A.boatDark, { collide: false, walkable: true, castShadow: false, minimap: true, minimapColor: '#4b5548' });
      for (const sx of [-1, 1]) {
        this._addBox(x + sx * W / 2, 1.05, z, 0.22, 2.1, L, A.boat, { cover: true });
        this._batchBox(x + sx * (W / 2 + 0.16), 0.55, z, 0.12, 1.1, L - 0.6, A.boatDark, false); // 바깥 선체 띠
      }
      this._addBox(x, 1.15, z + L / 2, W, 2.3, 0.3, A.boat);
      this._batchBox(x, 2.0, z + L / 2 - 0.9, W - 0.4, 0.5, 1.4, A.boatDark, true); // 조타석
      this._batchBox(x - 0.9, 2.5, z + L / 2 - 0.3, 0.5, 0.5, 0.06, A.steel, true);
      // 내려진 앞 램프 (걸어 내려갈 수 있음)
      this._addRamp(x, z - L / 2 - 1.35, W - 0.3, 2.7, 0, 0.5, 'z', 1, A.boat);
      this._nmRects.push({ x0: x - W / 2 - 1, x1: x + W / 2 + 1, z0: z - L / 2 - 3, z1: z + L / 2 + 1 });
    }

    _nmLandingCraft() {
      const rng = this.rng;
      const xs = [0, -24, 24, -50, 50, -84, 84, -120, 120, -150, 150];
      for (const x of xs) this._nmLCVP(x + (x === 0 ? 0 : (rng() - 0.5) * 4), x === 0 ? 124 : 122 + rng() * 8);
      // 부서져 비스듬히 좌초된 상륙정 (엄폐물)
      for (const [x, z, r] of [[-36, 104, 0.6], [66, 100, -0.5], [-104, 98, 0.9], [134, 104, -0.3]]) {
        this._placeGeoEuler(this.geo.unitBox, x, 0.9, z, 3.6, 1.8, 10, 0, r, 0.35, this.nm.boatDark);
        this._addCollider(x - 3.2, x + 3.2, 0, 1.8, z - 3.2, z + 3.2, 'wall');
        this._addRayAABB(x - 2.8, x + 2.8, 0, 1.8, z - 2.8, z + 2.8);
        this.coverPoints.push({ x, y: 0, z, radius: 4 });
        this._nmRects.push({ x0: x - 5, x1: x + 5, z0: z - 5, z1: z + 5 });
      }
      // 해변에 멈춘 전차 · 불탄 차량
      this._buildDestroyedTank(-58, 82, 0.4);
      this._buildDestroyedTank(96, 78, -0.6);
      this._buildMilitaryTruck(28, 92, 0.25);
      for (const [x, z] of [[-58, 82], [96, 78], [28, 92]]) this._nmRects.push({ x0: x - 5, x1: x + 5, z0: z - 5, z1: z + 5 });
    }

    // ---------------- 해변 장애물: 체코 고슴도치 · 지뢰 말뚝 · 통나무 경사로 ----------------
    _nmHedgehog(x, z, rot) {
      const A = this.nm;
      for (let k = 0; k < 3; k++) {
        this._placeGeoEuler(this.geo.unitBox, x, 0.72, z, 0.16, 0.16, 2.3, 0.62, rot + k * 2.094, 0, A.steel);
      }
      this._addCollider(x - 0.7, x + 0.7, 0, 1.4, z - 0.7, z + 0.7, 'wall');
      this._addRayAABB(x - 0.55, x + 0.55, 0, 1.3, z - 0.55, z + 0.55);
      this.coverPoints.push({ x, y: 0, z, radius: 1.6 });
    }

    _nmStake(x, z) {
      const A = this.nm;
      // 바다 쪽으로 기운 말뚝 + 꼭대기 대전차 지뢰
      this._placeGeoEuler(this.geo.trunk, x, 0, z, 1, 2.7, 1, 0.5, 0, 0, A.woodGray);
      this._placeGeo(this.geo.nmCyl, x, 2.32, z + 1.25, 0.2, 0.08, 0.2, 0, A.mine);
      this._addCollider(x - 0.25, x + 0.25, 0, 2.3, z - 0.2, z + 1.2, 'wall');
      this._addRayAABB(x - 0.2, x + 0.2, 0, 2.3, z - 0.1, z + 1.1);
    }

    _nmLogRamp(x, z) {
      const A = this.nm;
      this._placeGeoEuler(this.geo.trunk, x, 0, z - 1.5, 1.1, 4.2, 1.1, 1.05, 0, 0, A.woodGray);
      this._placeGeo(this.geo.trunk, x, 0, z + 0.9, 1, 1.9, 1, 0, A.woodGray);
      this._placeGeo(this.geo.nmCyl, x, 1.95, z + 0.9, 0.2, 0.08, 0.2, 0, A.mine);
      this._addCollider(x - 0.3, x + 0.3, 0, 1.9, z - 1.6, z + 1.1, 'wall');
      this._addRayAABB(x - 0.25, x + 0.25, 0, 1.8, z - 1.4, z + 1.1);
    }

    _nmBeachObstacles() {
      const rng = this.rng;
      const sp = window.UrbanFPS.PLAYER_SPAWN;
      const s = this.mapHalfSize - 6;
      for (const row of [72, 81, 90, 99, 108]) {
        for (let x = -s; x <= s; x += 6 + rng() * 6) {
          const px = x + (rng() - 0.5) * 2;
          const pz = row + (rng() - 0.5) * 3;
          if (Math.abs(px - sp.x) < 7 && pz > sp.z - 26) continue; // 시작 지점 앞 진격로는 비움
          if (this.supplyDropZones.some((q) => Math.hypot(q.x - px, q.z - pz) < 9)) continue;
          if (this._nmBlocked(px - 1.5, px + 1.5, pz - 1.5, pz + 1.5)) continue;
          const t = rng();
          if (row >= 99 && t < 0.45) this._nmStake(px, pz);
          else if (t < 0.85) this._nmHedgehog(px, pz, rng() * 3);
          else this._nmLogRamp(px, pz);
          this._nmRects.push({ x0: px - 1.5, x1: px + 1.5, z0: pz - 1.5, z1: pz + 1.5 });
        }
      }
      // 나무 방파제(그로인): 바다 쪽으로 뻗은 말뚝 줄 — 낮은 엄폐선
      for (const gx of [-132, -76, -18, 34, 108]) {
        for (let z = 64; z <= 110; z += 1.1) {
          if ((Math.round(z) % 11) === 0) continue; // 띄엄띄엄 틈
          this._placeGeo(this.geo.trunk, gx, 0, z, 0.9, 1.1 + Math.sin(z) * 0.2, 0.9, 0, this.nm.woodGray);
        }
        for (let z = 64; z < 110; z += 11) {
          this._addCollider(gx - 0.3, gx + 0.3, 0, 1.0, z + 0.6, z + 10, 'sandbag');
          this._addRayAABB(gx - 0.25, gx + 0.25, 0, 1.0, z + 0.6, z + 10);
          this.coverPoints.push({ x: gx, y: 0, z: z + 5, radius: 1.5 });
        }
      }
    }

    // ---------------- 방파제 (출구 5곳) · 자갈 둑 · 철조망 · 용치 ----------------
    _nmSeawall() {
      const A = this.nm;
      const rng = this.rng;
      const s = this.mapHalfSize;
      this.nmExits = [-100, -45, 0, 45, 100];
      const half = 4.5;
      const edges = [-s];
      for (const g of this.nmExits) edges.push(g - half, g + half);
      edges.push(s);
      for (let i = 0; i < edges.length; i += 2) {
        const a = edges[i];
        const b = edges[i + 1];
        const cx = (a + b) / 2;
        const w = b - a;
        this._addBox(cx, 0.9, 60, w, 1.8, 0.9, A.concrete, { cover: true, minimap: true, minimapColor: '#77776c' });
        this._batchBox(cx, 0.35, 60.75, w, 0.7, 0.7, A.concreteDark, false); // 바다쪽 경사 받침
        this._batchBox(cx, 1.86, 60, w, 0.12, 1.05, A.concreteDark, true); // 갓돌
        // 철조망 (방파제 위)
        for (let x = a + 0.6; x < b - 0.4; x += 0.55) this._placeGeo(this.geo.coil, x, 2.35, 60, 1, 1, 1, Math.PI / 2, A.wire, false);
        for (let x = a + 1; x < b; x += 3) this._batchBox(x, 2.3, 60, 0.06, 0.9, 0.06, A.wire, false);
        this._addCollider(a, b, 1.8, 2.8, 59.6, 60.4, 'wall');
        this._nmRects.push({ x0: a, x1: b, z0: 58, z1: 62 });
      }
      // 자갈 둑 (방파제 앞)
      for (let x = -s; x <= s; x += 1.4 + rng()) this._placeGeo(this.geo.rubble, x, 0, 62.4 + rng() * 2.4, 0.9 + rng() * 0.6, 0.35, 0.8, rng() * 6, A.shingle, false);
      // 출구 양옆 용치 (대전차 콘크리트 피라미드)
      for (const g of this.nmExits) {
        for (const sx of [-1, 1]) {
          for (let k = 0; k < 3; k++) {
            for (const zz of [53, 55.5]) {
              const x = g + sx * (half + 0.6 + k * 1.7 + (zz > 54 ? 0.85 : 0));
              this._placeGeo(this.geo.spire, x, 0, zz, 0.75, 1.15, 0.75, Math.PI / 4, A.concrete);
              this._addCollider(x - 0.5, x + 0.5, 0, 1.1, zz - 0.5, zz + 0.5, 'wall');
              this._addRayAABB(x - 0.4, x + 0.4, 0, 1.0, zz - 0.4, zz + 0.4);
            }
          }
        }
        this._nmRects.push({ x0: g - 12, x1: g + 12, z0: 50, z1: 58 });
      }
    }

    // ---------------- 방어선: 벙커 · 토브룩 · 참호 · 철조망 · 해안포 · 대공포 ----------------
    _nmBunker(cx, cz, w, d, name) {
      const A = this.nm;
      const H = 3.0;
      const T = 1.0;
      const wo = { cover: true };
      this._addBox(cx, 0.08, cz, w, 0.16, d, A.concreteDark, { collide: false, walkable: true, castShadow: false });
      // 뒤(북쪽) 벽: 가운데 출입구
      const dw = 1.8;
      const sideW = (w - dw) / 2;
      for (const sx of [-1, 1]) this._addBox(cx + sx * (dw / 2 + sideW / 2), H / 2, cz - d / 2 + T / 2, sideW, H, T, A.concrete, wo);
      this._addBox(cx, H - 0.4, cz - d / 2 + T / 2, dw, 0.8, T, A.concrete, wo);
      // 좌우 벽
      for (const sx of [-1, 1]) this._addBox(cx + sx * (w / 2 - T / 2), H / 2, cz, T, H, d - T * 2, A.concrete, wo);
      // 앞(바다쪽) 벽: 총안구 (폭 60%, 높이 1.3~1.9m)
      const fz = cz + d / 2 - T / 2;
      this._addBox(cx, 0.65, fz, w, 1.3, T, A.concrete, wo);
      this._addBox(cx, (1.95 + H) / 2, fz, w, H - 1.95, T, A.concrete, wo);
      const ew = w * 0.6;
      for (const sx of [-1, 1]) this._addBox(cx + sx * (ew / 2 + (w - ew) / 4), 1.625, fz, (w - ew) / 2, 0.65, T, A.concrete, wo);
      // 두꺼운 지붕 (걸을 수 있음) + 위장 흙더미
      this._addBox(cx, H + 0.4, cz, w + 0.8, 0.8, d + 0.8, A.concrete, { walkable: true, minimap: true, minimapColor: '#6f6f64' });
      for (let k = 0; k < 7; k++) {
        const a = Math.PI * (0.15 + 0.7 * (k / 6)) + Math.PI; // 뒤쪽 · 옆쪽만
        this._placeGeo(this.geo.rubble, cx + Math.cos(a) * (w / 2 + 1.2), 0.2, cz + Math.sin(a) * (d / 2 + 1.0) * 0.8, 2.2, 2.4, 2.0, k, A.earth, false);
      }
      this._placeGeo(this.geo.rubble, cx, H + 0.75, cz - 0.5, w * 0.42, 0.7, d * 0.4, 0.5, A.duneGrass, false);
      // 안쪽 기관총 (바다를 향함 — 점령하면 플레이어가 사용 가능)
      this._addM2Emplacement(cx, 0.16, cz + d / 2 - T - 0.9, Math.PI);
      this.itemSpawnSpots.push({ x: cx - w / 2 + 2, y: 0.2, z: cz - 0.5 });
      this.spawnPoints.push({ x: cx, y: 0, z: cz - d / 2 - 3.5, isRooftop: false });
      const b = { cx, cz, w, d, floors: 1, floorH: H, roofY: H + 0.8, name, kind: 'bunker' };
      b.mapColor = '#6f6f64';
      this.buildings.push(b);
      this._nmRects.push({ x0: cx - w / 2 - 3, x1: cx + w / 2 + 3, z0: cz - d / 2 - 3, z1: cz + d / 2 + 2 });
    }

    _nmTobruk(x, z) {
      const A = this.nm;
      const r = 1.5;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const px = x + Math.cos(a) * r;
        const pz = z + Math.sin(a) * r;
        this._placeGeo(this.geo.unitBox, px, 0.45, pz, 1.25, 0.9, 0.5, -a + Math.PI / 2, A.concrete);
      }
      this._addCollider(x - r - 0.3, x + r + 0.3, 0, 0.9, z + r - 0.3, z + r + 0.3, 'sandbag');
      this._addCollider(x - r - 0.3, x - r + 0.3, 0, 0.9, z - r, z + r, 'sandbag');
      this._addCollider(x + r - 0.3, x + r + 0.3, 0, 0.9, z - r, z + r, 'sandbag');
      this._addRayAABB(x - r - 0.3, x + r + 0.3, 0, 0.9, z + r - 0.3, z + r + 0.3);
      this.coverPoints.push({ x, y: 0, z, radius: 2.2 });
      this._nmRects.push({ x0: x - 3, x1: x + 3, z0: z - 3, z1: z + 3 });
    }

    // 지그재그 참호 (바다쪽 흙/모래주머니 흉벽 + 뒤쪽 나무 널벽)
    _nmTrench(x0, x1, z, rng) {
      const A = this.nm;
      let x = x0;
      let k = 0;
      while (x < x1 - 2) {
        const len = Math.min(5 + rng() * 3, x1 - x);
        const zz = z + (k % 2 ? 1.4 : -1.4);
        const cx = x + len / 2;
        if (k % 4 !== 3 && !this._nmBlocked(x, x + len, zz - 1.5, zz + 2.5)) {
          this._addBox(cx, 0.5, zz + 1.1, len, 1.0, 0.7, this.mats.sandbag, { cover: true, minimap: true, minimapColor: '#6b5f45' });
          this._placeGeo(this.geo.rubble, cx, 0.15, zz + 1.9, len * 0.55, 0.6, 0.9, 0, A.earth, false);
          this._batchBox(cx, 0.35, zz - 1.0, len, 0.7, 0.1, A.wood, false);
          if (rng() < 0.3) this.itemSpawnSpots.push({ x: cx, y: 0.1, z: zz });
        }
        x += len;
        k++;
      }
    }

    // 철조망 지대 (낮은 충돌 · 일정 간격으로 통로)
    _nmWire(x0, x1, z) {
      const A = this.nm;
      let x = x0;
      while (x < x1) {
        const seg = Math.min(14, x1 - x);
        if (!this._nmBlocked(x, x + seg, z - 1, z + 1)) {
          for (let px = x; px < x + seg; px += 0.5) this._placeGeo(this.geo.coil, px, 0.45, z, 1.1, 1.1, 1.1, Math.PI / 2, A.wire, false);
          for (let px = x; px < x + seg; px += 3) this._placeGeoEuler(this.geo.unitBox, px, 0.5, z, 0.06, 1.1, 0.06, 0, 0, 0.4, A.woodGray, false);
          this._addCollider(x, x + seg, 0, 0.95, z - 0.45, z + 0.45, 'wall');
        }
        x += seg + 4; // 4m 통로
      }
    }

    _nmArtillery(cx, cz) {
      const A = this.nm;
      this._nmBunker(cx, cz, 14, 10, '해안포대');
      // 총안구 밖으로 튀어나온 긴 포신
      this._placeGeoEuler(this.geo.nmCyl, cx, 1.62, cz + 3.4, 0.22, 7.5, 0.22, Math.PI / 2, 0, 0, A.steel);
      this._placeGeoEuler(this.geo.nmCyl, cx, 1.62, cz + 10.6, 0.28, 0.5, 0.28, Math.PI / 2, 0, 0, A.steel);
      this._batchBox(cx, 1.6, cz + 3.2, 1.6, 1.2, 1.4, A.steel, true);
    }

    _nmFlak(x, z) {
      const A = this.nm;
      this._buildSandbagBunker(x, z - 2.2, 0);
      this._buildSandbagBunker(x, z + 2.2, 0);
      this._buildSandbagBunker(x - 2.2, z, Math.PI / 2);
      this._buildSandbagBunker(x + 2.2, z, Math.PI / 2);
      this._batchBox(x, 0.5, z, 1.6, 0.6, 1.6, A.steel, true);
      this._placeGeoEuler(this.geo.nmCyl, x, 0.9, z, 0.09, 3.0, 0.09, -0.9, 0.4, 0, A.steel);
      this._batchBox(x, 1.2, z, 1.2, 0.8, 0.12, A.steel, true);
      this._nmRects.push({ x0: x - 4, x1: x + 4, z0: z - 4, z1: z + 4 });
    }

    _nmDefenseLine() {
      const rng = this.rng;
      const s = this.mapHalfSize;
      const names = ['WN-61 벙커', 'WN-62 벙커', 'WN-64 벙커', 'WN-65 벙커', 'WN-68 벙커'];
      [[-120, 26], [-62, 30], [22, 30], [70, 32], [126, 26]].forEach(([x, z], i) => this._nmBunker(x, z, 10, 8, names[i]));
      this._nmArtillery(-146, 6);
      this._nmArtillery(146, 4);
      for (const [x, z] of [[-88, 42], [-24, 44], [48, 45], [100, 42], [-140, 40], [140, 38]]) this._nmTobruk(x, z);
      this._nmFlak(-30, 6);
      this._nmFlak(58, 2);
      // 참호선: 출구 도로는 비워 둠
      const roads = this.nmExits.map((g) => [g - 6, g + 6]);
      let x = -s + 4;
      for (const [a, b] of roads) { this._nmTrench(x, a, 37, rng); x = b; }
      this._nmTrench(x, s - 4, 37, rng);
      // 철조망 지대 (언덕 앞)
      x = -s + 4;
      for (const [a, b] of roads) { this._nmWire(x, a, 47); x = b; }
      this._nmWire(x, s - 4, 47);
      // 박격포 진지 · 탄약 상자 · 드럼통
      for (const [px, pz] of [[-104, 14], [-8, 18], [88, 16], [-50, 12], [118, 10]]) {
        if (this._nmBlocked(px - 2, px + 2, pz - 2, pz + 2)) continue;
        this._buildSandbagBunker(px, pz, rng() < 0.5 ? 0 : Math.PI / 2);
        this._buildCrateStack(px + 3, pz - 1.5, rng);
        this._nmRects.push({ x0: px - 4, x1: px + 5, z0: pz - 4, z1: pz + 3 });
      }
      this._buildOilDrumCluster(-74, 18, 3);
      this._buildOilDrumCluster(36, 16, 2);
      this._buildMilitaryTruck(-14, -6, Math.PI / 2);
      this._nmRects.push({ x0: -20, x1: -8, z0: -10, z1: -2 });
    }

    // ---------------- 흙길 · 전신주 ----------------
    _nmRoads() {
      const A = this.nm;
      const s = this.mapHalfSize;
      const road = (x, z, w, d, ns) => {
        this._addBox(x, 0.015, z, w, 0.03, d, ns ? A.dirt : A.dirtEW, { collide: false, raycast: false, castShadow: false, minimap: true, minimapColor: '#6b5a44' });
        this._nmRects.push({ x0: x - w / 2 - 1, x1: x + w / 2 + 1, z0: z - d / 2, z1: z + d / 2 });
      };
      road(0, (58 - s) / 2, 7, 58 + s, true); // 해변 출구 → 마을 → 북쪽
      road(0, -60, s * 2, 7, false); // 동서 도로
      for (const gx of [-100, 100]) road(gx, -1, 5, 118, true); // 양쪽 출구 길
      for (const gx of [-45, 45]) road(gx, 30, 4, 56, true); // 가운데 출구 오솔길
      // 전신주 (중앙 도로 동쪽)
      for (let z = 52; z > -s + 6; z -= 18) {
        if (Math.abs(z + 60) < 8) continue;
        this._addBox(5.2, 3.5, z, 0.22, 7, 0.22, A.woodGray, { collide: true, raycast: true });
        this._batchBox(5.2, 6.6, z, 1.4, 0.12, 0.12, A.woodGray, false);
        this._batchBox(5.2, 6.7, z - 9, 0.03, 0.03, 18, A.wire, false);
      }
    }

    // ---------------- 노르망디 석조 집 (박공지붕 · 굴뚝) ----------------
    _nmHouse(cx, cz, w, d, floors, mat, roofMat, opts = {}) {
      const A = this.nm;
      const b = this._buildEnterableBuilding(cx, cz, w, d, floors, mat, {
        floorH: 3.6, kind: opts.kind || 'house', name: opts.name || null,
        minimapColor: opts.minimapColor || '#8a8172', sideDoors: opts.sideDoors, rooftopSpawn: false
      });
      b.mapColor = opts.mapColor || null;
      const alongX = w >= d;
      const len = (alongX ? w : d) + 0.8;
      const span = (alongX ? d : w) + 0.8;
      const H = span * 0.5;
      this._placeGeo(this.geo.prism, cx, b.roofY - 0.05, cz, len, H / 1.5, span / 1.732, alongX ? 0 : Math.PI / 2, roofMat);
      this._addCollider(cx - w / 2, cx + w / 2, b.roofY, b.roofY + H * 0.75, cz - d / 2, cz + d / 2, 'wall');
      this._addRayAABB(cx - w / 2 + 0.6, cx + w / 2 - 0.6, b.roofY, b.roofY + H * 0.6, cz - d / 2 + 0.6, cz + d / 2 - 0.6);
      // 굴뚝
      const chx = alongX ? cx + w / 2 - 1.4 : cx;
      const chz = alongX ? cz : cz + d / 2 - 1.4;
      this._batchBox(chx, b.roofY + H * 0.75, chz, 0.9, H * 0.9, 0.9, mat, true);
      return b;
    }

    _nmChurch(cx, cz) {
      const A = this.nm;
      const b = this._buildEnterableBuilding(cx, cz, 14, 24, 1, A.stoneLight, {
        floorH: 7, name: '생트 마리 성당', kind: 'church', minimapColor: '#9a917e', sideDoors: true, rooftopSpawn: false
      });
      b.mapColor = '#a39a86';
      this._placeGeo(this.geo.prism, cx, 6.95, cz, 25, 6 / 1.5, 15 / 1.732, Math.PI / 2, A.roof);
      this._addCollider(cx - 7, cx + 7, 7, 11.5, cz - 12, cz + 12, 'wall');
      // 종탑 + 뾰족 첨탑 + 시계
      const tz = cz + 12 + 3.2;
      this._addBox(cx, 9, tz, 6.4, 18, 6.4, A.stoneLight, { minimap: true, minimapColor: '#9a917e' });
      this._placeGeo(this.geo.spire, cx, 18, tz, 4.6, 11, 4.6, Math.PI / 4, A.roof);
      this._placeGeo(this.geo.nmCyl, cx, 14, tz + 3.22, 1.1, 0.06, 1.1, 0, A.clock, false);
      this._batchBox(cx, 15.2, tz + 3.25, 0.08, 1.0, 0.04, this.mats.pole, false);
      this._batchBox(cx, 9, tz + 3.25, 1.4, 3, 0.1, A.window, false);
      // 묘지: 낮은 돌담 + 묘비
      const gx = cx + 14;
      for (let i = 0; i < 18; i++) {
        const px = gx - 4 + (i % 6) * 1.6;
        const pz = cz - 8 + Math.floor(i / 6) * 4;
        this._addBox(px, 0.5, pz, 0.6, 1.0, 0.18, A.grave, { cover: true });
      }
      this._addBox(gx, 0.5, cz - 11, 12, 1.0, 0.5, A.stone, { cover: true, minimap: true, minimapColor: '#8a8172' });
      this._addBox(gx, 0.5, cz + 4, 12, 1.0, 0.5, A.stone, { cover: true });
      this._nmRects.push({ x0: cx - 8, x1: gx + 7, z0: cz - 13, z1: tz + 4 });
    }

    _nmRuin(cx, cz, rng) {
      const A = this.nm;
      const mat = A.stone;
      this._addBox(cx - 4.5, 2.2, cz, 0.6, 4.4, 9, mat, { cover: true, minimap: true, minimapColor: '#7a7366' });
      this._addBox(cx - 1, 1.2, cz - 4.5, 7, 2.4, 0.6, mat, { cover: true });
      this._addBox(cx + 3, 0.7, cz + 4.5, 3, 1.4, 0.6, mat, { cover: true });
      this._buildDebrisPile(cx + 1, cz + 1, rng, true);
      this._nmRects.push({ x0: cx - 6, x1: cx + 6, z0: cz - 6, z1: cz + 6 });
    }

    _nmBarn(cx, cz, rot) {
      const A = this.nm;
      const w = rot ? 10 : 18;
      const d = rot ? 18 : 10;
      this._addBox(cx, 2.5, cz, w, 5, d, A.wood, { cover: true, minimap: true, minimapColor: '#6b4e32' });
      this._placeGeo(this.geo.prism, cx, 5, cz, (rot ? d : w) + 0.6, 3.5 / 1.5, (rot ? w : d) / 1.732 + 0.4, rot ? Math.PI / 2 : 0, A.roofRed);
      for (let k = 0; k < 4; k++) this._placeGeo(this.geo.nmCyl, cx + (rot ? 7 : -6) + (k % 2) * 2.4, 0, cz + (rot ? -6 : 7) + Math.floor(k / 2) * 2.4, 1.0, 1.3, 1.0, 0, A.hay);
      this._addCollider(cx + (rot ? 5.8 : -7.4), cx + (rot ? 9.6 : -3.4), 0, 1.3, cz + (rot ? -7.4 : 5.8), cz + (rot ? -3.4 : 9.6), 'wall');
      this._nmRects.push({ x0: cx - w / 2 - 4, x1: cx + w / 2 + 4, z0: cz - d / 2 - 4, z1: cz + d / 2 + 4 });
    }

    _nmVillage() {
      const A = this.nm;
      const rng = this.rng;
      const mats = [A.stone, A.stoneLight, A.stoneDark, A.plaster, A.stone];
      const roofs = [A.roof, A.roof, A.roofRed];
      const pick = (a) => a[Math.floor(rng() * a.length)];
      this._nmChurch(36, -108);
      // 중앙 도로 양옆 (z -26 ~ -156) — 도로 쪽으로 문
      for (const side of [-1, 1]) {
        for (let z = -30; z > -160; z -= 13) {
          if (Math.abs(z + 60) < 12) continue;
          const cx = side * 13.5;
          if (this._nmBlocked(cx - 6, cx + 6, z - 6, z + 6)) continue;
          if (rng() < 0.12) { this._nmRuin(cx, z, rng); continue; }
          const floors = rng() < 0.7 ? 2 : 3;
          this._nmHouse(cx, z, 12, 12, floors, pick(mats), pick(roofs), { sideDoors: true });
          this._nmRects.push({ x0: cx - 6, x1: cx + 6, z0: z - 6, z1: z + 6 });
        }
      }
      // 동서 도로 양옆 (|x| 22 ~ 70)
      for (const side of [-1, 1]) {
        for (let x = 22; x < 72; x += 13) {
          for (const hx of [-1, 1]) {
            const cx = hx * x;
            const cz = -60 + side * 13.5;
            if (this._nmBlocked(cx - 6, cx + 6, cz - 6, cz + 6)) continue;
            if (rng() < 0.12) { this._nmRuin(cx, cz, rng); continue; }
            this._nmHouse(cx, cz, 12, 12, rng() < 0.75 ? 2 : 3, pick(mats), pick(roofs), {});
            this._nmRects.push({ x0: cx - 6, x1: cx + 6, z0: cz - 6, z1: cz + 6 });
          }
        }
      }
      // 마을 광장 (교차로): 기념비 · 부서진 전차
      this._addBox(-9, 1.0, -48, 1.6, 2.0, 1.6, A.stoneLight, { cover: true });
      this._placeGeo(this.geo.nmCyl, -9, 2.0, -48, 0.5, 2.2, 0.5, 0, A.stone);
      this._buildDestroyedTank(8, -72, 1.2);
      this._nmRects.push({ x0: 2, x1: 14, z0: -78, z1: -66 });
      // 외딴 농가 · 헛간
      for (const [x, z, r] of [[-118, -112, 0], [126, -128, 1], [-132, -24, 1], [120, -22, 0]]) {
        if (this._nmBlocked(x - 12, x + 12, z - 12, z + 12)) continue;
        this._nmBarn(x, z, r);
        const hx = x + (r ? -12 : 0);
        const hz = z + (r ? 0 : -13);
        if (!this._nmBlocked(hx - 6, hx + 6, hz - 6, hz + 6)) {
          this._nmHouse(hx, hz, 12, 12, 2, pick(mats), pick(roofs), {});
          this._nmRects.push({ x0: hx - 7, x1: hx + 7, z0: hz - 7, z1: hz + 7 });
        }
      }
      // 독일군 차량 · 보급품
      this._buildMilitaryTruck(-60, -46, 0);
      this._buildMilitaryTruck(70, -74, Math.PI);
      this._buildCrateStack(-22, -70, rng);
      this._buildOilDrumCluster(24, -48, 3);
      for (const [x, z] of [[-60, -46], [70, -74], [-22, -70], [24, -48]]) this._nmRects.push({ x0: x - 5, x1: x + 5, z0: z - 5, z1: z + 5 });
    }

    // ---------------- 보카주: 생울타리로 나뉜 들판 · 과수원 · 글라이더 잔해 ----------------
    _nmBocage() {
      const A = this.nm;
      const rng = this.rng;
      const s = this.mapHalfSize;
      const H = 2.5;
      const T = 1.6;
      const XS = [-s + 4, -128, -92, -58, -24, 24, 58, 92, 128, s - 4];
      const ZS = [12, -22, -60, -96, -130, -s + 4];
      const hedgeRun = (x0, z0, x1, z1) => {
        // 4m 조각으로 나눠 막힌 곳은 비우고, 이어지는 조각끼리 하나의 상자로 합침
        const alongX = z0 === z1;
        const L = alongX ? x1 - x0 : z1 - z0;
        const n = Math.max(1, Math.round(L / 4));
        const step = L / n;
        const gapAt = Math.floor(n * (0.3 + rng() * 0.4)); // 들판마다 문(틈) 하나 이상
        let runStart = -1;
        const flush = (end) => {
          if (runStart < 0) return;
          const a = runStart * step;
          const b = end * step;
          const cx = alongX ? x0 + (a + b) / 2 : x0;
          const cz = alongX ? z0 : z0 + (a + b) / 2;
          const w = alongX ? b - a : T;
          const d = alongX ? T : b - a;
          this._addBox(cx, H / 2, cz, w, H, d, A.hedge, { cover: true, minimap: true, minimapColor: '#34482a' });
          for (let t = a + 1.5; t < b; t += 3) {
            const px = alongX ? x0 + t : x0;
            const pz = alongX ? z0 : z0 + t;
            this._placeGeo(this.geo.crown, px, H - 0.2, pz, 1.3 + rng() * 0.6, 0.9 + rng() * 0.6, 1.3, rng() * 6, A.leaves[Math.floor(rng() * A.leaves.length)], false);
            if (rng() < 0.06) this._nmTree(px, pz, rng, false);
          }
          runStart = -1;
        };
        for (let i = 0; i < n; i++) {
          const a = i * step;
          const px0 = alongX ? x0 + a : x0 - T / 2;
          const px1 = alongX ? x0 + a + step : x0 + T / 2;
          const pz0 = alongX ? z0 - T / 2 : z0 + a;
          const pz1 = alongX ? z0 + T / 2 : z0 + a + step;
          const blocked = i === gapAt || (i === gapAt + 1 && rng() < 0.5) || rng() < 0.07
            || this._nmBlocked(px0, px1, pz0, pz1, 0.5)
            || this.supplyDropZones.some((q) => Math.hypot(q.x - (px0 + px1) / 2, q.z - (pz0 + pz1) / 2) < 9);
          if (blocked) flush(i);
          else if (runStart < 0) runStart = i;
        }
        flush(n);
      };
      for (let i = 0; i < XS.length; i++) {
        for (let j = 0; j + 1 < ZS.length; j++) hedgeRun(XS[i], ZS[j + 1], XS[i], ZS[j]);
      }
      for (let j = 0; j < ZS.length; j++) {
        for (let i = 0; i + 1 < XS.length; i++) hedgeRun(XS[i], ZS[j], XS[i + 1], ZS[j]);
      }
      // 들판 안: 과수원 · 건초 더미 · 글라이더 잔해 · 소규모 진지
      for (let i = 0; i + 1 < XS.length; i++) {
        for (let j = 0; j + 1 < ZS.length; j++) {
          const x0 = XS[i] + 4;
          const x1 = XS[i + 1] - 4;
          const z1 = ZS[j] - 4;
          const z0 = ZS[j + 1] + 4;
          const cx = (x0 + x1) / 2;
          const cz = (z0 + z1) / 2;
          if (x1 - x0 < 10 || z1 - z0 < 10) continue;
          const free = (px, pz, r) => !this._nmBlocked(px - r, px + r, pz - r, pz + r)
            && !this.supplyDropZones.some((q) => Math.hypot(q.x - px, q.z - pz) < 9);
          const t = rng();
          if (t < 0.3) { // 사과 과수원
            for (let px = x0 + 3; px < x1 - 2; px += 7) {
              for (let pz = z0 + 3; pz < z1 - 2; pz += 7) {
                if (!free(px, pz, 1.5)) continue;
                const h = 2.2 + rng() * 0.8;
                this._placeGeo(this.geo.trunk, px, 0, pz, 1.1, h, 1.1, rng() * 6, this.mats.trunk);
                this._placeGeo(this.geo.crown, px, h + 0.8, pz, 2.0, 1.6, 2.0, rng() * 6, A.leaves[1]);
                this._addCollider(px - 0.3, px + 0.3, 0, h, pz - 0.3, pz + 0.3, 'tree');
              }
            }
          } else if (t < 0.55) { // 건초 더미 (엄폐물)
            for (let k = 0; k < 5; k++) {
              const px = x0 + 3 + rng() * (x1 - x0 - 6);
              const pz = z0 + 3 + rng() * (z1 - z0 - 6);
              if (!free(px, pz, 2)) continue;
              this._placeGeoEuler(this.geo.nmCyl, px, 0.8, pz, 0.8, 1.4, 0.8, 0, 0, Math.PI / 2, A.hay);
              this._addCollider(px - 0.8, px + 0.8, 0, 1.6, pz - 0.8, pz + 0.8, 'sandbag');
              this._addRayAABB(px - 0.7, px + 0.7, 0, 1.5, pz - 0.7, pz + 0.7);
              this.coverPoints.push({ x: px, y: 0, z: pz, radius: 1.6 });
            }
          } else if (t < 0.65 && free(cx, cz, 9)) { // 추락한 글라이더
            this._placeGeoEuler(this.geo.unitBox, cx, 1.1, cz, 2.4, 2.2, 16, 0.08, rng() * 3, 0.12, A.woodGray);
            this._placeGeoEuler(this.geo.unitBox, cx + 3, 0.5, cz + 1, 11, 0.25, 2.6, 0, 0.3, -0.2, A.woodGray);
            this._addCollider(cx - 4, cx + 4, 0, 2.2, cz - 4, cz + 4, 'wall');
            this._addRayAABB(cx - 3.5, cx + 3.5, 0, 2.2, cz - 3.5, cz + 3.5);
            this.coverPoints.push({ x: cx, y: 0, z: cz, radius: 4 });
          } else if (t < 0.8 && free(cx, cz, 4)) { // 기관총 진지
            this._buildSandbagBunker(cx, cz, rng() < 0.5 ? 0 : Math.PI / 2);
          }
          if (free(cx + 5, cz + 5, 1)) this.spawnPoints.push({ x: cx + 5, y: 0, z: cz + 5, isRooftop: false });
          if (rng() < 0.5 && free(cx - 4, cz, 1)) this.itemSpawnSpots.push({ x: cx - 4, y: 0.1, z: cz });
        }
      }
    }

    _nmSpawnPoints() {
      const s = this.mapHalfSize;
      for (let z = 50; z > -s + 8; z -= 14) {
        this.spawnPoints.push({ x: z % 28 === 0 ? 2.5 : -2.5, y: 0, z, isRooftop: false });
        this.itemSpawnSpots.push({ x: 4.5, y: 0.1, z: z - 7 });
      }
      for (let x = -s + 10; x < s - 8; x += 14) this.spawnPoints.push({ x, y: 0, z: -60 + (Math.round(x) % 2 ? 2 : -2), isRooftop: false });
      for (const gx of [-100, 100, -45, 45]) for (let z = 44; z > -50; z -= 16) this.spawnPoints.push({ x: gx + 1.5, y: 0, z, isRooftop: false });
      // 참호 뒤 · 언덕 뒤
      for (let x = -s + 12; x < s - 10; x += 18) this.spawnPoints.push({ x, y: 0, z: 31, isRooftop: false });
      // 해변 물품 (장애물 사이)
      for (let x = -140; x <= 140; x += 28) this.itemSpawnSpots.push({ x: x + 3, y: 0.1, z: 86 });
    }

    // =====================================================================
    // Navigation grid + BFS flow field (enemies route around buildings)
    // =====================================================================
    _buildNavGrid() {
      const cell = 1.5;
      const origin = -this.mapHalfSize;
      const N = Math.ceil((this.mapHalfSize * 2) / cell);
      const blocked = new Uint8Array(N * N);
      const inflate = 0.42;
      for (const c of this.colliders) {
        if (c.maxY <= 0.4 || c.minY >= 1.7) continue;
        let i0 = Math.ceil((c.minX - inflate - origin) / cell - 0.5);
        let i1 = Math.floor((c.maxX + inflate - origin) / cell - 0.5);
        let j0 = Math.ceil((c.minZ - inflate - origin) / cell - 0.5);
        let j1 = Math.floor((c.maxZ + inflate - origin) / cell - 0.5);
        i0 = Math.max(0, i0); j0 = Math.max(0, j0);
        i1 = Math.min(N - 1, i1); j1 = Math.min(N - 1, j1);
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) blocked[j * N + i] = 1;
        }
      }
      this.nav = {
        cell, origin, N, blocked,
        dist: new Uint16Array(N * N).fill(65535),
        queue: new Int32Array(N * N),
        ready: false
      };
    }

    // field: 별도 거리 버퍼 (예: 분대 집결 지점용). 생략하면 적 추적용 기본 버퍼(플레이어 방향)
    computeFlowField(tx, tz, field = null) {
      const nav = this.nav;
      if (!nav) return;
      const { N, cell, origin, blocked, queue } = nav;
      const dist = field || nav.dist;
      dist.fill(65535);
      let si = Math.floor((tx - origin) / cell);
      let sj = Math.floor((tz - origin) / cell);
      si = Math.max(0, Math.min(N - 1, si));
      sj = Math.max(0, Math.min(N - 1, sj));
      let head = 0;
      let tail = 0;
      const start = sj * N + si;
      dist[start] = 0;
      queue[tail++] = start;
      // Seed free neighbors if the target sits in a blocked cell (e.g. hugging a wall)
      if (blocked[start]) {
        for (let dj = -2; dj <= 2; dj++) {
          for (let di = -2; di <= 2; di++) {
            const i = si + di;
            const j = sj + dj;
            if (i < 0 || j < 0 || i >= N || j >= N) continue;
            const k = j * N + i;
            if (!blocked[k] && dist[k] === 65535) {
              dist[k] = 1;
              queue[tail++] = k;
            }
          }
        }
      }
      while (head < tail) {
        const c = queue[head++];
        const nd = dist[c] + 1;
        const ci = c % N;
        const cj = (c - ci) / N;
        if (ci > 0) { const k = c - 1; if (!blocked[k] && dist[k] === 65535) { dist[k] = nd; queue[tail++] = k; } }
        if (ci < N - 1) { const k = c + 1; if (!blocked[k] && dist[k] === 65535) { dist[k] = nd; queue[tail++] = k; } }
        if (cj > 0) { const k = c - N; if (!blocked[k] && dist[k] === 65535) { dist[k] = nd; queue[tail++] = k; } }
        if (cj < N - 1) { const k = c + N; if (!blocked[k] && dist[k] === 65535) { dist[k] = nd; queue[tail++] = k; } }
      }
      if (!field) nav.ready = true;
    }

    // 갇힌 적을 위한 탈출 칸: 막히지 않았고 플레이어까지 경로가 이어진 가장 가까운 칸 (진행 방향 우선)
    findEscapeCell(x, z, maxR = 12) {
      const nav = this.nav;
      if (!nav) return null;
      const { N, cell, origin, blocked, dist } = nav;
      const ci = Math.floor((x - origin) / cell);
      const cj = Math.floor((z - origin) / cell);
      const here = (ci >= 0 && cj >= 0 && ci < N && cj < N) ? dist[cj * N + ci] : 65535;
      const maxRing = Math.ceil(maxR / cell);
      let best = null;
      let bestScore = Infinity;
      for (let r = 1; r <= maxRing; r++) {
        for (let dj = -r; dj <= r; dj++) {
          for (let di = -r; di <= r; di++) {
            if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
            const i = ci + di;
            const j = cj + dj;
            if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) continue;
            const k = j * N + i;
            if (blocked[k]) continue;
            if (nav.ready && dist[k] >= 65535) continue;
            // 가까울수록, 그리고 현재 칸보다 플레이어에 가까울수록 우선
            const progress = nav.ready && here < 65535 ? Math.max(0, dist[k] - here + 2) : 0;
            const score = Math.hypot(di, dj) * cell + progress * 0.6;
            if (score < bestScore) { bestScore = score; best = { i, j }; }
          }
        }
        if (best && r >= 2) break;
      }
      return best ? { x: origin + (best.i + 0.5) * cell, z: origin + (best.j + 0.5) * cell } : null;
    }

    // =====================================================================
    // 플레이어가 망치로 지은 구조물 (충돌 · 총알/시야 차단 · 적 경로 회피에 즉시 반영)
    // =====================================================================
    // opts.ray=false: 총알·시야는 통과 (철조망 등) · opts.collide=false: 몸은 통과 (발판 상자 등)
    addDynamicBox(minX, maxX, minY, maxY, minZ, maxZ, opts = {}) {
      const collide = opts.collide !== false;
      const h = {
        collider: collide ? this._addCollider(minX, maxX, minY, maxY, minZ, maxZ, 'built') : null,
        ray: opts.ray === false ? null : this._addRayAABB(minX, maxX, minY, maxY, minZ, maxZ),
        navCells: []
      };
      // 지상 높이를 가로막는 구조물이면 내비 격자 칸을 막음 (겹친 구조물은 개수로 관리)
      const nav = this.nav;
      if (collide && nav && maxY > 0.4 && minY < 1.7) {
        if (!nav.dyn) { nav.dyn = new Uint8Array(nav.N * nav.N); nav.staticBlocked = nav.blocked.slice(); }
        const inflate = 0.42;
        const i0 = Math.max(0, Math.ceil((minX - inflate - nav.origin) / nav.cell - 0.5));
        const i1 = Math.min(nav.N - 1, Math.floor((maxX + inflate - nav.origin) / nav.cell - 0.5));
        const j0 = Math.max(0, Math.ceil((minZ - inflate - nav.origin) / nav.cell - 0.5));
        const j1 = Math.min(nav.N - 1, Math.floor((maxZ + inflate - nav.origin) / nav.cell - 0.5));
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const k = j * nav.N + i;
            nav.dyn[k]++;
            nav.blocked[k] = 1;
            h.navCells.push(k);
          }
        }
      }
      return h;
    }

    // 회전된 구조물의 정확한 총알·시야 판정 (OBB)
    addDynamicOBB(matrix) {
      return { collider: null, ray: this._addRayOBBFromMatrix(matrix), navCells: [] };
    }

    // 올라설 수 있는 윗면 (발판 상자)
    addDynamicWalk(minX, maxX, minZ, maxZ, topY) {
      const s = { minX, maxX, minZ, maxZ, maxTopY: topY, getY: () => topY };
      this.walkableSurfaces.push(s);
      this.walkGrid.insert(s);
      return { collider: null, ray: null, navCells: [], walk: s };
    }

    removeDynamicBox(h) {
      const c = h.collider;
      if (c) {
        const b0 = Math.max(0, Math.floor(c.minY / 6));
        const b1 = Math.max(b0, Math.floor(c.maxY / 6));
        for (let b = b0; b <= b1; b++) if (this.colliderBands[b]) this.colliderBands[b].remove(c);
        const ci = this.colliders.indexOf(c);
        if (ci >= 0) this.colliders.splice(ci, 1);
      }
      if (h.ray) this.rayGrid.remove(h.ray);
      if (h.walk) {
        this.walkGrid.remove(h.walk);
        const wi = this.walkableSurfaces.indexOf(h.walk);
        if (wi >= 0) this.walkableSurfaces.splice(wi, 1);
      }
      const nav = this.nav;
      if (nav && nav.dyn) {
        for (const k of h.navCells) {
          nav.dyn[k] = Math.max(0, nav.dyn[k] - 1);
          nav.blocked[k] = nav.staticBlocked[k] || nav.dyn[k] > 0 ? 1 : 0;
        }
      }
    }

    // 상자 영역이 기존 벽·구조물과 겹치는지 (바닥판은 제외)
    boxOverlapsSolid(minX, maxX, minY, maxY, minZ, maxZ) {
      const b0 = Math.max(0, Math.floor(minY / 6));
      const b1 = Math.max(b0, Math.floor(maxY / 6));
      for (let b = b0; b <= b1; b++) {
        const grid = this.colliderBands[b];
        if (!grid) continue;
        const list = grid.query(minX, maxX, minZ, maxZ, []);
        for (const c of list) {
          if (c.maxY <= minY + 0.12 || c.minY >= maxY - 0.05) continue;
          if (c.maxX <= minX + 0.02 || c.minX >= maxX - 0.02 || c.maxZ <= minZ + 0.02 || c.minZ >= maxZ - 0.02) continue;
          return true;
        }
      }
      return false;
    }

    // 지상 내비 격자에서 막히지 않은 칸인지 (스토리 모드 적 배치용)
    isNavFree(x, z) {
      const nav = this.nav;
      if (!nav) return true;
      const i = Math.floor((x - nav.origin) / nav.cell);
      const j = Math.floor((z - nav.origin) / nav.cell);
      if (i < 0 || j < 0 || i >= nav.N || j >= nav.N) return false;
      return !nav.blocked[j * nav.N + i];
    }

    createFlowBuffer() {
      return this.nav ? new Uint16Array(this.nav.dist.length) : null;
    }

    // Returns {x, z, steps} unit direction following the flow field, or null
    getFlowDirection(x, z, field = null) {
      const nav = this.nav;
      if (!nav || (!field && !nav.ready)) return null;
      const { N, cell, origin, blocked } = nav;
      const dist = field || nav.dist;
      const i = Math.floor((x - origin) / cell);
      const j = Math.floor((z - origin) / cell);
      if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) return null;
      const here = dist[j * N + i];
      let best = here;
      let bi = -1;
      let bj = -1;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (di === 0 && dj === 0) continue;
          const ni = i + di;
          const nj = j + dj;
          const k = nj * N + ni;
          if (blocked[k]) continue;
          if (di !== 0 && dj !== 0 && (blocked[j * N + ni] || blocked[nj * N + i])) continue;
          const dv = dist[k];
          if (dv < best) {
            best = dv;
            bi = ni;
            bj = nj;
          }
        }
      }
      if (bi < 0 || best === 65535) return null;
      const tx = origin + (bi + 0.5) * cell;
      const tz = origin + (bj + 0.5) * cell;
      const dx = tx - x;
      const dz = tz - z;
      const len = Math.hypot(dx, dz) || 1;
      return { x: dx / len, z: dz / len, steps: best };
    }

    // =====================================================================
    // World pickups (weapons, ammo, medkits, armor plates, grenades)
    // =====================================================================
    spawnWorldPickups() {
      for (const p of this.worldPickups) this.scene.remove(p.group);
      this.worldPickups = [];

      const spots = [...this.itemSpawnSpots].sort(() => Math.random() - 0.5);
      const ww2Only = this.theme === 'normandy';
      const dropWeaponIds = [...(ww2Only ? window.UrbanFPS.WW2_WEAPON_IDS.filter((id) => id !== 'mg42') : window.UrbanFPS.DROP_WEAPON_IDS)].sort(() => Math.random() - 0.5);

      let spotIdx = 0;
      const nextSpot = () => {
        const s = spots[spotIdx % spots.length];
        spotIdx++;
        return { x: s.x + (Math.random() - 0.5) * 2.2, y: s.y, z: s.z + (Math.random() - 0.5) * 2.2 };
      };

      // 드롭 수량 대폭 증가: 총기 각 5정(기존 2) · 구급상자 90(기존 30) · 수류탄/연막탄 각 45(기존 각 12)
      for (let pass = 0; pass < 5; pass++) {
        for (const wid of dropWeaponIds) {
          const pt = nextSpot();
          this._createPickup('weapon', wid, pt.x, pt.y, pt.z);
        }
      }
      const ammoTypes = ww2Only ? window.UrbanFPS.WW2_AMMO_TYPES : Object.keys(window.UrbanFPS.AMMO_LABELS);
      for (let i = 0; i < 110; i++) {
        const pt = nextSpot();
        this._createPickup('ammo', ammoTypes[i % ammoTypes.length], pt.x, pt.y, pt.z);
      }
      for (let i = 0; i < 90; i++) {
        const pt = nextSpot();
        this._createPickup('medkit', 'medkit', pt.x, pt.y, pt.z);
      }
      for (let i = 0; i < 36; i++) {
        const pt = nextSpot();
        this._createPickup('armor', 'plate', pt.x, pt.y, pt.z);
      }
      for (let i = 0; i < 90; i++) {
        const pt = nextSpot();
        this._createPickup('grenade', i % 2 === 0 ? 'frag' : 'smoke', pt.x, pt.y, pt.z);
      }
    }

    createDroppedWeaponAt(weaponId, mag, reserve, x, y, z) {
      this._createPickup('weapon', weaponId, x, y, z, mag, reserve);
    }

    _getLabelMaterial(text, color) {
      const key = `${text}|${color}`;
      if (this._labelCache[key]) return this._labelCache[key];
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'rgba(8,12,18,0.72)';
      ctx.fillRect(4, 8, 248, 48);
      ctx.fillStyle = color;
      ctx.fillRect(4, 8, 6, 48);
      ctx.font = 'bold 26px "Segoe UI", "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(text, 132, 33);
      const tex = new THREE.CanvasTexture(c);
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
      this._labelCache[key] = mat;
      return mat;
    }

    // Ground pickups: merge the detailed weapon model into one mesh per material (few draw calls), cached per weapon
    _getPickupWeaponModel(id) {
      this._pickupModelCache = this._pickupModelCache || {};
      if (!this._pickupModelCache[id]) {
        const src = window.UrbanFPS.buildWeaponMesh(id).group;
        src.updateMatrixWorld(true);
        const byMat = new Map();
        src.traverse((o) => {
          if (!o.isMesh || !o.visible) return;
          let hidden = false;
          for (let p = o.parent; p; p = p.parent) if (!p.visible) hidden = true;
          if (hidden) return;
          const key = o.material.uuid;
          if (!byMat.has(key)) byMat.set(key, { material: o.material, geos: [] });
          const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
          if (!g.attributes.normal) g.computeVertexNormals();
          byMat.get(key).geos.push(g);
        });
        const parts = [];
        for (const { material, geos } of byMat.values()) {
          let count = 0;
          for (const g of geos) count += g.attributes.position.count;
          const pos = new Float32Array(count * 3);
          const nor = new Float32Array(count * 3);
          let o = 0;
          for (const g of geos) {
            pos.set(g.attributes.position.array, o * 3);
            nor.set(g.attributes.normal.array, o * 3);
            o += g.attributes.position.count;
            g.dispose();
          }
          const merged = new THREE.BufferGeometry();
          merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
          merged.computeBoundingSphere();
          parts.push({ geometry: merged, material });
        }
        this._pickupModelCache[id] = parts;
      }
      const group = new THREE.Group();
      for (const p of this._pickupModelCache[id]) group.add(new THREE.Mesh(p.geometry, p.material));
      return group;
    }

    // 탄약 종류별 고유 디자인 (탄약통 / 종이 상자 / 목재 상자 / 아연 통 + 실제 탄 모양)
    _buildAmmoModel(type) {
      const S = window.UrbanFPS.AMMO_STYLES[type] || window.UrbanFPS.AMMO_STYLES['5.56mm'];
      const g = new THREE.Group();
      const geo = (k, make) => (this.geo[k] || (this.geo[k] = make()));
      const box = (w, h, d, mat, x, y, z) => {
        const m = new THREE.Mesh(geo(`ab${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat);
        m.position.set(x, y, z);
        g.add(m);
        return m;
      };
      const brass = this._mat(0xc8a04a, 0.3, 0.85);
      const steelCase = this._mat(0x5c6b4e, 0.5, 0.6);
      const copper = this._mat(0xb8733a, 0.3, 0.8);
      const lead = this._mat(0x55585e, 0.5, 0.6);
      const black = this._mat(0x1a1b1e, 0.6, 0.3);
      // 탄 1발: 탄피 + 탄두 (가로로 눕힘)
      const cart = (r, caseL, bulletL, caseMat, tipMat, x, y, z, rim = false) => {
        const c = new THREE.Group();
        const cs = new THREE.Mesh(geo(`cc${r}_${caseL}`, () => new THREE.CylinderGeometry(r, r * 1.04, caseL, 10)), caseMat);
        c.add(cs);
        const bt = new THREE.Mesh(geo(`cb${r}_${bulletL}`, () => new THREE.ConeGeometry(r * 0.92, bulletL, 10)), tipMat);
        bt.position.y = caseL / 2 + bulletL / 2;
        c.add(bt);
        if (rim) {
          const rm = new THREE.Mesh(geo(`cr${r}`, () => new THREE.CylinderGeometry(r * 1.3, r * 1.3, r * 0.4, 10)), caseMat);
          rm.position.y = -caseL / 2;
          c.add(rm);
        }
        c.rotation.z = Math.PI / 2;
        c.position.set(x, y, z);
        g.add(c);
        return c;
      };
      const body = this._mat(S.body, S.rough, S.metal);
      const accent = new THREE.MeshBasicMaterial({ color: S.accent });

      switch (S.kind) {
        case 'can': { // 군용 금속 탄약통 (손잡이 + 스텐실 띠)
          const [w, h, d] = S.size;
          box(w, h, d, body, 0, h / 2 - 0.1, 0);
          box(w + 0.01, 0.025, d + 0.01, this._mat(S.body, 0.6, 0.5), 0, h - 0.1, 0); // 뚜껑 테두리
          box(w * 0.5, 0.012, 0.025, black, 0, h - 0.08, 0); // 손잡이
          box(w * 0.7, h * 0.18, 0.004, accent, 0, h * 0.45 - 0.1, d / 2 + 0.003);
          box(w * 0.7, h * 0.18, 0.004, accent, 0, h * 0.45 - 0.1, -d / 2 - 0.003);
          for (let i = 0; i < S.count; i++) cart(S.r, S.caseL, S.bulletL, S.caseMat === 'steel' ? steelCase : brass, S.tip === 'lead' ? lead : copper, (i - (S.count - 1) / 2) * S.r * 2.6, h - 0.1 + S.r + 0.012, 0, S.rim);
          break;
        }
        case 'carton': { // 권총탄 종이 상자 2개 적층
          const [w, h, d] = S.size;
          box(w, h, d, body, 0, h / 2 - 0.1, 0);
          box(w, h, d, body, 0.02, h * 1.5 - 0.1, 0.01).rotation.y = 0.3;
          box(w * 0.6, h * 0.5, 0.003, accent, 0, h / 2 - 0.1, d / 2 + 0.002);
          for (let i = 0; i < S.count; i++) cart(S.r, S.caseL, S.bulletL, brass, S.tip === 'lead' ? lead : copper, -0.06 + i * 0.03, h * 2 - 0.1 + S.r, 0.05);
          break;
        }
        case 'crate': { // 목재 상자 (금속 걸쇠)
          const [w, h, d] = S.size;
          box(w, h, d, body, 0, h / 2 - 0.1, 0);
          for (const sx of [-w / 2 + 0.03, w / 2 - 0.03]) box(0.03, h + 0.004, d + 0.006, this._mat(S.body - 0x111111, 0.85, 0), sx, h / 2 - 0.1, 0);
          box(w * 0.8, 0.03, 0.004, accent, 0, h * 0.6 - 0.1, d / 2 + 0.004);
          for (const lx of [-w / 4, w / 4]) box(0.03, 0.03, 0.012, this._mat(0x9aa0a6, 0.3, 0.9), lx, h - 0.11, d / 2 + 0.006);
          for (let i = 0; i < S.count; i++) cart(S.r, S.caseL, S.bulletL, S.caseMat === 'steel' ? steelCase : brass, copper, (i - (S.count - 1) / 2) * S.r * 3, h - 0.1 + S.r + 0.01, 0, S.rim);
          break;
        }
        case 'shells': { // 산탄 상자 (뚜껑 열림 + 붉은 산탄)
          const [w, h, d] = S.size;
          box(w, h, d, body, 0, h / 2 - 0.1, 0);
          box(w * 0.9, 0.004, d * 0.4, accent, 0, h - 0.098, -d * 0.25);
          const shellMat = this._mat(0xb91c1c, 0.5, 0.15);
          for (let i = 0; i < 5; i++) {
            const sh = new THREE.Mesh(geo('shell12', () => new THREE.CylinderGeometry(0.0105, 0.0105, 0.07, 10)), shellMat);
            sh.position.set(-0.05 + i * 0.025, h - 0.1 + 0.02, d * 0.15);
            g.add(sh);
            const base = new THREE.Mesh(geo('shell12b', () => new THREE.CylinderGeometry(0.0112, 0.0112, 0.014, 10)), brass);
            base.position.set(-0.05 + i * 0.025, h - 0.1 - 0.012, d * 0.15);
            g.add(base);
          }
          break;
        }
        case 'spam': { // 7.62x54R 아연 스팸 통 (원통형 + 따개)
          const can = new THREE.Mesh(geo('spam', () => new THREE.CylinderGeometry(0.12, 0.12, 0.2, 18)), body);
          can.position.y = 0.0;
          g.add(can);
          const lip = new THREE.Mesh(geo('spamlip', () => new THREE.TorusGeometry(0.12, 0.008, 6, 20)), this._mat(0x9aa3ab, 0.3, 0.9));
          lip.rotation.x = Math.PI / 2;
          lip.position.y = 0.1;
          g.add(lip);
          box(0.18, 0.04, 0.004, accent, 0, 0.0, 0.121);
          for (let i = 0; i < S.count; i++) cart(S.r, S.caseL, S.bulletL, steelCase, copper, (i - (S.count - 1) / 2) * 0.03, 0.1 + S.r + 0.01, 0, true);
          break;
        }
        default: break;
      }
      g.scale.setScalar(1.25);
      return { group: g, glow: S.glow, css: S.css };
    }

    _createPickup(kind, subtype, x, y, z, savedMag = null, savedReserve = null) {
      const group = new THREE.Group();
      group.position.set(x, y + 0.25, z);
      const spinner = new THREE.Group();
      group.add(spinner);

      let glowColor = 0xf59e0b;
      let labelText = '';
      let labelColor = '#fbbf24';
      if (kind === 'weapon') {
        const cfg = window.UrbanFPS.WEAPON_CATALOG[subtype];
        const cat = window.UrbanFPS.WEAPON_CATEGORIES[cfg.category];
        const wMesh = this._getPickupWeaponModel(subtype);
        wMesh.scale.setScalar(1.35);
        wMesh.rotation.z = Math.PI / 2;
        spinner.add(wMesh);
        glowColor = cat.hex;
        labelText = `${cfg.shortName} · ${cat.label}`;
        labelColor = cat.css;
      } else if (kind === 'ammo') {
        const design = this._buildAmmoModel(subtype);
        spinner.add(design.group);
        glowColor = design.glow;
        labelText = `탄약 ${window.UrbanFPS.AMMO_LABELS[subtype]}`;
        labelColor = design.css;
      } else if (kind === 'medkit') {
        const kit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.34), this._mat(0xe2e8f0, 0.5, 0.1));
        const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.07), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        cross1.position.y = 0.115;
        const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.22), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        cross2.position.y = 0.115;
        spinner.add(kit, cross1, cross2);
        glowColor = 0xef4444;
        labelText = '구급상자';
        labelColor = '#f87171';
      } else if (kind === 'armor') {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.06), this._mat(0x1e3a5f, 0.6, 0.3));
        plate.rotation.x = -0.4;
        spinner.add(plate);
        glowColor = 0x60a5fa;
        labelText = '방탄판';
        labelColor = '#60a5fa';
      } else if (kind === 'grenade') {
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10),
          this._mat(subtype === 'frag' ? 0x3f5236 : 0x64748b, 0.6, 0.1)
        );
        spinner.add(body);
        glowColor = subtype === 'frag' ? 0xf97316 : 0x94a3b8;
        labelText = subtype === 'frag' ? '수류탄' : '연막탄';
        labelColor = subtype === 'frag' ? '#fb923c' : '#cbd5e1';
      }

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.4, 16),
        new THREE.MeshBasicMaterial({ color: glowColor, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.2;
      group.add(ring);

      const label = new THREE.Sprite(this._getLabelMaterial(labelText, labelColor));
      label.scale.set(1.5, 0.375, 1);
      label.position.y = 0.72;
      label.visible = false;
      group.add(label);

      this.scene.add(group);
      this.worldPickups.push({ kind, subtype, x, y, z, savedMag, savedReserve, group, spinner, label });
    }

    removePickup(pickup) {
      this.scene.remove(pickup.group);
      this.worldPickups = this.worldPickups.filter((p) => p !== pickup);
    }

    // =====================================================================
    // Physics queries
    // =====================================================================
    getGroundHeightAt(x, z, currentFeetY = 0) {
      let bestY = 0;
      const list = this.walkGrid.cellAt(x, z);
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
          const y = s.getY(x, z);
          if (y <= currentFeetY + 0.85 && y > bestY) bestY = y;
        }
      }
      return bestY;
    }

    resolveCircleCollision(pos, radius, entityHeight = 1.75, feetY = 0) {
      const b0 = Math.max(0, Math.floor((feetY + 0.35) / 6));
      const b1 = Math.max(b0, Math.floor((feetY + entityHeight) / 6));
      for (let band = b0; band <= b1; band++) {
      const grid = this.colliderBands[band];
      if (!grid) continue;
      const list = grid.query(pos.x - radius, pos.x + radius, pos.z - radius, pos.z + radius, this._qOut);
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (feetY + 0.35 >= c.maxY || feetY + entityHeight <= c.minY) continue;
        const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
        const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            const penLeft = Math.abs(pos.x - c.minX);
            const penRight = Math.abs(c.maxX - pos.x);
            const penTop = Math.abs(pos.z - c.minZ);
            const penBottom = Math.abs(c.maxZ - pos.z);
            const minPen = Math.min(penLeft, penRight, penTop, penBottom);
            if (minPen === penLeft) pos.x = c.minX - radius;
            else if (minPen === penRight) pos.x = c.maxX + radius;
            else if (minPen === penTop) pos.z = c.minZ - radius;
            else pos.z = c.maxZ + radius;
          }
        }
      }
      }
      const lim = this.mapHalfSize - 1.5;
      pos.x = Math.max(-lim, Math.min(lim, pos.x));
      pos.z = Math.max(-lim, Math.min(lim, pos.z));
    }
  };
})();
