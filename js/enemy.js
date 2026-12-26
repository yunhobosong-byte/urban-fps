window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 적 관리자 — 모드별 적 (시가전 병사 / 좀비 / 외계인)
//  · 관절이 있는 인체 리그 (골반·무릎·목·어깨)
//  · 물리 기반 사망 모션 (쓰러지는 막대 운동 + 무릎 꺾임 + 착지 반동 + 혈흔 + 무기 낙하)
// =====================================================================
(function () {
  const V3 = THREE.Vector3;
  const G = 9.81;

  const ENEMY_INFO = {
    akm: { tag: 'AKM 적군', color: '#f59e0b' },
    svd: { tag: 'SVD 저격수', color: '#ec4899' },
    rpg: { tag: 'RPG-7D 대전차병', color: '#a855f7' },
    mg42: { tag: '독일군 MG42 사수', color: '#ef4444' },
    commander: { tag: '카르프 대령 (흑요석 지휘관)', color: '#ef4444' },
    walker: { tag: '좀비', color: '#84cc16' },
    runner: { tag: '질주 좀비', color: '#facc15' },
    brute: { tag: '거대 좀비 (브루트)', color: '#ef4444' },
    grunt: { tag: '외계인 전투병', color: '#d946ef' },
    stalker: { tag: '외계 추적자', color: '#a3e635' },
    drone: { tag: '외계 드론', color: '#fb7185' },
    overlord: { tag: '외계 지휘관 (보스)', color: '#ef4444' }
  };
  window.UrbanFPS.ENEMY_INFO = ENEMY_INFO;
  // 시가전 · 이라크 전쟁 · 외계인 침공: 10웨이브에 보스 → 처치하면 작전 종료
  const FINAL_WAVE = 10;
  window.UrbanFPS.FINAL_WAVE = FINAL_WAVE;

  // 반군 깃발 텍스처 (검은 바탕 + 흰 붓글씨 '느낌'의 추상 획 — 실제 문구는 쓰지 않음)
  let flagTex = null;
  window.UrbanFPS.getInsurgentFlagTex = () => {
    if (flagTex) return flagTex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#0c0c0d';
    g.fillRect(0, 0, 256, 160);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.strokeStyle = '#f2f0ea';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // 윗줄: 세로획 + 곡선 이음 (붓글씨처럼 보이는 추상 패턴)
    let x = 222;
    while (x > 34) {
      g.lineWidth = 4 + rnd() * 3;
      const base = 66 + rnd() * 6;
      if (rnd() < 0.45) {
        g.beginPath();
        g.moveTo(x, base);
        g.lineTo(x + (rnd() - 0.5) * 3, base - 24 - rnd() * 16);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(x, base);
      g.quadraticCurveTo(x - 8, base + 8 + rnd() * 6, x - 14 - rnd() * 8, base - rnd() * 6);
      g.stroke();
      if (rnd() < 0.3) {
        g.beginPath();
        g.arc(x - 6, base - 34 - rnd() * 6, 2.5, 0, Math.PI * 2);
        g.fillStyle = '#f2f0ea';
        g.fill();
      }
      x -= 16 + rnd() * 10;
    }
    // 아랫줄: 길게 휘어진 획
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(214, 104);
    g.bezierCurveTo(170, 126, 96, 128, 42, 100);
    g.stroke();
    g.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const bx = 190 - i * 34;
      g.beginPath();
      g.moveTo(bx, 112);
      g.quadraticCurveTo(bx - 6, 96, bx - 12, 108);
      g.stroke();
    }
    flagTex = new THREE.CanvasTexture(c);
    flagTex.anisotropy = 4;
    return flagTex;
  };

  window.UrbanFPS.EnemyManager = class EnemyManager {
    constructor(scene, map, audio) {
      this.scene = scene;
      this.map = map;
      this.audio = audio;
      this.mode = 'ops';
      this.diff = { hp: 1, acc: 1, count: 1, speed: 1 };
      this.enemies = [];
      this.tracers = [];
      this.hitMeshes = [];
      this.rockets = [];
      this.blasts = [];
      this.smokePuffs = [];
      this.bolts = [];
      this.fx = [];
      this.bloodPools = [];
      this.raycaster = new THREE.Raycaster();
      this.puffGeo = new THREE.SphereGeometry(0.35, 7, 5);
      this._geoCache = {};
      this._matCache = {};
      this.groanCooldown = 0;
      this.flashMat = new THREE.MeshStandardMaterial({ color: 0x8a1c1c, emissive: 0x661111, roughness: 0.8 });
      this.boltGeo = new THREE.SphereGeometry(0.11, 8, 6);
      this.boltGlowGeo = new THREE.SphereGeometry(0.26, 8, 6);
      this.poolGeo = new THREE.CircleGeometry(1, 20);
      this._tmpA = new V3();
      this._tmpB = new V3();
    }

    setMode(mode) {
      this.mode = mode;
    }

    // 열감지: 몸(피부·옷)에 체온 발광을 입힘 (무기·총구화염 제외). 좀비는 체온이 낮아 흐리게
    setThermal(on) {
      this.thermal = on;
      for (const e of this.enemies) this._applyHeat(e, on);
    }

    _applyHeat(e, on) {
      const heat = this.thermalColor ? (e.kind === 'zombie' ? 0x4a4a4a : 0x9c9c9c) : e.kind === 'zombie' ? 0x6a6a6a : e.kind === 'alien' ? 0xffffff : 0xdedede;
      const skip = new Set();
      if (e.weaponMesh) e.weaponMesh.traverse((o) => skip.add(o));
      if (e.droppedWeapon) e.droppedWeapon.mesh.traverse((o) => skip.add(o));
      if (e.flash) e.flash.traverse((o) => skip.add(o));
      const mats = e.torsoMat ? [e.torsoMat] : [];
      e.group.traverse((o) => {
        if (!o.isMesh || skip.has(o)) return;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) if (m && m.emissive) mats.push(m);
      });
      const h = heat;
      for (const m of mats) {
        if (m.userData.origEmissive === undefined) m.userData.origEmissive = m.emissive.getHex();
        m.emissive.setHex(on ? h : m.userData.origEmissive);
      }
    }

    // 보이지 않는 판정 상자 재질 (그려지지 않지만 레이캐스트에는 걸림)
    _hitProxyMat() {
      if (!this._proxyMat) { this._proxyMat = new THREE.MeshStandardMaterial({ color: 0xffffff }); this._proxyMat.visible = false; }
      return this._proxyMat;
    }

    // 난이도 배율 (체력 · 명중률 · 수 · 속도). 피해 배율은 game.js에서 적용
    setDifficulty(diff) {
      this.diff = diff;
    }

    // ---------- 공유 지오메트리 / 재질 캐시 ----------
    _box(w, h, d) {
      const k = `b${w}|${h}|${d}`;
      if (!this._geoCache[k]) this._geoCache[k] = new THREE.BoxGeometry(w, h, d);
      return this._geoCache[k];
    }
    _mat(color, rough = 0.8, metal = 0, extra = null) {
      const k = `m${color}|${rough}|${metal}|${extra ? JSON.stringify(extra) : ''}`;
      if (!this._matCache[k]) this._matCache[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...(extra || {}) });
      return this._matCache[k];
    }
    _basic(color, extra = null) {
      const k = `c${color}|${extra ? JSON.stringify(extra) : ''}`;
      if (!this._matCache[k]) this._matCache[k] = new THREE.MeshBasicMaterial({ color, ...(extra || {}) });
      return this._matCache[k];
    }

    clearAll() {
      for (const e of this.enemies) {
        this.scene.remove(e.group);
        if (e.droppedWeapon) this.scene.remove(e.droppedWeapon.mesh);
      }
      for (const r of this.rockets) this.scene.remove(r.mesh);
      for (const b of this.blasts) { this.scene.remove(b.mesh); if (b.light) this.scene.remove(b.light); }
      for (const p of this.smokePuffs) this.scene.remove(p.mesh);
      for (const b of this.bolts) this.scene.remove(b.mesh);
      for (const f of this.fx) this.scene.remove(f.mesh);
      for (const p of this.bloodPools) this.scene.remove(p.mesh);
      for (const t of this.tracers) this.scene.remove(t.line);
      this.rockets = [];
      this.blasts = [];
      this.smokePuffs = [];
      this.bolts = [];
      for (const r of this.pendingRails || []) this.scene.remove(r.glow);
      for (const b of this.railBeams || []) this.scene.remove(b.group);
      this.pendingRails = [];
      this.railBeams = [];
      this.fx = [];
      this.bloodPools = [];
      this.tracers = [];
      this.enemies = [];
      this.hitMeshes = [];
      this._byId = new Map();
    }

    // 스토리: 한참 뒤에 남겨진 적은 조용히 치움 (전투가 끝난 지역의 성능 확보)
    pruneWhere(fn) {
      let n = 0;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (!e.alive || !fn(e)) continue;
        e.alive = false;
        this.scene.remove(e.group);
        if (this._byId) this._byId.delete(e.id);
        this.hitMeshes = this.hitMeshes.filter((m) => m.userData.enemy !== e);
        this.enemies.splice(i, 1);
        n++;
      }
      return n;
    }

    aliveCount() {
      let n = 0;
      for (const e of this.enemies) if (e.alive) n++;
      return n;
    }

    // =====================================================================
    // 웨이브 생성 (모드별 구성)
    // =====================================================================
    spawnWave(waveNum, playerPos = null) {
      if (this.mode === 'range') return 0;
      const farFrom = (s, minD) => !playerPos || Math.hypot(s.x - playerPos.x, s.z - playerPos.z) > minD;
      const zoneOk = this.spawnFilter || (() => true);
      let groundSpawns = this.map.spawnPoints.filter((s) => !s.isRooftop && s.y < 1 && zoneOk(s) && farFrom(s, this.mode === 'zombie' ? 45 : 60));
      if (groundSpawns.length === 0) groundSpawns = this.map.spawnPoints.filter((s) => !s.isRooftop && zoneOk(s));
      if (groundSpawns.length === 0) groundSpawns = this.map.spawnPoints.filter((s) => !s.isRooftop);
      const shuffled = [...groundSpawns].sort(() => Math.random() - 0.5);
      const at = (i) => {
        const sp = shuffled[i % shuffled.length];
        return { x: sp.x + (Math.random() - 0.5) * 5, y: sp.y, z: sp.z + (Math.random() - 0.5) * 5, sp };
      };

      let count = 0;
      const dc = this.diff.count;
      if (this.mode === 'zombie') {
        // 좀비 모드: 웨이브가 오를수록 수 제한 없이 계속 늘어남
        // (강화) 수 · 달리는 좀비 비율 · 거대 좀비가 더 빨리 늘어남
        count = Math.round((42 + waveNum * 11) * dc);
        const runnerRatio = Math.min(0.55, 0.22 + waveNum * 0.035);
        const brutes = waveNum >= 2 ? 1 + Math.floor(waveNum / 2) : 0;
        for (let i = 0; i < count; i++) {
          const p = at(i);
          const role = i < brutes ? 'brute' : Math.random() < runnerRatio ? 'runner' : 'walker';
          this._spawnZombie(p.x, p.y, p.z, waveNum, role);
        }
      } else if (this.mode === 'alien') {
        count = Math.round(Math.min(80, 18 + waveNum * 5) * dc);
        const boss = waveNum === FINAL_WAVE; // 마지막(10) 웨이브에 보스
        const spreadAlien = this._spreadSpawner(groundSpawns, playerPos);
        for (let i = 0; i < count; i++) {
          const p = spreadAlien(i);
          let role = 'grunt';
          if (boss && i === 0) role = 'overlord';
          else if (i % 4 === 1) role = 'stalker';
          else if (i % 5 === 3) role = 'drone';
          this._spawnAlien(p.x, p.y, p.z, waveNum, role);
        }
      } else {
        count = Math.round(Math.min(90, 25 + waveNum * 5) * dc);
        const spread = this._spreadSpawner(groundSpawns, playerPos);
        if (waveNum === FINAL_WAVE) { // 마지막(10) 웨이브: 사령관(보스) 출현
          const p = spread(0);
          const b = this._spawnSoldier(p.x, p.y, p.z, waveNum, p.sp, 'commander');
          b.tag = this.map.theme === 'iraq' ? '반군 사령관 (보스)' : this.map.theme === 'normandy' ? '독일군 지휘관 (보스)' : '적 사령관 (보스)';
          count += 1;
        }
        // 노르망디 첫 웨이브: 해변 끝 벙커에 MG42 사수 고정 배치
        // 노르망디: 적 병력 증가
        if (this.map.theme === 'normandy') count = Math.round(count * 1.4);
        let mgN = 0;
        if (waveNum === 1 && this.map.nmMG42) {
          const spots = this.map.nmMG42s && this.map.nmMG42s.length ? this.map.nmMG42s : [this.map.nmMG42];
          for (const s of spots) this.spawnMG42(s);
          mgN = spots.length;
          count += mgN;
        }
        for (let i = 0; i < count - (waveNum === FINAL_WAVE ? 1 : 0) - mgN; i++) {
          const p = spread(i + 1);
          const role = (i % 6 === 5) ? 'svd' : (i % 7 === 3 && i > 0) ? 'rpg' : 'akm';
          this._spawnSoldier(p.x, p.y, p.z, waveNum, p.sp, role);
        }
      }
      return count;
    }

    // 노르망디 해변 MG42 벙커 사수 (움직이지 않고 총안구에서 해변을 쓸어버림)
    spawnMG42(spot = null) {
      const s = spot || this.map.nmMG42;
      if (!s) return null;
      const e = this._spawnSoldier(s.x, s.y || 0, s.z, 1, null, 'mg42');
      e.group.rotation.y = s.yaw;
      e.mgYaw = s.yaw;
      e.mgHome = s.yaw;
      return e;
    }

    // 적을 지도 전체에 흩어서 배치 (서로 최소 간격 유지) → 각자 그 주변을 담당 구역으로 지킴
    _spreadSpawner(groundSpawns, playerPos) {
      const placed = [];
      const half = this.map.mapHalfSize - 6;
      const zoneOk = this.spawnFilter || (() => true);
      const free = (x, z) => Math.abs(x) < half && Math.abs(z) < half && zoneOk({ x, z }) && (!this.map.isNavFree || this.map.isNavFree(x, z));
      return (i) => {
        let best = null;
        let bestScore = -Infinity;
        for (let tries = 0; tries < 26; tries++) {
          const sp = groundSpawns[(Math.random() * groundSpawns.length) | 0];
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * 38;
          const x = sp.x + Math.cos(a) * r;
          const z = sp.z + Math.sin(a) * r;
          if (!free(x, z)) continue;
          if (playerPos && Math.hypot(x - playerPos.x, z - playerPos.z) < 55) continue;
          let minD = 60;
          for (const p of placed) minD = Math.min(minD, Math.hypot(p.x - x, p.z - z));
          const score = Math.min(minD, 22) + Math.random() * 2;
          if (score > bestScore) { bestScore = score; best = { x, z, sp }; }
          if (minD >= 22) break;
        }
        if (!best) {
          const sp = groundSpawns[i % groundSpawns.length];
          best = { x: sp.x + (Math.random() - 0.5) * 5, z: sp.z + (Math.random() - 0.5) * 5, sp };
        }
        placed.push(best);
        return { x: best.x, y: best.sp.y, z: best.z, sp: best.sp };
      };
    }

    // =====================================================================
    // 관절 인체 리그
    //   group(발 위치, 방향) → body(사망 시 기울기) → hips(골반)
    //     → upper(상체: 몸통·목·팔·무기)   legL/legR(고관절) → knee(무릎) → shin
    // =====================================================================
    _buildHumanoid(s) {
      const group = new THREE.Group();
      const body = new THREE.Group();
      group.add(body);
      const hipY = 0.86;
      const hips = new THREE.Group();
      hips.position.y = hipY;
      body.add(hips);

      const upper = new THREE.Group();
      hips.add(upper);
      const tw = s.torsoW || 0.46;
      const th = s.torsoH || 0.62;
      const td = s.torsoD || 0.26;
      const torsoMat = s.top;
      const torso = new THREE.Mesh(this._box(tw, th, td), torsoMat);
      torso.position.y = 0.23;
      torso.castShadow = true;
      upper.add(torso);
      if (s.vest) {
        const vest = new THREE.Mesh(this._box(tw + 0.03, th * 0.62, td + 0.04), s.vest);
        vest.position.y = 0.27;
        upper.add(vest);
      }
      const pelvis = new THREE.Mesh(this._box(tw * 0.92, 0.16, td * 0.95), s.pants);
      pelvis.position.y = -0.02;
      hips.add(pelvis);

      // 목 + 머리
      const headGroup = new THREE.Group();
      headGroup.position.y = 0.56;
      upper.add(headGroup);
      let head;
      if (s.alienHead) {
        head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), s.skin);
        head.scale.set(1, 1.35, 1.15);
        head.position.y = 0.17;
        const eyeGeo = new THREE.SphereGeometry(0.05, 10, 8);
        for (const ex of [-0.065, 0.065]) {
          const eye = new THREE.Mesh(eyeGeo, s.eyes);
          eye.scale.set(1, 0.6, 0.5);
          eye.position.set(ex, 0.17, -0.14);
          eye.rotation.z = ex > 0 ? -0.5 : 0.5;
          headGroup.add(eye);
        }
      } else {
        head = new THREE.Mesh(this._box(0.24, 0.26, 0.24), s.skin);
        head.position.y = 0.14;
        this._addFace(headGroup, s);
      }
      head.castShadow = true;
      headGroup.add(head);
      const neck = new THREE.Mesh(this._box(0.1, 0.08, 0.1), s.skin);
      neck.position.y = -0.02;
      headGroup.add(neck);
      let helmet = null;
      if (s.helmet) {
        helmet = new THREE.Mesh(this._box(0.27, 0.13, 0.27), s.helmet);
        helmet.position.y = 0.285;
        headGroup.add(helmet);
      } else if (s.hair) {
        helmet = new THREE.Mesh(this._box(0.25, 0.06, 0.25), s.hair);
        helmet.position.y = 0.28;
        headGroup.add(helmet);
      }

      // 팔 (어깨 → 팔꿈치 → 손목, 손바닥 + 손가락)
      const armW = s.armW || 0.13;
      const armLen = s.armLen || 0.5;
      const mkArm = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * (tw / 2 + armW / 2 - 0.02), 0.48, 0);
        const ua = armLen * 0.5;
        const upperArm = new THREE.Mesh(this._box(armW, ua + 0.02, armW + 0.01), s.sleeve || s.top);
        upperArm.position.y = -ua / 2;
        pivot.add(upperArm);
        const elbow = new THREE.Group();
        elbow.position.y = -ua;
        pivot.add(elbow);
        const fl = ua * 0.95;
        const fore = new THREE.Mesh(this._box(armW * 0.88, fl, armW * 0.88), s.forearm || s.sleeve || s.top);
        fore.position.y = -fl / 2;
        elbow.add(fore);
        const wrist = new THREE.Group();
        wrist.position.y = -fl;
        elbow.add(wrist);
        wrist.add(this._buildHand(s.handStyle || 'relaxed', side, armW, s.hands || s.skin, s.claws));
        upper.add(pivot);
        return { pivot, elbow, meshes: [upperArm, fore], a: ua, b: fl + 0.07 };
      };
      const armR = mkArm(1);
      const armL = mkArm(-1);

      // 다리 (고관절 → 무릎)
      const legW = s.legW || 0.17;
      const mkLeg = (side) => {
        const hip = new THREE.Group();
        hip.position.set(side * 0.11, 0, 0);
        const thigh = new THREE.Mesh(this._box(legW, 0.46, legW + 0.02), s.pants);
        thigh.position.y = -0.22;
        hip.add(thigh);
        const knee = new THREE.Group();
        knee.position.y = -0.44;
        hip.add(knee);
        const shin = new THREE.Mesh(this._box(legW * 0.9, 0.36, legW * 0.95), s.pants);
        shin.position.y = -0.18;
        knee.add(shin);
        const boot = new THREE.Mesh(this._box(legW * 0.95, 0.1, legW + 0.1), s.boots);
        boot.position.set(0, -0.37, -0.04);
        knee.add(boot);
        hips.add(hip);
        return { hip, knee, thigh, shin };
      };
      const legL = mkLeg(-1);
      const legR = mkLeg(1);

      return {
        group, body, hips, upper, torso, torsoMat, headGroup, head, helmet,
        armL: armL.pivot, armR: armR.pivot, armMeshes: [...armL.meshes, ...armR.meshes],
        elbowL: armL.elbow, elbowR: armR.elbow, armLenA: armR.a, armLenB: armR.b,
        legL: legL.hip, legR: legR.hip, kneeL: legL.knee, kneeR: legR.knee,
        legMeshes: [legL.thigh, legL.shin, legR.thigh, legR.shin], hipY
      };
    }

    // =====================================================================
    // 얼굴: 흰자·눈동자·눈썹·코·콧구멍·입술·귀 (+수염 / 좀비: 퀭한 눈·벌어진 입·이빨·핏자국)
    //  부품을 정점 색상으로 하나의 지오메트리에 병합 → 적 1명당 얼굴 드로우콜 1개
    //  머리 박스: 0.24×0.26×0.24, 중심 y=0.14, 앞면 z=-0.12 (headGroup 기준)
    // =====================================================================
    // ---------- 1944년 독일군 복장 (철모 · Y자 가죽 멜빵 · 탄입대 · 방독면 통 · 긴 군화) ----------
    _dressGerman(rig, cloth, isBoss) {
      const M = (key, c, r = 0.8, m = 0) => {
        this._ww2Mats = this._ww2Mats || {};
        if (!this._ww2Mats[key]) this._ww2Mats[key] = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
        return this._ww2Mats[key];
      };
      const add = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        parent.add(m);
        return m;
      };
      const hg = rig.headGroup;
      const leather = M('leather', 0x161412, 0.5);
      let cap;
      if (isBoss) {
        // 장교 정모: 회녹색 모자 · 검은 챙 · 어두운 띠
        cap = add(hg, new THREE.CylinderGeometry(0.155, 0.13, 0.07, 14), M('capTop', 0x5a6152, 0.85), 0, 0.31, 0.005);
        cap.scale.z = 1.1;
        add(hg, new THREE.CylinderGeometry(0.133, 0.133, 0.045, 14), M('capBand', 0x26302a, 0.8), 0, 0.27, 0.005);
        add(hg, this._box(0.2, 0.014, 0.08), leather, 0, 0.255, -0.15);
        // 긴 외투 자락 · 권총집
        add(rig.hips, this._box(0.5, 0.42, 0.3), M('coat', cloth, 0.9), 0, -0.24, 0.005);
        add(rig.upper, this._box(0.08, 0.12, 0.05), leather, 0.2, -0.04, -0.08);
      } else {
        // M35 철모: 둥근 돔 + 아래로 벌어진 테 + 뒤로 내려온 목 보호부
        const steel = M('stahlhelm', 0x4a5044, 0.55, 0.25);
        cap = add(hg, new THREE.SphereGeometry(0.158, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel, 0, 0.205, 0.01);
        cap.scale.set(1, 0.82, 1.08);
        const rim = add(hg, new THREE.CylinderGeometry(0.162, 0.188, 0.07, 16, 1, true), steel, 0, 0.18, 0.015);
        rim.scale.z = 1.08;
        rim.material.side = THREE.DoubleSide;
        add(hg, this._box(0.3, 0.07, 0.05), steel, 0, 0.15, 0.165);
        for (const sx of [-1, 1]) add(hg, this._box(0.05, 0.07, 0.16), steel, sx * 0.163, 0.155, 0.08);
        add(hg, this._box(0.005, 0.03, 0.02), leather, 0.125, 0.09, -0.02); // 턱끈
      }
      rig.helmet = cap;
      // 어두운 녹색 깃
      add(rig.upper, this._box(0.26, 0.05, 0.2), M('collar', 0x2c3a2c, 0.85), 0, 0.53, 0);
      // 허리띠 · Y자 멜빵 · 소총 탄입대 (앞 좌우 3개씩)
      add(rig.upper, this._box(0.48, 0.05, 0.28), leather, 0, -0.04, 0);
      for (const sx of [-1, 1]) {
        const strap = add(rig.upper, this._box(0.035, 0.6, 0.012), leather, sx * 0.09, 0.25, -0.137);
        strap.rotation.z = sx * 0.12;
        add(rig.upper, this._box(0.035, 0.5, 0.012), leather, sx * 0.06, 0.28, 0.137);
        for (let k = 0; k < 3; k++) add(rig.upper, this._box(0.05, 0.075, 0.045), leather, sx * (0.06 + k * 0.055), 0.0, -0.155);
      }
      if (!isBoss) {
        // 빵 주머니 · 방독면 통(뒤) · 야전삽
        add(rig.upper, this._box(0.18, 0.15, 0.08), M('bread', 0x6b6a55, 0.95), -0.2, -0.1, 0.1);
        const can = add(rig.upper, new THREE.CylinderGeometry(0.05, 0.05, 0.27, 10), M('gasmask', 0x4c5444, 0.6, 0.3), 0.1, 0.04, 0.17);
        can.rotation.z = 0.25;
        add(rig.upper, this._box(0.11, 0.2, 0.03), leather, 0.2, -0.12, 0.1);
      }
      // 새 디테일 부품은 부모 · 재질별로 모아서 한 메시로 합침 (적이 많아도 드로우콜이 크게 늘지 않게)
      const bag = new Map();
      const addM = (parent, geo, mat, x, y, z) => {
        const k = parent.uuid + mat.uuid;
        if (!bag.has(k)) bag.set(k, { parent, mat, items: [] });
        const o = new THREE.Object3D();
        o.position.set(x, y, z);
        bag.get(k).items.push({ geo, o });
        return o;
      };
      // 상의 디테일: 가슴 · 아래 주머니 (덮개 + 단추) · 앞 단추줄 · 어깨 견장 · 허리 아래 상의 자락 · 버클
      const tunic = M('tunic' + cloth, cloth, 0.9);
      const tunicDark = M('tunicD' + cloth, new THREE.Color(cloth).multiplyScalar(0.8).getHex(), 0.9);
      const button = M('button', 0x6f6e66, 0.4, 0.6);
      for (const sx of [-1, 1]) {
        addM(rig.upper, this._box(0.1, 0.1, 0.012), tunicDark, sx * 0.11, 0.34, -0.143);
        addM(rig.upper, this._box(0.11, 0.035, 0.016), tunic, sx * 0.11, 0.395, -0.146);
        addM(rig.upper, this._box(0.018, 0.018, 0.01), button, sx * 0.11, 0.385, -0.156);
        addM(rig.upper, this._box(0.012, 0.13, 0.11), tunicDark, sx * 0.243, 0.1, -0.06);
        addM(rig.upper, this._box(0.09, 0.025, 0.04), tunicDark, sx * 0.17, 0.53, 0);
      }
      for (let k = 0; k < 5; k++) addM(rig.upper, this._box(0.02, 0.02, 0.01), button, 0, 0.47 - k * 0.1, -0.145);
      addM(rig.upper, this._box(0.065, 0.05, 0.02), button, 0, -0.04, -0.15);
      addM(rig.hips, this._box(0.5, 0.13, 0.3), tunic, 0, -0.02, 0);
      if (!isBoss) {
        // 허리띠에 꽂은 막대 수류탄 · 반합 · 수통 · 등에 만 천막천
        const wood = M('stickWood', 0x7a5a36, 0.7);
        const can2 = M('canGray', 0x4d5246, 0.6, 0.3);
        if (Math.random() < 0.6) {
          const st = addM(rig.upper, new THREE.CylinderGeometry(0.014, 0.014, 0.26, 6), wood, -0.07, 0.02, -0.17);
          st.rotation.z = 0.35;
          const hd = addM(rig.upper, new THREE.CylinderGeometry(0.035, 0.035, 0.08, 10), can2, -0.115, 0.13, -0.17);
          hd.rotation.z = 0.35;
        }
        addM(rig.upper, this._box(0.1, 0.12, 0.06), can2, -0.2, 0.04, 0.16);
        addM(rig.upper, new THREE.CylinderGeometry(0.045, 0.045, 0.15, 10), M('canteenFelt', 0x5c4a34, 0.95), 0.22, -0.13, 0.05);
        if (Math.random() < 0.55) {
          const roll = addM(rig.upper, new THREE.CylinderGeometry(0.055, 0.055, 0.4, 10), M('zeltbahn', 0x5f6448, 0.95), 0, 0.3, 0.19);
          roll.rotation.z = Math.PI / 2 + (Math.random() - 0.5) * 0.3;
        }
        // 철모 위장: 그물 또는 나뭇가지
        if (rig.helmet && Math.random() < 0.45) {
          const net = add(hg, new THREE.SphereGeometry(0.165, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M('hnet', 0x2b2a1e, 1), 0, 0.207, 0.01);
          net.material.wireframe = true;
          net.scale.set(1, 0.84, 1.1);
          if (Math.random() < 0.5) for (let k = 0; k < 4; k++) {
            const leaf = addM(hg, this._box(0.02, 0.09, 0.05), M('leafy', 0x3f5a2a, 1), (Math.random() - 0.5) * 0.24, 0.27, (Math.random() - 0.5) * 0.24);
            leaf.rotation.set(Math.random() - 0.5, Math.random() * 3, Math.random() - 0.5);
          }
        }
      }
      for (const { parent, mat, items } of bag.values()) {
        const pos = [];
        const nor = [];
        for (const { geo, o } of items) {
          o.updateMatrix();
          const g2 = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(o.matrix);
          pos.push(...g2.attributes.position.array);
          nor.push(...g2.attributes.normal.array);
          g2.dispose();
        }
        const mg = new THREE.BufferGeometry();
        mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        mg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        const mesh = new THREE.Mesh(mg, mat);
        mesh.castShadow = true;
        parent.add(mesh);
      }
      // 긴 군화 (정강이 덮개)
      const bootMat = M('jackboot', 0x121110, 0.4);
      for (const knee of [rig.kneeL, rig.kneeR]) add(knee, this._box(0.175, 0.26, 0.19), bootMat, 0, -0.25, 0);
    }

    // Kar98k 볼트액션 소총 (적 손에 들린 모습 — 총구가 -z)
    _kar98Mesh(scoped) {
      if (!this._kar98) {
        this._kar98 = {
          wood: new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.6 }),
          steel: new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.4, metalness: 0.7 }),
          barrel: new THREE.CylinderGeometry(0.011, 0.012, 1, 8).rotateX(Math.PI / 2)
        };
      }
      const K = this._kar98;
      const g = new THREE.Group();
      const box = (w, h, d, mat, x, y, z) => {
        const m = new THREE.Mesh(this._box(w, h, d), mat);
        m.position.set(x, y, z);
        g.add(m);
        return m;
      };
      box(0.05, 0.06, 0.62, K.wood, 0, -0.01, -0.12);       // 앞 개머리 (총열 덮개)
      const butt = box(0.045, 0.12, 0.28, K.wood, 0, -0.045, 0.3); // 개머리판
      butt.rotation.x = -0.12;
      box(0.04, 0.07, 0.08, K.wood, 0, -0.06, 0.12);         // 손잡이 목
      box(0.035, 0.035, 0.2, K.steel, 0, 0.03, 0.02);        // 기관부
      const bolt = box(0.012, 0.012, 0.06, K.steel, 0.04, 0.03, 0.06);
      bolt.rotation.y = 1.2;
      const bar = new THREE.Mesh(K.barrel, K.steel);
      bar.scale.z = 0.38;
      bar.position.set(0, 0.015, -0.6);
      g.add(bar);
      box(0.03, 0.02, 0.025, K.steel, 0, 0.025, -0.43);       // 앞 고리
      box(0.006, 0.03, 0.01, K.steel, 0, 0.038, -0.76);       // 가늠쇠
      if (scoped) {
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 10).rotateX(Math.PI / 2), K.steel);
        sc.position.set(0, 0.075, -0.02);
        g.add(sc);
      }
      return g;
    }

    // MG42 (적 사수용): 구멍 뚫린 총열 덮개 · 양각대 · 개머리판 · 왼쪽으로 늘어진 탄띠
    _mg42Mesh() {
      if (!this._mg42) {
        this._mg42 = {
          steel: new THREE.MeshStandardMaterial({ color: 0x1f2022, roughness: 0.45, metalness: 0.7 }),
          jacket: new THREE.MeshStandardMaterial({ color: 0x2a2b2d, roughness: 0.55, metalness: 0.6 }),
          stock: new THREE.MeshStandardMaterial({ color: 0x2b211b, roughness: 0.7 }),
          brass: new THREE.MeshStandardMaterial({ color: 0xb08a3e, roughness: 0.4, metalness: 0.75 }),
          hole: new THREE.MeshBasicMaterial({ color: 0x050505 })
        };
      }
      const K = this._mg42;
      const g = new THREE.Group();
      const box = (w, h, d, mat, x, y, z, parent = g) => {
        const m = new THREE.Mesh(this._box(w, h, d), mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        parent.add(m);
        return m;
      };
      box(0.05, 0.075, 0.42, K.steel, 0, 0.02, 0.02);            // 기관부
      box(0.056, 0.03, 0.22, K.steel, 0, 0.07, 0.0);             // 덮개
      const butt = box(0.045, 0.1, 0.3, K.stock, 0, -0.005, 0.36); // 개머리판
      butt.rotation.x = -0.08;
      box(0.032, 0.11, 0.05, K.stock, 0, -0.07, 0.15).rotation.x = 0.3; // 손잡이
      const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.5), K.jacket); // 총열 덮개 (각진 원통)
      jacket.position.set(0, 0.03, -0.44);
      g.add(jacket);
      for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) box(0.004, 0.022, 0.05, K.hole, sx * 0.026, 0.03, -0.27 - k * 0.075); // 냉각 구멍
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 8).rotateX(Math.PI / 2), K.steel);
      bar.position.set(0, 0.03, -0.76);
      g.add(bar);
      box(0.04, 0.04, 0.05, K.steel, 0, 0.03, -0.84);            // 소염기
      for (const sx of [-1, 1]) { // 양각대 (펼침)
        const leg = box(0.012, 0.3, 0.012, K.steel, sx * 0.05, -0.1, -0.6);
        leg.rotation.z = sx * 0.28;
        leg.rotation.x = -0.35;
      }
      // 탄띠: 왼쪽 급탄구에서 늘어진 7.92mm 탄
      for (let k = 0; k < 7; k++) {
        const r = box(0.012, 0.012, 0.075, K.brass, -0.045 - k * 0.012, 0.02 - k * 0.045, -0.08 + k * 0.012);
        r.rotation.x = 0.3;
      }
      return g;
    }

    // ---------- 반군 복장 (복면 · 쉬마그 · 긴 상의 · 탄창 조끼 · 수염) ----------
    _dressInsurgent(rig, look, cloth, isBoss) {
      const hg = rig.headGroup;
      const add = (parent, w, h, d, x, y, z, mat) => {
        const m = new THREE.Mesh(this._box(w, h, d), mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        parent.add(m);
        return m;
      };
      if (!this._shemaghTex) {
        const mk = (a, b) => {
          const c = document.createElement('canvas');
          c.width = c.height = 32;
          const g = c.getContext('2d');
          g.fillStyle = a;
          g.fillRect(0, 0, 32, 32);
          g.fillStyle = b;
          for (let i = 0; i < 32; i += 8) { g.fillRect(i, 0, 3, 32); g.fillRect(0, i, 32, 3); }
          const t = new THREE.CanvasTexture(c);
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(2, 2);
          t.magFilter = THREE.NearestFilter;
          return t;
        };
        this._shemaghTex = [mk('#e8e2d4', '#8c1c1c'), mk('#e6e1d6', '#1c1c1c'), mk('#d9cfb8', '#5a4a35')];
        this._wrapMats = {};
      }
      const wrapMat = (key) => {
        if (!this._wrapMats[key]) {
          this._wrapMats[key] = typeof key === 'number'
            ? new THREE.MeshStandardMaterial({ color: key, roughness: 0.95 })
            : new THREE.MeshStandardMaterial({ map: this._shemaghTex[key[1] | 0], roughness: 0.95 });
        }
        return this._wrapMats[key];
      };
      const beard = Math.random() < 0.8;
      const beardMat = wrapMat(Math.random() < 0.7 ? 0x16120e : 0x2e2218);
      let cap;
      if (look === 'black') {
        const m = wrapMat(0x111113);
        if (isBoss) {
          // 지휘관: 검은 터번 + 수염 (얼굴 드러냄)
          cap = add(hg, 0.29, 0.13, 0.29, 0, 0.26, 0.005, m);
          add(hg, 0.25, 0.05, 0.25, 0, 0.345, 0.01, m);
          add(hg, 0.12, 0.26, 0.03, 0.04, 0.05, 0.14, m); // 뒤로 늘어진 천
          add(hg, 0.21, 0.09, 0.035, 0, 0.04, -0.124, beardMat);
          for (const sx of [-1, 1]) add(hg, 0.03, 0.1, 0.12, sx * 0.112, 0.08, -0.06, beardMat);
        } else {
          // 복면 (눈만 드러남)
          cap = add(hg, 0.262, 0.11, 0.262, 0, 0.226, 0, m);
          add(hg, 0.262, 0.14, 0.262, 0, 0.075, 0, m);
          add(hg, 0.262, 0.04, 0.19, 0, 0.163, 0.036, m);
          if (Math.random() < 0.35) add(hg, 0.27, 0.035, 0.27, 0, 0.21, 0, wrapMat(0x0a0a0a)); // 머리띠
        }
      } else {
        // 쉬마그 두건: 머리에 감고 일부는 얼굴 아래까지 가림
        const sm = wrapMat('s' + (Math.random() < 0.45 ? 0 : Math.random() < 0.6 ? 1 : 2));
        const plain = Math.random() < 0.3;
        const m = plain ? wrapMat(Math.random() < 0.5 ? 0x2a2a2a : 0xd9d2c0) : sm;
        cap = add(hg, 0.28, 0.12, 0.28, 0, 0.235, 0.004, m);
        add(hg, 0.2, 0.05, 0.2, 0, 0.31, 0.01, m);
        add(hg, 0.22, 0.22, 0.03, 0, 0.11, 0.135, m); // 뒷목으로 늘어진 끝자락
        if (Math.random() < 0.45) {
          add(hg, 0.268, 0.135, 0.268, 0, 0.073, -0.002, m); // 얼굴 가림
        } else if (beard) {
          add(hg, 0.2, 0.08, 0.035, 0, 0.042, -0.124, beardMat);
          add(hg, 0.08, 0.016, 0.01, 0, 0.078, -0.124, beardMat);
          for (const sx of [-1, 1]) add(hg, 0.03, 0.09, 0.11, sx * 0.112, 0.07, -0.06, beardMat);
        }
        // 긴 상의(카미즈) 자락: 허벅지 중간까지
        const skirt = add(rig.hips, 0.44, 0.3, 0.27, 0, -0.2, 0, wrapMat(cloth));
        skirt.castShadow = true;
      }
      rig.helmet = cap;
      // 왼팔 윗부분 바깥쪽에 작은 깃발 패치
      if (!this._flagPatchMat) {
        this._flagPatchMat = new THREE.MeshStandardMaterial({ map: window.UrbanFPS.getInsurgentFlagTex(), roughness: 0.9 });
        this._flagPatchGeo = new THREE.PlaneGeometry(0.1, 0.0625);
      }
      const patch = new THREE.Mesh(this._flagPatchGeo, this._flagPatchMat);
      patch.rotation.y = -Math.PI / 2;
      patch.position.set(-0.071, -0.09, 0);
      rig.armL.add(patch);
      // 가슴 탄창 조끼 주머니 (AK 탄창 3~4개)
      const pm = wrapMat(look === 'black' ? 0x24241e : 0x4a4a32);
      const n = Math.random() < 0.5 ? 3 : 4;
      for (let i = 0; i < n; i++) add(rig.upper, 0.085, 0.13, 0.05, (i - (n - 1) / 2) * 0.095, 0.2, -0.175, pm);
      add(rig.upper, 0.05, 0.6, 0.02, -0.12, 0.3, -0.155, pm); // 어깨 끈
      add(rig.upper, 0.05, 0.6, 0.02, 0.12, 0.3, -0.155, pm);
    }

    _addFace(headGroup, s) {
      const style = s.face || (s.eyes ? 'zombie' : 'human');
      const skin = s.skinHex != null ? s.skinHex : 0xc29b7c;
      const pick = (a) => a[Math.floor(Math.random() * a.length)];
      const iris = style === 'zombie' ? 0x1a0d0a : pick([0x3b2416, 0x4a3020, 0x2c4a6b, 0x3d5a3a, 0x231a14]);
      const brow = pick([0x1f1712, 0x2b2017, 0x4a3524, 0x15110e]);
      const stubble = style === 'human' && Math.random() < 0.45;
      const browTilt = (Math.random() - 0.5) * 0.12;
      const key = `${style}|${skin}|${iris}|${brow}|${stubble ? 1 : 0}|${browTilt.toFixed(2)}`;
      this._faceGeoCache = this._faceGeoCache || {};
      if (!this._faceGeoCache[key]) {
        const c = new THREE.Color();
        const shade = (hex, k) => c.setHex(hex).multiplyScalar(k).getHex();
        const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
        const Z = -0.12;
        const P = []; // [w, h, d, x, y, z, color, rotZ]
        if (style === 'zombie') {
          for (const ex of [-0.052, 0.052]) {
            P.push([0.058, 0.04, 0.006, ex, 0.163, Z - 0.002, 0x1c1210, 0]);        // 퀭한 눈두덩
            P.push([0.06, 0.012, 0.012, ex, 0.19, Z - 0.005, shade(skin, 0.55), ex > 0 ? -0.15 : 0.15]); // 처진 눈썹뼈
          }
          P.push([0.034, 0.05, 0.028, 0, 0.122, Z - 0.014, shade(skin, 0.7), 0]);   // 썩은 코
          P.push([0.03, 0.01, 0.01, 0, 0.098, Z - 0.026, 0x140a08, 0]);             // 콧구멍
          P.push([0.09, 0.05, 0.006, 0, 0.058, Z - 0.002, 0x120505, 0]);            // 벌어진 입
          P.push([0.078, 0.012, 0.008, 0, 0.077, Z - 0.004, 0xcbbf94, 0]);          // 윗니
          P.push([0.06, 0.01, 0.008, 0.004, 0.037, Z - 0.004, 0xb8ab80, 0.05]);    // 아랫니
          P.push([0.03, 0.026, 0.004, (Math.random() < 0.5 ? -1 : 1) * (0.05 + Math.random() * 0.02), 0.045, Z - 0.004, 0x5a0a06, (Math.random() - 0.5) * 0.4]); // 입가 핏자국
          P.push([0.035, 0.06, 0.004, -0.07 + Math.random() * 0.02, 0.2, Z - 0.003, mix(skin, 0x3a0806, 0.7), 0.3]); // 이마 상처
        } else {
          for (const ex of [-0.052, 0.052]) {
            P.push([0.05, 0.024, 0.005, ex, 0.163, Z - 0.0015, 0xe9e4da, 0]);       // 흰자
            P.push([0.021, 0.021, 0.004, ex + (ex > 0 ? -0.004 : 0.004), 0.163, Z - 0.0045, iris, 0]); // 눈동자
            P.push([0.054, 0.007, 0.006, ex, 0.177, Z - 0.002, shade(skin, 0.78), 0]); // 윗눈꺼풀 그늘
            P.push([0.062, 0.013, 0.01, ex, 0.192, Z - 0.004, brow, (ex > 0 ? -1 : 1) * (0.06 + browTilt)]); // 눈썹
          }
          P.push([0.034, 0.062, 0.03, 0, 0.122, Z - 0.015, shade(skin, 0.93), 0]);  // 콧대
          P.push([0.042, 0.02, 0.034, 0, 0.098, Z - 0.017, shade(skin, 0.9), 0]);   // 콧방울
          for (const nx of [-0.009, 0.009]) P.push([0.008, 0.005, 0.004, nx, 0.089, Z - 0.034, shade(skin, 0.35), 0]); // 콧구멍
          P.push([0.074, 0.014, 0.008, 0, 0.064, Z - 0.003, mix(skin, 0x8a3b30, 0.45), 0]); // 입술
          P.push([0.066, 0.004, 0.006, 0, 0.064, Z - 0.0075, shade(skin, 0.4), 0]); // 입술 사이 선
          P.push([0.05, 0.012, 0.006, 0, 0.042, Z - 0.002, shade(skin, 0.86), 0]);  // 턱 그늘
          if (stubble) {
            P.push([0.15, 0.04, 0.004, 0, 0.04, Z - 0.0008, mix(skin, 0x2a2018, 0.22), 0]); // 수염 자국 (턱)
            P.push([0.09, 0.012, 0.004, 0, 0.078, Z - 0.0008, mix(skin, 0x2a2018, 0.2), 0]); // 콧수염 자국
          }
        }
        for (const sx of [-1, 1]) P.push([0.02, 0.065, 0.045, sx * 0.128, 0.15, 0.005, shade(skin, 0.92), 0]); // 귀

        const pos = [];
        const nor = [];
        const col = [];
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        const eul = new THREE.Euler();
        const one = new THREE.Vector3(1, 1, 1);
        for (const [w, h, d, x, y, z, color, rz] of P) {
          const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
          q.setFromEuler(eul.set(0, 0, rz || 0));
          m.compose(new THREE.Vector3(x, y, z), q, one);
          g.applyMatrix4(m);
          c.setHex(color);
          const pa = g.attributes.position.array;
          const na = g.attributes.normal.array;
          for (let i = 0; i < pa.length; i += 3) {
            pos.push(pa[i], pa[i + 1], pa[i + 2]);
            nor.push(na[i], na[i + 1], na[i + 2]);
            col.push(c.r, c.g, c.b);
          }
          g.dispose();
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        geo.computeBoundingSphere();
        this._faceGeoCache[key] = geo;
      }
      if (!this._faceMat) this._faceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 });
      const face = new THREE.Mesh(this._faceGeoCache[key], this._faceMat);
      headGroup.add(face);

      // 좀비: 어둠 속에서 빛나는 눈동자 (블룸 발광용 별도 재질)
      if (style === 'zombie' && s.eyes) {
        for (const ex of [-0.052, 0.052]) {
          const eye = new THREE.Mesh(this._box(0.016, 0.014, 0.004), s.eyes);
          eye.position.set(ex + (Math.random() - 0.5) * 0.008, 0.162, -0.1255);
          headGroup.add(eye);
        }
      }
    }

    // 손: 손바닥 + 손가락 4개(2마디) + 엄지
    //  grip: 총을 감싸 쥔 손 / relaxed: 살짝 오므린 손 / open: 벌린 손(좀비) / claw: 긴 손가락 3개(외계인)
    _buildHand(style, side, armW, mat, clawMat) {
      const hand = new THREE.Group();
      const pw = armW * 0.78;
      const pd = armW * 0.42;
      const palm = new THREE.Mesh(this._box(pw, 0.075, pd), mat);
      palm.position.y = -0.035;
      hand.add(palm);
      const nF = style === 'claw' ? 3 : 4;
      const fw = style === 'claw' ? 0.014 : pw / 4.6;
      const seg1 = style === 'claw' ? 0.06 : 0.034;
      const seg2 = style === 'claw' ? 0.07 : 0.03;
      const curl1 = style === 'grip' ? 1.25 : style === 'relaxed' ? 0.45 : style === 'open' ? 0.35 : 0.3;
      const curl2 = style === 'grip' ? 1.2 : style === 'relaxed' ? 0.5 : style === 'open' ? 0.55 : 0.6;
      for (let i = 0; i < nF; i++) {
        const k = new THREE.Group();
        const t = nF === 1 ? 0 : i / (nF - 1) - 0.5;
        k.position.set(t * (pw - fw), -0.072, -pd * 0.1);
        k.rotation.x = curl1;
        if (style === 'open' || style === 'claw') k.rotation.z = t * 0.5;
        const lenMul = style === 'claw' ? 1 : 1 - Math.abs(t) * 0.35;
        const p1 = new THREE.Mesh(this._box(fw, seg1 * lenMul, fw), mat);
        p1.position.y = -seg1 * lenMul / 2;
        k.add(p1);
        const j = new THREE.Group();
        j.position.y = -seg1 * lenMul;
        j.rotation.x = curl2;
        const p2 = new THREE.Mesh(this._box(fw * 0.9, seg2 * lenMul, fw * 0.9), clawMat && style === 'claw' ? clawMat : mat);
        p2.position.y = -seg2 * lenMul / 2;
        j.add(p2);
        k.add(j);
        hand.add(k);
      }
      // 엄지 (손바닥 안쪽에서 비스듬히)
      const th = new THREE.Group();
      th.position.set(-side * pw * 0.45, -0.03, -pd * 0.2);
      th.rotation.set(style === 'grip' ? 0.9 : 0.4, 0, -side * (style === 'grip' ? 0.9 : 0.6));
      const tm = new THREE.Mesh(this._box(fw * 1.1, 0.045, fw * 1.1), mat);
      tm.position.y = -0.022;
      th.add(tm);
      hand.add(th);
      return hand;
    }

    // 2관절 IK: 어깨/팔꿈치 각도를 계산해 손이 목표점(상체 로컬 좌표)에 닿도록
    _reachArm(e, side, target, pole) {
      const pivot = side > 0 ? e.armR : e.armL;
      const elbow = side > 0 ? e.elbowR : e.elbowL;
      const a = e.armLenA;
      const b = e.armLenB;
      const S = pivot.position;
      const toT = new V3().subVectors(target, S);
      const d = Math.min(toT.length(), (a + b) * 0.995);
      const dir = toT.normalize();
      const alpha = Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
      const elbowInterior = Math.acos(THREE.MathUtils.clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
      const p = (pole || new V3(side * 0.4, -1, 0.3)).clone();
      const perp = p.sub(dir.clone().multiplyScalar(p.dot(dir))).normalize();
      const u = dir.clone().multiplyScalar(Math.cos(alpha)).add(perp.clone().multiplyScalar(Math.sin(alpha))).normalize();
      const w = dir.clone().sub(u.clone().multiplyScalar(dir.dot(u))).normalize();
      const Y = u.clone().negate();
      const Z = w.clone().negate();
      const X = new V3().crossVectors(Y, Z).normalize();
      const m = new THREE.Matrix4().makeBasis(X, Y, Z);
      pivot.quaternion.setFromRotationMatrix(m);
      elbow.rotation.set(Math.PI - elbowInterior, 0, 0);
    }

    _registerEnemy(rig, x, y, z, fields) {
      fields.maxHp = Math.round(fields.maxHp * this.diff.hp);
      if (fields.speed) fields.speed *= this.diff.speed;
      if (fields.shieldMax) { fields.shieldMax = Math.round(fields.shieldMax * this.diff.hp); fields.shield = fields.shieldMax; }
      const enemy = {
        id: Math.random().toString(36).slice(2),
        ...rig,
        hp: fields.maxHp,
        alive: true,
        flashTimer: 0,
        hitFlashTimer: 0,
        flinch: 0,
        walkPhase: Math.random() * 6,
        lastFiredTime: -10,
        fireCooldown: 0.8 + Math.random() * 1.4,
        burstRemaining: 0,
        reloadTimer: 0,
        losTimer: Math.random() * 0.3,
        seeKey: null,
        tactic: 'advance',
        tacticTimer: Math.random() * 1.5,
        strafeSign: Math.random() < 0.5 ? 1 : -1,
        patrolPoint: null,
        relocPoint: null,
        targetPoint: null,
        stuckTimer: 0,
        stuckCheck: 0,
        stuckDir: { x: 0, z: 0 },
        speedJitter: 0.9 + Math.random() * 0.25,
        attackT: -1,
        attackCooldown: 0,
        groanTimer: 2 + Math.random() * 8,
        death: null,
        ...fields
      };
      // 담당 구역: 스폰 위치 중심 반경 안에서만 움직임 (보스는 제한 없음)
      if (!enemy.home) enemy.home = { x, z };
      if (enemy.leash == null) {
        const r = enemy.role;
        enemy.leash = (r === 'commander' || r === 'overlord') ? Infinity
          : r === 'svd' ? 14 + Math.random() * 6
          : r === 'rpg' ? 20 + Math.random() * 8
          : Math.random() < 0.15 ? 55 + Math.random() * 15 // 일부는 넓게 수색하는 정찰조
          : 24 + Math.random() * 12;
        // 오래 교전이 없을 때 구역을 벗어나 수색을 시작하는 시점 (한꺼번에 몰리지 않게 제각각)
        enemy.huntAfter = 150 + Math.random() * 180;
      }
      enemy.tag = (ENEMY_INFO[enemy.role] || {}).tag || '적';
      enemy.mapColor = (ENEMY_INFO[enemy.role] || {}).color || '#f59e0b';
      const reg = (m, zone) => { m.userData = { enemy, hitZone: zone }; this.hitMeshes.push(m); };
      reg(rig.head, 'head');
      if (rig.helmet) reg(rig.helmet, 'head');
      reg(rig.torso, 'torso');
      for (const m of rig.legMeshes || []) reg(m, 'limb');
      for (const m of rig.armMeshes || []) reg(m, 'limb');
      // 노르망디: 보이지 않는 큰 판정 상자를 덧붙여 맞히기 쉽게 (머리 1.45배 · 몸통 1.4배 · 팔다리 1.3배)
      if (window.UrbanFPS.MAP_THEME === 'normandy' && enemy.kind !== 'zombie' && enemy.kind !== 'alien') {
        const proxy = (m, zone, k) => {
          if (!m || !m.geometry) return;
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          const bb = m.geometry.boundingBox;
          const sz = new THREE.Vector3(); bb.getSize(sz);
          const c = new THREE.Vector3(); bb.getCenter(c);
          const p = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.05, sz.x) * k, Math.max(0.05, sz.y) * k, Math.max(0.05, sz.z) * k), this._hitProxyMat());
          p.position.copy(c);
          p.castShadow = false;
          m.add(p);
          reg(p, zone);
          p.userData.hitProxy = true;
        };
        proxy(rig.head, 'head', 1.45);
        proxy(rig.torso, 'torso', 1.4);
        for (const m of rig.legMeshes || []) proxy(m, 'limb', 1.3);
        for (const m of rig.armMeshes || []) proxy(m, 'limb', 1.3);
      }
      rig.group.position.set(x, y, z);
      this.scene.add(rig.group);
      this.enemies.push(enemy);
      if (this.thermal) this._applyHeat(enemy, true);
      return enemy;
    }

    // 스토리 모드: 지점 주변(minD~maxD)에 부대 배치. 플레이어 바로 옆에는 스폰하지 않음
    spawnGroupNear(cx, cz, count, opts = {}) {
      const minD = opts.minD != null ? opts.minD : 8;
      const maxD = opts.maxD || 40;
      const avoid = opts.avoid || null;
      const avoidD = opts.avoidDist || 28;
      const roles = opts.roles || ['akm', 'akm', 'akm', 'svd', 'rpg'];
      const wave = opts.wave || 1;
      const spawned = [];
      const ok = (x, z) => {
        if (Math.abs(x) > this.map.mapHalfSize - 4 || Math.abs(z) > this.map.mapHalfSize - 4) return false;
        if (avoid && Math.hypot(x - avoid.x, z - avoid.z) < avoidD) return false;
        return this.map.isNavFree ? this.map.isNavFree(x, z) : true;
      };
      for (let i = 0; i < count; i++) {
        let px = null;
        let pz = null;
        for (let tries = 0; tries < 40; tries++) {
          const a = Math.random() * Math.PI * 2;
          const r = minD + Math.random() * (maxD - minD);
          const x = cx + Math.cos(a) * r;
          const z = cz + Math.sin(a) * r;
          if (ok(x, z)) { px = x; pz = z; break; }
        }
        if (px === null) continue;
        // 땅을 판 참호 안이면 사격 발판 위로 (바닥에 서면 밖이 안 보임)
        if (this.map.trenchSnap) { const q = this.map.trenchSnap(px, pz); px = q[0]; pz = q[1]; }
        const role = roles[i % roles.length];
        const e = this._spawnSoldier(px, this.map.getGroundHeightAt(px, pz, 0.5), pz, wave, null, role);
        if (opts.hold) { e.tactic = 'hold'; e.tacticTimer = 3 + Math.random() * 3; }
        spawned.push(e);
      }
      return spawned;
    }

    // ---------- 시가전 병사 ----------
    _spawnSoldier(x, y, z, waveNum, spawnInfo, role = 'akm') {
      const isBoss = role === 'commander';
      const isSniper = role === 'svd';
      const isRpg = role === 'rpg';
      const isMG = role === 'mg42';
      const tones = [0xc29b7c, 0xd8b08f, 0xb08562, 0x8f6447, 0xe2c1a2, 0x6f4a35];
      const skinTone = tones[Math.floor(Math.random() * tones.length)];
      // 반군 복장: 'black' = 검은 전투복 + 복면 / 'tunic' = 헐렁한 긴 상의(카미즈) + 쉬마그 두건
      const pick = (a) => a[Math.floor(Math.random() * a.length)];
      // 노르망디: 1944년 독일군 (회녹색 군복 · 철모)
      const ww2 = this.map.theme === 'normandy';
      const look = ww2 ? 'german' : isBoss ? 'black' : isSniper ? 'tunic' : Math.random() < 0.5 ? 'black' : 'tunic';
      const cloth = ww2 ? (isBoss ? 0x4f5548 : pick([0x5d6352, 0x596050, 0x62685a]))
        : look === 'black' ? pick([0x141416, 0x18181b, 0x1c1c1f]) : pick([0x8a8068, 0x6e6a5c, 0x6b5a45, 0x4b4d40, 0x9a8f78, 0x56504a]);
      const pantsCol = ww2 ? cloth
        : look === 'black'
          ? (Math.random() < 0.3 ? pick([0x7d7158, 0x5c5f48]) : 0x17171a) // 일부는 사막 / 녹색 바지
          : (Math.random() < 0.6 ? cloth : pick([0x7d7158, 0x4b4d40, 0x2b2b2d]));
      // 시가전(도시): 예전 적 — 국방색 전투복 · 방탄조끼 · 철모 (보스: 검은 전투복 + 붉은 베레모)
      const classic = this.map.theme === 'city';
      const rig = classic ? this._buildHumanoid({
        top: new THREE.MeshStandardMaterial({ color: isBoss ? 0x1b1d22 : isSniper ? 0x3c4036 : 0x434a3b, roughness: 0.85 }),
        sleeve: this._mat(isBoss ? 0x22252b : isSniper ? 0x3c4036 : 0x434a3b, 0.85),
        vest: this._mat(isBoss ? 0x101114 : 0x26292e, isBoss ? 0.5 : 0.78, isBoss ? 0.4 : 0),
        pants: this._mat(isBoss ? 0x1d1f24 : isSniper ? 0x3a3e33 : 0x40473a, 0.88),
        boots: this._mat(0x1c1a17, 0.7),
        skin: this._mat(skinTone, 0.75),
        skinHex: skinTone,
        hands: this._mat(0x2a2a26, 0.8),
        helmet: isBoss ? null : this._mat(isSniper ? 0x3b4432 : 0x2c3028, 0.7),
        hair: isBoss ? this._mat(0x7a1414, 0.9) : null,
        face: 'human',
        handStyle: 'grip',
        armLen: 0.6,
        torsoW: isBoss ? 0.54 : undefined,
        torsoD: isBoss ? 0.32 : undefined
      }) : this._buildHumanoid({
        top: new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.92 }),
        sleeve: this._mat(cloth, 0.92),
        vest: ww2 ? null : this._mat(isBoss ? 0x101114 : look === 'black' ? 0x26261f : pick([0x4a4a32, 0x5a5440, 0x2f3128]), isBoss ? 0.5 : 0.85, isBoss ? 0.4 : 0),
        pants: this._mat(pantsCol, 0.92),
        boots: this._mat(ww2 ? 0x141210 : look === 'tunic' && Math.random() < 0.4 ? 0x4a3524 : 0x1c1a17, ww2 ? 0.45 : 0.75),
        skin: this._mat(skinTone, 0.75),
        skinHex: skinTone,
        hands: this._mat(look === 'black' ? 0x151517 : skinTone, 0.8),
        legW: ww2 ? 0.18 : undefined,
        helmet: null,
        hair: null,
        face: 'human',
        handStyle: 'grip',
        armLen: 0.6,
        torsoW: isBoss ? 0.54 : undefined,
        torsoD: isBoss ? 0.32 : undefined
      });
      if (ww2) { this._dressGerman(rig, cloth, isBoss); if (isBoss) rig.group.scale.setScalar(1.1); }
      else if (!classic) this._dressInsurgent(rig, look, cloth, isBoss);
      if (isBoss && !ww2) {
        // 중장갑 판 + 어깨 보호대 + 붉은 견장
        const plate = new THREE.Mesh(this._box(0.5, 0.36, 0.06), this._mat(0x2b2e35, 0.35, 0.7));
        plate.position.set(0, 0.32, -0.18);
        rig.upper.add(plate);
        for (const sx of [-0.31, 0.31]) {
          const pad = new THREE.Mesh(this._box(0.16, 0.08, 0.2), this._mat(0x2b2e35, 0.35, 0.7));
          pad.position.set(sx, 0.5, 0);
          rig.upper.add(pad);
          const band = new THREE.Mesh(this._box(0.14, 0.05, 0.15), this._basic(0xb91c1c));
          band.position.set(sx * 1.02, 0.38, 0);
          rig.upper.add(band);
        }
        rig.group.scale.setScalar(1.15);
      }

      let weaponMesh;
      if (isRpg) {
        weaponMesh = window.UrbanFPS.createRPGMesh();
        weaponMesh.position.set(0.2, 0.66, -0.12);
        // 어깨에 RPG를 얹고 앞뒤 손잡이를 잡은 자세
        this._reachArm(rig, 1, new V3(0.2, 0.56, -0.18), new V3(1, -0.6, 0.2));
        this._reachArm(rig, -1, new V3(0.18, 0.58, -0.45), new V3(-0.6, -1, 0));
        const pack = new THREE.Mesh(this._box(0.34, 0.42, 0.16), this._mat(0x4a4f3a, 0.9));
        pack.position.set(0, 0.26, 0.21);
        rig.upper.add(pack);
        for (const px of [-0.09, 0.09]) {
          const spare = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 8), this._mat(0x55603f, 0.6));
          spare.position.set(px, 0.56, 0.22);
          rig.upper.add(spare);
        }
      } else if (isMG) {
        weaponMesh = this._mg42Mesh();
        weaponMesh.position.set(0.12, 0.27, -0.3);
        this._reachArm(rig, 1, new V3(0.12, 0.19, -0.22), new V3(0.35, -1, 0.2));
        this._reachArm(rig, -1, new V3(0.02, 0.3, -0.02), new V3(-0.4, -1, 0.1)); // 왼손: 개머리판 윗부분을 누름
      } else {
        weaponMesh = ww2 ? this._kar98Mesh(isSniper) : isSniper ? window.UrbanFPS.createSVDMesh() : window.UrbanFPS.createAKMMesh();
        weaponMesh.position.set(0.12, 0.28, -0.35);
        // 오른손: 권총 손잡이 / 왼손: 총열 덮개 아래 (IK로 실제 파지 위치에 손을 맞춤)
        this._reachArm(rig, 1, new V3(0.12, 0.2, -0.25), new V3(0.35, -1, 0.2));
        this._reachArm(rig, -1, new V3(0.11, 0.25, -0.56), new V3(-0.3, -1, 0.05));
      }
      rig.upper.add(weaponMesh);

      const flash = window.UrbanFPS.createEnhancedMuzzleFlash(isRpg ? 0.2 : isMG ? 0.22 : 0.16, isRpg ? 0.66 : 0.29, isRpg ? -0.65 : isSniper ? -1.25 : isMG ? -1.3 : -1.03);
      rig.upper.add(flash);

      let scopeGlint = null;
      if (isSniper) {
        scopeGlint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), this._basic(0xff4444, { transparent: true, opacity: 0.7 }));
        scopeGlint.position.set(0.16, 0.38, -0.5);
        rig.upper.add(scopeGlint);
      }

      const maxHp = isBoss ? 2600 : isMG ? 240 : (isSniper ? 85 : 95) + (waveNum - 1) * 12;
      const enemyObj = this._registerEnemy(rig, x, y, z, {
        kind: 'soldier', role, weaponMesh, flash, scopeGlint, maxHp,
        isRooftop: !!(spawnInfo && spawnInfo.isRooftop),
        roofBounds: (spawnInfo && spawnInfo.bounds) || null,
        mag: isRpg ? 1 : isSniper ? 10 : isBoss ? 100 : isMG ? 200 : 30,
        magMax: isRpg ? 1 : isSniper ? 10 : isBoss ? 100 : isMG ? 200 : 30,
        stationary: isMG,
        noFlinch: isBoss || isMG,
        leash: isMG ? 0 : undefined,
        // 보스: 긴 연사 · 높은 피해 · 피격에도 덜 휘청임
        dmgMul: isBoss ? 1.8 : 1,
        burstMax: isBoss ? 9 : 4,
        bodyMul: isBoss ? 0.75 : 1,
        isBoss,
        bloodColor: 0x5a0606
      });
      if (isMG) { enemyObj.tag = '독일군 MG42 사수'; enemyObj.fireCooldown = 0.6; }
      else if (ww2 && !isBoss) enemyObj.tag = isSniper ? '독일군 저격수' : isRpg ? '독일군 대전차병' : '독일군 소총수';
      return enemyObj;
    }

    // ---------- 좀비 ----------
    _spawnZombie(x, y, z, waveNum, role) {
      const shirts = [0x5b4b3a, 0x3d4a5c, 0x6b2f2f, 0x4a4a42, 0x7a6a50, 0x2f3b2f, 0x8a8478];
      const pantsC = [0x2b3140, 0x3a3328, 0x2a2a2a, 0x4b4436];
      const pick = (a) => a[Math.floor(Math.random() * a.length)];
      const skinC = [0x7d8a6e, 0x8c9478, 0x6f7a63, 0x9a9a82][Math.floor(Math.random() * 4)];
      const isBrute = role === 'brute';
      const isRunner = role === 'runner';
      const rig = this._buildHumanoid({
        top: new THREE.MeshStandardMaterial({ color: isBrute ? 0x3a3530 : pick(shirts), roughness: 0.95 }),
        sleeve: this._mat(skinC, 0.85),
        forearm: this._mat(skinC, 0.85),
        pants: this._mat(pick(pantsC), 0.95),
        boots: this._mat(0x24201b, 0.85),
        skin: this._mat(skinC, 0.85),
        skinHex: skinC,
        face: 'zombie',
        hair: Math.random() < 0.6 ? this._mat(0x1f1a14, 0.95) : null,
        eyes: this._basic(isRunner ? 0xffe14a : 0xff2a1a),
        torsoW: isBrute ? 0.62 : isRunner ? 0.4 : 0.46,
        torsoD: isBrute ? 0.4 : 0.26,
        armW: isBrute ? 0.19 : 0.12,
        legW: isBrute ? 0.22 : 0.16,
        handStyle: 'open',
        armLen: 0.56
      });
      rig.elbowL.rotation.x = 0.25 + Math.random() * 0.2;
      rig.elbowR.rotation.x = 0.2 + Math.random() * 0.25;
      // 피 얼룩 / 찢어진 옷
      const stain = this._mat(0x4a0a08, 0.4, 0.1);
      for (let i = 0; i < 3; i++) {
        const s = new THREE.Mesh(this._box(0.08 + Math.random() * 0.14, 0.06 + Math.random() * 0.12, 0.012), stain);
        s.position.set((Math.random() - 0.5) * 0.32, 0.05 + Math.random() * 0.4, -0.135 - (isBrute ? 0.07 : 0));
        rig.upper.add(s);
      }
      if (isBrute) rig.group.scale.setScalar(1.5);
      rig.headGroup.rotation.z = (Math.random() - 0.5) * 0.5;
      rig.upper.rotation.x = isRunner ? -0.42 : -0.15;
      rig.armL.rotation.x = 1.3;
      rig.armR.rotation.x = 1.2;

      const w1 = waveNum - 1;
      const maxHp = isBrute ? 1150 + w1 * 170 : isRunner ? 90 + w1 * 10 : 145 + w1 * 15;
      return this._registerEnemy(rig, x, y, z, {
        kind: 'zombie', role, maxHp, melee: true,
        speed: (isBrute ? 2.8 : isRunner ? 6.5 + Math.random() * 0.9 : 2.0 + Math.random() * 0.9) + Math.min(1.4, w1 * 0.09),
        meleeRange: isBrute ? 2.3 : 1.6,
        meleeDmg: isBrute ? [38, 50] : isRunner ? [10, 15] : [14, 20],
        meleeCd: isBrute ? 1.5 : isRunner ? 0.65 : 1.0,
        limp: Math.random() < 0.4 ? 0.4 + Math.random() * 0.4 : 1,
        bodyMul: isBrute ? 0.7 : 0.85,
        noFlinch: isBrute,
        bloodColor: 0x3a0806
      });
    }

    // ---------- 외계인 ----------
    _spawnAlien(x, y, z, waveNum, role) {
      if (role === 'drone') return this._spawnDrone(x, y, z, waveNum);
      const isStalker = role === 'stalker';
      const isBoss = role === 'overlord';
      const glow = this._basic(isBoss ? 0xff3b6b : isStalker ? 0xb388ff : 0x22e5ff);
      const skin = isStalker
        ? new THREE.MeshStandardMaterial({ color: 0x6d5a8a, roughness: 0.35, metalness: 0.2, transparent: true, opacity: 0.55 })
        : this._mat(0x4b4f63, 0.5, 0.15);
      const armor = isStalker ? skin : new THREE.MeshStandardMaterial({ color: isBoss ? 0x2a1426 : 0x1d2030, roughness: 0.35, metalness: 0.75 });
      const rig = this._buildHumanoid({
        top: armor,
        sleeve: isStalker ? skin : this._mat(0x2a2d3d, 0.4, 0.6),
        forearm: skin,
        pants: isStalker ? skin : this._mat(0x262938, 0.4, 0.6),
        boots: isStalker ? skin : this._mat(0x15171f, 0.4, 0.7),
        skin,
        hands: skin,
        alienHead: true,
        eyes: new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.05, metalness: 0.9, emissive: isBoss ? 0x330008 : 0x001014 }),
        torsoW: isBoss ? 0.56 : 0.4,
        torsoH: 0.66,
        torsoD: 0.24,
        armW: 0.1,
        armLen: isStalker ? 0.66 : 0.56,
        legW: 0.14,
        claws: isStalker ? this._mat(0xd9d3ff, 0.2, 0.7) : null,
        handStyle: isStalker ? 'claw' : 'grip'
      });
      // 발광 장갑 라인
      if (!isStalker) {
        for (const lx of [-0.12, 0.12]) {
          const strip = new THREE.Mesh(this._box(0.025, 0.42, 0.01), glow);
          strip.position.set(lx, 0.25, -0.13);
          rig.upper.add(strip);
        }
        const core = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), glow);
        core.position.set(0, 0.38, -0.131);
        core.rotation.y = Math.PI;
        rig.upper.add(core);
      }
      let weaponMesh = null;
      let flash = null;
      if (!isStalker) {
        weaponMesh = new THREE.Group();
        const gun = new THREE.Mesh(this._box(0.07, 0.1, 0.62), this._mat(0x232636, 0.3, 0.8));
        gun.position.z = -0.1;
        const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 10).rotateX(Math.PI / 2), glow);
        coil.position.set(0, 0.07, -0.18);
        const prong1 = new THREE.Mesh(this._box(0.02, 0.02, 0.2), this._mat(0x9aa0b8, 0.3, 0.9));
        prong1.position.set(0.03, 0, -0.5);
        const prong2 = prong1.clone();
        prong2.position.x = -0.03;
        weaponMesh.add(gun, coil, prong1, prong2);
        weaponMesh.position.set(0.12, 0.28, -0.3);
        if (isBoss) weaponMesh.scale.setScalar(1.4);
        rig.upper.add(weaponMesh);
        this._reachArm(rig, 1, new V3(0.12, 0.2, -0.22), new V3(0.35, -1, 0.2));
        this._reachArm(rig, -1, new V3(0.11, 0.24, -0.52), new V3(-0.3, -1, 0.05));
        flash = new THREE.Mesh(this.boltGlowGeo, this._basic(isBoss ? 0xff4d7a : 0x5dffb0, { transparent: true, opacity: 0.85, depthWrite: false }));
        flash.position.set(0.16, 0.28, -0.72);
        flash.visible = false;
        rig.upper.add(flash);
      } else {
        rig.upper.rotation.x = -0.35;
        rig.armL.rotation.x = 0.9;
        rig.armR.rotation.x = 0.9;
      }
      if (isBoss) {
        rig.group.scale.setScalar(2.1);
        for (let i = 0; i < 5; i++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 6), glow);
          spike.position.set((i - 2) * 0.06, 0.4, 0.02);
          spike.rotation.z = (i - 2) * -0.25;
          rig.headGroup.add(spike);
        }
      } else {
        rig.group.scale.setScalar(isStalker ? 1.0 : 1.1);
      }
      this._spawnBeam(x, y, z, isBoss ? 0xff3b6b : 0x6ee7ff, isBoss ? 3 : 1.1);

      const w1 = waveNum - 1;
      const maxHp = isBoss ? 3200 + w1 * 200 : isStalker ? 95 + w1 * 8 : 130 + w1 * 12;
      return this._registerEnemy(rig, x, y, z, {
        kind: 'alien', role, maxHp, weaponMesh, flash,
        melee: isStalker,
        speed: isStalker ? 7.2 : 0,
        meleeRange: 1.6,
        meleeDmg: [12, 17],
        meleeCd: 0.9,
        limp: 1,
        shield: isStalker ? 0 : isBoss ? 600 : 40,
        shieldMax: isStalker ? 0 : isBoss ? 600 : 40,
        mag: isBoss ? 999 : 24,
        magMax: isBoss ? 999 : 24,
        noFlinch: isBoss,
        bodyMul: 1,
        bloodColor: 0x0f8f6a
      });
    }

    _spawnDrone(x, y, z, waveNum) {
      const group = new THREE.Group();
      const body = new THREE.Group();
      group.add(body);
      const hull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), this._mat(0x3a3f52, 0.25, 0.85));
      hull.scale.y = 0.7;
      hull.castShadow = true;
      body.add(hull);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 8, 24), this._mat(0x1d2030, 0.3, 0.8));
      ring.rotation.x = Math.PI / 2;
      body.add(ring);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), this._basic(0xff2d6f));
      eye.position.set(0, -0.05, -0.36);
      body.add(eye);
      const rotors = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const arm = new THREE.Mesh(this._box(0.06, 0.04, 0.5), this._mat(0x1d2030, 0.3, 0.8));
        arm.position.set(Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55);
        arm.rotation.y = -a;
        body.add(arm);
        const rotor = new THREE.Mesh(this._box(0.42, 0.01, 0.05), this._basic(0x9ca3af, { transparent: true, opacity: 0.55 }));
        rotor.position.set(Math.cos(a) * 0.78, 0.14, Math.sin(a) * 0.78);
        body.add(rotor);
        rotors.push(rotor);
      }
      const underGlow = new THREE.Mesh(new THREE.CircleGeometry(0.22, 14), this._basic(0x22e5ff));
      underGlow.rotation.x = Math.PI / 2;
      underGlow.position.y = -0.3;
      body.add(underGlow);
      const flash = new THREE.Mesh(this.boltGlowGeo, this._basic(0xff6b9a, { transparent: true, opacity: 0.85, depthWrite: false }));
      flash.position.set(0, -0.05, -0.55);
      flash.visible = false;
      body.add(flash);
      this._spawnBeam(x, y, z, 0xff6b9a, 0.8);

      const maxHp = 80 + (waveNum - 1) * 8;
      const rig = { group, body, torso: hull, torsoMat: hull.material, head: eye, helmet: null, legMeshes: [], armMeshes: [] };
      const e = this._registerEnemy(rig, x, y + 7, z, {
        kind: 'alien', role: 'drone', maxHp, flash, flying: true, rotors,
        hoverAlt: 6 + Math.random() * 4, orbitSign: Math.random() < 0.5 ? 1 : -1, orbitR: 14 + Math.random() * 8,
        bodyMul: 1, noFlinch: true, bloodColor: 0x0f8f6a
      });
      return e;
    }

    _spawnBeam(x, y, z, color, scale = 1) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9 * scale, 1.3 * scale, 70, 16, 1, true),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      mesh.position.set(x, y + 35, z);
      this.scene.add(mesh);
      this.fx.push({ mesh, life: 1.8, maxLife: 1.8, type: 'beam' });
    }

    // =====================================================================
    // 피해 처리
    //   hit = { dir: 탄도 방향(Vector3), zone, explosive, origin, point }
    // =====================================================================
    damageEnemy(enemy, damage, hit = null) {
      if (!enemy.alive) return false;
      hit = hit || {};
      // 온라인 참가자: 적은 방장 컴퓨터가 관리 → 피해는 방장에게 보내고 여기선 맞은 반응만
      if (this.puppet && !hit.fromNet) {
        if (this.onPuppetHit) this.onPuppetHit(enemy, damage, hit);
        enemy.hitFlashTimer = 0.07;
        if (enemy.torsoMat && enemy.torso) enemy.torso.material = this.flashMat;
        return false;
      }
      let dmg = damage;
      if (hit.zone !== 'head' && enemy.bodyMul) dmg *= enemy.bodyMul;

      // 외계인 에너지 실드: 먼저 흡수 후 몇 초 뒤 재충전
      if (enemy.shieldMax > 0 && enemy.shield > 0 && !hit.explosive) {
        const absorbed = Math.min(enemy.shield, dmg * 0.8);
        enemy.shield -= absorbed;
        dmg -= absorbed;
        enemy.shieldFlash = 0.12;
      }
      enemy.shieldRegenDelay = 4;

      enemy.hp -= dmg;
      enemy.hitFlashTimer = 0.07;
      if (enemy.torsoMat && enemy.torso) enemy.torso.material = this.flashMat;
      if (!enemy.noFlinch) enemy.flinch = Math.min(1, enemy.flinch + (hit.zone === 'head' ? 0.9 : 0.55));
      if (hit.zone === 'head' && enemy.headGroup) enemy.headSnap = 0.6;
      if (enemy.faType && this.onFaHit) this.onFaHit(enemy, hit, dmg); // 판타지 몬스터 피격 모션 (js/fantasy.js)
      else if (!enemy.flying && window.UrbanFPS.FANTASY) window.UrbanFPS.FANTASY.onMonsterHit(enemy, hit, dmg, this._listener || enemy.group.position); // 모든 모드: 피격 모션

      if (enemy.hp <= 0) {
        enemy.alive = false;
        if (enemy.flash) enemy.flash.visible = false;
        if (enemy.scopeGlint) enemy.scopeGlint.visible = false;
        if (enemy.torso && enemy.torsoMat) enemy.torso.material = enemy.torsoMat;
        this.hitMeshes = this.hitMeshes.filter((m) => m.userData.enemy !== enemy);
        this._startDeath(enemy, { ...hit, damage });
        if (this.onKilled && !this.puppet) this.onKilled(enemy, { ...hit, damage });
        return true;
      }

      if (enemy.kind === 'soldier' && !enemy.isRooftop) {
        if (Math.random() < 0.5) {
          enemy.targetPoint = this._pickNearbyCover(enemy.group.position);
          if (enemy.targetPoint) {
            enemy.tactic = 'cover';
            enemy.tacticTimer = 2.5;
          }
        } else {
          enemy.tactic = 'strafe';
          enemy.strafeSign = -enemy.strafeSign;
          enemy.tacticTimer = 1.2;
        }
      } else if (enemy.kind === 'zombie' && !enemy.noFlinch) {
        // 피격 시 좀비는 잠시 비틀거림
        enemy.stagger = hit.zone === 'head' ? 0.35 : 0.18;
      }
      return false;
    }

    // =====================================================================
    // 현실적인 사망 모션
    // =====================================================================
    _startDeath(e, hit) {
      const pos = e.group.position;
      const facing = e.group.rotation.y;
      let wx;
      let wz;
      if (hit.dir) {
        wx = hit.dir.x; wz = hit.dir.z;
      } else if (hit.origin) {
        wx = pos.x - hit.origin.x; wz = pos.z - hit.origin.z;
      } else {
        const a = Math.random() * Math.PI * 2;
        wx = Math.cos(a); wz = Math.sin(a);
      }
      const wl = Math.hypot(wx, wz) || 1;
      wx /= wl; wz /= wl;

      const d = {
        t: 0,
        type: hit.explosive ? 'blast' : hit.zone === 'head' ? 'crumple' : hit.zone === 'limb' ? 'buckle' : 'shot',
        theta: 0,
        omega: 0,
        buckle: 0,
        landed: false,
        lifetime: e.kind === 'zombie' ? 16 : 14,
        sink: 0,
        vel: new V3(),
        spin: 0,
        armX: [0.2 + Math.random() * 2.2, 0.2 + Math.random() * 2.2],
        armZ: [-(0.3 + Math.random() * 1.0), 0.3 + Math.random() * 1.0],
        elbow: [0.1 + Math.random() * 0.9, 0.1 + Math.random() * 0.9],
        headX: (Math.random() - 0.5) * 1.1,
        headZ: (Math.random() - 0.5) * 0.9,
        maxTheta: Math.PI / 2 - 0.02 + Math.random() * 0.03,
        legSpread: (Math.random() - 0.5) * 0.5
      };

      // 낙하 방향: 총알이 날아온 방향으로 밀려 넘어짐 (약간의 무작위)
      let fx = wx;
      let fz = wz;
      if (d.type === 'crumple') {
        // 헤드샷: 그 자리에서 힘이 풀려 주저앉음 (앞/뒤 무작위)
        const s = Math.random() < 0.55 ? 1 : -1;
        fx = wx * 0.4 * s + (Math.random() - 0.5) * 0.6;
        fz = wz * 0.4 * s + (Math.random() - 0.5) * 0.6;
      } else if (d.type === 'buckle') {
        // 다리 피격: 무너지듯 앞으로 고꾸라짐
        fx = -Math.sin(facing) * 0.7 + wx * 0.5;
        fz = -Math.cos(facing) * 0.7 + wz * 0.5;
      }
      fx += (Math.random() - 0.5) * 0.35;
      fz += (Math.random() - 0.5) * 0.35;
      const fl = Math.hypot(fx, fz) || 1;
      fx /= fl; fz /= fl;
      d.fallWorld = new V3(fx, 0, fz);

      // 로컬 좌표로 변환 → 기울기 회전축 = Y × 낙하방향
      const c = Math.cos(facing);
      const s2 = Math.sin(facing);
      const lx = fx * c - fz * s2;
      const lz = fx * s2 + fz * c;
      d.axis = new V3(lz, 0, -lx).normalize();

      const impulse = Math.min(1, (hit.damage || 60) / 120);
      if (d.type === 'shot') {
        d.stagger = 0.12 + Math.random() * 0.22 * (1 - impulse); // 비틀거림 후 쓰러짐
        d.staggerSpeed = 0.8 + impulse * 1.6;
        d.omega = 0.6 + impulse * 1.6;
        d.theta = 0.05;
        d.buckleTarget = 0.35 + Math.random() * 0.3;
        d.buckleSpeed = 2.5;
      } else if (d.type === 'crumple') {
        d.stagger = 0;
        d.omega = 0.15;
        d.theta = 0.02;
        d.buckleTarget = 1;
        d.buckleSpeed = 7;
      } else if (d.type === 'buckle') {
        d.stagger = 0.08;
        d.staggerSpeed = 0.5;
        d.omega = 0.4;
        d.theta = 0.05;
        d.buckleTarget = 0.85;
        d.buckleSpeed = 4;
      } else {
        // 폭발: 몸이 날아감
        const force = 4 + Math.random() * 3;
        d.vel.set(fx * force, 3.5 + Math.random() * 3, fz * force);
        d.omega = 5 + Math.random() * 5;
        d.theta = 0.1;
        d.buckleTarget = 0.6;
        d.buckleSpeed = 3;
        d.airborne = true;
        d.groundY = pos.y;
      }

      if (e.flying) {
        d.type = 'fall';
        d.vel.set(fx * 2, 0.5, fz * 2);
        d.spin = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 4);
        d.lifetime = 7;
        this._spawnSmokeTrail(pos.clone());
      }
      e.death = d;

      // 무기 낙하: 손에서 놓쳐 바닥으로 떨어짐
      if (e.weaponMesh && e.kind !== 'zombie') {
        const w = e.weaponMesh;
        this.scene.attach(w);
        e.droppedWeapon = {
          mesh: w,
          vel: new V3(fx * 1.2 + (Math.random() - 0.5) * 1.5, 1.2 + Math.random() * 1.4, fz * 1.2 + (Math.random() - 0.5) * 1.5),
          ang: new V3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9),
          resting: false
        };
        e.weaponMesh = null;
      }

      // 사망 비명/신음
      if (e.kind === 'alien') this.audio.playScreech(this._distToListener(pos));
      else if (e.faType && this.monsterSound) this.monsterSound(e, this._distToListener(pos), 'death'); // 판타지 몬스터 (잿빛 전초기지)
      else if (e.kind === 'zombie' && Math.random() < 0.5) this.audio.playGroan(this._distToListener(pos), e.role === 'brute');

      // 시신 수 제한 (성능): 오래된 시신부터 빠르게 정리
      const corpses = this.enemies.filter((x) => !x.alive && x.death && x.death.sink === 0);
      if (corpses.length > 45) {
        for (let i = 0; i < corpses.length - 45; i++) corpses[i].death.lifetime = Math.min(corpses[i].death.lifetime, corpses[i].death.t + 0.5);
      }
    }

    _distToListener(pos) {
      return this._listener ? pos.distanceTo(this._listener) : 30;
    }

    _updateDeath(e, dt) {
      const d = e.death;
      d.t += dt;
      const pos = e.group.position;

      if (d.type === 'fall') {
        // 드론 추락: 회전하며 떨어지다 지면 충돌 시 폭발
        if (!d.landed) {
          d.vel.y -= G * dt;
          pos.addScaledVector(d.vel, dt);
          e.group.rotation.y += d.spin * dt;
          e.body.rotation.x += d.spin * 0.4 * dt;
          const gy = this.map.getGroundHeightAt(pos.x, pos.z, pos.y);
          if (pos.y <= gy + 0.3) {
            pos.y = gy + 0.3;
            d.landed = true;
            this._explosionVisual(pos.clone(), 0xff7a1a, 0.7);
            this.audio.playExplosion(this._distToListener(pos), pos);
          }
          if (Math.random() < 0.5) this._spawnSmokeTrail(pos.clone());
        }
      } else {
        // 1) 비틀거림 (총격으로 뒤로 밀리는 걸음)
        if (d.stagger > 0) {
          d.stagger -= dt;
          pos.x += d.fallWorld.x * d.staggerSpeed * dt;
          pos.z += d.fallWorld.z * d.staggerSpeed * dt;
          this.map.resolveCircleCollision(pos, 0.4, 1.7, pos.y);
        }

        // 2) 폭발로 날아가는 몸
        if (d.airborne) {
          d.vel.y -= G * dt;
          pos.addScaledVector(d.vel, dt);
          this.map.resolveCircleCollision(pos, 0.4, 1.0, pos.y);
          const gy = this.map.getGroundHeightAt(pos.x, pos.z, pos.y + 0.5);
          if (pos.y <= gy && d.vel.y < 0) {
            pos.y = gy;
            d.airborne = false;
            this.audio.playBodyFall(this._distToListener(pos));
          }
        }

        // 3) 쓰러지는 막대 물리: θ'' = (3g / 2L)·sinθ  (무릎이 꺾일수록 유효 길이 감소 → 빨리 쓰러짐)
        if (d.stagger <= 0 || d.type === 'crumple') {
          if (!d.rested) {
            const L = 1.75 * (1 - d.buckle * 0.45);
            if (!d.airborne) d.omega += (1.5 * G / L) * Math.sin(Math.max(0.03, d.theta)) * dt;
            d.omega *= Math.max(0, 1 - dt * 0.4);
            d.theta += d.omega * dt;
            if (d.theta >= d.maxTheta) {
              d.theta = d.maxTheta;
              if (Math.abs(d.omega) > 1.0 && !d.airborne) {
                d.omega = -Math.abs(d.omega) * 0.18; // 바닥에 부딪혀 살짝 튕김
                if (!d.landed) {
                  d.landed = true;
                  this.audio.playBodyFall(this._distToListener(pos));
                  this._spawnBloodPool(e);
                }
              } else if (!d.airborne) {
                d.omega = 0;
                d.rested = true;
                if (!d.landed) { d.landed = true; this._spawnBloodPool(e); }
              }
            }
          }
        }

        // 4) 다리 풀림 / 팔·머리 늘어짐
        d.buckle += (d.buckleTarget - d.buckle) * Math.min(1, dt * d.buckleSpeed);
        const lie = Math.sin(Math.min(Math.PI / 2, d.theta));
        if (e.legL) {
          const bk = d.buckle * (1 - lie * 0.75);
          e.legL.rotation.x = bk * 1.2 + d.legSpread * lie;
          e.legR.rotation.x = bk * 1.05 - d.legSpread * lie;
          e.legL.rotation.z = -0.12 * lie;
          e.legR.rotation.z = 0.15 * lie;
          e.kneeL.rotation.x = -bk * 1.9 - lie * 0.25;
          e.kneeR.rotation.x = -bk * 1.6 - lie * 0.4;
          e.upper.rotation.x = THREE.MathUtils.lerp(e.upper.rotation.x, -d.buckle * 0.35 * (1 - lie), Math.min(1, dt * 6));
          e.upper.rotation.z *= Math.max(0, 1 - dt * 4);
          const k = Math.min(1, dt * 5);
          e.armL.rotation.x = THREE.MathUtils.lerp(e.armL.rotation.x, d.armX[0], k);
          e.armR.rotation.x = THREE.MathUtils.lerp(e.armR.rotation.x, d.armX[1], k);
          e.armL.rotation.z = THREE.MathUtils.lerp(e.armL.rotation.z, d.armZ[0], k);
          e.armR.rotation.z = THREE.MathUtils.lerp(e.armR.rotation.z, d.armZ[1], k);
          e.armL.rotation.y *= 1 - k;
          e.armR.rotation.y *= 1 - k;
          // 팔꿈치 힘이 풀림
          if (e.elbowL) {
            e.elbowL.rotation.x = THREE.MathUtils.lerp(e.elbowL.rotation.x, d.elbow[0], k);
            e.elbowR.rotation.x = THREE.MathUtils.lerp(e.elbowR.rotation.x, d.elbow[1], k);
          }
          e.headGroup.rotation.x = THREE.MathUtils.lerp(e.headGroup.rotation.x, d.headX, k);
          e.headGroup.rotation.z = THREE.MathUtils.lerp(e.headGroup.rotation.z, d.headZ, k);
        }
        e.body.quaternion.setFromAxisAngle(d.axis, d.theta);
        // 무릎이 꺾이면 몸이 내려앉고, 완전히 누우면 몸 두께만큼 지면 위로
        e.body.position.y = -d.buckle * 0.4 * (1 - lie) + 0.12 * lie;
      }

      // 떨어진 무기 물리
      const dw = e.droppedWeapon;
      if (dw && !dw.resting) {
        dw.vel.y -= G * dt;
        dw.mesh.position.addScaledVector(dw.vel, dt);
        dw.mesh.rotation.x += dw.ang.x * dt;
        dw.mesh.rotation.y += dw.ang.y * dt;
        dw.mesh.rotation.z += dw.ang.z * dt;
        const gy = this.map.getGroundHeightAt(dw.mesh.position.x, dw.mesh.position.z, dw.mesh.position.y + 0.3);
        if (dw.mesh.position.y <= gy + 0.05) {
          dw.mesh.position.y = gy + 0.05;
          if (Math.abs(dw.vel.y) > 1.5) {
            dw.vel.y = Math.abs(dw.vel.y) * 0.25;
            dw.vel.x *= 0.5; dw.vel.z *= 0.5;
            dw.ang.multiplyScalar(0.4);
          } else {
            dw.resting = true;
            dw.mesh.rotation.set(0, dw.mesh.rotation.y, Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1));
          }
        }
      }

      // 시신 정리: 일정 시간 후 땅속으로 서서히 가라앉음
      if (d.t > d.lifetime) {
        d.sink += dt;
        pos.y -= dt * 0.35;
        if (dw) dw.mesh.position.y -= dt * 0.35;
        if (d.sink > 2.2) return true;
      }
      return false;
    }

    _spawnBloodPool(e) {
      // 사망 시 바닥에 피가 고임 (모든 모드)
      if (this.deathBlood === false || e.flying || e.bloodPool || e.faType === 'skeleton') return;
      const tp = new V3();
      (e.torso || e.group).getWorldPosition(tp);
      const gy = this.map.getGroundHeightAt(tp.x, tp.z, tp.y + 0.3);
      if (Math.abs(tp.y - gy) > 1.2) return;
      const mat = new THREE.MeshStandardMaterial({
        color: e.bloodColor || 0x4a0505, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
      });
      const mesh = new THREE.Mesh(this.poolGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(tp.x, gy + 0.015, tp.z);
      mesh.scale.setScalar(0.05);
      this.scene.add(mesh);
      const pool = { mesh, t: 0, maxR: 0.55 + Math.random() * 0.45, owner: e };
      this.bloodPools.push(pool);
      e.bloodPool = pool;
      if (this.bloodPools.length > 50) {
        const old = this.bloodPools.shift();
        this.scene.remove(old.mesh);
        old.mesh.material.dispose();
      }
    }

    _spawnSmokeTrail(pos) {
      const puff = new THREE.Mesh(this.puffGeo, new THREE.MeshBasicMaterial({ color: 0x2b2b30, transparent: true, opacity: 0.55, depthWrite: false }));
      puff.position.copy(pos);
      this.scene.add(puff);
      this.smokePuffs.push({ mesh: puff, life: 1.6, maxLife: 1.6 });
    }

    _explosionVisual(pos, color, scale = 1) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.9 * scale, 14, 12),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false })
      );
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.blasts.push({ mesh, light: null, life: 0.45, maxLife: 0.45 });
      for (let k = 0; k < 6; k++) {
        const puff = new THREE.Mesh(this.puffGeo, new THREE.MeshBasicMaterial({ color: 0x3f3f46, transparent: true, opacity: 0.6, depthWrite: false }));
        puff.position.copy(pos).add(new V3((Math.random() - 0.5) * 2 * scale, Math.random() * 1.2 * scale, (Math.random() - 0.5) * 2 * scale));
        this.scene.add(puff);
        this.smokePuffs.push({ mesh: puff, life: 2.0, maxLife: 2.0 });
      }
    }

    _pickNearbyCover(pos) {
      let best = null;
      let bestScore = Infinity;
      for (const c of this.map.coverPoints) {
        if (Math.abs((c.y || 0) - pos.y) > 1.5) continue;
        const d = Math.hypot(c.x - pos.x, c.z - pos.z);
        if (d > 3 && d < 26 && d < bestScore) {
          bestScore = d;
          best = {
            x: c.x + (Math.random() > 0.5 ? c.radius : -c.radius) * 0.8,
            z: c.z + (Math.random() > 0.5 ? c.radius : -c.radius) * 0.8
          };
        }
      }
      return best;
    }

    _hasLineOfSight(fromPos, toPos, throwables) {
      if (throwables && throwables.isLineBlockedBySmoke(fromPos, toPos)) return false;
      return !this.map.isSegmentBlocked(fromPos, toPos);
    }

    // =====================================================================
    // RPG-7 로켓 / 플라즈마 탄
    // =====================================================================
    _launchRocket(origin, aimPoint, dist, shooterPos, waveNum) {
      const dir = new V3().subVectors(aimPoint, origin).normalize();
      const spread = Math.max(0.004, 0.009 + dist * 0.0003 - Math.min(0.005, waveNum * 0.0005));
      dir.x += (Math.random() - 0.5) * spread * 2;
      dir.y += (Math.random() - 0.5) * spread * 1.2;
      dir.z += (Math.random() - 0.5) * spread * 2;
      dir.normalize();
      if (this.onFx) this.onFx({ k: 'rk', o: origin, d: dir });
      this._spawnRocketVisual(origin, dir, shooterPos);
    }

    // 로켓 생성 (방장 계산 결과를 참가자 화면에서 재생할 때도 사용)
    _spawnRocketVisual(origin, dir, shooterPos) {
      const mesh = window.UrbanFPS.createRocketMesh();
      mesh.position.copy(origin);
      mesh.lookAt(origin.clone().sub(dir));
      this.scene.add(mesh);
      this.rockets.push({ mesh, dir: dir.clone(), speed: 52, life: 3.2, shooterPos: shooterPos || origin.clone(), puffTimer: 0 });
    }

    _fireBolt(origin, aimPoint, opts) {
      const dir = new V3().subVectors(aimPoint, origin).normalize();
      const sp = (opts.spread || 0.02) / this.diff.acc;
      dir.x += (Math.random() - 0.5) * sp * 2;
      dir.y += (Math.random() - 0.5) * sp * 1.4;
      dir.z += (Math.random() - 0.5) * sp * 2;
      dir.normalize();
      if (this.onFx) this.onFx({ k: 'bo', o: origin, d: dir, c: opts.color || 0x5dffb0, sp: opts.speed || 36, big: opts.big ? 1 : 0, sl: opts.splash || 0, dm: opts.damage || 12 });
      this._spawnBoltVisual(origin, dir, opts);
    }

    _spawnBoltVisual(origin, dir, opts) {
      const color = opts.color || 0x5dffb0;
      const mesh = new THREE.Group();
      const core = new THREE.Mesh(this.boltGeo, this._basic(0xffffff));
      const glow = new THREE.Mesh(this.boltGlowGeo, this._basic(color, { transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.12, 0.9, 6).rotateX(Math.PI / 2), this._basic(color, { transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
      tail.position.z = 0.45;
      mesh.add(core, glow, tail);
      if (opts.big) mesh.scale.setScalar(2.4);
      mesh.position.copy(origin);
      mesh.lookAt(origin.clone().sub(dir));
      this.scene.add(mesh);
      this.bolts.push({
        mesh, dir, speed: opts.speed || 36, life: 3, damage: opts.damage || 12, shooterPos: opts.shooterPos,
        splash: opts.splash || 0, color, gravity: opts.gravity || 0, vy: 0
      });
    }

    // =====================================================================
    // 외계인 레일건: 짧게 충전(총구가 밝아짐) → 즉시 명중하는 전자기 광선
    //  날아오는 탄이 아니라 순간적으로 꽂히는 광선. 충전 중에 엄폐하면 피할 수 있음
    // =====================================================================
    _queueRail(e, muzzle, chosen, opts, playerPos) {
      const pos = e.group.position;
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), this._basic(opts.color || 0x7df9ff, { transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.position.copy(muzzle);
      glow.scale.setScalar(0.2);
      this.scene.add(glow);
      const charge = opts.charge || 0.25;
      if (this.audio.playRailCharge) this.audio.playRailCharge(pos.distanceTo(playerPos), pos, charge);
      if (!this.pendingRails) this.pendingRails = [];
      this.pendingRails.push({
        e, glow, t: charge, max: charge, opts, muzzleLocal: opts.muzzleLocal || null,
        target: chosen.type === 'player' ? { type: 'player' } : { type: 'ally', ally: chosen.ally },
        hit: Math.random() < opts.acc
      });
    }

    _updateRails(dt, playerPos, playerDowned, onPlayerHit, onAllyHit) {
      if (this.pendingRails && this.pendingRails.length) {
        for (let i = this.pendingRails.length - 1; i >= 0; i--) {
          const r = this.pendingRails[i];
          r.t -= dt;
          const e = r.e;
          // 총구를 따라다니며 점점 커지는 충전 광구
          if (e.alive && r.muzzleLocal) {
            e.group.updateMatrixWorld(true);
            r.glow.position.copy(r.muzzleLocal.clone().applyMatrix4(e.group.matrixWorld));
          } else if (e.alive && e.flying) {
            r.glow.position.set(e.group.position.x, e.group.position.y - 0.1, e.group.position.z);
          }
          const k = 1 - Math.max(0, r.t) / r.max;
          r.glow.scale.setScalar(0.2 + k * (r.opts.big ? 2.4 : 1.2));
          if (r.t > 0) continue;
          this.pendingRails.splice(i, 1);
          this.scene.remove(r.glow);
          r.glow.material.dispose();
          if (!e.alive) continue;
          const origin = r.glow.position.clone();
          let eye;
          let ally = null;
          if (r.target.type === 'player') {
            if (playerDowned) continue;
            eye = new V3(playerPos.x, playerPos.y - 0.25, playerPos.z);
          } else {
            ally = r.target.ally;
            if (!ally.alive || ally.downed) continue;
            const ap = ally.group.position;
            eye = new V3(ap.x, ap.y + 1.3, ap.z);
          }
          const dir = new V3().subVectors(eye, origin);
          const dist = dir.length();
          dir.normalize();
          if (!r.hit) {
            // 빗나감: 목표 옆으로 비껴감
            const side = new V3(-dir.z, 0, dir.x).normalize();
            dir.addScaledVector(side, (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 1.2) / Math.max(4, dist));
            dir.y += (Math.random() - 0.4) * 0.8 / Math.max(4, dist);
            dir.normalize();
          }
          const wall = this.map.raycast(origin, dir, 220);
          const wallD = wall ? wall.distance : 220;
          let end = origin.clone().addScaledVector(dir, wallD);
          if (r.hit && wallD + 0.3 >= dist) {
            end = eye.clone();
            if (ally) onAllyHit(ally, r.opts.damage);
            else onPlayerHit(r.opts.damage, e.group.position);
          }
          if (r.opts.splash) {
            this._explodeRocket(end, e.group.position, playerPos, playerDowned, [], onPlayerHit, onAllyHit, { color: r.opts.color, radius: r.opts.splash, damage: r.opts.damage });
          }
          const col = r.opts.color || 0x7df9ff;
          this._spawnRailBeam(origin, end, col, !!r.opts.big);
          if (this.onFx) this.onFx({ k: 'rl', a: origin, b: end, c: col, big: r.opts.big ? 1 : 0 });
          if (this.audio.playRailFire) this.audio.playRailFire(e.group.position.distanceTo(playerPos), e.group.position, !!r.opts.big);
        }
      }
      // 광선 잔상 사라짐
      if (this.railBeams && this.railBeams.length) {
        for (let i = this.railBeams.length - 1; i >= 0; i--) {
          const b = this.railBeams[i];
          b.life -= dt;
          const k = Math.max(0, b.life / b.max);
          b.core.material.opacity = k;
          b.glow.material.opacity = k * 0.55;
          b.glow.scale.x = b.glow.scale.z = 1 + (1 - k) * 2.5;
          for (const ring of b.rings) { ring.material.opacity = k * 0.7; ring.scale.setScalar(1 + (1 - k) * 3); }
          b.flash.material.opacity = k;
          b.flash.scale.setScalar(1 + (1 - k) * 2);
          if (b.life <= 0) {
            this.scene.remove(b.group);
            b.group.traverse((o) => { if (o.material) o.material.dispose(); });
            for (const gm of b.geos) gm.dispose();
            this.railBeams.splice(i, 1);
          }
        }
      }
    }

    // 광선 시각 효과: 흰 핵 + 색 번짐 + 나선 고리 + 명중 섬광
    _spawnRailBeam(a, b, color, big) {
      this._checkNearMiss(a, b, big ? 1.6 : 1.2);
      if (!this.railBeams) this.railBeams = [];
      const group = new THREE.Group();
      const d = new V3().subVectors(b, a);
      const L = Math.max(0.1, d.length());
      const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize());
      const mid = a.clone().addScaledVector(d, 0.5);
      const w = big ? 2.2 : 1;
      const add = (extra) => Object.assign({ transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }, extra);
      const coreGeo = new THREE.CylinderGeometry(0.018 * w, 0.018 * w, L, 6, 1, true);
      const glowGeo = new THREE.CylinderGeometry(0.07 * w, 0.07 * w, L, 8, 1, true);
      const ringGeo = new THREE.TorusGeometry(0.11 * w, 0.012 * w, 4, 12);
      const flashGeo = new THREE.SphereGeometry(0.25 * w, 10, 8);
      const core = new THREE.Mesh(coreGeo, this._basic(0xffffff, add({})));
      const glow = new THREE.Mesh(glowGeo, this._basic(color, add({ opacity: 0.55 })));
      for (const m of [core, glow]) { m.position.copy(mid); m.quaternion.copy(q); group.add(m); }
      const rings = [];
      const n = Math.min(40, Math.floor(L / 1.2));
      const tilt = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2);
      for (let i = 1; i < n; i++) {
        const ring = new THREE.Mesh(ringGeo, this._basic(color, add({ opacity: 0.7 })));
        ring.position.copy(a).addScaledVector(d, i / n);
        ring.quaternion.copy(q).multiply(tilt);
        group.add(ring);
        rings.push(ring);
      }
      const flash = new THREE.Mesh(flashGeo, this._basic(color, add({})));
      flash.position.copy(b);
      group.add(flash);
      this.scene.add(group);
      const life = big ? 0.5 : 0.32;
      this.railBeams.push({ group, core, glow, rings, flash, life, max: life, geos: [coreGeo, glowGeo, ringGeo, flashGeo] });
    }

    _updateBolts(dt, playerPos, playerDowned, allies, onPlayerHit, onAllyHit) {
      const pTarget = new V3(playerPos.x, playerPos.y - 0.6, playerPos.z);
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const b = this.bolts[i];
        b.life -= dt;
        if (b.gravity) {
          b.dir.y -= b.gravity * dt;
          b.dir.normalize();
        }
        const step = b.speed * dt;
        const p = b.mesh.position;
        const next = p.clone().addScaledVector(b.dir, step);
        let hitPoint = null;
        const env = this.map.raycast(p, b.dir, step + 0.1);
        if (env) hitPoint = env.point;
        const seg = new THREE.Line3(p, next);
        const tmp = new V3();
        if (!hitPoint && !playerDowned) {
          seg.closestPointToPoint(pTarget, true, tmp);
          if (tmp.distanceTo(pTarget) < (b.splash ? 1.2 : 0.75)) {
            hitPoint = tmp.clone();
            if (!b.splash) onPlayerHit(b.damage, b.shooterPos);
          }
        }
        if (!hitPoint) {
          for (const a of allies) {
            if (!a.alive || a.downed) continue;
            const ap = new V3(a.group.position.x, a.group.position.y + 1.0, a.group.position.z);
            seg.closestPointToPoint(ap, true, tmp);
            if (tmp.distanceTo(ap) < 0.75) {
              hitPoint = tmp.clone();
              if (!b.splash) onAllyHit(a, b.damage);
              break;
            }
          }
        }
        if (!hitPoint && b.life <= 0) hitPoint = p.clone();
        if (hitPoint) {
          if (b.splash) {
            this._explodeRocket(hitPoint, b.shooterPos, playerPos, playerDowned, allies, onPlayerHit, onAllyHit, { color: b.color, radius: b.splash, damage: b.damage });
          } else {
            const flash = new THREE.Mesh(this.boltGlowGeo, this._basic(b.color, { transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
            flash.position.copy(hitPoint);
            this.scene.add(flash);
            this.fx.push({ mesh: flash, life: 0.18, maxLife: 0.18, type: 'pop' });
          }
          this.scene.remove(b.mesh);
          this.bolts.splice(i, 1);
          continue;
        }
        p.copy(next);
        b.mesh.lookAt(p.clone().sub(b.dir));
      }
    }

    _updateRockets(dt, playerPos, playerDowned, allies, onPlayerHit, onAllyHit) {
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.life -= dt;
        const step = r.speed * dt;
        const p = r.mesh.position;
        let explodeAt = null;
        const hit = this.map.raycast(p, r.dir, step + 0.2);
        if (hit) explodeAt = hit.point.clone().addScaledVector(r.dir, -0.25);
        if (!explodeAt) {
          const next = p.clone().addScaledVector(r.dir, step);
          const near = (pt) => new THREE.Line3(p, next).closestPointToPoint(pt, true, new V3()).distanceTo(pt) < 1.6;
          if (!playerDowned && near(new V3(playerPos.x, playerPos.y - 0.5, playerPos.z))) explodeAt = next;
          for (const a of allies) {
            if (!explodeAt && a.alive && !a.downed && near(new V3(a.group.position.x, a.group.position.y + 1.0, a.group.position.z))) explodeAt = next;
          }
        }
        if (!explodeAt && r.life <= 0) explodeAt = p.clone();
        if (explodeAt) {
          this._explodeRocket(explodeAt, r.shooterPos, playerPos, playerDowned, allies, onPlayerHit, onAllyHit);
          this.scene.remove(r.mesh);
          this.rockets.splice(i, 1);
          continue;
        }
        p.addScaledVector(r.dir, step);
        r.dir.y -= 0.012 * dt;
        r.dir.normalize();
        r.mesh.children[2].scale.setScalar(0.8 + Math.random() * 0.5);
        r.puffTimer -= dt;
        if (r.puffTimer <= 0) {
          r.puffTimer = 0.025;
          const puff = new THREE.Mesh(this.puffGeo, new THREE.MeshBasicMaterial({ color: 0xb8b8b8, transparent: true, opacity: 0.5, depthWrite: false }));
          puff.position.copy(p).addScaledVector(r.dir, -0.5);
          this.scene.add(puff);
          this.smokePuffs.push({ mesh: puff, life: 1.3, maxLife: 1.3 });
        }
      }
    }

    _updateEffects(dt) {
      for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
        const s = this.smokePuffs[i];
        s.life -= dt;
        const t = 1 - s.life / s.maxLife;
        s.mesh.scale.setScalar(1 + t * 2.5);
        s.mesh.material.opacity = 0.5 * (1 - t);
        s.mesh.position.y += dt * 0.4;
        if (s.life <= 0) {
          this.scene.remove(s.mesh);
          s.mesh.material.dispose();
          this.smokePuffs.splice(i, 1);
        }
      }
      for (let i = this.blasts.length - 1; i >= 0; i--) {
        const b = this.blasts[i];
        b.life -= dt;
        const t = 1 - b.life / b.maxLife;
        b.mesh.scale.setScalar(1 + t * 9);
        b.mesh.material.opacity = Math.max(0, 0.95 * (1 - t));
        if (b.light) b.light.intensity = Math.max(0, 6 * (1 - t));
        if (b.life <= 0) {
          this.scene.remove(b.mesh);
          if (b.light) this.scene.remove(b.light);
          this.blasts.splice(i, 1);
        }
      }
      for (let i = this.fx.length - 1; i >= 0; i--) {
        const f = this.fx[i];
        f.life -= dt;
        const t = 1 - f.life / f.maxLife;
        if (f.type === 'beam') {
          f.mesh.material.opacity = 0.55 * (1 - t);
          f.mesh.scale.x = f.mesh.scale.z = 1 - t * 0.6;
        } else {
          f.mesh.scale.setScalar(1 + t * 2);
          f.mesh.material.opacity = 0.9 * (1 - t);
        }
        if (f.life <= 0) {
          this.scene.remove(f.mesh);
          this.fx.splice(i, 1);
        }
      }
      for (const p of this.bloodPools) {
        if (p.t < 4) {
          p.t += dt;
          const r = p.maxR * Math.min(1, Math.sqrt(p.t / 4));
          p.mesh.scale.setScalar(Math.max(0.05, r));
        }
      }
    }

    // 연출용 포탄 착탄 (피해 없음): 바다 = 흰 물기둥 / 모래 = 누런 흙기둥
    shellBurst(pos, water, listenerPos) {
      this.audio.playExplosion(listenerPos ? pos.distanceTo(listenerPos) : 60, pos);
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(water ? 0.7 : 1.0, 12, 10),
        new THREE.MeshBasicMaterial({ color: water ? 0xdfe6e8 : 0xff8a2a, transparent: true, opacity: 0.9, depthWrite: false })
      );
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.blasts.push({ mesh, light: null, life: 0.4, maxLife: 0.4 });
      const col = water ? 0xc9d2d4 : 0x8d7f63;
      for (let k = 0; k < (water ? 12 : 9); k++) {
        const puff = new THREE.Mesh(this.puffGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: water ? 0.75 : 0.65, depthWrite: false }));
        const h = water ? k * 0.9 : Math.random() * 2.4;
        puff.position.copy(pos).add(new V3((Math.random() - 0.5) * (water ? 1.6 : 3), h, (Math.random() - 0.5) * (water ? 1.6 : 3)));
        if (water) puff.scale.setScalar(1.3 - k * 0.05);
        this.scene.add(puff);
        this.smokePuffs.push({ mesh: puff, life: water ? 1.6 : 2.4, maxLife: water ? 1.6 : 2.4 });
      }
    }

    _explodeRocket(pos, shooterPos, playerPos, playerDowned, allies, onPlayerHit, onAllyHit, opts = {}) {
      this.audio.playExplosion(pos.distanceTo(playerPos), pos);
      const color = opts.color || 0xff7a1a;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 14, 12),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false })
      );
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.blasts.push({ mesh, light: null, life: 0.45, maxLife: 0.45 });
      for (let k = 0; k < 8; k++) {
        const puff = new THREE.Mesh(this.puffGeo, new THREE.MeshBasicMaterial({ color: 0x3f3f46, transparent: true, opacity: 0.6, depthWrite: false }));
        puff.position.copy(pos).add(new V3((Math.random() - 0.5) * 2.5, Math.random() * 1.5, (Math.random() - 0.5) * 2.5));
        this.scene.add(puff);
        this.smokePuffs.push({ mesh: puff, life: 2.2, maxLife: 2.2 });
      }
      if (this.onExplosion) this.onExplosion(pos);

      const radius = opts.radius || 7.5;
      const base = opts.damage || 80;
      // 플레이어가 지은 구조물에 폭발 피해 (RPG 로켓 · 외계 지휘관의 폭발 구체) — 온라인 참가자는 방장 판정을 따름
      if (this.onStructureBlast && !this.puppet) this.onStructureBlast(pos, radius);
      if (!playerDowned) {
        const d = pos.distanceTo(new V3(playerPos.x, playerPos.y - 0.8, playerPos.z));
        if (d < radius && !this.map.isSegmentBlocked(pos, playerPos)) onPlayerHit(Math.round(base * (1 - d / (radius + 0.5))) + 6, shooterPos);
      }
      for (const a of allies) {
        if (!a.alive || a.downed) continue;
        const ap = new V3(a.group.position.x, a.group.position.y + 1.0, a.group.position.z);
        const d = pos.distanceTo(ap);
        if (d < radius && !this.map.isSegmentBlocked(pos, ap)) onAllyHit(a, Math.round(base * 0.9 * (1 - d / (radius + 0.5))) + 5);
      }
    }

    // 총알이 플레이어 옆을 스쳐 지나갔는지 (맞지 않고 0.35 ~ 2.6m 안으로 통과)
    _checkNearMiss(a, b, power = 1) {
      const P = this._listener;
      if (!P || !this.onNearMiss) return;
      const ab = new V3().subVectors(b, a);
      const L2 = ab.lengthSq();
      if (L2 < 1) return;
      const t = Math.max(0, Math.min(1, new V3().subVectors(P, a).dot(ab) / L2));
      if (t <= 0.02) return; // 플레이어 앞에서 끝난 총알(벽 등)은 제외
      const c = a.clone().addScaledVector(ab, t);
      const d = c.distanceTo(P);
      if (d < 0.35 || d > 2.6) return;
      this.onNearMiss((1 - (d - 0.35) / 2.25) * power, a);
    }

    _spawnTracer(start, end, isSniper, shooter = null) {
      this._checkNearMiss(start, end, isSniper ? 1.4 : 1);
      if (this.onFx) this.onFx({ k: 'tr', a: start, b: end, s: isSniper ? 1 : 0, e: shooter ? shooter.id : null });
      const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
      const mat = new THREE.LineBasicMaterial({ color: isSniper ? 0xff6b4a : 0xffcc66, transparent: true, opacity: 0.78 });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      this.tracers.push({ line, life: isSniper ? 0.12 : 0.08 });
    }

    // =====================================================================
    // 걷기 애니메이션 (관절 리그)
    // =====================================================================
    _animateWalk(e, moving, speed, dt, style = 'soldier') {
      if (!e.legL) return;
      if (moving) {
        const freq = style === 'runner' ? 13 : style === 'walker' ? 4.6 : style === 'stalker' ? 12 : speed > 4 ? 10.5 : 8.5;
        e.walkPhase += dt * freq;
        const s = Math.sin(e.walkPhase);
        const c = Math.cos(e.walkPhase);
        const stride = style === 'runner' || style === 'stalker' ? 0.85 : style === 'walker' ? 0.38 : speed > 4 ? 0.62 : 0.5;
        const limp = e.limp || 1;
        e.legL.rotation.x = s * stride;
        e.legR.rotation.x = -s * stride * limp;
        e.kneeL.rotation.x = -Math.max(0, c) * stride * 1.4;
        e.kneeR.rotation.x = -Math.max(0, -c) * stride * 1.4 * limp;
        e.hips.position.y = e.hipY + Math.abs(s) * 0.035 - (style === 'runner' ? 0.06 : 0);
        if (style === 'walker') {
          e.upper.rotation.z = Math.sin(e.walkPhase * 0.5) * 0.14;
          e.hips.rotation.z = -Math.sin(e.walkPhase * 0.5) * 0.06;
        } else {
          e.upper.rotation.y = s * 0.07;
        }
        if (style === 'runner' || style === 'stalker') {
          if (e.attackT < 0) {
            e.armL.rotation.x = 0.7 - s * 1.0;
            e.armR.rotation.x = 0.7 + s * 1.0;
          }
        } else if (style === 'walker') {
          if (e.attackT < 0) {
            e.armL.rotation.x = 1.35 + Math.sin(e.walkPhase * 1.3) * 0.12;
            e.armR.rotation.x = 1.2 + Math.cos(e.walkPhase * 1.1) * 0.12;
          }
        }
      } else {
        const k = Math.min(1, dt * 8);
        e.legL.rotation.x *= 1 - k;
        e.legR.rotation.x *= 1 - k;
        e.kneeL.rotation.x *= 1 - k;
        e.kneeR.rotation.x *= 1 - k;
        e.hips.position.y += (e.hipY - e.hips.position.y) * k;
      }
    }

    // 피격 시 상체 젖혀짐
    _applyFlinch(e, dt) {
      if (!e.upper) return;
      if (e.flinch > 0) e.flinch = Math.max(0, e.flinch - dt * 3.5);
      if (e.headSnap > 0) {
        e.headSnap = Math.max(0, e.headSnap - dt * 3);
        e.headGroup.rotation.x = e.headSnap * 0.8;
      }
      // 피격 시 상체가 뒤로 젖혀졌다가 기본 자세로 복귀
      const rest = e.kind === 'zombie' ? (e.role === 'runner' ? -0.42 : -0.15) : e.role === 'stalker' ? -0.35 : 0;
      const target = rest + e.flinch * 0.42;
      e.upper.rotation.x += (target - e.upper.rotation.x) * Math.min(1, dt * 14);
    }

    // =====================================================================
    // 메인 업데이트
    // =====================================================================
    update(dt, playerPos, playerDowned, allies, throwables, onPlayerHit, onAllyHit, elapsedTime, waveNum) {
      this._listener = playerPos;
      // 노르망디: 독일군 화력 강화 (플레이어 · 분대원이 받는 모든 피해 ×1.5)
      if (this.map.theme === 'normandy') {
        const k = this.nmDmgMul || 1.5;
        const ph = onPlayerHit;
        const ah = onAllyHit;
        onPlayerHit = (d, ...r) => ph(Math.round(d * k), ...r);
        onAllyHit = (a, d, ...r) => ah(a, Math.round(d * k), ...r);
      }
      for (let i = this.tracers.length - 1; i >= 0; i--) {
        this.tracers[i].life -= dt;
        if (this.tracers[i].life <= 0) {
          this.scene.remove(this.tracers[i].line);
          this.tracers[i].line.geometry.dispose();
          this.tracers.splice(i, 1);
        }
      }
      this.groanCooldown -= dt;

      const playerEye = new V3(playerPos.x, playerPos.y - 0.15, playerPos.z);
      const targets = [];
      if (!playerDowned) targets.push({ type: 'player', eye: playerEye, pos: playerPos });
      for (const a of allies) {
        if (a.alive && !a.downed) {
          targets.push({ type: 'ally', ally: a, pos: a.group.position, eye: new V3(a.group.position.x, a.group.position.y + 1.45, a.group.position.z) });
        }
      }
      this._updateRockets(dt, playerPos, playerDowned, allies, onPlayerHit, onAllyHit);
      this._updateBolts(dt, playerPos, playerDowned, allies, onPlayerHit, onAllyHit);
      this._updateRails(dt, playerPos, playerDowned, onPlayerHit, onAllyHit);
      this._updateEffects(dt);

      // 시신 처리 (타깃이 없어도 계속)
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.alive) continue;
        if (this._updateDeath(e, dt)) {
          this.scene.remove(e.group);
          if (e.droppedWeapon) this.scene.remove(e.droppedWeapon.mesh);
          if (e.bloodPool) {
            this.scene.remove(e.bloodPool.mesh);
            e.bloodPool.mesh.material.dispose();
            this.bloodPools = this.bloodPools.filter((p) => p !== e.bloodPool);
          }
          this.enemies.splice(i, 1);
        }
      }
      if (targets.length === 0) return;

      this.flowTimer = (this.flowTimer || 0) - dt;
      if (this.flowTimer <= 0) {
        this.flowTimer = 0.6;
        this.map.computeFlowField(playerPos.x, playerPos.z);
      }

      const ctx = { dt, playerPos, playerDowned, targets, throwables, onPlayerHit, onAllyHit, elapsedTime, waveNum, allies };

      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.hitFlashTimer > 0) {
          e.hitFlashTimer -= dt;
          if (e.hitFlashTimer <= 0 && e.torso) e.torso.material = e.torsoMat;
        }
        if (e.flashTimer > 0) {
          e.flashTimer -= dt;
          if (e.flashTimer <= 0 && e.flash) { e.flash.visible = false; e.flash.scale.setScalar(1); }
        }
        if (e.shieldMax > 0) {
          e.shieldRegenDelay = (e.shieldRegenDelay || 0) - dt;
          if (e.shieldRegenDelay <= 0) e.shield = Math.min(e.shieldMax, e.shield + e.shieldMax * 0.25 * dt);
        }
        this._applyFlinch(e, dt);

        if (e.flying) this._updateDrone(e, ctx);
        else if (e.melee) this._updateMelee(e, ctx);
        else if (e.stationary) this._updateMG(e, ctx);
        else this._updateShooter(e, ctx);
      }
      this._separateCrowd();
    }

    // =====================================================================
    // 온라인: 방장 → 스냅샷 (살아 있는 적의 종류·위치·방향)
    // =====================================================================
    snapshot() {
      const r = (v) => Math.round(v * 100) / 100;
      const list = [];
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const p = e.group.position;
        list.push([e.id, e.kind, e.role, r(p.x), r(p.y), r(p.z), r(e.group.rotation.y)]);
      }
      return list;
    }

    // 참가자: 스냅샷을 받아 꼭두각시 적을 생성·이동 (AI 계산 없음)
    applySnapshot(list) {
      const seen = new Set();
      this._byId = this._byId || new Map();
      for (const it of list) {
        const [id, kind, role, x, y, z, ry] = it;
        seen.add(id);
        let e = this._byId.get(id);
        if (!e) {
          if (kind === 'zombie') e = this._spawnZombie(x, y, z, 1, role);
          else if (kind === 'alien') e = this._spawnAlien(x, y, z, 1, role);
          else e = this._spawnSoldier(x, y, z, 1, null, role);
          e.id = id;
          e.puppet = true;
          e.group.rotation.y = ry;
          this._byId.set(id, e);
        }
        if (!e.alive) continue;
        e.netTarget = { x, y, z, ry };
        e.netMiss = 0;
      }
      // 스냅샷에서 3번 연속 빠진 적은 사망 처리 (사망 알림을 놓친 경우 대비)
      for (const e of this.enemies) {
        if (!e.alive || !e.puppet || seen.has(e.id)) continue;
        e.netMiss = (e.netMiss || 0) + 1;
        if (e.netMiss >= 3) this.damageEnemy(e, 1e9, { fromNet: true });
      }
    }

    findById(id) {
      if (this._byId && this._byId.has(id)) return this._byId.get(id);
      return this.enemies.find((e) => e.id === id) || null;
    }

    // 참가자 화면 갱신: 보간 이동 · 걷기 애니메이션 · 로켓/플라즈마(시각 효과만) · 시신
    updatePuppets(dt, playerPos) {
      this._listener = playerPos;
      for (let i = this.tracers.length - 1; i >= 0; i--) {
        this.tracers[i].life -= dt;
        if (this.tracers[i].life <= 0) {
          this.scene.remove(this.tracers[i].line);
          this.tracers[i].line.geometry.dispose();
          this.tracers.splice(i, 1);
        }
      }
      const noop = () => {};
      this._updateRockets(dt, playerPos, true, [], noop, noop);
      this._updateBolts(dt, playerPos, true, [], noop, noop);
      this._updateRails(dt, playerPos, true, noop, noop);
      this._updateEffects(dt);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.alive) continue;
        if (this._updateDeath(e, dt)) {
          this.scene.remove(e.group);
          if (e.droppedWeapon) this.scene.remove(e.droppedWeapon.mesh);
          if (this._byId) this._byId.delete(e.id);
          this.enemies.splice(i, 1);
        }
      }
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.hitFlashTimer > 0) {
          e.hitFlashTimer -= dt;
          if (e.hitFlashTimer <= 0 && e.torso) e.torso.material = e.torsoMat;
        }
        if (e.flashTimer > 0) {
          e.flashTimer -= dt;
          if (e.flashTimer <= 0 && e.flash) e.flash.visible = false;
        }
        if (e.rotors) for (const r of e.rotors) r.rotation.y += dt * 40;
        const t = e.netTarget;
        if (!t) continue;
        const p = e.group.position;
        const bx = p.x;
        const bz = p.z;
        const k = Math.min(1, dt * 10);
        p.x += (t.x - p.x) * k;
        p.y += (t.y - p.y) * k;
        p.z += (t.z - p.z) * k;
        let dr = t.ry - e.group.rotation.y;
        dr = Math.atan2(Math.sin(dr), Math.cos(dr));
        e.group.rotation.y += dr * Math.min(1, dt * 12);
        const sp = Math.hypot(p.x - bx, p.z - bz) / Math.max(dt, 1e-4);
        const style = e.role === 'runner' ? 'runner' : e.role === 'walker' || e.role === 'brute' ? 'walker' : e.role === 'stalker' ? 'stalker' : 'soldier';
        this._animateWalk(e, sp > 0.4, sp, dt, style);
        this._applyFlinch(e, dt);
      }
    }

    // 군중 겹침 방지 (좀비 무리가 한 점에 뭉치지 않도록)
    _separateCrowd() {
      const cell = 1.4;
      const grid = new Map();
      for (const e of this.enemies) {
        if (!e.alive || e.flying) continue;
        const k = `${Math.floor(e.group.position.x / cell)},${Math.floor(e.group.position.z / cell)}`;
        let arr = grid.get(k);
        if (!arr) { arr = []; grid.set(k, arr); }
        arr.push(e);
      }
      for (const e of this.enemies) {
        if (!e.alive || e.flying || e.stationary) continue; // 고정 사수는 밀리지 않음
        const p = e.group.position;
        const cx = Math.floor(p.x / cell);
        const cz = Math.floor(p.z / cell);
        const r = e.role === 'brute' || e.role === 'overlord' ? 1.1 : 0.62;
        for (let ox = -1; ox <= 1; ox++) {
          for (let oz = -1; oz <= 1; oz++) {
            const arr = grid.get(`${cx + ox},${cz + oz}`);
            if (!arr) continue;
            for (const o of arr) {
              if (o === e) continue;
              const q = o.group.position;
              if (Math.abs(q.y - p.y) > 1.2) continue;
              const dx = p.x - q.x;
              const dz = p.z - q.z;
              const d2 = dx * dx + dz * dz;
              if (d2 < r * r && d2 > 1e-6) {
                const d = Math.sqrt(d2);
                const push = (r - d) * 0.5;
                p.x += (dx / d) * push;
                p.z += (dz / d) * push;
              }
            }
          }
        }
      }
    }

    _moveEntity(e, moveX, moveZ, speed, dt) {
      const pos = e.group.position;
      const beforeX = pos.x;
      const beforeZ = pos.z;
      pos.x += moveX * speed * dt;
      pos.z += moveZ * speed * dt;
      if (e.isRooftop && e.roofBounds) {
        pos.x = Math.max(e.roofBounds.minX, Math.min(e.roofBounds.maxX, pos.x));
        pos.z = Math.max(e.roofBounds.minZ, Math.min(e.roofBounds.maxZ, pos.z));
      }
      const rad = e.role === 'brute' || e.role === 'overlord' ? 0.75 : 0.48;
      this.map.resolveCircleCollision(pos, rad, 1.75, pos.y);
      if (!e.isRooftop) pos.y = this.map.getGroundHeightAt(pos.x, pos.z, pos.y);
      const moved = Math.hypot(pos.x - beforeX, pos.z - beforeZ);

      // 진척도 감시: 2.5초 동안 1m도 못 움직였으면 갇힌 것 → 탈출 칸으로 이동, 3회 연속이면 빼냄
      if (!e.isRooftop) {
        if (!e.progAnchor) e.progAnchor = { x: pos.x, z: pos.z };
        e.progT = (e.progT || 0) + dt;
        if (e.progT >= 2.5) {
          const disp = Math.hypot(pos.x - e.progAnchor.x, pos.z - e.progAnchor.z);
          if (disp < 1.0) {
            e.stuckLevel = (e.stuckLevel || 0) + 1;
            const cellPos = this.map.findEscapeCell(pos.x, pos.z, e.stuckLevel >= 3 ? 16 : 9);
            if (cellPos && e.stuckLevel >= 3) {
              pos.x = cellPos.x;
              pos.z = cellPos.z;
              pos.y = this.map.getGroundHeightAt(pos.x, pos.z, pos.y + 0.5);
              e.stuckLevel = 0;
              e.stuckTimer = 0;
            } else if (cellPos) {
              const ex = cellPos.x - pos.x;
              const ez = cellPos.z - pos.z;
              const el = Math.hypot(ex, ez) || 1;
              e.stuckDir.x = ex / el;
              e.stuckDir.z = ez / el;
              e.stuckTimer = 1.4;
            }
          } else {
            e.stuckLevel = 0;
          }
          e.progT = 0;
          e.progAnchor.x = pos.x;
          e.progAnchor.z = pos.z;
        }
      }

      if (!e.isRooftop && e.stuckTimer <= 0) {
        if (moved < speed * dt * 0.25) e.stuckCheck += dt;
        else e.stuckCheck = Math.max(0, e.stuckCheck - dt);
        if (e.stuckCheck > 0.45) {
          e.stuckCheck = 0;
          e.stuckTimer = 0.5 + Math.random() * 0.6;
          const s = Math.random() < 0.5 ? 1 : -1;
          e.stuckDir.x = -moveZ * s * 0.9 - moveX * 0.3;
          e.stuckDir.z = moveX * s * 0.9 - moveZ * 0.3;
          e.strafeSign = -e.strafeSign;
        }
      }
    }

    _faceToward(e, x, z, dt, rate = 10) {
      const want = Math.atan2(-x, -z);
      let diff = want - e.group.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      e.group.rotation.y += diff * Math.min(1, dt * rate);
    }

    // ---------- 근접형 (좀비 · 외계 추적자) ----------
    _updateMelee(e, c) {
      const { dt, targets, playerPos } = c;
      const pos = e.group.position;

      // 가장 가까운 대상 (같은 층 우선)
      let chosen = null;
      let bestD = Infinity;
      for (const t of targets) {
        const d = Math.hypot(t.pos.x - pos.x, t.pos.z - pos.z) + Math.abs((t.type === 'player' ? t.pos.y - 1.7 : t.pos.y) - pos.y) * 2;
        if (d < bestD) { bestD = d; chosen = t; }
      }
      const tFeetY = chosen.type === 'player' ? chosen.pos.y - 1.7 : chosen.pos.y;
      const dx = chosen.pos.x - pos.x;
      const dz = chosen.pos.z - pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const sameLevel = Math.abs(tFeetY - pos.y) < 1.3;

      // 신음 소리
      e.groanTimer -= dt;
      if (e.groanTimer <= 0) {
        e.groanTimer = 4 + Math.random() * 8;
        const dp = pos.distanceTo(playerPos);
        if (dp < 35 && this.groanCooldown <= 0) {
          this.groanCooldown = 0.45;
          if (e.faType && this.monsterSound) this.monsterSound(e, dp, 'idle');
          else if (e.kind === 'zombie') this.audio.playGroan(dp, e.role === 'brute');
          else this.audio.playScreech(dp * 1.5);
        }
      }

      // 좀비 아포칼립스: 보거나 소리를 듣기 전에는 추적하지 않고 배회 · 조사 (zsurv.steer)
      if (this.zsurv && e.kind === 'zombie' && this.zsurv.steer(e, c, chosen, dist, sameLevel, dt)) return;

      if (e.attackCooldown > 0) e.attackCooldown -= dt;

      // 공격 진행: 팔을 들어올렸다가 내려침 → 타격 순간 사거리 안이면 피해 (피할 수 있음)
      if (e.attackT >= 0) {
        e.attackT += dt;
        const t = e.attackT;
        const lift = t < 0.3 ? 1.4 + (t / 0.3) * 1.3 : Math.max(0.5, 2.7 - ((t - 0.3) / 0.2) * 2.2);
        e.armL.rotation.x = lift;
        e.armR.rotation.x = lift - 0.1;
        e.upper.rotation.x -= (t > 0.3 ? 0.4 : -0.1) * dt * 4;
        if (!e.attackHitDone && t >= 0.32) {
          e.attackHitDone = true;
          if (dist < e.meleeRange + 0.5 && sameLevel) {
            const dmg = Math.round(e.meleeDmg[0] + Math.random() * (e.meleeDmg[1] - e.meleeDmg[0]));
            this.audio.playMelee(pos.distanceTo(playerPos), pos);
            if (e.faType && this.monsterSound && Math.random() < 0.6) this.monsterSound(e, pos.distanceTo(playerPos), 'attack');
            if (chosen.type === 'player') c.onPlayerHit(dmg, pos);
            else c.onAllyHit(chosen.ally, dmg);
          }
        }
        if (t > 0.55) e.attackT = -1;
        this._faceToward(e, dx, dz, dt, 8);
        this._animateWalk(e, false, 0, dt);
        return;
      }

      if (dist < e.meleeRange && sameLevel && e.attackCooldown <= 0) {
        e.attackT = 0;
        e.attackHitDone = false;
        e.attackCooldown = e.meleeCd;
        return;
      }

      // 비틀거림 (피격)
      if (e.stagger > 0) {
        e.stagger -= dt;
        pos.x -= (dx / dist) * 0.8 * dt;
        pos.z -= (dz / dist) * 0.8 * dt;
        this._animateWalk(e, false, 0, dt);
        return;
      }

      // 이동: 가까우면 직진, 멀면 흐름장(BFS)을 따라 건물을 돌아서 추적
      let moveX;
      let moveZ;
      e.losTimer -= dt;
      if (e.losTimer <= 0) {
        e.losTimer = 0.3 + Math.random() * 0.2;
        e.directChase = dist < 28 && sameLevel && !this.map.isSegmentBlocked(new V3(pos.x, pos.y + 1.2, pos.z), new V3(chosen.pos.x, tFeetY + 1.2, chosen.pos.z));
      }
      if (e.directChase || dist < 3) {
        moveX = dx / dist;
        moveZ = dz / dist;
      } else {
        const flow = this.map.getFlowDirection(pos.x, pos.z);
        if (flow && flow.steps > 1) { moveX = flow.x; moveZ = flow.z; }
        else { moveX = dx / dist; moveZ = dz / dist; }
      }
      if (e.stuckTimer > 0) {
        e.stuckTimer -= dt;
        moveX = e.stuckDir.x;
        moveZ = e.stuckDir.z;
      }
      const sp = e.speed * e.speedJitter * (dist > 70 ? 1.4 : 1);
      this._moveEntity(e, moveX, moveZ, sp, dt);
      this._faceToward(e, moveX, moveZ, dt, 7);
      const style = e.role === 'runner' ? 'runner' : e.role === 'stalker' ? 'stalker' : 'walker';
      this._animateWalk(e, true, sp, dt, style);

      // 외계 추적자: 반투명 위장 일렁임
      if (e.role === 'stalker' && e.torsoMat) e.torsoMat.opacity = 0.35 + Math.abs(Math.sin(c.elapsedTime * 3 + e.walkPhase)) * 0.3;
    }

    // ---------- 외계 드론 ----------
    _updateDrone(e, c) {
      const { dt, targets, playerPos } = c;
      const pos = e.group.position;
      for (const r of e.rotors) r.rotation.y += dt * 40;

      let chosen = targets[0];
      let bestD = Infinity;
      for (const t of targets) {
        const d = Math.hypot(t.pos.x - pos.x, t.pos.z - pos.z);
        if (d < bestD) { bestD = d; chosen = t; }
      }
      const dx = chosen.pos.x - pos.x;
      const dz = chosen.pos.z - pos.z;
      const dist = Math.hypot(dx, dz) || 1;

      // 대상 주변을 선회하며 고도 유지
      let mx;
      let mz;
      if (dist > 45) {
        mx = dx / dist; mz = dz / dist;
      } else {
        const radial = (dist - e.orbitR) / e.orbitR;
        mx = (dx / dist) * radial + (-dz / dist) * e.orbitSign;
        mz = (dz / dist) * radial + (dx / dist) * e.orbitSign;
        const l = Math.hypot(mx, mz) || 1;
        mx /= l; mz /= l;
      }
      e.tacticTimer -= dt;
      if (e.tacticTimer <= 0) {
        e.tacticTimer = 3 + Math.random() * 4;
        if (Math.random() < 0.4) e.orbitSign = -e.orbitSign;
      }
      pos.x += mx * 6.5 * dt;
      pos.z += mz * 6.5 * dt;
      const groundY = this.map.getGroundHeightAt(pos.x, pos.z, pos.y);
      const wantY = Math.max(groundY + 2.5, (chosen.type === 'player' ? chosen.pos.y - 1.7 : chosen.pos.y) + e.hoverAlt) + Math.sin(c.elapsedTime * 1.7 + e.walkPhase) * 0.4;
      pos.y += (wantY - pos.y) * Math.min(1, dt * 1.5);
      this.map.resolveCircleCollision(pos, 0.8, 1.0, pos.y - 0.5);
      e.group.rotation.y = Math.atan2(-dx, -dz);
      e.body.rotation.z = -mx * 0.25 * e.orbitSign;

      e.losTimer -= dt;
      if (e.losTimer <= 0) {
        e.losTimer = 0.3;
        e.canSee = dist < 70 && this._hasLineOfSight(new V3(pos.x, pos.y, pos.z), chosen.eye, c.throwables);
      }
      e.fireCooldown -= dt;
      if (e.canSee && e.fireCooldown <= 0) {
        e.fireCooldown = Math.max(0.9, 1.9 - c.waveNum * 0.06) + Math.random() * 0.8;
        e.lastFiredTime = c.elapsedTime;
        e.flash.visible = true;
        e.flashTimer = 0.08;
        const origin = new V3(pos.x, pos.y - 0.1, pos.z);
        // 드론: 짧게 충전하는 소형 레일건
        this._queueRail(e, origin, chosen, { color: 0xff4d8a, damage: 9 + Math.round(Math.random() * 4), charge: 0.2, acc: Math.min(0.85, Math.max(0.1, (0.55 - dist * 0.005) * this.diff.acc)) }, playerPos);
      }
    }

    // ---------- 담당 구역 / 간격 유지 ----------
    // 목표(플레이어·아군)가 구역 근처(반경 + 30m)에 들어왔는지
    _targetNearZone(e, targets) {
      if (!e.home || !isFinite(e.leash)) return true;
      const r = e.leash + 30;
      for (const t of targets) {
        if (Math.hypot(t.pos.x - e.home.x, t.pos.z - e.home.z) < r) return true;
      }
      return false;
    }

    // 남은 적이 적거나 오래 교전이 없으면 구역을 벗어나 수색 (웨이브가 끝나지 않는 문제 방지)
    _updateHunting(e, now) {
      if (e.hunting || !isFinite(e.leash) || e.guard) return; // guard: 자기 구역만 지킴 (잿빛 전초기지 무법자)
      if (e.spawnT == null) e.spawnT = now;
      if (this._aliveStamp !== now) {
        this._aliveStamp = now;
        let n = 0;
        for (const o of this.enemies) if (o.alive && !o.puppet) n++;
        this._aliveCount = n;
      }
      if (this._aliveCount <= 4 || now - e.spawnT > (e.huntAfter || 200)) e.hunting = true;
    }

    // 구역 반경 밖으로 나가는 이동을 막고, 많이 벗어났으면 되돌아감
    _applyZoneLimit(e, pos, mx, mz) {
      if (e.hunting || !e.home || !isFinite(e.leash)) return { x: mx, z: mz };
      const hx = pos.x - e.home.x;
      const hz = pos.z - e.home.z;
      const hd = Math.hypot(hx, hz);
      if (hd < e.leash * 0.85) return { x: mx, z: mz };
      const ux = hx / hd;
      const uz = hz / hd;
      const out = mx * ux + mz * uz;
      if (out > 0) {
        // 바깥 방향 성분 제거 (경계에서는 옆으로만 이동)
        const k = Math.min(1, (hd - e.leash * 0.85) / (e.leash * 0.15));
        mx -= ux * out * k;
        mz -= uz * out * k;
      }
      if (hd > e.leash) {
        const pull = Math.min(1, (hd - e.leash) / 6);
        mx -= ux * pull;
        mz -= uz * pull;
      }
      return { x: mx, z: mz };
    }

    // 4.5m 안의 다른 적에게서 밀어냄 (0.3초마다 갱신)
    _separation(e, pos, now) {
      if (e.sepT == null || now - e.sepT > 0.3) {
        e.sepT = now;
        let sx = 0;
        let sz = 0;
        for (const o of this.enemies) {
          if (o === e || !o.alive || o.puppet) continue;
          const op = o.group.position;
          const dx = pos.x - op.x;
          const dz = pos.z - op.z;
          if (Math.abs(dx) > 4.5 || Math.abs(dz) > 4.5 || Math.abs(pos.y - op.y) > 2) continue;
          const d = Math.hypot(dx, dz);
          if (d < 4.5 && d > 0.01) {
            const w = (4.5 - d) / 4.5;
            sx += (dx / d) * w;
            sz += (dz / d) * w;
          }
        }
        e.sepX = sx * 1.4;
        e.sepZ = sz * 1.4;
      }
      return e.sepX || e.sepZ ? { x: e.sepX, z: e.sepZ } : null;
    }

    // ---------- MG42 벙커 사수: 고정 위치 · ±70° 선회 · 200발 탄띠 → 긴 재장전 · 마지막 목격 지점에 제압 사격 ----------
    _updateMG(e, c) {
      const { dt, targets, throwables, onPlayerHit, onAllyHit, elapsedTime, playerPos } = c;
      const pos = e.group.position;
      const eye = new V3(pos.x, pos.y + 1.48, pos.z);
      const home = e.mgHome != null ? e.mgHome : Math.PI;
      const ARC = 1.22;
      const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
      const yawTo = (p) => Math.atan2(-(p.x - pos.x), -(p.z - pos.z));
      const inArc = (p) => Math.abs(wrap(yawTo(p) - home)) < ARC;
      this._animateWalk(e, false, 0, dt);
      if (this.mgHold) { e.seeKey = null; e.lastSeen = null; return; } // 연출 중 (상륙정 램프가 내려가기 전)
      e.losTimer -= dt;
      if (e.losTimer <= 0) {
        e.losTimer = 0.18 + Math.random() * 0.1;
        let best = null;
        let bestD = Infinity;
        for (const t of targets) {
          const d = eye.distanceTo(t.eye);
          if (d < 160 && d < bestD && inArc(t.pos) && this._hasLineOfSight(eye, t.eye, throwables)) { bestD = d; best = t; }
        }
        const prev = e.seeKey;
        e.seeKey = best ? (best.type === 'player' ? 'player' : best.ally) : null;
        if (!prev && e.seeKey === 'player' && this.onMG) this.onMG('spot', e);
      }
      let chosen = null;
      if (e.seeKey) {
        chosen = targets.find((t) => (e.seeKey === 'player' ? t.type === 'player' : t.ally === e.seeKey)) || null;
        if (!chosen) e.seeKey = null;
      }
      if (chosen) e.lastSeen = { p: chosen.eye.clone(), t: elapsedTime };
      const suppress = !chosen && e.lastSeen && elapsedTime - e.lastSeen.t < 2.6;
      const aimP = chosen ? chosen.eye : suppress ? e.lastSeen.p : null;
      // 총구 선회 (사계 제한 · 회전 속도 제한)
      const want = aimP ? home + Math.max(-ARC, Math.min(ARC, wrap(yawTo(aimP) - home))) : home + Math.sin(elapsedTime * 0.35) * 0.6;
      const diff = wrap(want - e.mgYaw);
      const maxTurn = (aimP ? 2.2 : 0.5) * dt;
      e.mgYaw = wrap(e.mgYaw + Math.max(-maxTurn, Math.min(maxTurn, diff)));
      e.group.rotation.y = e.mgYaw;

      if (e.reloadTimer > 0) {
        e.reloadTimer -= dt;
        if (e.reloadTimer <= 0) { e.mag = e.magMax; if (this.onMG) this.onMG('ready', e); }
        return;
      }
      e.fireCooldown -= dt;
      if (!aimP || e.fireCooldown > 0 || Math.abs(diff) > 0.12) return;
      if (e.burstRemaining <= 0) e.burstRemaining = 9 + Math.floor(Math.random() * 14);
      e.mag -= 1;
      e.burstRemaining -= 1;
      e.lastFiredTime = elapsedTime;
      e.flash.visible = true;
      e.flash.rotation.z = Math.random() * Math.PI;
      e.flashTimer = 0.04;
      const distToPlayer = pos.distanceTo(playerPos);
      this.audio.playShot('mg42', distToPlayer, pos);
      e.group.updateMatrixWorld(true);
      const muzzleWorld = new V3(0.12, 1.12, -1.3).applyMatrix4(e.group.matrixWorld);
      const dist = eye.distanceTo(aimP);
      let tracerEnd;
      // 멀수록 흩어짐 (100m ≈ 12%, 50m ≈ 23%, 20m ≈ 30%) · 제압 사격은 맞히지 못함
      const acc = chosen ? Math.min(0.45, Math.max(0.05, (0.34 - dist * 0.0022) * this.diff.acc)) : 0;
      if (chosen && Math.random() < acc) {
        tracerEnd = chosen.eye.clone().add(new V3((Math.random() - 0.5) * 0.3, -0.2 - Math.random() * 0.5, (Math.random() - 0.5) * 0.3));
        const dmg = Math.round(9 + Math.random() * 4);
        if (chosen.type === 'player') onPlayerHit(dmg, pos);
        else onAllyHit(chosen.ally, dmg);
      } else {
        const sp = 1.2 + dist * 0.03;
        tracerEnd = aimP.clone().add(new V3((Math.random() - 0.5) * sp * 2, -1.3 - Math.random() * 0.6 + Math.random() * 1.2, (Math.random() - 0.5) * sp * 2));
        tracerEnd.y = Math.max((this.map.terrainY ? this.map.terrainY(tracerEnd.x, tracerEnd.z) : 0) + 0.02, tracerEnd.y);
        if (this.onMG && Math.random() < 0.5) this.onMG('impact', e, tracerEnd);
      }
      this._spawnTracer(muzzleWorld, tracerEnd, false, e);
      if (e.mag <= 0) {
        e.mag = 0;
        e.burstRemaining = 0;
        e.reloadTimer = 7.5; // 탄띠 교체 + 총열 교환
        if (this.onMG) this.onMG('reload', e);
      } else if (e.burstRemaining > 0) e.fireCooldown = 0.05 + Math.random() * 0.015;
      else e.fireCooldown = 0.55 + Math.random() * 0.9;
    }

    // ---------- 사격형 (병사 · 외계인 전투병 · 보스) ----------
    _updateShooter(e, c) {
      const { dt, targets, playerPos, throwables, onPlayerHit, onAllyHit, elapsedTime, waveNum } = c;
      const pos = e.group.position;
      const scale = e.group.scale.y;
      const enemyEye = new V3(pos.x, pos.y + 1.48 * scale, pos.z);
      const isSniper = e.role === 'svd';
      const isRpg = e.role === 'rpg';
      const isBoss = e.role === 'overlord';
      const isAlien = e.kind === 'alien';
      const maxSight = isSniper ? 175 : isRpg ? 110 : isBoss ? 140 : 92;

      e.losTimer -= dt;
      if (e.losTimer <= 0) {
        e.losTimer = 0.18 + Math.random() * 0.14;
        let best = null;
        let bestD = Infinity;
        for (const t of targets) {
          const d = enemyEye.distanceTo(t.eye);
          if (d < maxSight && d < bestD && this._hasLineOfSight(enemyEye, t.eye, throwables)) {
            bestD = d;
            best = t;
          }
        }
        const prev = e.seeKey;
        e.seeKey = best ? (best.type === 'player' ? 'player' : best.ally) : null;
        if (!prev && e.seeKey) e.tacticTimer = 0;
      }
      let chosen = null;
      if (e.seeKey) {
        chosen = targets.find((t) => (e.seeKey === 'player' ? t.type === 'player' : t.ally === e.seeKey)) || null;
        if (!chosen) e.seeKey = null;
      }
      const canSee = !!chosen;
      if (!chosen) chosen = targets[0];
      if (e.scopeGlint) e.scopeGlint.visible = canSee;

      const toTargetX = chosen.pos.x - pos.x;
      const toTargetZ = chosen.pos.z - pos.z;
      const distToTarget = Math.hypot(toTargetX, toTargetZ) || 1;
      const dirTX = toTargetX / distToTarget;
      const dirTZ = toTargetZ / distToTarget;
      const perpX = -dirTZ;
      const perpZ = dirTX;

      let moveX = 0;
      let moveZ = 0;
      let speedMul = 1;
      const baseSpeed = (e.isRooftop ? 2.8 : isBoss ? 2.4 : isSniper ? 3.8 : (4.7 + Math.min(1.6, waveNum * 0.15))) * e.speedJitter;
      e.tacticTimer -= dt;

      if (e.isRooftop) {
        const b = e.roofBounds;
        if (b && (e.tacticTimer <= 0 || !e.patrolPoint)) {
          e.tacticTimer = 0.9 + Math.random() * 1.6;
          e.patrolPoint = { x: b.minX + Math.random() * (b.maxX - b.minX), z: b.minZ + Math.random() * (b.maxZ - b.minZ) };
        }
        if (e.patrolPoint) {
          const px = e.patrolPoint.x - pos.x;
          const pz = e.patrolPoint.z - pos.z;
          const pd = Math.hypot(px, pz);
          if (pd > 0.6) { moveX = px / pd; moveZ = pz / pd; }
        }
        speedMul = canSee ? 0.85 : 1.0;
      } else if (canSee) {
        if (e.tacticTimer <= 0) {
          e.tacticTimer = 0.8 + Math.random() * 1.6;
          e.strafeSign = Math.random() < 0.5 ? 1 : -1;
          const r = Math.random();
          if (isSniper) {
            if (r < 0.3) e.tactic = 'hold';
            else {
              e.tactic = 'relocate';
              e.relocPoint = { x: pos.x + (Math.random() - 0.5) * 24, z: pos.z + (Math.random() - 0.5) * 24 };
              e.tacticTimer = 3 + Math.random() * 2;
            }
          } else if (isBoss) {
            e.tactic = r < 0.6 ? 'advance' : 'strafe';
          } else if (distToTarget > 32) {
            e.tactic = r < 0.5 ? 'advance' : r < 0.85 ? 'flank' : 'strafe';
          } else if (distToTarget < 10) {
            e.tactic = r < 0.45 ? 'strafe' : r < 0.7 ? 'retreat' : 'cover';
          } else {
            e.tactic = r < 0.3 ? 'strafe' : r < 0.6 ? 'flank' : r < 0.82 ? 'cover' : 'advance';
          }
          if (e.tactic === 'cover') {
            e.targetPoint = this._pickNearbyCover(pos);
            if (!e.targetPoint) e.tactic = 'flank';
          }
        }
        switch (e.tactic) {
          case 'advance':
            moveX = dirTX * 0.9 + perpX * 0.25 * e.strafeSign;
            moveZ = dirTZ * 0.9 + perpZ * 0.25 * e.strafeSign;
            break;
          case 'flank':
            moveX = dirTX * 0.55 + perpX * 0.85 * e.strafeSign;
            moveZ = dirTZ * 0.55 + perpZ * 0.85 * e.strafeSign;
            break;
          case 'retreat':
            moveX = -dirTX * 0.7 + perpX * 0.5 * e.strafeSign;
            moveZ = -dirTZ * 0.7 + perpZ * 0.5 * e.strafeSign;
            break;
          case 'cover':
            if (e.targetPoint) {
              const tx = e.targetPoint.x - pos.x;
              const tz = e.targetPoint.z - pos.z;
              const td = Math.hypot(tx, tz);
              if (td < 1.0) { e.targetPoint = null; e.tactic = 'strafe'; }
              else { moveX = tx / td; moveZ = tz / td; }
            }
            break;
          case 'relocate':
            if (e.relocPoint) {
              const tx = e.relocPoint.x - pos.x;
              const tz = e.relocPoint.z - pos.z;
              const td = Math.hypot(tx, tz);
              if (td < 1.2) { e.relocPoint = null; e.tactic = 'hold'; }
              else { moveX = tx / td; moveZ = tz / td; }
            }
            break;
          case 'hold':
            break;
          case 'strafe':
          default:
            moveX = perpX * e.strafeSign;
            moveZ = perpZ * e.strafeSign;
            break;
        }
        speedMul = isSniper ? 0.8 : 0.95;
      } else if (!e.hunting && !this._targetNearZone(e, targets)) {
        // 담당 구역 밖의 적은 쫓지 않고, 구역 안을 천천히 순찰
        e.targetPoint = null;
        if (e.tacticTimer <= 0 || !e.patrolPoint) {
          e.tacticTimer = 3 + Math.random() * 5;
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * e.leash * 0.8;
          e.patrolPoint = { x: e.home.x + Math.cos(a) * r, z: e.home.z + Math.sin(a) * r };
        }
        const px = e.patrolPoint.x - pos.x;
        const pz = e.patrolPoint.z - pos.z;
        const pd = Math.hypot(px, pz);
        if (pd > 1.2) { moveX = px / pd; moveZ = pz / pd; }
        speedMul = 0.5;
      } else {
        e.targetPoint = null;
        const distToPlayer = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
        if (isSniper && distToPlayer < 70) {
          if (e.tacticTimer <= 0 || !e.patrolPoint) {
            e.tacticTimer = 1.2 + Math.random() * 2;
            e.patrolPoint = { x: pos.x + (Math.random() - 0.5) * 18, z: pos.z + (Math.random() - 0.5) * 18 };
          }
          const px = e.patrolPoint.x - pos.x;
          const pz = e.patrolPoint.z - pos.z;
          const pd = Math.hypot(px, pz);
          if (pd > 1) { moveX = px / pd; moveZ = pz / pd; }
          speedMul = 0.8;
        } else {
          const flow = this.map.getFlowDirection(pos.x, pos.z);
          if (flow && flow.steps > 2) {
            moveX = flow.x;
            moveZ = flow.z;
          } else {
            const pd = distToPlayer || 1;
            moveX = (playerPos.x - pos.x) / pd;
            moveZ = (playerPos.z - pos.z) / pd;
          }
          speedMul = distToPlayer > 60 ? 1.25 : 1.05;
        }
      }

      // 몰려다니지 않도록: 구역 경계 제한 + 아군끼리 간격 유지
      if (!e.isRooftop) {
        this._updateHunting(e, elapsedTime);
        const lim = this._applyZoneLimit(e, pos, moveX, moveZ);
        moveX = lim.x; moveZ = lim.z;
        const sep = this._separation(e, pos, elapsedTime);
        if (sep) { moveX += sep.x; moveZ += sep.z; }
      }

      if (e.stuckTimer > 0) {
        e.stuckTimer -= dt;
        moveX = e.stuckDir.x;
        moveZ = e.stuckDir.z;
      }

      const mLen = Math.hypot(moveX, moveZ);
      if (mLen > 0.01) {
        if (mLen > 1) { moveX /= mLen; moveZ /= mLen; }
        const moveSpeed = baseSpeed * speedMul;
        this._moveEntity(e, moveX, moveZ, moveSpeed, dt);
        this._animateWalk(e, true, moveSpeed, dt);
      } else {
        this._animateWalk(e, false, 0, dt);
      }

      if (canSee || mLen < 0.01) {
        e.group.rotation.y = Math.atan2(-toTargetX, -toTargetZ);
      } else {
        this._faceToward(e, moveX, moveZ, dt, 10);
      }

      if (e.reloadTimer > 0) {
        e.reloadTimer -= dt;
        if (e.reloadTimer <= 0) {
          e.mag = e.magMax;
          if (isRpg && e.weaponMesh && e.weaponMesh.userData.warhead) e.weaponMesh.userData.warhead.visible = true;
        }
        return;
      }
      if (!canSee) return;

      e.fireCooldown -= dt;
      if (e.fireCooldown > 0) return;
      const distToPlayer = pos.distanceTo(playerPos);

      if (isAlien) {
        // 외계인 플라즈마 (점사) / 보스는 산탄 일제사격 + 폭발 구체
        e.lastFiredTime = elapsedTime;
        if (e.flash) { e.flash.visible = true; e.flashTimer = 0.07; }
        e.group.updateMatrixWorld(true);
        const muzzle = new V3(0.16, 1.14, -0.75).applyMatrix4(e.group.matrixWorld);
        const aim = chosen.eye.clone().add(new V3(0, -0.25, 0));
        // 명중률: 가까울수록 정확, 멀수록 빗나감 (난이도 반영)
        const railAcc = (base) => Math.min(0.92, Math.max(0.08, (base - distToTarget * 0.0045 + Math.min(0.12, waveNum * 0.012)) * this.diff.acc));
        const ml = new V3(0.16, 1.14, -0.75);
        if (isBoss) {
          // 보스: 굵은 광선 + 착탄 폭발
          this._queueRail(e, muzzle, chosen, { color: 0xff3b6b, damage: 38, splash: 4.5, big: true, charge: 0.6, acc: railAcc(0.8), muzzleLocal: ml }, playerPos);
          e.fireCooldown = Math.max(1.2, 2.2 - waveNum * 0.04) + Math.random() * 0.6;
        } else {
          // 전투병: 단발 레일건 (점사 대신 묵직한 한 발)
          this._queueRail(e, muzzle, chosen, { color: 0x7df9ff, damage: 18 + Math.round(Math.random() * 6), charge: 0.28, acc: railAcc(0.66), muzzleLocal: ml }, playerPos);
          e.mag -= 1;
          if (e.mag <= 0) { e.reloadTimer = 2.6; e.mag = 0; }
          else e.fireCooldown = Math.max(1.0, 2.0 - waveNum * 0.06) + Math.random() * 0.8;
        }
        return;
      }

      if (isRpg) {
        if (distToTarget < 7) {
          e.fireCooldown = 0.6;
        } else {
          e.mag = 0;
          e.lastFiredTime = elapsedTime;
          e.flash.visible = true;
          e.flash.scale.setScalar(2.2);
          e.flashTimer = 0.12;
          if (e.weaponMesh && e.weaponMesh.userData.warhead) e.weaponMesh.userData.warhead.visible = false;
          e.group.updateMatrixWorld(true);
          const muzzleWorld = new V3(0.2, 1.52, -0.9).applyMatrix4(e.group.matrixWorld);
          this._launchRocket(muzzleWorld, chosen.eye.clone().add(new V3(0, -1.15, 0)), distToTarget, pos.clone(), waveNum);
          this.audio.playShot('rpg', distToPlayer, pos);
          e.reloadTimer = Math.max(3.6, 6.0 - waveNum * 0.15) + Math.random() * 1.5;
          e.fireCooldown = 0.8 + Math.random() * 0.6;
        }
      } else if (isSniper) {
        e.mag -= 1;
        e.lastFiredTime = elapsedTime;
        e.flash.visible = true;
        e.flash.rotation.z = Math.random() * Math.PI;
        e.flashTimer = 0.055;
        this.audio.playShot('svd', distToPlayer, pos);
        const muzzleWorld = new V3(0.16, 1.15, -1.25).applyMatrix4(e.group.matrixWorld);
        const acc = Math.min(0.95, Math.max(0.24, 0.62 - distToTarget * 0.0025 + Math.min(0.15, waveNum * 0.015)) * this.diff.acc);
        let tracerEnd;
        if (Math.random() < acc) {
          tracerEnd = chosen.eye.clone().add(new V3(0, -0.15, 0));
          const dmg = Math.round(24 + Math.random() * 10);
          if (chosen.type === 'player') onPlayerHit(dmg, pos);
          else onAllyHit(chosen.ally, dmg);
        } else {
          tracerEnd = chosen.eye.clone().add(new V3((Math.random() - 0.5) * 2.2, (Math.random() - 0.3) * 1.4, (Math.random() - 0.5) * 2.2));
        }
        this._spawnTracer(muzzleWorld, tracerEnd, true, e);
        if (e.mag <= 0) e.reloadTimer = 2.6;
        else e.fireCooldown = Math.max(1.6, 2.7 - waveNum * 0.08) + Math.random() * 0.8;
      } else {
        if (e.burstRemaining <= 0) e.burstRemaining = 2 + Math.floor(Math.random() * ((e.burstMax || 4) - 1));
        e.mag -= 1;
        e.burstRemaining -= 1;
        e.lastFiredTime = elapsedTime;
        e.flash.visible = true;
        e.flash.rotation.z = Math.random() * Math.PI;
        e.flashTimer = 0.05;
        this.audio.playShot(this.map.theme === 'normandy' ? 'kar98k' : 'akm', distToPlayer, pos);
        const muzzleWorld = new V3(0.16, 1.15, -1.03).applyMatrix4(e.group.matrixWorld);
        // AK 소총수: 가까이서는 위협적이지만 멀리서는 잘 못 맞힘 (30m 이후 급격히 감소, 90m 이상은 거의 빗나감)
        const farMul = distToTarget > 30 ? Math.max(0.12, 1 - (distToTarget - 30) / 65) : 1;
        const accuracy = Math.min(0.9, Math.max(0.04, (0.48 - distToTarget * 0.0035 + Math.min(0.16, waveNum * 0.018)) * farMul) * this.diff.acc);
        let tracerEnd;
        if (Math.random() < accuracy) {
          tracerEnd = chosen.eye.clone().add(new V3((Math.random() - 0.5) * 0.2, -0.15, (Math.random() - 0.5) * 0.2));
          const dmg = Math.round((9 + Math.random() * 5) * (e.dmgMul || 1));
          if (chosen.type === 'player') onPlayerHit(dmg, pos);
          else onAllyHit(chosen.ally, dmg);
        } else {
          tracerEnd = chosen.eye.clone().add(new V3((Math.random() - 0.5) * 2.4, (Math.random() - 0.4) * 1.4, (Math.random() - 0.5) * 2.4));
        }
        this._spawnTracer(muzzleWorld, tracerEnd, false, e);
        if (e.mag <= 0) e.reloadTimer = 2.2;
        else if (e.burstRemaining > 0) e.fireCooldown = 0.11;
        else e.fireCooldown = Math.max(0.6, 1.4 - waveNum * 0.06) + Math.random() * 0.7;
      }
    }
  };
})();
