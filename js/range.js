window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 사격장 (TRAINING RANGE)
//  · 시가지와 떨어진 별도 구역 (X=1100)
//  · 7m ~ 300m 레인: 종이 실루엣 표적 / 흔들리는 강철 표적 / 넘어지는 포퍼 / 이동 표적
//  · 모든 총기를 진열한 무기 거치대 (F로 장착) + Tab 무기고 패널
// =====================================================================
(function () {
  const V3 = THREE.Vector3;
  const RX = 1100;
  const RZ = 150; // 사선(firing line)
  const RM_AREAS = () => window.UrbanFPS.RangeManager.CQB_AREAS || [{ minX: RX - 30.5, maxX: RX + 30.5, minZ: RZ - 324, maxZ: RZ + 13.5 }];

  window.UrbanFPS.RangeManager = class RangeManager {
    constructor(scene, map, audio) {
      this.scene = scene;
      this.map = map;
      this.audio = audio;
      this.built = false;
      this.root = new THREE.Group();
      this.root.visible = false;
      this.targets = [];
      this.hitMeshes = [];
      this.colliders = [];
      this.racks = [];
      this.platforms = [];
      this.holes = [];
      this.stats = { shots: 0, hits: 0, heads: 0, last: '' };
      this.origin = { x: RX, z: RZ };
    }

    // 지도용 2D 자료: 사격장 범위 · 벽/둔덕/사대(회색) · 표적 · 무기 거치대
    mapData() {
      if (!this._mapData) {
        const blocks = this.colliders.map((c) => ({ x: c.minX, z: c.minZ, w: c.maxX - c.minX, d: c.maxZ - c.minZ, color: c.maxY > 2 ? '#6b5f45' : '#8a8f98' }));
        blocks.push({ x: RX - 31, z: RZ - 330, w: 62, d: 330, color: '#4a5a36', under: true });
        this._mapData = {
          bounds: { minX: RX - 42, maxX: RX + 98, minZ: RZ - 342, maxZ: RZ + 26 },
          blocks,
          targets: this.targets.filter((t) => t.x != null).map((t) => ({ x: t.x, z: t.z, dist: t.dist, type: t.type })),
          racks: this.racks.map((r) => ({ x: r.x, z: r.z }))
        };
      }
      return this._mapData;
    }

    getSpawn() {
      return { x: RX, z: RZ + 4, yaw: 0 };
    }

    setActive(on) {
      if (on && !this.built) this._build();
      this.root.visible = on;
    }

    resetStats() {
      this.stats = { shots: 0, hits: 0, heads: 0, last: '' };
    }

    // ---------- 텍스처 ----------
    _canvasTex(w, h, draw, rx = 1, ry = 1) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.anisotropy = 4;
      return t;
    }

    _label(text, color = '#f8fafc', w = 2.4, h = 0.6) {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'rgba(10,14,20,0.82)';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 506, 122);
      ctx.fillStyle = color;
      ctx.font = 'bold 64px "Segoe UI", "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 68);
      const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      return m;
    }

    _addCollider(cx, cz, w, d, h, mesh = null) {
      this.colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, minY: 0, maxY: h, mesh });
    }

    _box(w, h, d, mat, x, y, z, collide = false) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.root.add(m);
      if (collide) this._addCollider(x, z, w, d, y + h / 2, m);
      return m;
    }

    // =====================================================================
    // 사격장 구조물
    // =====================================================================
    _build() {
      this.built = true;
      this.scene.add(this.root);

      const grassTex = this._canvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#4a5a32';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) {
          const g = 60 + Math.random() * 60;
          ctx.fillStyle = `rgba(${g * 0.7 | 0},${g | 0},${g * 0.45 | 0},${0.35 + Math.random() * 0.4})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 2 + Math.random() * 3);
        }
      }, 40, 160);
      const dirtTex = this._canvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#6e5a42';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 7000; i++) {
          const g = 70 + Math.random() * 70;
          ctx.fillStyle = `rgba(${g | 0},${g * 0.82 | 0},${g * 0.6 | 0},0.5)`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
      }, 2, 60);
      const grass = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 });
      const dirt = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.98 });
      const berm = new THREE.MeshStandardMaterial({ map: dirtTex, color: 0x9a8a72, roughness: 1 });
      const wood = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.8 });
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.85 });
      const metal = new THREE.MeshStandardMaterial({ color: 0x5a616b, roughness: 0.45, metalness: 0.7 });
      const mat = new THREE.MeshStandardMaterial({ color: 0x2f3a2c, roughness: 0.95 }); // 사격 매트
      const sand = new THREE.MeshStandardMaterial({ color: 0x9c8a62, roughness: 1 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x8a939e, roughness: 0.7, metalness: 0.2 });
      const concrete = new THREE.MeshStandardMaterial({ color: 0x6e6c66, roughness: 0.92 });

      // 지면
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 440), grass);
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(RX, 0.005, RZ - 170);
      ground.receiveShadow = true;
      this.root.add(ground);
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(60, 22), concrete);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(RX, 0.012, RZ + 5);
      pad.receiveShadow = true;
      this.root.add(pad);

      // 레인 정의
      this.lanes = [
        { x: -18, label: 'L1 · 7/15m', targets: [{ type: 'paper', d: 7 }, { type: 'paper', d: 15, off: 1.6 }] },
        { x: -12, label: 'L2 · 25m', targets: [{ type: 'paper', d: 25 }, { type: 'steel', d: 25, off: 1.8, size: 0.3 }] },
        { x: -6, label: 'L3 · 50m', targets: [{ type: 'paper', d: 50 }, { type: 'steel', d: 50, off: 1.8, size: 0.35 }] },
        { x: 0, label: 'L4 · 100m', targets: [{ type: 'paper', d: 100 }, { type: 'steel', d: 100, off: 2.0, size: 0.45 }] },
        { x: 6, label: 'L5 · 200m', targets: [{ type: 'steel', d: 200, size: 0.6 }, { type: 'paper', d: 200, off: 2.2 }] },
        { x: 12, label: 'L6 · 300m', targets: [{ type: 'steel', d: 300, size: 0.8 }, { type: 'paper', d: 300, off: 2.4 }] },
        { x: 20, label: 'L7 · 포퍼/이동', targets: [
          { type: 'popper', d: 20, off: -2 }, { type: 'popper', d: 30, off: 0 }, { type: 'popper', d: 40, off: 2 },
          { type: 'mover', d: 35 }
        ] }
      ];

      for (const lane of this.lanes) {
        const lx = RX + lane.x;
        const maxD = Math.max(...lane.targets.map((t) => t.d));
        const strip = new THREE.Mesh(new THREE.PlaneGeometry(lane.x === 20 ? 10 : 4.2, maxD + 4), dirt);
        strip.rotation.x = -Math.PI / 2;
        strip.position.set(lx, 0.01, RZ - (maxD + 4) / 2);
        strip.receiveShadow = true;
        this.root.add(strip);
        // 사대 테이블
        this._box(1.8, 0.08, 0.8, darkWood, lx, 0.92, RZ - 1.0, false);
        this._box(0.08, 0.9, 0.08, metal, lx - 0.8, 0.45, RZ - 1.3);
        this._box(0.08, 0.9, 0.08, metal, lx + 0.8, 0.45, RZ - 1.3);
        this._box(0.08, 0.9, 0.08, metal, lx - 0.8, 0.45, RZ - 0.7);
        this._box(0.08, 0.9, 0.08, metal, lx + 0.8, 0.45, RZ - 0.7);
        this._addCollider(lx, RZ - 1.0, 1.8, 0.8, 0.96);
        // 엎드려 쏴 사로: 테이블 옆의 높은 나무 단 (고무 매트 · 뒤쪽 디딤단)
        {
          const px = lx + 1.45;
          const top = 0.6;
          const z0 = RZ - 2.3, z1 = RZ + 0.6;
          this._box(1.0, top, z1 - z0, wood, px, top / 2, (z0 + z1) / 2, false);
          this._box(0.9, 0.02, z1 - z0 - 0.15, mat, px, top + 0.01, (z0 + z1) / 2 - 0.05, false);
          this._box(1.04, 0.06, 0.08, darkWood, px, top - 0.03, z0, false);
          this._box(1.0, 0.3, 0.45, wood, px, 0.15, z1 + 0.22, false);
          this._box(0.5, 0.1, 0.25, sand, px, top + 0.05, z0 + 0.2, false); // 앞쪽 총받침 모래주머니
          this.platforms.push({ minX: px - 0.5, maxX: px + 0.5, minZ: z0, maxZ: z1, top });
          this.platforms.push({ minX: px - 0.5, maxX: px + 0.5, minZ: z1, maxZ: z1 + 0.45, top: 0.3 });
        }
        // 칸막이
        this._box(0.06, 1.8, 1.6, wood, lx - 2.1, 0.9, RZ - 0.6, true);
        // 레인 번호판: 사대 테이블 앞쪽 끝 (시야를 가리지 않도록 낮게)
        const sign = this._label(lane.label, '#fbbf24', 0.9, 0.22);
        sign.position.set(lx, 1.08, RZ - 1.38);
        sign.rotation.x = -0.35;
        this.root.add(sign);

        for (const t of lane.targets) this._createTarget(t, lx + (t.off || 0), RZ - t.d, lane);
        // 거리 표지판
        const dSign = this._label(`${maxD}m`, '#e2e8f0', 1.6 + maxD * 0.008, 0.4 + maxD * 0.002);
        dSign.position.set(lx, 3.2 + maxD * 0.006, RZ - maxD - 1.5);
        this.root.add(dSign);
      }

      // 지붕이 있는 사대
      this._box(60, 0.25, 7, roofMat, RX, 3.9, RZ + 0.5);
      // 앞기둥 없이 뒤쪽 기둥 + 비스듬한 버팀대로만 받침 (사로 앞 시야 확보)
      this._box(60, 0.3, 0.3, metal, RX, 3.7, RZ + 3.6, false);
      for (let x = -28; x <= 28; x += 8) {
        this._box(0.2, 3.9, 0.2, metal, RX + x, 1.95, RZ + 3.6, true);
        const brace = this._box(0.12, 0.12, 3.2, metal, RX + x, 3.35, RZ + 2.2, false);
        brace.rotation.x = -0.28;
      }
      // 측면 방탄 둑 + 후방 피탄지(백스톱)
      this._box(6, 5, 440, berm, RX - 34, 2.5, RZ - 170, true);
      // 오른쪽 둑: 사선 뒤쪽에 CQB 훈련장으로 가는 통로를 냄
      this._box(6, 5, 393, berm, RX + 34, 2.5, RZ - 193.5, true);
      this._box(6, 5, 37, berm, RX + 34, 2.5, RZ + 31.5, true);
      this._box(80, 16, 10, berm, RX, 8, RZ - 330, true);
      this._box(80, 3, 4, berm, RX, 1.5, RZ + 16, true);
      // 중간 방호벽(배플)
      for (const bz of [60, 140, 240]) this._box(60, 1.0, 0.6, concrete, RX, 0.5, RZ - bz + 4, false);
      // 붉은 경고 깃발
      for (const fz of [-20, -120, -260]) {
        this._box(0.08, 6, 0.08, metal, RX - 30.5, 3, RZ + fz);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshStandardMaterial({ color: 0xdc2626, side: THREE.DoubleSide, roughness: 0.8 }));
        flag.position.set(RX - 29.8, 5.5, RZ + fz);
        flag.rotation.y = Math.PI / 2;
        this.root.add(flag);
        this.targets.push({ type: 'flag', mesh: flag, phase: Math.random() * 6 });
      }

      this._buildWeaponRacks(wood, darkWood, metal);

      const title = this._label('URBAN OPS TRAINING RANGE', '#22c55e', 7, 0.9);
      title.position.set(RX, 4.55, RZ - 2.65);
      title.rotation.y = 0;
      this.root.add(title);
      if (this._buildCqb) this._buildCqb();
    }

    // ---------- 표적 ----------
    _createTarget(t, x, z, lane) {
      const paperMat = new THREE.MeshStandardMaterial({ color: 0xd9c8a0, roughness: 0.95 });
      const zoneMat = new THREE.MeshStandardMaterial({ color: 0xc9b58a, roughness: 0.95 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.55, metalness: 0.3 });
      const post = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.85 });
      const dist = RZ - z;

      if (t.type === 'paper' || t.type === 'mover') {
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        const legs = [-0.32, 0.32].map((lx) => {
          const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 0.05), post);
          l.position.set(lx, 0.52, 0.02);
          g.add(l);
          return l;
        });
        const board = new THREE.Group();
        board.position.y = 1.05;
        g.add(board);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.76, 0.012), paperMat);
        body.position.y = 0.38;
        const inner = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.28, 0.013), zoneMat);
        inner.position.set(0, 0.48, -0.001);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.17, 0.012), paperMat);
        head.position.y = 0.88;
        board.add(body, inner, head);
        // 인쇄 윤곽선
        const lineMat = new THREE.MeshBasicMaterial({ color: 0x5a4a30 });
        const outline = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.282, 0.002), lineMat);
        outline.position.set(0, 0.48, -0.008);
        outline.scale.set(1.03, 1.02, 1);
        board.add(outline);
        inner.position.z = -0.009;
        body.castShadow = true;
        (this._tParent || this.root).add(g);
        const target = { type: t.type, group: g, board, dist, x, z, laneX: x, phase: Math.random() * 6, swing: 0, swingV: 0 };
        head.userData = { target, zone: 'head' };
        inner.userData = { target, zone: 'A' };
        body.userData = { target, zone: 'C' };
        this.hitMeshes.push(head, inner, body);
        this.targets.push(target);
        if (t.type === 'mover') {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(14, 0.1, 0.2), new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.6, metalness: 0.5 }));
          rail.position.set(x, 0.05, z);
          this.root.add(rail);
          for (const l of legs) l.visible = true;
        }
        return;
      }

      if (t.type === 'steel') {
        const size = t.size || 0.4;
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        const frameH = 1.3 + size * 1.4;
        for (const sx of [-size - 0.15, size + 0.15]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, frameH, 0.08), post);
          p.position.set(sx, frameH / 2, 0);
          g.add(p);
        }
        const bar = new THREE.Mesh(new THREE.BoxGeometry(size * 2 + 0.45, 0.08, 0.08), post);
        bar.position.y = frameH;
        g.add(bar);
        const pivot = new THREE.Group();
        pivot.position.y = frameH;
        g.add(pivot);
        for (const cx of [-size * 0.5, size * 0.5]) {
          const chain = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.35, 0.015), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.8, roughness: 0.4 }));
          chain.position.set(cx, -0.175, 0);
          pivot.add(chain);
        }
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(size, size, 0.025, 28).rotateX(Math.PI / 2), steelMat.clone());
        plate.position.y = -0.35 - size;
        plate.castShadow = true;
        pivot.add(plate);
        (this._tParent || this.root).add(g);
        const target = { type: 'steel', group: g, pivot, plate, dist, x, z, swing: 0, swingV: 0, flash: 0 };
        plate.userData = { target, zone: 'steel' };
        this.hitMeshes.push(plate);
        this.targets.push(target);
        return;
      }

      if (t.type === 'popper') {
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.4), post);
        base.position.y = 0.04;
        g.add(base);
        const hinge = new THREE.Group();
        hinge.position.set(0, 0.08, 0.05);
        g.add(hinge);
        const pm = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.5, metalness: 0.4 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.02), pm);
        body.position.y = 0.42;
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 18).rotateX(Math.PI / 2), pm);
        head.position.y = 0.88;
        hinge.add(body, head);
        body.castShadow = true;
        (this._tParent || this.root).add(g);
        const target = { type: 'popper', group: g, hinge, dist, x, z, down: 0, downTimer: 0, mat: pm };
        body.userData = { target, zone: 'steel' };
        head.userData = { target, zone: 'head' };
        this.hitMeshes.push(body, head);
        this.targets.push(target);
      }
    }

    // ---------- 무기 진열대 ----------
    _buildWeaponRacks(wood, darkWood, metal) {
      const CAT = window.UrbanFPS.WEAPON_CATALOG;
      const CATS = window.UrbanFPS.WEAPON_CATEGORIES;
      const ids = Object.keys(CAT).sort((a, b) => {
        const order = ['AR', 'BR', 'DMR', 'SR', 'SMG', 'LMG', 'GPMG', 'MINIGUN', 'SG', 'PISTOL'];
        return order.indexOf(CAT[a].category) - order.indexOf(CAT[b].category);
      });
      const perRow = Math.ceil(ids.length / 2);
      const spacing = 1.55;
      const rows = [RZ + 9.5, RZ + 12.5];
      rows.forEach((rz, ri) => {
        const width = perRow * spacing + 1;
        this._box(width, 0.08, 1.0, darkWood, RX, 0.95, rz, false);
        this._box(width, 0.9, 0.06, wood, RX, 0.47, rz + 0.45, false);
        this._addCollider(RX, rz, width, 1.0, 1.0);
      });
      ids.forEach((id, i) => {
        const row = i < perRow ? 0 : 1;
        const col = row === 0 ? i : i - perRow;
        const x = RX - ((perRow - 1) * spacing) / 2 + col * spacing;
        const z = rows[row];
        const model = this.map._getPickupWeaponModel(id);
        model.scale.setScalar(1.25);
        model.rotation.y = Math.PI / 2.4;
        model.position.set(x, 1.06, z);
        this.root.add(model);
        const cfg = CAT[id];
        const cat = CATS[cfg.category];
        const lbl = this._label(cfg.shortName, cat.css, 1.1, 0.28);
        lbl.position.set(x, 1.5, z - 0.1);
        lbl.rotation.y = Math.PI;
        this.root.add(lbl);
        this.racks.push({ id, x, z, y: 1.0 });
      });
      const sign = this._label('무기 진열대 · [F] 장착 · [Tab] 무기고', '#38bdf8', 5.5, 0.6);
      sign.position.set(RX, 2.6, RZ + 14.2);
      sign.rotation.y = Math.PI;
      this.root.add(sign);
    }

    findNearbyRack(pos, maxDist = 1.3) {
      let best = null;
      let bestD = maxDist;
      for (const r of this.racks) {
        const d = Math.hypot(r.x - pos.x, r.z - pos.z);
        if (d < bestD) { bestD = d; best = r; }
      }
      return best;
    }

    // =====================================================================
    // 물리 (사격장 전용 충돌 / 지면)
    // =====================================================================
    // 높은 사로 위에 서거나 엎드리면 그 높이가 바닥
    groundAt(x, z, feetY = 0) {
      let y = 0;
      for (const p of this.platforms) {
        if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ && p.top <= feetY + 0.85 && p.top > y) y = p.top;
      }
      return y;
    }

    resolveCollision(pos, radius, feetY = 0) {
      for (const c of this.colliders) {
        if (c.off || feetY >= c.maxY - 0.35) continue; // 열린 문 · 위에 올라서 있으면(캣워크 · 계단) 아래 벽은 무시
        if (c.minY && feetY < c.minY - 0.4) continue; // 발보다 높이 있는 것(캣워크 난간)은 무시 — 아래층에서 점프해도 걸리지 않게
        const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
        const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < radius * radius) {
          const d = Math.sqrt(d2);
          if (d > 1e-4) {
            pos.x += (dx / d) * (radius - d);
            pos.z += (dz / d) * (radius - d);
          } else {
            pos.z = c.maxZ + radius;
          }
        }
      }
      // 이동 가능 구역: 사격장 · CQB 통로 · CQB 마당 중 가장 가까운 곳으로
      const areas = RM_AREAS();
      let best = null, bd = Infinity;
      for (const A of areas) {
        const x = Math.max(A.minX, Math.min(A.maxX, pos.x)), z = Math.max(A.minZ, Math.min(A.maxZ, pos.z));
        const d = (x - pos.x) ** 2 + (z - pos.z) ** 2;
        if (d < bd) { bd = d; best = { x, z }; }
      }
      pos.x = best.x;
      pos.z = best.z;
    }

    // 표적 + 구조물 레이캐스트
    raycast(origin, dir, far = 400) {
      const rc = this._rc || (this._rc = new THREE.Raycaster());
      rc.set(origin, dir);
      rc.far = far;
      const hits = rc.intersectObjects(this.hitMeshes, false);
      let best = hits.length ? { distance: hits[0].distance, point: hits[0].point, object: hits[0].object, target: hits[0].object.userData.target, zone: hits[0].object.userData.zone, face: hits[0].face } : null;
      // 둑/벽 (AABB 슬랩)
      for (const c of this.colliders) {
        if (c.off || c.noShot) continue; // 열린 문 · 캣워크 난간
        const t = this._slab(origin, dir, c);
        if (t >= 0 && (!best || t < best.distance) && t < far) {
          best = { distance: t, point: origin.clone().addScaledVector(dir, t), env: true, normal: this._lastNormal.clone() };
        }
      }
      if (dir.y < -1e-6) {
        const t = -origin.y / dir.y;
        if (t > 0 && t < far && (!best || t < best.distance)) best = { distance: t, point: origin.clone().addScaledVector(dir, t), env: true, normal: new V3(0, 1, 0) };
      }
      return best;
    }

    _slab(o, d, c) {
      let tmin = -Infinity;
      let tmax = Infinity;
      let axis = -1;
      let sign = 1;
      const mins = [c.minX, c.minY, c.minZ];
      const maxs = [c.maxX, c.maxY, c.maxZ];
      const os = [o.x, o.y, o.z];
      const ds = [d.x, d.y, d.z];
      for (let i = 0; i < 3; i++) {
        if (Math.abs(ds[i]) < 1e-9) {
          if (os[i] < mins[i] || os[i] > maxs[i]) return -1;
        } else {
          let t1 = (mins[i] - os[i]) / ds[i];
          let t2 = (maxs[i] - os[i]) / ds[i];
          let s = -1;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; s = 1; }
          if (t1 > tmin) { tmin = t1; axis = i; sign = s; }
          if (t2 < tmax) tmax = t2;
          if (tmin > tmax) return -1;
        }
      }
      if (tmin < 0) return -1;
      this._lastNormal = this._lastNormal || new V3();
      this._lastNormal.set(0, 0, 0).setComponent(axis, sign);
      return tmin;
    }

    // 명중 반응 → 결과 문자열 반환
    registerHit(hit, weapon, dir) {
      const t = hit.target;
      const dist = Math.round(hit.distance);
      this.stats.hits += 1;
      let zoneLabel = '';
      if (t.type === 'paper' || t.type === 'mover') {
        zoneLabel = hit.zone === 'head' ? '머리 (HEAD)' : hit.zone === 'A' ? 'A존 (치명)' : 'C존 (몸통)';
        if (hit.zone === 'head') this.stats.heads += 1;
        // 탄흔
        const local = t.board.worldToLocal(hit.point.clone());
        const hole = new THREE.Mesh(this._holeGeo || (this._holeGeo = new THREE.CircleGeometry(0.009, 8)), this._holeMat || (this._holeMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a })));
        hole.position.set(local.x, local.y, local.z < 0 ? -0.012 : 0.008);
        hole.rotation.y = local.z < 0 ? Math.PI : 0;
        t.board.add(hole);
        this.holes.push({ hole, board: t.board, cqb: !!t.cqb });
        if (this.holes.length > 400) {
          const old = this.holes.shift();
          old.board.remove(old.hole);
        }
        t.swingV += 1.2 * (weapon.damage / 40);
      } else if (t.type === 'dummy') {
        zoneLabel = hit.zone === 'head' ? '더미 머리 (HEAD)' : hit.zone === 'A' ? '더미 가슴 (치명)' : '더미 팔다리';
        if (hit.zone === 'head') this.stats.heads += 1;
        // 표면에 탄흔
        if (hit.face && hit.object) {
          const hole = new THREE.Mesh(this._holeGeo || (this._holeGeo = new THREE.CircleGeometry(0.009, 8)), this._holeMat || (this._holeMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a })));
          const n = hit.face.normal.clone();
          const local = hit.object.worldToLocal(hit.point.clone());
          hole.position.copy(local).addScaledVector(n, 0.003);
          hole.lookAt(local.clone().add(n));
          hole.scale.setScalar(1.6);
          hit.object.add(hole);
          this.holes.push({ hole, board: hit.object, cqb: true });
          if (this.holes.length > 400) { const old = this.holes.shift(); old.board.remove(old.hole); }
        }
        t.hits += 1;
        t.swayV += 1.5 * (weapon.damage / 40);
        if (t.down < 0.01 && t.downTimer <= 0 && (hit.zone === 'head' || (hit.zone === 'A' && t.hits >= 2) || t.hits >= 4)) {
          t.downTimer = Infinity; // 버튼을 누를 때까지 쓰러진 채로
          t.hits = 0;
          zoneLabel += ' · 제압';
        }
      } else if (t.type === 'steel') {
        zoneLabel = '강철 표적 (명중음)';
        t.swingV += (0.8 + weapon.damage / 40) * 1.5;
        t.flash = 1;
        this.audio.playSteelPing(dist);
      } else if (t.type === 'popper') {
        zoneLabel = hit.zone === 'head' ? '포퍼 머리' : '포퍼';
        if (t.down <= 0.01) {
          t.downTimer = 2.8;
          this.audio.playSteelPing(dist);
        }
      }
      this.stats.last = `${dist}m · ${zoneLabel}`;
      return { dist, zoneLabel };
    }

    clearHoles() {
      for (const h of this.holes) h.board.remove(h.hole);
      this.holes = [];
    }

    update(dt, elapsed) {
      if (!this.built || !this.root.visible) return;
      if (this._updateCqbDoors) this._updateCqbDoors(dt);
      for (const t of this.targets) {
        if (t.type === 'flag') {
          t.phase += dt * 2.2;
          t.mesh.rotation.y = Math.PI / 2 + Math.sin(t.phase) * 0.25;
          continue;
        }
        if (t.type === 'steel') {
          // 진자 운동: θ'' = -(g/L)·sinθ - 감쇠
          t.swingV += (-(9.8 / 0.8) * Math.sin(t.swing) - t.swingV * 0.9) * dt;
          t.swing += t.swingV * dt;
          t.pivot.rotation.x = -t.swing;
          if (t.flash > 0) {
            t.flash = Math.max(0, t.flash - dt * 3);
            t.plate.material.emissive.setRGB(t.flash * 0.6, t.flash * 0.6, t.flash * 0.55);
          }
        } else if (t.type === 'paper' || t.type === 'mover') {
          t.swingV += (-30 * t.swing - t.swingV * 4) * dt;
          t.swing += t.swingV * dt;
          t.board.rotation.x = -t.swing * 0.15;
          if (t.type === 'mover') {
            t.phase += dt * 0.45;
            t.group.position.x = t.laneX + Math.sin(t.phase) * 6;
          }
        } else if (t.type === 'dummy') {
          // 맞으면 흔들리고, 제압되면 뒤로 넘어졌다가 3초 뒤 다시 일어섬
          t.swayV += (-40 * t.sway - t.swayV * 6) * dt;
          t.sway += t.swayV * dt;
          if (t.downTimer > 0) { t.downTimer -= dt; t.down = Math.min(1, t.down + dt * 4); } else t.down = Math.max(0, t.down - dt * 1.6);
          t.pivot.rotation.x = -t.down * 1.45 - t.sway * 0.08;
        } else if (t.type === 'popper') {
          if (t.downTimer > 0) {
            t.downTimer -= dt;
            t.down = Math.min(1, t.down + dt * 6);
          } else {
            t.down = Math.max(0, t.down - dt * 2.5);
          }
          t.hinge.rotation.x = -t.down * (Math.PI / 2 - 0.05);
        }
      }
    }
  };
})();
