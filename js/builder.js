window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 망치 (건설 도구) — 4번 칸 고정, 교체 불가
//  · 구조물 11종 · 15° 단위 자유 회전 (R: +15° / B: -15°)
//  · 좌클릭 설치 · 휠/5~9·0 종류 · 우클릭 해체(자재 50% 반환)
//  · 총알·시야는 회전 상자(OBB)로 정확히 막고, 몸 충돌·적 경로는 0.45m 조각으로 근사
//  · RPG 폭발에 조금씩 부서지고, 자재는 1초마다 +2 자동 충전
// =====================================================================
(function () {
  const V3 = THREE.Vector3;
  const STEP = Math.PI / 12; // 15°

  // 부품: 로컬 좌표 (x 오른쪽, z 앞쪽이 음수) · w/h/d 크기
  //  noRay: 총알·시야 통과 / walk: 올라설 수 있음(몸 충돌 없음) / hp: RPG 내구도 (직격 ≈ 45)
  const TYPES = [
    { id: 'sandbag', name: '모래주머니', desc: '허리 높이 엄폐물', cost: 10, hp: 100, parts: [{ x: 0, z: 0, w: 2.4, h: 1.0, d: 0.7 }] },
    { id: 'sandbagHigh', name: '높은 모래벽', desc: '서서 숨는 모래주머니 벽', cost: 16, hp: 140, parts: [{ x: 0, z: 0, w: 2.4, h: 1.65, d: 0.8 }] },
    { id: 'wood', name: '나무 바리케이드', desc: '가볍고 빠른 가림막', cost: 14, hp: 70, parts: [{ x: 0, z: 0, w: 2.4, h: 1.7, d: 0.3 }] },
    { id: 'jersey', name: '콘크리트 저지선', desc: '낮고 튼튼한 도로 방벽', cost: 18, hp: 180, parts: [{ x: 0, z: 0, w: 3.2, h: 0.95, d: 0.6 }] },
    { id: 'concrete', name: '콘크리트 벽', desc: '키보다 높은 방탄벽', cost: 25, hp: 220, parts: [{ x: 0, z: 0, w: 3.0, h: 2.6, d: 0.45 }] },
    { id: 'corner', name: 'L자 방벽', desc: '두 방향을 막는 모서리 벽', cost: 30, hp: 200, parts: [{ x: 0, z: -0.8, w: 2.4, h: 1.8, d: 0.4 }, { x: -1.0, z: 0.2, w: 0.4, h: 1.8, d: 1.6 }] },
    { id: 'steel', name: '철판 방패', desc: '관측창이 달린 이동식 방패', cost: 12, hp: 120, parts: [{ x: 0, z: 0, w: 1.3, h: 1.5, d: 0.25 }] },
    {
      id: 'bunker', name: '사격 진지', desc: 'ㄷ자 모래주머니 진지', cost: 32, hp: 160,
      parts: [{ x: 0, z: -0.95, w: 3.0, h: 1.15, d: 0.7 }, { x: -1.15, z: 0.15, w: 0.7, h: 1.15, d: 1.5 }, { x: 1.15, z: 0.15, w: 0.7, h: 1.15, d: 1.5 }]
    },
    { id: 'wire', name: '철조망', desc: '적의 접근 차단 (총알은 통과)', cost: 8, hp: 40, parts: [{ x: 0, z: 0, w: 3.0, h: 0.9, d: 0.8, noRay: true }] },
    { id: 'hedgehog', name: '대전차 장애물', desc: '체코 고슴도치 (통로 차단)', cost: 12, hp: 150, parts: [{ x: 0, z: 0, w: 1.4, h: 1.2, d: 1.4, noRay: true }] },
    { id: 'crate', name: '발판 상자', desc: '올라서서 벽 너머 사격', cost: 8, hp: 90, parts: [{ x: 0, z: 0, w: 1.2, h: 0.8, d: 1.2, walk: true }] },
    // 계단: 내 쪽(뒤)이 가장 낮고 바라보는 방향(앞)으로 올라감. 칸 높이 ≤ 0.4m → 걸어서 오를 수 있음
    { id: 'stairs', name: '계단', desc: '2m 높이까지 걸어서 오름', cost: 18, hp: 120, stairs: true, parts: stairParts(6, 2.0, 1.4, 3.0) },
    { id: 'stairsHigh', name: '높은 계단', desc: '3.2m 높이 (벽·탑 위로)', cost: 28, hp: 150, stairs: true, parts: stairParts(8, 3.2, 1.4, 4.0) },
    // 바닥: 벽 위에 얹어 2층을 만들거나, 기존 바닥 옆으로 이어 붙일 수 있음 (가장자리 2곳 이상만 받쳐지면 됨)
    { id: 'floor', name: '바닥', desc: '3×3m 콘크리트 바닥 (벽 위 2층·이어 붙이기)', cost: 15, hp: 160, floor: true, parts: [{ x: 0, z: 0, w: 3.0, h: 0.22, d: 3.0, walk: true }] },
    { id: 'floorWood', name: '나무 바닥', desc: '3×3m 나무 발판 (가볍고 저렴)', cost: 9, hp: 90, floor: true, parts: [{ x: 0, z: 0, w: 3.0, h: 0.16, d: 3.0, walk: true }] },
    { id: 'floorWide', name: '넓은 바닥', desc: '4.5×4.5m 콘크리트 슬래브', cost: 28, hp: 220, floor: true, parts: [{ x: 0, z: 0, w: 4.5, h: 0.25, d: 4.5, walk: true }] }
  ];

  // 계단 칸들을 부품으로 생성 (각 칸 = 바닥부터 그 칸 높이까지 채운 상자, 윗면은 걸을 수 있음)
  function stairParts(n, height, width, length) {
    const d = length / n;
    const parts = [];
    for (let i = 0; i < n; i++) {
      parts.push({ x: 0, z: length / 2 - d * (i + 0.5), w: width, h: height * (i + 1) / n, d, walk: true, step: i });
    }
    return parts;
  }
  window.UrbanFPS.BUILD_TYPES = TYPES;
  const HOTKEYS = ['5', '6', '7', '8', '9', '0'];

  window.UrbanFPS.BuildManager = class BuildManager {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.active = false;
      this.typeIdx = 0;
      this.rotOffset = 0;
      this.materials = 150;
      this.structures = [];
      this.swingT = 0;
      this.cooldown = 0;
      this.debris = [];
      const S = (c, r = 0.9, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      this.mats = {
        burlap: [0x9c8a62, 0x8f7d55, 0xa8966c].map((c) => S(c, 0.95)),
        wood: S(0x8a6440, 0.85),
        woodDark: S(0x5e4329, 0.9),
        concrete: S(0x8f8d86, 0.92),
        concreteDark: S(0x6c6a64, 0.95),
        rebar: S(0x5a3a26, 0.6, 0.6),
        steel: S(0x3f454d, 0.45, 0.75),
        steelDark: S(0x23272c, 0.5, 0.7),
        wire: S(0x9aa0a6, 0.35, 0.85),
        rust: S(0x6b3f22, 0.8, 0.4),
        yellow: S(0xd4a017, 0.7),
        black: S(0x1a1a1a, 0.8),
        ghostOk: new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.35, depthWrite: false }),
        ghostBad: new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.35, depthWrite: false })
      };
      this.bagGeo = new THREE.SphereGeometry(1, 10, 6);
      this._buildHammer();
      this.ghost = new THREE.Group();
      this.ghost.visible = false;
      this.scene.add(this.ghost);
      this.dom = {
        panel: document.getElementById('build-panel'),
        list: document.getElementById('build-list'),
        mats: document.getElementById('build-mats')
      };
    }

    reset(unlimited = false) {
      for (const s of [...this.structures]) this._removeStructure(s, false, false);
      this.structures = [];
      this.materials = unlimited ? 9999 : 150;
      this.unlimited = unlimited;
      this.noRegen = false;
      this.regenT = 0;
      for (const d of this.debris) this.scene.remove(d.mesh);
      this.debris = [];
      this.rotOffset = 0;
      this.exit();
    }

    // ---------- 망치 1인칭 모델 ----------
    _buildHammer() {
      const g = new THREE.Group();
      const handleMat = new THREE.MeshStandardMaterial({ color: 0x7a4e2c, roughness: 0.7 });
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x1f2125, roughness: 0.9 });
      const steel = new THREE.MeshStandardMaterial({ color: 0x9aa1aa, roughness: 0.3, metalness: 0.9 });
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.42, 10), handleMat);
      handle.position.y = 0.05;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.14, 10), gripMat);
      grip.position.y = -0.1;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.05), steel);
      head.position.set(0.02, 0.27, 0);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12).rotateZ(Math.PI / 2), steel);
      face.position.set(0.11, 0.27, 0);
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.035), steel);
      claw.position.set(-0.08, 0.255, 0);
      claw.rotation.z = -0.5;
      g.add(handle, grip, head, face, claw);
      if (window.UrbanFPS.weaponEnvMap) g.traverse((o) => { if (o.isMesh && o.material.metalness > 0.5) { o.material.envMap = window.UrbanFPS.weaponEnvMap; o.material.needsUpdate = true; } });
      this.hammer = new THREE.Group();
      this.hammer.add(g);
      this.hammer.visible = false;
      this.game.camera.add(this.hammer);
    }

    // ---------- 모드 전환 · 선택 ----------
    enter() {
      if (this.game.mode === 'range') {
        this.game._showBanner('사격장에서는 망치를 사용할 수 없습니다', 1.3);
        return false;
      }
      this.active = true;
      this.game.weapons.isAds = false;
      this.game.weapons.reloading = false;
      this.hammer.visible = true;
      this.swingT = 0;
      this.drawT = 0.3;
      this.dom.panel.classList.remove('hidden');
      this._renderPanel();
      this.game.audio.playHammerDraw();
      return true;
    }

    exit() {
      this.active = false;
      this.hammer.visible = false;
      this.ghost.visible = false;
      if (this.dom.panel) this.dom.panel.classList.add('hidden');
    }

    cycle(dir) {
      this.typeIdx = (this.typeIdx + dir + TYPES.length) % TYPES.length;
      this._renderPanel();
    }

    select(i) {
      if (i < 0 || i >= TYPES.length) return;
      this.typeIdx = i;
      this._renderPanel();
    }

    // R: +15° / B: -15°
    rotate(dir = 1) {
      this.rotOffset = (this.rotOffset + dir + 24) % 24;
    }

    addMaterials(n) {
      if (this.unlimited) return;
      this.materials = Math.min(400, this.materials + n);
      if (this.active) this._renderPanel();
      const so = document.getElementById('slot-supply-optic');
      if (so) so.textContent = `건설 · 자재 ${this.materials}`;
    }

    _renderPanel() {
      if (!this.dom.list) return;
      this.dom.list.innerHTML = TYPES.map((t, i) => `<div class="build-item${i === this.typeIdx ? ' sel' : ''}${this.materials < t.cost ? ' poor' : ''}">
          <b>${HOTKEYS[i] || '휠'}</b><span>${t.name}</span><em>${t.cost}</em></div>`).join('');
      this.dom.mats.textContent = this.unlimited ? '자재 무한' : `건설 자재 ${this.materials} (+2 / 1초)`;
    }

    // ---------- 설치 위치 · 각도 ----------
    _placement() {
      const g = this.game;
      const cam = g.camera;
      const dir = new V3(0, 0, -1).applyQuaternion(cam.quaternion).normalize();
      const feet = g.playerPos.y - g.eyeCur;
      const hit = g.map.raycast(cam.position, dir, 9);
      const flat = new V3(dir.x, 0, dir.z).normalize();
      let px;
      let pz;
      let py;
      let support = null;
      if (hit && hit.normal.y > 0.7) {
        px = hit.point.x; pz = hit.point.z; py = hit.point.y;
        // 구조물 윗면을 조준했으면 그 위에 쌓기: 높이·중심·각도를 아래 구조물에 맞춤
        const top = this._structureTopAt(px, pz, py + 0.1);
        if (top && Math.abs(top.y - py) < 0.12) {
          support = top.s;
          py = top.y;
          const sc = support.pl;
          if (Math.hypot(sc.x - px, sc.z - pz) < 0.7) { px = sc.x; pz = sc.z; }
        }
      } else {
        // 눈높이보다 높은 구조물의 옆면을 조준하면 그 위에 쌓기 (윗면이 안 보여도 위로 계속 쌓을 수 있게)
        const side = hit ? this._structureAtPoint(hit.point) : null;
        if (side && side.top > cam.position.y - 0.05) {
          support = side.s;
          px = side.s.pl.x;
          pz = side.s.pl.z;
          py = side.top;
        } else {
          const d = hit ? Math.max(1.5, hit.distance - 0.8) : 5;
          px = cam.position.x + flat.x * Math.min(d, 6);
          pz = cam.position.z + flat.z * Math.min(d, 6);
          py = g.map.getGroundHeightAt(px, pz, feet + 0.4);
        }
      }
      const dd = Math.hypot(px - g.playerPos.x, pz - g.playerPos.z);
      if (dd < 2.0 && !support) { px = g.playerPos.x + flat.x * 2.0; pz = g.playerPos.z + flat.z * 2.0; py = g.map.getGroundHeightAt(px, pz, feet + 0.4); }
      if (!support) {
        px = Math.round(px * 4) / 4;
        pz = Math.round(pz * 4) / 4;
      }
      // 각도: 쌓을 때는 아래 구조물 각도 기준, 아니면 바라보는 방향을 15° 단위로 맞춤 → R/B 회전량을 더함
      const yaw = Math.atan2(-flat.x, -flat.z);
      const baseSteps = support ? Math.round(support.pl.angle / STEP) : Math.round(yaw / STEP);
      const steps = (((baseSteps + this.rotOffset) % 24) + 24) % 24;
      const angle = steps * STEP;

      // 바닥 이어 붙이기: 바라보는 바닥(또는 내가 서 있는 바닥) 격자에 맞춰 옆 칸에 같은 높이로 배치
      const cur = TYPES[this.typeIdx];
      if (cur && cur.floor) {
        let ref = support && support.type.floor ? support : null;
        if (!ref) {
          const under = this._structureTopAt(g.playerPos.x, g.playerPos.z, feet + 0.1);
          if (under && under.s.type.floor && Math.abs(under.y - feet) < 0.2) ref = under.s;
        }
        if (ref) {
          let tx = px;
          let tz = pz;
          if (!hit || hit.distance > 8.5) { tx = cam.position.x + flat.x * 3.2; tz = cam.position.z + flat.z * 3.2; }
          const ra = ref.pl.angle;
          const c = Math.cos(ra);
          const s = Math.sin(ra);
          const dx = tx - ref.pl.x;
          const dz = tz - ref.pl.z;
          // 월드 → 기준 바닥 로컬 좌표 (회전 역변환)
          const lx = dx * c - dz * s;
          const lz = dx * s + dz * c;
          const size = ref.type.parts[0].w;
          const cx = Math.round(lx / size);
          const cz = Math.round(lz / size);
          const onTop = support === ref && cx === 0 && cz === 0;
          if (!onTop && (cx !== 0 || cz !== 0)) {
            const step = (size + cur.parts[0].w) / 2; // 크기가 다른 바닥끼리도 가장자리가 딱 맞게
            const ox = Math.sign(cx) * step;
            const oz = Math.sign(cz) * step;
            const nx = ref.pl.x + ox * c + oz * s;
            const nz = ref.pl.z - ox * s + oz * c;
            const ny = ref.pl.y + ref.type.parts[0].h - cur.parts[0].h;
            return { x: nx, y: ny, z: nz, angle: ra, deg: Math.round(ra / STEP) * 15, dist: Math.hypot(nx - g.playerPos.x, nz - g.playerPos.z), feet, support: null };
          }
        }
      }
      return { x: px, y: py, z: pz, angle, deg: steps * 15, dist: Math.hypot(px - g.playerPos.x, pz - g.playerPos.z), feet, support };
    }

    // 레이가 맞은 지점이 속한 구조물과 그 구조물의 맨 윗면 높이
    _structureAtPoint(p) {
      const tol = 0.08;
      for (const s of this.structures) {
        if (s.type.parts.some((q) => q.noRay)) continue;
        for (const b of s.boxes) {
          if (p.x < b.minX - tol || p.x > b.maxX + tol || p.y < b.minY - tol || p.y > b.maxY + tol || p.z < b.minZ - tol || p.z > b.maxZ + tol) continue;
          // 쌓인 구조물 기둥의 맨 위까지 올라가며 실제 꼭대기를 찾음
          let top = s;
          for (let guard = 0; guard < 8; guard++) {
            const up = this.structures.find((q) => q.below.includes(top));
            if (!up) break;
            top = up;
          }
          return { s: top, top: Math.max(...top.boxes.map((bb) => bb.maxY)) };
        }
      }
      return null;
    }

    // (x, z) 위치에서 높이 maxY 이하인 가장 높은 구조물 윗면
    _structureTopAt(x, z, maxY) {
      let best = null;
      for (const s of this.structures) {
        if (s.type.parts.some((p) => p.noRay) && s.type.id !== 'crate') continue; // 철조망·고슴도치 위에는 못 쌓음
        for (const b of s.boxes) {
          if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
          if (b.maxY > maxY + 0.05) continue;
          if (!best || b.maxY > best.y) best = { y: b.maxY, s };
        }
      }
      return best;
    }

    // 새 구조물 바닥을 여러 지점에서 확인 → 지면 또는 구조물 윗면에 절반 이상 걸쳐 있어야 함
    _supportCheck(type, pl, geom) {
      const g = this.game;
      const c = Math.cos(pl.angle);
      const s = Math.sin(pl.angle);
      let ok = 0;
      let total = 0;
      let centerOk = false;
      const below = new Set();
      type.parts.forEach((p, pi) => {
        const pts = [[0, 0], [-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4], [-0.4, 0], [0.4, 0]];
        for (const [fx, fz] of pts) {
          const lx = p.x + fx * p.w;
          const lz = p.z + fz * p.d;
          const wx = pl.x + lx * c + lz * s;
          const wz = pl.z - lx * s + lz * c;
          total++;
          // 구조물 윗면을 먼저 확인 (구조물 윗면도 걸을 수 있는 지면으로 등록돼 있어서,
          // 지면 판정을 먼저 하면 받침 구조물이 기록되지 않아 아래가 부서져도 무너지지 않음)
          let supported = false;
          const top = this._structureTopAt(wx, wz, pl.y + 0.05);
          if (top && Math.abs(top.y - pl.y) < 0.15) { supported = true; below.add(top.s); }
          if (!supported) {
            const ground = g.map.getGroundHeightAt(wx, wz, pl.y + 0.1);
            supported = Math.abs(ground - pl.y) < 0.15;
          }
          if (supported) { ok++; if (pi === 0 && fx === 0 && fz === 0) centerOk = true; }
        }
      });
      if (type.floor) {
        // 바닥: 가운데가 비어 있어도 됨 → 받침점 2곳 이상(벽 2개 위, 바닥+벽 등)이거나
        //       같은 높이의 기존 바닥에 가장자리가 맞닿아 있으면 설치 가능
        if (ok >= 2) return { ok: true, below: [...below] };
        const p = type.parts[0];
        for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const lx = ex * (p.w / 2 + 0.3);
          const lz = ez * (p.d / 2 + 0.3);
          const wx = pl.x + lx * c + lz * s;
          const wz = pl.z - lx * s + lz * c;
          const top = this._structureTopAt(wx, wz, pl.y + p.h + 0.05);
          if (top && top.s.type.floor && Math.abs(top.y - (pl.y + p.h)) < 0.12) {
            below.add(top.s);
            return { ok: true, below: [...below] };
          }
        }
        return { ok: false, below: [] };
      }
      return { ok: centerOk && ok / total >= 0.5, below: [...below] };
    }

    // 부품별 충돌 조각(AABB)과 정확한 회전 상자 행렬 계산
    _geom(type, pl) {
      const c = Math.cos(pl.angle);
      const s = Math.sin(pl.angle);
      const ac = Math.abs(c);
      const as = Math.abs(s);
      const axis = Math.min(ac, as) < 1e-6;
      const q = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), pl.angle);
      return type.parts.map((p) => {
        const wx = pl.x + p.x * c + p.z * s;
        const wz = pl.z - p.x * s + p.z * c;
        const segs = [];
        if (axis) {
          const hw = (ac > 0.5 ? p.w : p.d) / 2;
          const hd = (ac > 0.5 ? p.d : p.w) / 2;
          segs.push({ minX: wx - hw, maxX: wx + hw, minY: pl.y, maxY: pl.y + p.h, minZ: wz - hd, maxZ: wz + hd });
        } else {
          // 긴 축을 따라 0.45m 조각으로 나눠 회전된 벽을 근사
          const alongW = p.w >= p.d;
          const L = alongW ? p.w : p.d;
          const T = alongW ? p.d : p.w;
          const n = Math.max(1, Math.ceil(L / 0.45));
          const sl = L / n;
          for (let i = 0; i < n; i++) {
            const o = -L / 2 + sl * (i + 0.5);
            const lx = alongW ? o : 0;
            const lz = alongW ? 0 : o;
            const sx = wx + lx * c + lz * s;
            const sz = wz - lx * s + lz * c;
            const segW = alongW ? sl : T;
            const segD = alongW ? T : sl;
            const hx = (ac * segW + as * segD) / 2;
            const hz = (as * segW + ac * segD) / 2;
            segs.push({ minX: sx - hx, maxX: sx + hx, minY: pl.y, maxY: pl.y + p.h, minZ: sz - hz, maxZ: sz + hz });
          }
        }
        const matrix = new THREE.Matrix4().compose(new V3(wx, pl.y + p.h / 2, wz), q, new V3(p.w, p.h, p.d));
        return { part: p, segs, matrix };
      });
    }

    _valid(type, pl, geom) {
      const g = this.game;
      if (this.materials < type.cost) return '건설 자재 부족';
      if (pl.dist > 8) return '너무 멉니다';
      // 쌓기: 발밑보다 최대 3.4m 위까지 (2~3단), 아래로는 1.2m까지
      if (pl.y - pl.feet > 3.4 || pl.feet - pl.y > 1.2) return '높이가 맞지 않습니다';
      const sup = this._supportCheck(type, pl, geom);
      if (!sup.ok) return '받침이 부족합니다 (지면이나 구조물 위에 올려야 함)';
      pl.below = sup.below;
      for (const gp of geom) {
        for (const b of gp.segs) {
          const cx = Math.max(b.minX, Math.min(g.playerPos.x, b.maxX));
          const cz = Math.max(b.minZ, Math.min(g.playerPos.z, b.maxZ));
          const overlapsBody = b.minY < g.playerPos.y + 0.1 && b.maxY > pl.feet + 0.1;
          if (overlapsBody && Math.hypot(g.playerPos.x - cx, g.playerPos.z - cz) < 0.6) return '내 위치와 겹칩니다';
          if (g.map.boxOverlapsSolid(b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ)) return '벽·구조물과 겹칩니다';
        }
      }
      return null;
    }

    // ---------- 매 프레임 ----------
    update(dt) {
      if (!this.active) return;
      const g = this.game;
      if (this.cooldown > 0) this.cooldown -= dt;
      if (this.drawT > 0) this.drawT -= dt;
      if (this.swingT > 0) this.swingT = Math.max(0, this.swingT - dt);
      const sw = this.swingT > 0 ? Math.sin((1 - this.swingT / 0.45) * Math.PI) : 0;
      const bob = Math.sin(performance.now() * 0.003) * 0.004;
      this.hammer.position.set(0.24, -0.27 + bob - (this.drawT > 0 ? this.drawT * 0.6 : 0), -0.42);
      this.hammer.rotation.set(-0.35 + sw * 1.3, 0.25, 0.35 - sw * 0.3);
      g.weapons.weaponRoot.visible = false;

      const type = TYPES[this.typeIdx];
      const pl = this._placement();
      const geom = this._geom(type, pl);
      const reason = this._valid(type, pl, geom);
      this._updateGhost(type, pl, !reason);
      this.lastReason = reason;
      this.lastPlacement = { type, pl, geom };

      const tgt = this._targetStructure();
      g.dom.interactPrompt.classList.remove('hidden');
      g.dom.interactKey.textContent = '🔨';
      const tgtTxt = tgt ? ` · 조준: ${tgt.type.name} 내구도 ${Math.max(0, Math.round((tgt.hp / tgt.maxHp) * 100))}% [우클릭 해체]` : '';
      g.dom.interactText.textContent = reason
        ? `${type.name} 설치 불가: ${reason} · 각도 ${pl.deg}°${tgtTxt}`
        : `[좌클릭] ${type.name} 설치 (자재 ${type.cost}) · 각도 ${pl.deg}° [R/B ±15°]${tgtTxt}`;
    }

    _updateGhost(type, pl, ok) {
      if (this.ghostType !== type.id) {
        while (this.ghost.children.length) this.ghost.remove(this.ghost.children[0]);
        for (const pt of type.parts) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(pt.w, pt.h, pt.d), this.mats.ghostOk);
          m.position.set(pt.x, pt.h / 2, pt.z);
          this.ghost.add(m);
        }
        // 정면 방향 표시 화살표
        const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 8).rotateX(-Math.PI / 2), this.mats.ghostOk);
        arrow.position.set(0, 0.08, -Math.max(...type.parts.map((p) => Math.abs(p.z) + p.d / 2)) - 0.35);
        this.ghost.add(arrow);
        this.ghostType = type.id;
      }
      const mat = ok ? this.mats.ghostOk : this.mats.ghostBad;
      for (const m of this.ghost.children) m.material = mat;
      this.ghost.position.set(pl.x, pl.y, pl.z);
      this.ghost.rotation.y = pl.angle;
      this.ghost.visible = true;
    }

    // ---------- 설치 ----------
    tryPlace() {
      if (!this.active || this.cooldown > 0 || this.drawT > 0 || !this.lastPlacement) return;
      const { type, pl, geom } = this.lastPlacement;
      if (this.lastReason) {
        this.game._showBanner(this.lastReason, 1.0);
        this.game.audio.playBuildDenied();
        return;
      }
      this.swingT = 0.45;
      this.cooldown = 0.55;
      if (!this.unlimited) this.materials -= type.cost;
      const s = this._spawnStructure(type, pl, geom, pl.below || []);
      s.sid = `${this.sidPrefix || 'L'}-${(this.sidCounter = (this.sidCounter || 0) + 1)}`;
      if (this.onBuilt) this.onBuilt(s.sid, TYPES.indexOf(type), { x: pl.x, y: pl.y, z: pl.z, angle: pl.angle });
      this.game.audio.playBuild(type.id);
      this._renderPanel();
    }

    // 온라인: 다른 플레이어가 지은 구조물을 똑같이 생성 (검사·자재 소모 없음)
    placeRemote(sid, typeIdx, pl) {
      if (this.structures.some((q) => q.sid === sid)) return;
      const type = TYPES[typeIdx];
      if (!type) return;
      const geom = this._geom(type, pl);
      const s = this._spawnStructure(type, pl, geom, this._supportCheck(type, pl, geom).below);
      s.sid = sid;
    }

    removeRemote(sid, collapse = false) {
      const s = this.structures.find((q) => q.sid === sid);
      if (!s) return;
      if (collapse) this._collapse(s, new V3(s.pl.x, s.pl.y, s.pl.z), true);
      else this._removeStructure(s, false, true, true);
    }

    // 온라인: 방장이 판정한 내구도 반영
    setHpRemote(sid, hp) {
      const s = this.structures.find((q) => q.sid === sid);
      if (!s) return;
      const dmg = s.hp - hp;
      s.hp = hp;
      if (hp <= 0) this._collapse(s, new V3(s.pl.x, s.pl.y, s.pl.z), true);
      else if (dmg > 0) this._damageVisual(s, new V3(s.pl.x, s.pl.y + 0.5, s.pl.z), dmg);
    }

    _spawnStructure(type, pl, geom, below) {
      const group = this._buildVisual(type);
      group.position.set(pl.x, pl.y, pl.z);
      group.rotation.y = pl.angle;
      group.scale.y = 0.05;
      this.scene.add(group);
      const map = this.game.map;
      const handles = [];
      const boxes = [];
      for (const gp of geom) {
        const p = gp.part;
        for (const b of gp.segs) {
          boxes.push(b);
          if (p.walk) {
            handles.push(map.addDynamicWalk(b.minX, b.maxX, b.minZ, b.maxZ, b.maxY));
          } else {
            handles.push(map.addDynamicBox(b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, { ray: false }));
            // 단단한 구조물 윗면도 걸을 수 있게 (계단으로 올라가 벽·모래주머니 위에 설 수 있음)
            if (!p.noRay) handles.push(map.addDynamicWalk(b.minX, b.maxX, b.minZ, b.maxZ, b.maxY));
          }
        }
        // 총알·시야 판정은 회전 상자로 정확하게 (철조망·고슴도치는 통과)
        if (!p.noRay) handles.push(map.addDynamicOBB(gp.matrix));
      }
      // below: 이 구조물을 떠받치는 아래 구조물들 (아래가 사라지면 함께 무너짐)
      const s = { type, group, handles, boxes, rise: 0, hp: type.hp, maxHp: type.hp, pieces: group.children.slice(), pl: { x: pl.x, y: pl.y, z: pl.z, angle: pl.angle }, below: below || [] };
      // 총알 판정 상자에 구조물을 연결: 부서진 뒤에는 남은 조각만 총알을 막음 (뚫린 틈으로 사격 가능)
      for (const h of handles) if (h && h.ray) h.ray.struct = s;
      this.structures.push(s);
      return s;
    }

    _targetStructure() {
      const g = this.game;
      const dir = new V3(0, 0, -1).applyQuaternion(g.camera.quaternion).normalize();
      const o = g.camera.position;
      let best = null;
      let bestT = 6;
      const tmp = new THREE.Box3();
      const ray = new THREE.Ray(o, dir);
      const hitP = new V3();
      for (const s of this.structures) {
        for (const b of s.boxes) {
          tmp.min.set(b.minX, b.minY, b.minZ);
          tmp.max.set(b.maxX, b.maxY, b.maxZ);
          if (ray.intersectBox(tmp, hitP)) {
            const t = hitP.distanceTo(o);
            if (t < bestT) { bestT = t; best = s; }
          }
        }
      }
      return best;
    }

    dismantleTarget() {
      if (!this.active) return;
      const s = this._targetStructure();
      if (!s) return;
      this.swingT = 0.45;
      this._removeStructure(s, true);
      this.game.audio.playDismantle(s.type.id);
      this._renderPanel();
    }

    _removeStructure(s, refund, cascade = true, fromNet = false) {
      if (this.structures.indexOf(s) < 0) return;
      if (this.onRemoved && !fromNet && s.sid) this.onRemoved(s.sid);
      for (const h of s.handles) this.game.map.removeDynamicBox(h);
      this.scene.remove(s.group);
      this.structures = this.structures.filter((q) => q !== s);
      if (refund && !this.unlimited) this.materials = Math.min(400, this.materials + Math.floor(s.type.cost / 2));
      // 위에 쌓여 있던 구조물: 받침이 모두 사라졌으면 함께 무너짐
      if (cascade) {
        const above = this.structures.filter((q) => q.below.includes(s));
        for (const q of above) {
          q.below = q.below.filter((b) => b !== s);
          // 지면 높이는 구조물 자신의 윗면(얇은 바닥은 계단 높이 안이라 잡힘)을 제외하고 아래쪽만 조회
          if (q.below.length === 0 && q.pl.y > this.game.map.getGroundHeightAt(q.pl.x, q.pl.z, q.pl.y - 0.9) + 0.2) {
            this._collapse(q, new V3(q.pl.x, q.pl.y, q.pl.z));
          }
        }
      }
    }

    // =====================================================================
    // RPG 폭발 피해: 거리에 따라 내구도 감소 → 조각이 하나씩 떨어져 나감 → 0이면 붕괴
    // =====================================================================
    applyBlast(pos, radius, power) {
      for (const s of [...this.structures]) {
        let d = Infinity;
        for (const b of s.boxes) {
          const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
          const cy = Math.max(b.minY, Math.min(pos.y, b.maxY));
          const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
          d = Math.min(d, Math.hypot(pos.x - cx, pos.y - cy, pos.z - cz));
        }
        if (d >= radius) continue;
        const dmg = power * (1 - d / radius);
        s.hp -= dmg;
        if (this.onDamaged && s.sid) this.onDamaged(s.sid, s.hp); // 온라인: 방장 판정을 모두에게
        if (s.hp <= 0) this._collapse(s, pos);
        else this._damageVisual(s, pos, dmg);
      }
    }

    _damageVisual(s, pos, dmg) {
      const ratio = Math.max(0, s.hp / s.maxHp);
      s.damaged = true;
      const keep = Math.ceil(s.pieces.length * (0.3 + 0.7 * ratio));
      const visible = s.pieces.filter((p) => p.visible);
      const wp = new V3();
      const dist = new Map(visible.map((p) => [p, p.getWorldPosition(new V3()).distanceTo(pos)]));
      visible.sort((a, b) => dist.get(a) - dist.get(b));
      for (let i = 0; i < visible.length - keep; i++) {
        const p = visible[i];
        p.getWorldPosition(wp);
        p.visible = false;
        this._spawnDebris(wp, p.material, pos);
      }
      for (const p of s.pieces) {
        if (!p.visible) continue;
        p.rotation.z += (Math.random() - 0.5) * 0.06 * (dmg / 40);
        p.rotation.x += (Math.random() - 0.5) * 0.04 * (dmg / 40);
      }
      this.game._addKillfeed(`[건설] ${s.type.name} 피격 — 내구도 ${Math.round(ratio * 100)}%`, '');
    }

    _collapse(s, pos, fromNet = false) {
      if (this.structures.indexOf(s) < 0) return;
      const wp = new V3();
      for (const p of s.pieces) {
        if (!p.visible) continue;
        p.getWorldPosition(wp);
        if (Math.random() < 0.6) this._spawnDebris(wp, p.material, pos);
      }
      this._removeStructure(s, false, true, fromNet);
      this.game._addKillfeed(`[건설] ${s.type.name} 붕괴!`, 'headshot');
      this.game.audio.playCollapse(s.type.id);
      if (this.active) this._renderPanel();
    }

    _spawnDebris(at, material, blastPos) {
      if (!this._debrisGeo) this._debrisGeo = new THREE.BoxGeometry(0.16, 0.1, 0.12);
      for (let i = 0; i < 2; i++) {
        const m = new THREE.Mesh(this._debrisGeo, material);
        m.position.copy(at);
        m.scale.setScalar(0.6 + Math.random() * 0.9);
        const away = new V3().subVectors(at, blastPos).setY(0).normalize();
        const vel = away.multiplyScalar(2 + Math.random() * 3).add(new V3((Math.random() - 0.5) * 2, 2 + Math.random() * 3, (Math.random() - 0.5) * 2));
        this.scene.add(m);
        this.debris.push({ mesh: m, vel, spin: new V3(Math.random() * 8, Math.random() * 8, Math.random() * 8), life: 2.5 });
      }
      while (this.debris.length > 120) {
        const old = this.debris.shift();
        this.scene.remove(old.mesh);
      }
    }

    // 설치 애니메이션 + 잔해 물리 + 자재 자동 충전 (1초마다 +2)
    animate(dt) {
      for (const s of this.structures) {
        if (s.rise < 1) {
          s.rise = Math.min(1, s.rise + dt * 5);
          s.group.scale.y = 0.05 + 0.95 * (1 - Math.pow(1 - s.rise, 3));
        }
      }
      for (let i = this.debris.length - 1; i >= 0; i--) {
        const d = this.debris[i];
        d.life -= dt;
        d.vel.y -= 9.8 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        d.mesh.rotation.x += d.spin.x * dt;
        d.mesh.rotation.y += d.spin.y * dt;
        const gy = this.game.map.getGroundHeightAt(d.mesh.position.x, d.mesh.position.z, d.mesh.position.y + 0.3);
        if (d.mesh.position.y < gy + 0.05) {
          d.mesh.position.y = gy + 0.05;
          d.vel.y = Math.abs(d.vel.y) * 0.25;
          d.vel.x *= 0.5; d.vel.z *= 0.5;
          d.spin.multiplyScalar(0.5);
        }
        if (d.life <= 0) {
          this.scene.remove(d.mesh);
          this.debris.splice(i, 1);
        }
      }
      if (!this.unlimited && !this.noRegen) {
        this.regenT = (this.regenT || 0) + dt;
        if (this.regenT >= 1) {
          this.regenT -= 1;
          if (this.materials < 400) this.addMaterials(2);
        }
      }
    }

    // =====================================================================
    // 구조물 외형
    // =====================================================================
    _buildVisual(type) {
      const g = new THREE.Group();
      const M = this.mats;
      const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh; };
      const box = (w, h, d, mat, x, y, z) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z);
      const sandbagWall = (cx, cz, w, h, d, alongX) => {
        const rows = Math.round(h / 0.235);
        const bagL = 0.58;
        const len = alongX ? w : d;
        const thick = alongX ? d : w;
        for (let r = 0; r < rows; r++) {
          const n = Math.ceil(len / bagL) + (r % 2);
          const start = -len / 2 + (r % 2 ? 0 : bagL / 2);
          for (let i = 0; i < n; i++) {
            const off = start + i * bagL;
            if (off < -len / 2 - 0.05 || off > len / 2 + 0.05) continue;
            for (const t of thick > 0.75 ? [-thick / 4, thick / 4] : [0]) {
              const bag = new THREE.Mesh(this.bagGeo, M.burlap[(r + i) % 3]);
              const tw = thick > 0.75 ? thick / 4 : thick * 0.5;
              bag.scale.set(alongX ? 0.31 : tw, 0.135, alongX ? tw : 0.31);
              add(bag, cx + (alongX ? off : t), 0.12 + r * 0.235, cz + (alongX ? t : off));
              bag.rotation.y = (Math.random() - 0.5) * 0.15;
            }
          }
        }
      };
      const concreteBlocks = (cx, cz, w, h, d, alongX, cols, rows) => {
        const L = alongX ? w : d;
        const bw = L / cols;
        const bh = h / rows;
        const geo = new THREE.BoxGeometry(alongX ? bw - 0.01 : d, bh - 0.01, alongX ? d : bw - 0.01);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const o = -L / 2 + bw * (c + 0.5);
            add(new THREE.Mesh(geo, (r + c) % 2 ? M.concrete : M.concreteDark), cx + (alongX ? o : 0), bh * (r + 0.5), cz + (alongX ? 0 : o));
          }
        }
      };

      switch (type.id) {
        case 'sandbag':
          sandbagWall(0, 0, 2.4, 1.0, 0.7, true);
          break;
        case 'sandbagHigh':
          sandbagWall(0, 0, 2.4, 1.65, 0.8, true);
          box(0.06, 0.06, 0.9, M.woodDark, -0.5, 1.68, 0); // 사격구 위 받침목
          box(0.06, 0.06, 0.9, M.woodDark, 0.5, 1.68, 0);
          break;
        case 'bunker':
          for (const p of type.parts) sandbagWall(p.x, p.z, p.w, p.h, p.d, p.w > p.d);
          break;
        case 'wood':
          for (const px of [-1.1, 1.1, 0]) box(0.12, 1.75, 0.12, M.woodDark, px, 0.875, 0.06);
          for (let i = 0; i < 6; i++) box(2.4, 0.22, 0.05, i % 2 ? M.wood : M.woodDark, 0, 0.16 + i * 0.27, -0.04).rotation.z = (Math.random() - 0.5) * 0.04;
          box(2.6, 0.12, 0.05, M.woodDark, 0, 0.85, 0.12).rotation.z = 0.55;
          break;
        case 'jersey':
          // 아래가 넓은 도로 방벽 + 노랑/검정 경고 띠
          for (let i = 0; i < 4; i++) {
            const x = -1.2 + i * 0.8;
            box(0.79, 0.35, 0.6, M.concreteDark, x, 0.175, 0);
            box(0.79, 0.6, 0.32, M.concrete, x, 0.65, 0);
            box(0.4, 0.08, 0.33, i % 2 ? M.yellow : M.black, x - 0.2, 0.82, 0);
            box(0.39, 0.08, 0.33, i % 2 ? M.black : M.yellow, x + 0.2, 0.82, 0);
          }
          break;
        case 'concrete':
          box(3.0, 0.35, 0.8, M.concreteDark, 0, 0.175, 0);
          for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) box(0.99, 1.14, 0.4, (r + c) % 2 ? M.concrete : M.concreteDark, -1.0 + c * 1.0, 0.92 + r * 1.15, 0);
          for (const lx of [-0.8, 0.8]) add(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 10), M.rebar), lx, 2.56, 0).rotation.y = Math.PI / 2;
          break;
        case 'corner':
          concreteBlocks(0, -0.8, 2.4, 1.8, 0.4, true, 3, 2);
          concreteBlocks(-1.0, 0.2, 0.4, 1.8, 1.6, false, 2, 2);
          box(0.5, 0.12, 0.5, M.concreteDark, -1.0, 1.86, -0.8);
          break;
        case 'steel':
          // 철판 2장 + 관측 슬릿 + 뒤쪽 지지대
          box(1.3, 0.9, 0.08, M.steel, 0, 0.45, 0);
          box(1.3, 0.48, 0.08, M.steel, 0, 1.26, 0);
          box(0.5, 0.1, 0.09, M.black, 0, 0.95, 0); // 관측창
          box(0.22, 0.1, 0.09, M.steelDark, -0.4, 0.95, 0);
          box(0.22, 0.1, 0.09, M.steelDark, 0.4, 0.95, 0);
          for (const sx of [-0.5, 0.5]) box(0.06, 1.2, 0.06, M.steelDark, sx, 0.55, 0.3).rotation.x = -0.45;
          box(1.32, 0.05, 0.1, M.rust, 0, 0.02, 0);
          break;
        case 'wire': {
          // 나무 말뚝 + 원형으로 감긴 철조망(콘서티나)
          for (const px of [-1.4, 0, 1.4]) box(0.08, 1.0, 0.08, M.woodDark, px, 0.5, 0);
          const coil = new THREE.TorusGeometry(0.4, 0.012, 4, 20);
          for (let i = 0; i < 9; i++) {
            const ring = add(new THREE.Mesh(coil, M.wire), -1.4 + i * 0.35, 0.42, 0);
            ring.rotation.y = Math.PI / 2 + (i % 2 ? 0.25 : -0.25);
          }
          box(3.0, 0.01, 0.01, M.wire, 0, 0.85, 0);
          box(3.0, 0.01, 0.01, M.wire, 0, 0.05, 0.3);
          break;
        }
        case 'hedgehog':
          // 체코 고슴도치: 서로 교차한 강철 빔 3개
          for (const [rx, rz] of [[0.9, 0], [-0.9, 0], [0, 0.9]]) {
            const beam = box(0.14, 1.75, 0.14, M.rust, 0, 0.6, 0);
            beam.rotation.set(rx, rz ? Math.PI / 4 : 0, rz);
          }
          for (const [rx, rz] of [[0, 0.95], [0, -0.95]]) {
            const beam = box(0.12, 1.6, 0.12, M.steelDark, 0, 0.6, 0);
            beam.rotation.set(rx, Math.PI / 2, rz);
          }
          break;
        case 'crate':
          // 올라설 수 있는 나무 상자
          box(1.2, 0.8, 1.2, M.wood, 0, 0.4, 0);
          for (const y of [0.05, 0.75]) {
            box(1.22, 0.07, 0.08, M.woodDark, 0, y, -0.6);
            box(1.22, 0.07, 0.08, M.woodDark, 0, y, 0.6);
            box(0.08, 0.07, 1.22, M.woodDark, -0.6, y, 0);
            box(0.08, 0.07, 1.22, M.woodDark, 0.6, y, 0);
          }
          box(1.22, 0.07, 0.08, M.woodDark, 0, 0.4, -0.61).rotation.z = 0.58;
          break;
        case 'stairs':
        case 'stairsHigh': {
          // 콘크리트 계단 + 노란 미끄럼 방지 모서리 + 양쪽 난간
          const n = type.parts.length;
          for (const p of type.parts) {
            box(p.w, p.h, p.d, p.step % 2 ? M.concrete : M.concreteDark, 0, p.h / 2, p.z);
            box(p.w, 0.03, 0.06, M.yellow, 0, p.h + 0.012, p.z - p.d / 2 + 0.04);
          }
          const first = type.parts[0];
          const last = type.parts[n - 1];
          const run = first.z - last.z;
          const rise = last.h - first.h;
          const slopeLen = Math.hypot(run, rise);
          const slope = Math.atan2(rise, run);
          for (const sx of [-first.w / 2 + 0.04, first.w / 2 - 0.04]) {
            for (let i = 0; i < n; i += 2) {
              const p = type.parts[i];
              box(0.05, 0.95, 0.05, M.steelDark, sx, p.h + 0.47, p.z);
            }
            box(0.05, 0.95, 0.05, M.steelDark, sx, last.h + 0.47, last.z - last.d / 2 + 0.05);
            const rail = box(0.06, 0.06, slopeLen + 0.2, M.steel, sx, (first.h + last.h) / 2 + 0.95, (first.z + last.z) / 2);
            rail.rotation.x = slope;
          }
          break;
        }
        case 'floor':
        case 'floorWide': {
          // 콘크리트 슬래브: 판 4~9장 이음매 + 테두리 보 + 모서리 철근
          const p = type.parts[0];
          const n = p.w > 4 ? 3 : 2;
          const cw = p.w / n;
          for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
              box(cw - 0.02, p.h - 0.04, cw - 0.02, (i + j) % 2 ? M.concrete : M.concreteDark, -p.w / 2 + cw * (i + 0.5), p.h / 2 + 0.02, -p.d / 2 + cw * (j + 0.5));
            }
          }
          for (const sz of [-1, 1]) {
            box(p.w, 0.1, 0.12, M.concreteDark, 0, 0.05, sz * (p.d / 2 - 0.06));
            box(0.12, 0.1, p.d, M.concreteDark, sz * (p.w / 2 - 0.06), 0.05, 0);
          }
          for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            const rb = box(0.025, 0.18, 0.025, M.rebar, sx * (p.w / 2 - 0.08), p.h + 0.06, sz * (p.d / 2 - 0.08));
            rb.rotation.z = sx * 0.2;
          }
          break;
        }
        case 'floorWood': {
          // 나무 발판: 장선 3개 위에 판자
          const p = type.parts[0];
          for (const x of [-1.2, 0, 1.2]) box(0.12, 0.08, p.d, M.woodDark, x, 0.04, 0);
          const boards = 12;
          const bw = p.w / boards;
          for (let i = 0; i < boards; i++) {
            const b = box(bw - 0.012, 0.06, p.d - 0.02, i % 3 === 1 ? M.woodDark : M.wood, -p.w / 2 + bw * (i + 0.5), p.h - 0.03, 0);
            b.rotation.z = (Math.random() - 0.5) * 0.015;
          }
          break;
        }
        default:
          break;
      }
      return g;
    }
  };
})();
