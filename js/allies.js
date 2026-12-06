window.UrbanFPS = window.UrbanFPS || {};

// 둥근 모서리 머리 (0.25 × 0.27 × 0.25, 세로 모서리 반경 0.075) — 대각선 반경 0.15 로 철모 안에 들어감
let _allyHeadGeo = null;
function AllyHeadGeo() {
  if (_allyHeadGeo) return _allyHeadGeo;
  const w = 0.125, r = 0.075;
  const sh = new THREE.Shape();
  sh.moveTo(-w + r, -w);
  sh.lineTo(w - r, -w); sh.quadraticCurveTo(w, -w, w, -w + r);
  sh.lineTo(w, w - r); sh.quadraticCurveTo(w, w, w - r, w);
  sh.lineTo(-w + r, w); sh.quadraticCurveTo(-w, w, -w, w - r);
  sh.lineTo(-w, -w + r); sh.quadraticCurveTo(-w, -w, -w + r, -w);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.27, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.computeBoundingBox();
  const c = new THREE.Vector3(); g.boundingBox.getCenter(c);
  g.translate(-c.x, -c.y, -c.z);
  g.scale(1 / (1 + 0.012 / w), 0.27 / 0.31, 1 / (1 + 0.012 / w));
  g.computeVertexNormals();
  _allyHeadGeo = g;
  return g;
}

// =====================================================================
// 4안 야간투시경 (GPNVG-18 형태) — 헬멧 전면 마운트에 장착
//  반환: { group: 헬멧 마운트 위치에 붙일 그룹, pivot: 접이 회전축, eyepieces: 접안 렌즈(발광) }
//  pivot.rotation.x = 0 → 눈 앞으로 내림 / ≈1.35 → 헬멧 위로 접어 올림
// =====================================================================
window.UrbanFPS.buildQuadNVG = function buildQuadNVG() {
  const body = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.45, metalness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6, metalness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0c1f18, roughness: 0.08, metalness: 0.95 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x4dff7a });
  const group = new THREE.Group();
  // 헬멧 전면 슈라우드(마운트 판)
  const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.016), dark);
  group.add(shroud);
  const pivot = new THREE.Group();
  pivot.position.set(0, -0.006, -0.012);
  group.add(pivot);
  // 마운트 암
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.024), body);
  arm.position.set(0, -0.035, -0.012);
  pivot.add(arm);
  // 브리지 하우징
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.05), body);
  bridge.position.set(0, -0.08, -0.035);
  pivot.add(bridge);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.02, 10).rotateZ(Math.PI / 2), dark);
  knob.position.set(0.082, -0.08, -0.03);
  pivot.add(knob);
  // 튜브 4개 (바깥 두 개는 바깥쪽으로 벌어져 파노라마 시야)
  const tubeGeo = new THREE.CylinderGeometry(0.0165, 0.0175, 0.075, 14).rotateX(Math.PI / 2);
  const lensGeo = new THREE.CircleGeometry(0.014, 14);
  const eyepieces = [];
  [[-0.058, -0.32], [-0.02, 0], [0.02, 0], [0.058, 0.32]].forEach(([x, yaw]) => {
    const t = new THREE.Group();
    t.position.set(x, -0.098, -0.055);
    t.rotation.y = -yaw;
    const tube = new THREE.Mesh(tubeGeo, body);
    t.add(tube);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0168, 0.0025, 6, 14), dark);
    ring.position.z = -0.0375;
    t.add(ring);
    const lens = new THREE.Mesh(lensGeo, glass); // 대물렌즈 (앞)
    lens.position.z = -0.038;
    lens.rotation.y = Math.PI;
    t.add(lens);
    const eye = new THREE.Mesh(lensGeo, glow);   // 접안렌즈 (뒤, 켜지면 녹색 발광)
    eye.position.z = 0.038;
    t.add(eye);
    eyepieces.push(eye);
    pivot.add(t);
  });
  return { group, pivot, eyepieces };
};

window.UrbanFPS.AllyManager = class AllyManager {
  constructor(scene, map, audio) {
    this.scene = scene;
    this.map = map;
    this.audio = audio;
    this.allies = [];
    this.tracers = [];
    this.raycaster = new THREE.Raycaster();
  }

  clearAll() {
    for (const a of this.allies) {
      this.scene.remove(a.group);
      if (a.beacon) this.scene.remove(a.beacon);
    }
    this.allies = [];
    this.rallyPoint = null;
    this.teamPoints = null;
    this.teamHomes = null;
    // 노르망디(1944): 소총 위주라 교전 거리가 짧고 명중률이 낮음
    const ww2 = window.UrbanFPS.MAP_THEME === 'normandy';
    this.engageRange = ww2 ? 58 : 110;
    this.hitBase = ww2 ? 0.24 : 0.45;
    this.hitFalloff = ww2 ? 0.0042 : 0.004;
    this.hitMin = ww2 ? 0.05 : 0.16;
    this.dmgMul = ww2 ? 0.5 : 0.66;
    this.fireExtra = ww2 ? 0.35 : 0;
  }

  // 지도에서 찍은 지점으로 분대 이동 (null = 플레이어 추종으로 복귀)
  setRallyPoint(p) {
    this.teamPoints = null;
    this.rallyPoint = p ? { x: p.x, z: p.z } : null;
    // 집결 지점까지 건물을 돌아가는 경로용 흐름장 (지점이 고정이므로 한 번만 계산)
    if (p) {
      if (!this.rallyField) this.rallyField = this.map.createFlowBuffer();
      if (this.rallyField) this.map.computeFlowField(p.x, p.z, this.rallyField);
    }
  }

  // 조(팀)별 작전 지점: points[i] = i조의 목표. 조마다 경로 흐름장을 따로 계산 → 한곳으로 몰리지 않음
  setTeamRally(points) {
    if (!points || !points.length) { this.setRallyPoint(null); return; }
    this.teamPoints = points.map((p) => ({ x: p.x, z: p.z }));
    this.rallyPoint = {
      x: points.reduce((s, p) => s + p.x, 0) / points.length,
      z: points.reduce((s, p) => s + p.z, 0) / points.length
    };
    if (!this.teamFields) this.teamFields = [];
    points.forEach((p, i) => {
      if (!this.teamFields[i]) this.teamFields[i] = this.map.createFlowBuffer();
      if (this.teamFields[i]) this.map.computeFlowField(p.x, p.z, this.teamFields[i]);
    });
  }

  teamCount() {
    return this.allies.reduce((m, a) => Math.max(m, (a.team || 0) + 1), 1);
  }

  // 부상당한 팀원 치료 (구급상자 사용)
  findNearestInjuredAlly(playerPos, maxDist = 3.2) {
    let best = null;
    let bestD = maxDist;
    for (const a of this.allies) {
      if (!a.alive || a.downed || a.hp >= a.maxHp - 0.5) continue;
      const d = a.group.position.distanceTo(new THREE.Vector3(playerPos.x, a.group.position.y, playerPos.z));
      if (d < bestD) { bestD = d; best = a; }
    }
    return best;
  }

  healAlly(ally, amount) {
    ally.hp = Math.min(ally.maxHp, ally.hp + amount);
  }

  // 열감지: 아군 몸에 체온 발광 (무기 제외)
  setThermal(on) {
    this.thermal = on;
    for (const a of this.allies) {
      const skip = new Set();
      a.weaponMount.traverse((o) => skip.add(o));
      a.group.traverse((o) => {
        if (!o.isMesh || skip.has(o) || !o.material || !o.material.emissive) return;
        const m = o.material;
        if (m.userData.origEmissive === undefined) m.userData.origEmissive = m.emissive.getHex();
        m.emissive.setHex(on ? 0xd6d6d6 : m.userData.origEmissive);
      });
    }
  }

  // 밤이 되면 야간투시경을 내리고, 낮이면 접어 올림
  setNightGear(down) {
    this.nvgDown = down;
  }

  _updateNvg(a, dt) {
    if (!a.nvg) return;
    const target = this.nvgDown && !a.downed ? 0 : 1.35;
    const p = a.nvg.pivot;
    p.rotation.x += (target - p.rotation.x) * Math.min(1, dt * 3);
    const on = p.rotation.x < 0.3;
    for (const ep of a.nvg.eyepieces) ep.visible = on;
  }

  spawnSquad(playerPos) {
    this.clearAll();
    const squadPresets = window.UrbanFPS.MAP_THEME === 'normandy' ? [
      { name: 'ALPHA-1', weapons: ['garand', 'm1911'] },
      { name: 'BRAVO-2', weapons: ['thompson', 'm1911'] },
      { name: 'CHARLIE-3', weapons: ['m1carbine', 'm1911'] },
      { name: 'DELTA-4', weapons: ['bar', 'm1911'] },
      { name: 'ECHO-5', weapons: ['garand', 'm1911'] },
      { name: 'FOXTROT-6', weapons: ['thompson', 'm1911'] },
      { name: 'GOLF-7', weapons: ['m1903', 'm1911'] },
      { name: 'HOTEL-8', weapons: ['bar', 'm1911'] },
      // 노르망디 증원: 12명 (상륙정 4척에 3명씩)
      { name: 'INDIA-9', weapons: ['garand', 'm1911'] },
      { name: 'JULIET-10', weapons: ['m1carbine', 'm1911'] },
      { name: 'KILO-11', weapons: ['thompson', 'm1911'] },
      { name: 'LIMA-12', weapons: ['bar', 'm1911'] }
    ] : [
      { name: 'ALPHA-1', weapons: ['m4a1', 'p320'] },
      { name: 'BRAVO-2', weapons: ['scar', 'glock19'] },
      { name: 'CHARLIE-3', weapons: ['hk416', 'm1911'] },
      { name: 'DELTA-4', weapons: ['m249', 'deagle'] }
    ];
    // 노르망디: 플레이어와 같은 상륙정 안에 두 줄로 탑승
    const offsets = window.UrbanFPS.MAP_THEME === 'normandy' ? [
      { x: -0.8, z: 2.2 },
      { x: 0.8, z: 2.2 },
      { x: -0.8, z: 4.4 },
      { x: 0.8, z: 4.4 }
    ] : [
      { x: -6, z: 5 },
      { x: 6, z: 5 },
      { x: -9, z: -3 },
      { x: 9, z: -3 }
    ];

    // 노르망디: 2명씩 4개 조 → 플레이어 배 양옆의 서로 다른 상륙정에 나눠 탐
    const boats = window.UrbanFPS.MAP_THEME === 'normandy' && this.map.nmBoats && this.map.nmBoats.length >= 4
      ? [...this.map.nmBoats].sort((a, b) => Math.abs(a.x - playerPos.x) - Math.abs(b.x - playerPos.x)).slice(0, 4).sort((a, b) => a.x - b.x)
      : null;
    if (boats) this.teamHomes = boats.map((b) => ({ x: b.x, z: b.z + 1.5 }));
    squadPresets.forEach((p, idx) => {
      let x, z, team = 0;
      if (boats) {
        team = idx % 4;
        const b = boats[team];
        const k = Math.floor(idx / 4);
        x = b.x + (k === 2 ? 0.7 : 0); // 배 가운데 줄에 앞뒤로 (옆벽에 걸리지 않게) · 세 번째는 가운데 옆
        z = b.z + [0.4, 3.2, 1.8][k] ;
      } else {
        const o = offsets[idx % offsets.length];
        x = playerPos.x + o.x;
        z = playerPos.z + o.z;
      }
      const a = this._spawnAlly(p.name, p.weapons, x, z, idx);
      if (a) a.team = team;
    });
  }

  // 병사 몸체 (팀원 · 노르망디 플레이어 공용). cls: 노르망디 병과 (rifle/assault/auto/mg/sniper)
  buildSoldier(slotIdx, cls = null) {
    const group = new THREE.Group();

    // 미 특수부대 검은 전술 복장 (노르망디: 1944년 미군 국방색 군복 · M1 철모)
    const ww2 = window.UrbanFPS.MAP_THEME === 'normandy';
    const blackUniform = new THREE.MeshStandardMaterial({ color: ww2 ? 0x5c5a40 : 0x16181d, roughness: ww2 ? 0.92 : 0.78 });
    const blackVest = new THREE.MeshStandardMaterial({ color: ww2 ? 0x6e6b4c : 0x0f1115, roughness: ww2 ? 0.9 : 0.68, metalness: ww2 ? 0 : 0.15 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: ww2 ? 0x4b4e36 : 0x181b20, roughness: 0.6 });
    const skinTones = [0xc29b7c, 0xd8b08f, 0x8f6447, 0xe2c1a2];
    const skinHex = skinTones[slotIdx % skinTones.length];
    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.75 });
    const nvgMountMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, metalness: 0.7, roughness: 0.4 });
    const iffMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const bootMat = new THREE.MeshStandardMaterial({ color: ww2 ? 0x3a2a1c : 0x0a0b0d, roughness: 0.9 });
    const pouchMat = new THREE.MeshStandardMaterial({ color: ww2 ? 0x8a8462 : 0x0c0e11, roughness: 0.85 });

    // 다리 (부츠 포함)
    const legGeo = new THREE.BoxGeometry(0.19, 0.76, 0.21);
    const legMat = ww2 ? new THREE.MeshStandardMaterial({ color: 0x5e573f, roughness: 0.95 }) : blackUniform;
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.12, 0.42, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.12, 0.42, 0);
    rightLeg.castShadow = true;

    // 부츠
    const bootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.26);
    const leftBoot = new THREE.Mesh(bootGeo, bootMat);
    leftBoot.position.set(-0.12, 0.07, -0.02);
    const rightBoot = new THREE.Mesh(bootGeo, bootMat);
    rightBoot.position.set(0.12, 0.07, -0.02);
    group.add(leftLeg, rightLeg, leftBoot, rightBoot);

    // 몸통 (방탄조끼)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.64, 0.28), blackVest);
    torso.position.set(0, 1.11, 0);
    torso.castShadow = true;
    group.add(torso);

    // 파우치들 (방탄조끼 디테일)
    const pouch1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.07), pouchMat);
    pouch1.position.set(-0.14, 1.06, -0.17);
    const pouch2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.07), pouchMat);
    pouch2.position.set(0.08, 1.14, -0.17);
    group.add(pouch1, pouch2);

    // 머리
    // 머리: 세로 모서리를 둥글린 상자 (각진 모서리가 철모 옆으로 튀어나오지 않게)
    const head = new THREE.Mesh(AllyHeadGeo(), skinMat);
    head.position.set(0, 1.59, 0);
    group.add(head);

    // 얼굴 (적과 같은 얼굴 생성기 사용: 눈·눈썹·코·입·귀, 피부색·눈동자·수염 다양화)
    const faceGroup = new THREE.Group();
    faceGroup.position.set(0, 1.59 - 0.14, -0.006);
    faceGroup.scale.setScalar(1.04);
    group.add(faceGroup);
    if (this.faceBuilder) this.faceBuilder._addFace(faceGroup, { face: 'human', skinHex: skinHex });

    // 헬멧 (OPS-CORE 스타일) — 눈썹이 보이도록 약간 높게 / 노르망디: 둥근 M1 철모 + 챙
    const helmet = ww2
      ? new THREE.Mesh(new THREE.SphereGeometry(0.172, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), helmetMat)
      : new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.3), helmetMat);
    helmet.position.set(0, ww2 ? 1.66 : 1.735, 0);
    if (ww2) {
      helmet.scale.set(1, 0.85, 1.05);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.014, 18), helmetMat);
      brim.position.set(0, 1.665, 0);
      brim.scale.z = 1.06;
      group.add(brim);
    }
    group.add(helmet);
    // 헬멧 측면 레일 + 헤드셋
    for (const sx of ww2 ? [] : [-0.145, 0.145]) {
      const railSide = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.16), nvgMountMat);
      railSide.position.set(sx, 1.7, -0.01);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12).rotateZ(Math.PI / 2), pouchMat);
      cup.position.set(sx * 0.98, 1.6, 0.0);
      group.add(railSide, cup);
    }

    // 4안 야간투시경 (낮: 접어 올림 / 밤: 눈 앞으로 내림) + 헬멧 뒤 배터리팩
    const nvg = window.UrbanFPS.buildQuadNVG();
    nvg.group.position.set(0, 1.705, -0.158);
    group.add(nvg.group);
    if (ww2) nvg.group.visible = false;
    nvg.pivot.rotation.x = 1.35;
    for (const ep of nvg.eyepieces) ep.visible = false;
    const battery = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.055, 0.04), nvgMountMat);
    battery.position.set(0, 1.72, 0.165);
    if (!ww2) group.add(battery);

    // IFF 태그 (식별용)
    const iffTag = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), iffMat);
    iffTag.position.set(0, 2.05, 0);
    group.add(iffTag);

    // 자가 치료 중 표시 (머리 위 녹색 십자)
    const healCross = new THREE.Group();
    const crossMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
    healCross.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.02), crossMat), new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.02), crossMat));
    healCross.position.set(0, 2.3, 0);
    healCross.visible = false;
    group.add(healCross);

    // 팔
    const armGeo = new THREE.BoxGeometry(0.14, 0.48, 0.15);
    const rightArm = new THREE.Mesh(armGeo, blackUniform);
    rightArm.position.set(0.28, 1.17, -0.14);
    rightArm.rotation.x = Math.PI / 2.2;
    const leftArm = new THREE.Mesh(armGeo, blackUniform);
    leftArm.position.set(-0.21, 1.15, -0.22);
    leftArm.rotation.x = Math.PI / 2.2;
    leftArm.rotation.z = -0.3;
    group.add(rightArm, leftArm);

    const parts = { leftLeg, rightLeg, leftArm, rightArm, helmet, head, skinMat, slotIdx, cls };
    if (ww2) this._dressGI(group, parts);
    if (ww2 && cls) this._dressClass(group, parts, cls);

    // 무기 마운트
    const weaponMount = new THREE.Group();
    weaponMount.position.set(0.16, 1.17, -0.28);
    group.add(weaponMount);

    return { group, leftLeg, rightLeg, leftArm, rightArm, head, helmet, nvg, healCross, iffTag, weaponMount, faceGroup };
  }

  _spawnAlly(name, weaponIds, x, z, slotIdx) {
    const ww2 = window.UrbanFPS.MAP_THEME === 'normandy';
    const cls = ww2 ? ({ thompson: 'assault', bar: 'auto', m1903: 'sniper', mg42: 'mg' }[weaponIds[0]] || 'rifle') : null;
    const { group, leftLeg, rightLeg, leftArm, rightArm, nvg, healCross, iffTag, weaponMount } = this.buildSoldier(slotIdx, cls);
    group.position.set(x, this.map.getGroundHeightAt ? this.map.getGroundHeightAt(x, z, 0.6) : 0, z);

    // 쓰러진 표시 비콘
    const beacon = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.95, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    beacon.rotation.x = -Math.PI / 2;
    beacon.visible = false;
    this.scene.add(beacon);

    this.scene.add(group);

    const ally = {
      name, slotIdx, group,
      leftLeg, rightLeg, nvg, healCross,
      iffTag, weaponMount,
      weaponMeshData: null,
      weaponIds,
      activeWpnSlot: 0,
      weaponId: weaponIds[0],
      beacon,
      hp: 100, maxHp: 100,
      alive: true,
      downed: false,
      reviveProgress: 0,
      // 발사 쿨다운: 더 짧게 (공격적으로)
      fireCooldown: 0.2 + Math.random() * 0.3,
      flashTimer: 0,
      walkPhase: Math.random() * 6,
      weaponSwitchTimer: 12 + Math.random() * 10,
      formationAngle: (slotIdx - 1.5) * 1.0,
      // 순찰/이동 타이머
      patrolTimer: Math.random() * 3,
      patrolTarget: null,
      // 엄호 모드 (팀원 소생 중)
      coverMode: false,
      coverTimer: 0,
      // 소생 중인지
      revisingTarget: null,
      reviveTimer: 0,
      // 마지막 사격 위치 (랜덤 이동용)
      lastFirePos: null,
      repositionTimer: 5 + Math.random() * 5,
      tacticalOffset: new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        0,
        (Math.random() - 0.5) * 8
      )
    };

    this._equipAllyWeapon(ally, ally.weaponId);
    this.allies.push(ally);
    return ally;
  }

  // 1944년 미군 보병 장구: M1941 야전 상의 · 캔버스 각반 · 탄띠(M1923) · 멜빵 · 배낭 · 침낭 말이 · 수통 · 야전삽 · 철모 그물
  _dressGI(group, o) {
    const C = this._giMats || (this._giMats = {
      jacket: new THREE.MeshStandardMaterial({ color: 0x8a7d58, roughness: 0.95 }),
      web: new THREE.MeshStandardMaterial({ color: 0x8e8560, roughness: 0.92 }),
      webDark: new THREE.MeshStandardMaterial({ color: 0x6c6648, roughness: 0.92 }),
      gaiter: new THREE.MeshStandardMaterial({ color: 0xa79a72, roughness: 0.95 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x55574e, roughness: 0.5, metalness: 0.6 }),
      blanket: new THREE.MeshStandardMaterial({ color: 0x4f4a36, roughness: 1 }),
      net: new THREE.MeshBasicMaterial({ color: 0x2a2a1e, wireframe: true, transparent: true, opacity: 0.7 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x6b4e32, roughness: 0.8 })
    });
    const add = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      parent.add(m);
      return m;
    };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // 상의 (몸통 위에 덧입힘): 약간 큰 상자 + 옷깃 + 단추줄 + 가슴 주머니 덮개
    add(group, B(0.5, 0.5, 0.3), C.jacket, 0, 1.2, 0);
    add(group, B(0.3, 0.06, 0.24), C.jacket, 0, 1.47, 0, 0.1, 0, 0);
    for (let k = 0; k < 4; k++) add(group, B(0.022, 0.022, 0.01), C.metal, 0, 1.4 - k * 0.1, -0.153);
    for (const sx of [-1, 1]) add(group, B(0.12, 0.05, 0.012), C.jacket, sx * 0.12, 1.33, -0.156);
    // 탄띠 (허리) + 앞쪽 탄입대 10칸
    add(group, B(0.52, 0.08, 0.32), C.web, 0, 0.86, 0);
    for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) add(group, B(0.065, 0.075, 0.04), C.webDark, sx * (0.04 + k * 0.05), 0.86, -0.175);
    add(group, B(0.06, 0.05, 0.02), C.metal, 0, 0.86, -0.17);
    // 멜빵 (앞 두 줄 · 뒤 X)
    for (const sx of [-1, 1]) {
      add(group, B(0.045, 0.5, 0.012), C.web, sx * 0.12, 1.13, -0.157, 0, 0, sx * 0.05);
      add(group, B(0.045, 0.52, 0.012), C.web, sx * 0.05, 1.12, 0.157, 0, 0, sx * 0.35);
    }
    // 배낭 (해버색) + 침낭 말이 + 야전삽
    add(group, B(0.3, 0.3, 0.12), C.webDark, 0, 1.2, 0.22);
    add(group, new THREE.CylinderGeometry(0.06, 0.06, 0.38, 10), C.blanket, 0, 1.4, 0.23, 0, 0, Math.PI / 2);
    add(group, B(0.14, 0.2, 0.03), C.webDark, 0, 1.0, 0.29);
    add(group, B(0.03, 0.18, 0.03), C.wood, 0, 0.84, 0.3);
    // 수통 (오른쪽 엉덩이) · 구급 주머니 (왼쪽 앞) · 총검집
    add(group, new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), C.webDark, 0.24, 0.76, 0.08);
    add(group, B(0.09, 0.07, 0.04), C.web, -0.2, 0.78, -0.15);
    add(group, B(0.03, 0.28, 0.03), C.webDark, -0.26, 0.66, 0.05, 0.1, 0, 0);
    // 캔버스 각반 (다리와 함께 움직임) · 바짓단 주름
    for (const leg of [o.leftLeg, o.rightLeg]) {
      add(leg, B(0.21, 0.24, 0.23), C.gaiter, 0, -0.25, 0);
      for (let k = 0; k < 3; k++) add(leg, B(0.215, 0.012, 0.235), C.webDark, 0, -0.33 + k * 0.08, 0);
    }
    // 손 (팔 끝)
    for (const arm of [o.leftArm, o.rightArm]) add(arm, B(0.1, 0.1, 0.11), o.skinMat, 0, -0.28, 0);
    // 철모 그물 · 턱끈 (풀어서 늘어뜨림)
    const net = add(group, new THREE.SphereGeometry(0.178, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), C.net, 0, 1.66, 0);
    net.scale.set(1, 0.86, 1.06);
    net.castShadow = false;
    for (const sx of [-1, 1]) add(group, B(0.012, 0.12, 0.018), C.webDark, sx * 0.16, 1.6, 0.02, 0, 0, sx * 0.15);
    // 분대원마다 조금씩 다르게: 수류탄을 멜빵에 · 탄약 띠(반도리어)
    if (o.slotIdx % 2 === 0) for (const sx of [-1, 1]) add(group, new THREE.SphereGeometry(0.035, 8, 6), C.metal, sx * 0.12, 1.24, -0.18);
    if (o.slotIdx % 3 === 1) add(group, B(0.06, 0.62, 0.02), C.webDark, 0.02, 1.15, -0.165, 0, 0, 0.62);
  }

  // 병과별 장구: 기관총 사수 = X자 탄띠 · 저격수 = 길리슈트 · 돌격병 = 탄창 주머니 · 자동소총수 = BAR 탄띠
  _dressClass(group, o, cls) {
    const M = this._clsMats || (this._clsMats = {
      brass: new THREE.MeshStandardMaterial({ color: 0xb8913c, roughness: 0.35, metalness: 0.8 }),
      link: new THREE.MeshStandardMaterial({ color: 0x3a3a34, roughness: 0.5, metalness: 0.7 }),
      web: new THREE.MeshStandardMaterial({ color: 0x8e8560, roughness: 0.92 }),
      webDark: new THREE.MeshStandardMaterial({ color: 0x6c6648, roughness: 0.92 }),
      can: new THREE.MeshStandardMaterial({ color: 0x4d5236, roughness: 0.6, metalness: 0.4 }),
      grenade: new THREE.MeshStandardMaterial({ color: 0x55574e, roughness: 0.5, metalness: 0.6 }),
      burlap: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
      hood: new THREE.MeshStandardMaterial({ color: 0x56553a, roughness: 1 })
    });
    const add = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      parent.add(m);
      return m;
    };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    if (cls === 'mg') {
      // 어깨에서 반대편 허리로 X자로 두른 MG42 탄띠 (앞 · 뒤), 탄띠마다 황동 탄 줄
      const round = new THREE.CylinderGeometry(0.0085, 0.0085, 0.07, 6);
      for (const side of [-1, 1]) {
        for (const zf of [-1, 1]) {
          const a = side * 0.66;
          const cx = 0, cy = 1.16, cz = zf * 0.175;
          add(group, B(0.03, 0.78, 0.022), M.link, cx, cy, cz, 0, 0, a);
          if (zf > 0) continue; // 등 쪽은 링크만
          // 탄: 띠를 따라 촘촘히, 띠에 수직
          for (let k = -8; k <= 8; k++) {
            const t = k * 0.044;
            const px = cx - Math.sin(a) * t, py = cy + Math.cos(a) * t;
            add(group, round, M.brass, px, py, cz - 0.016, 0, 0, a + Math.PI / 2);
          }
        }
      }
      // 허리의 탄약통 + 예비 총열 통
      add(group, B(0.1, 0.17, 0.2), M.can, -0.3, 0.78, 0.02);
      add(group, new THREE.CylinderGeometry(0.035, 0.035, 0.5, 10), M.webDark, 0.08, 1.15, 0.33, 0, 0, 0.5);
    } else if (cls === 'sniper') {
      // 길리슈트: 삼베 · 끈 조각이 온몸에 덥수룩하게 (InstancedMesh 로 가볍게)
      const pal = [0x5d5a3a, 0x6b6440, 0x4a4a2c, 0x7a6a46, 0x3f4a2a, 0x847753, 0x2f3a22].map((h) => new THREE.Color(h));
      const tuftGeo = new THREE.BoxGeometry(0.03, 1, 0.008);
      tuftGeo.translate(0, -0.5, 0); // 위쪽 끝을 기준으로 늘어짐
      const tufts = (parent, n, place) => {
        const im = new THREE.InstancedMesh(tuftGeo, M.burlap, n);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
        for (let i = 0; i < n; i++) {
          const p = place(i);
          pos.set(p[0], p[1], p[2]);
          e.set(p[3], p[4], p[5]);
          q.setFromEuler(e);
          sc.set(0.7 + Math.random() * 0.9, p[6], 1);
          m4.compose(pos, q, sc);
          im.setMatrixAt(i, m4);
          im.setColorAt(i, pal[Math.floor(Math.random() * pal.length)]);
        }
        im.castShadow = true;
        parent.add(im);
        return im;
      };
      const R = () => (Math.random() - 0.5);
      // 몸통: 타원 둘레에 여러 층
      tufts(group, 150, () => {
        const a = Math.random() * Math.PI * 2;
        const y = 0.8 + Math.random() * 0.72;
        const rx = 0.27 + Math.random() * 0.04, rz = 0.18 + Math.random() * 0.04;
        const x = Math.cos(a) * rx, z = Math.sin(a) * rz;
        return [x, y, z, Math.sin(a) * 0.35 + R() * 0.5, -a + Math.PI / 2, -Math.cos(a) * 0.35 + R() * 0.5, 0.14 + Math.random() * 0.16];
      });
      // 두건: 철모를 덮는 삼베 + 머리 둘레로 늘어진 술 (얼굴 앞은 비움)
      const hood = add(group, new THREE.SphereGeometry(0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.hood, 0, 1.655, 0.005);
      hood.scale.set(1, 0.9, 1.08);
      const hoodTufts = tufts(group, 90, () => {
        let a = Math.random() * Math.PI * 2;
        // 앞쪽(-z, a≈-π/2) ±50° 는 얼굴이라 짧게
        const front = Math.abs(((a + Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.9;
        const el = Math.random() * 0.9;
        const r = 0.19 * Math.cos(el) + 0.005;
        const y = 1.66 + 0.17 * Math.sin(el);
        return [Math.cos(a) * r, y, Math.sin(a) * r * 1.08, Math.sin(a) * 0.5 + R() * 0.4, -a + Math.PI / 2, -Math.cos(a) * 0.5 + R() * 0.4, front ? 0.04 + Math.random() * 0.04 : 0.1 + Math.random() * 0.16];
      });
      hoodTufts.userData.headGear = true;
      // 팔 · 다리 (함께 움직이도록 자식으로)
      for (const arm of [o.leftArm, o.rightArm]) {
        tufts(arm, 40, () => {
          const a = Math.random() * Math.PI * 2;
          return [Math.cos(a) * 0.08, -0.2 + Math.random() * 0.42, Math.sin(a) * 0.085, R() * 0.6, -a + Math.PI / 2, R() * 0.6, 0.08 + Math.random() * 0.1];
        });
      }
      for (const leg of [o.leftLeg, o.rightLeg]) {
        tufts(leg, 45, () => {
          const a = Math.random() * Math.PI * 2;
          return [Math.cos(a) * 0.11, -0.05 + Math.random() * 0.42, Math.sin(a) * 0.115, R() * 0.4, -a + Math.PI / 2, R() * 0.4, 0.1 + Math.random() * 0.14];
        });
      }
    } else if (cls === 'assault') {
      // 톰슨 30발 탄창 주머니 (허리 앞 양쪽) + 멜빵에 수류탄 4개
      for (const sx of [-1, 1]) {
        add(group, B(0.15, 0.17, 0.05), M.webDark, sx * 0.15, 0.86, -0.2);
        for (let k = 0; k < 3; k++) add(group, B(0.045, 0.012, 0.052), M.web, sx * 0.15 - 0.05 + k * 0.05, 0.945, -0.2);
        for (const dy of [1.32, 1.2]) add(group, new THREE.SphereGeometry(0.036, 8, 6), M.grenade, sx * 0.12, dy, -0.19);
      }
    } else if (cls === 'auto') {
      // BAR 탄띠: 큰 탄창 주머니 6칸 (20발 탄창 2개씩)
      for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) {
        add(group, B(0.085, 0.13, 0.055), M.webDark, sx * (0.06 + k * 0.09), 0.87, -0.2);
        add(group, B(0.085, 0.03, 0.058), M.web, sx * (0.06 + k * 0.09), 0.925, -0.2);
      }
    } else {
      // 소총수: 어깨에 M1 클립 탄띠 (반도리어)
      add(group, B(0.06, 0.62, 0.02), M.webDark, 0.02, 1.15, -0.175, 0, 0, -0.62);
      for (let k = -2; k <= 2; k++) add(group, B(0.055, 0.06, 0.03), M.web, 0.02 + Math.sin(0.62) * k * 0.1, 1.15 + Math.cos(0.62) * k * 0.1, -0.185, 0, 0, -0.62);
    }
  }

  _equipAllyWeapon(ally, weaponId) {
    while (ally.weaponMount.children.length > 0) {
      ally.weaponMount.remove(ally.weaponMount.children[0]);
    }
    ally.weaponId = weaponId;
    ally.weaponMeshData = window.UrbanFPS.buildWeaponMesh(weaponId);
    ally.weaponMeshData.group.scale.setScalar(1.05);
    ally.weaponMeshData.muzzleFlash.visible = false;
    ally.weaponMount.add(ally.weaponMeshData.group);
  }

  swapWeaponWithAlly(ally, playerWeaponId) {
    // 같은 종류끼리만 교환 (주무기 ↔ 주무기, 권총 ↔ 권총)
    const idx = this.swapIndexFor(ally, playerWeaponId);
    const oldAllyId = ally.weaponIds[idx];
    ally.weaponIds[idx] = playerWeaponId;
    if (idx === ally.activeWpnSlot) this._equipAllyWeapon(ally, playerWeaponId);
    return oldAllyId;
  }

  swapIndexFor(ally, playerWeaponId) {
    const wantPistol = window.UrbanFPS.isPistol(playerWeaponId);
    const idx = ally.weaponIds.findIndex((id) => window.UrbanFPS.isPistol(id) === wantPistol);
    return idx >= 0 ? idx : ally.activeWpnSlot;
  }

  findNearestAliveAlly(playerPos, maxDist = 3.5) {
    let best = null, bestDist = maxDist;
    for (const a of this.allies) {
      if (!a.alive || a.downed) continue;
      const d = a.group.position.distanceTo(playerPos);
      if (d < bestDist) { bestDist = d; best = a; }
    }
    return best;
  }

  damageAlly(ally, dmg) {
    if (!ally.alive || ally.downed) return false;
    ally.hp = Math.max(0, ally.hp - dmg);
    ally.lastHurtT = performance.now() / 1000;
    ally.selfHealT = 0; // 치료 중 피격되면 치료 중단
    if (ally.hp <= 0) {
      ally.downed = true;
      ally.reviveProgress = 0;
      ally.revisingTarget = null;
      ally.reviveTimer = 0;
      if (ally.weaponMeshData) ally.weaponMeshData.muzzleFlash.visible = false;
      // 사망 시 초록색으로 표시
      ally.iffTag.material.color.setHex(0x22c55e);
      ally.beacon.material.color.setHex(0x22c55e);
      ally.beacon.visible = true;
      ally.beacon.position.set(ally.group.position.x, ally.group.position.y + 0.08, ally.group.position.z);
      return true;
    }
    return false;
  }

  reviveAlly(ally) {
    ally.downed = false;
    ally.hp = 85;
    ally.reviveProgress = 0;
    ally.group.rotation.x = 0;
    ally.iffTag.material.color.setHex(0x38bdf8);
    ally.beacon.material.color.setHex(0xef4444);
    ally.beacon.visible = false;
  }

  findNearestDownedAlly(playerPos, maxDist = 3.5) {
    let best = null, bestDist = maxDist;
    for (const a of this.allies) {
      if (!a.downed) continue;
      const d = a.group.position.distanceTo(playerPos);
      if (d < bestDist) { bestDist = d; best = a; }
    }
    return best;
  }

  hasAliveAlly() {
    return this.allies.some((a) => a.alive && !a.downed);
  }

  _hasLineOfSight(fromPos, toPos, throwables) {
    if (throwables && throwables.isLineBlockedBySmoke(fromPos, toPos)) return false;
    return !this.map.isSegmentBlocked(fromPos, toPos);
  }

  // 목표가 멀면 BFS 흐름장(플레이어 방향)을 따라 건물을 돌아서 이동
  _navDir(pos, goalX, goalZ, directWithin = 10, useRally = false, field = null) {
    const dx = goalX - pos.x;
    const dz = goalZ - pos.z;
    const d = Math.hypot(dx, dz) || 1;
    if (d > directWithin) {
      const fld = field || this.rallyField;
      const f = useRally && this.rallyPoint && fld
        ? this.map.getFlowDirection(pos.x, pos.z, fld)
        : this.map.getFlowDirection(pos.x, pos.z);
      if (f && f.steps > 2) return { x: f.x, z: f.z };
    }
    return { x: dx / d, z: dz / d };
  }

  _spawnTracer(start, end) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.07 });
  }

  update(dt, playerPos, playerDowned, playerYaw, enemyManager, throwables, onAllyKillEnemy) {
    // 트레이서 업데이트
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].life -= dt;
      if (this.tracers[i].life <= 0) {
        this.scene.remove(this.tracers[i].line);
        this.tracers[i].line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }

    const aliveEnemies = enemyManager.enemies.filter((e) => e.alive);

    // 플레이어 다운 시 가장 가까운 팀원이 소생 담당
    let rescuer = null;
    if (playerDowned) {
      let bestD = Infinity;
      for (const a of this.allies) {
        if (!a.alive || a.downed) continue;
        const d = a.group.position.distanceTo(playerPos);
        if (d < bestD) { bestD = d; rescuer = a; }
      }
    }

    // 다운된 팀원 소생: 가장 가까운 살아있는 팀원이 담당
    const downedAllies = this.allies.filter(a => a.downed && a.alive !== false);
    for (const downed of downedAllies) {
      let reviver = null;
      let revDist = Infinity;
      for (const a of this.allies) {
        if (!a.alive || a.downed || a === downed) continue;
        if (a.revisingTarget && a.revisingTarget !== downed) continue;
        const d = a.group.position.distanceTo(downed.group.position);
        if (d < revDist) { revDist = d; reviver = a; }
      }
      // 소생자 배정 (아직 소생 중이 아닌 팀원)
      if (reviver && !reviver.revisingTarget) {
        reviver.revisingTarget = downed;
        reviver.reviveTimer = 0;
      }
    }

    for (const a of this.allies) {
      this._updateNvg(a, dt);
      // 플래시 타이머
      if (a.flashTimer > 0) {
        a.flashTimer -= dt;
        if (a.flashTimer <= 0 && a.weaponMeshData) a.weaponMeshData.muzzleFlash.visible = false;
      }

      if (a.downed) {
        a.group.rotation.x = THREE.MathUtils.lerp(a.group.rotation.x, -Math.PI / 2, dt * 8);
        a.beacon.position.set(a.group.position.x, a.group.position.y + 0.08, a.group.position.z);
        a.beacon.scale.setScalar(1 + Math.sin(performance.now() * 0.008) * 0.15);
        continue;
      }

      a.group.rotation.x = THREE.MathUtils.lerp(a.group.rotation.x, 0, dt * 10);

      // ===== 자가 치료: 체력 60% 미만 + 2.5초간 피격 없음 → 구급상자 사용 (2.5초 후 +45, 대기 22초) =====
      a.selfHealCd = (a.selfHealCd || 0) - dt;
      if (a.selfHealT > 0) {
        a.selfHealT -= dt;
        if (a.selfHealT <= 0) {
          a.hp = Math.min(a.maxHp, a.hp + 45);
          if (this.onAllyEvent) this.onAllyEvent('selfheal', a);
        }
      } else if (a.hp < a.maxHp * 0.6 && a.selfHealCd <= 0 && (performance.now() / 1000 - (a.lastHurtT || 0)) > 2.5) {
        a.selfHealT = 2.5;
        a.selfHealCd = 22;
      }
      if (a.healCross) a.healCross.visible = a.selfHealT > 0;
      a.iffTag.rotation.y += dt * 2.2;

      const pos = a.group.position;
      const eye = new THREE.Vector3(pos.x, pos.y + 1.45, pos.z);
      const wCfg = window.UrbanFPS.WEAPON_CATALOG[a.weaponId] || window.UrbanFPS.WEAPON_CATALOG.m4a1;

      // 무기 교체 타이머
      a.weaponSwitchTimer -= dt;
      if (a.weaponSwitchTimer <= 0 && a.weaponIds.length > 1) {
        a.weaponSwitchTimer = 14 + Math.random() * 12;
        a.activeWpnSlot = (a.activeWpnSlot + 1) % a.weaponIds.length;
        this._equipAllyWeapon(a, a.weaponIds[a.activeWpnSlot]);
      }

      if (!playerDowned) {
        a.rescueBest = undefined;
        a.rescueTimer = 0;
      }

      // 플레이어와 너무 멀어진 팀원은 합류 (건물에 갇히는 것 방지)
      const farDist = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
      if (farDist > 80 && !this.rallyPoint) {
        const ang = Math.random() * Math.PI * 2;
        pos.set(playerPos.x + Math.cos(ang) * 6, 0, playerPos.z + Math.sin(ang) * 6);
        this.map.resolveCircleCollision(pos, 0.45, 1.75, 0);
        pos.y = this.map.getGroundHeightAt(pos.x, pos.z, 0);
      }

      // ===== 플레이어 소생 담당 (경로 탐색 + 막히면 직접 진입) =====
      if (playerDowned && a === rescuer) {
        const groundY = playerPos.y - 0.45;
        const dx = playerPos.x - pos.x;
        const dz = playerPos.z - pos.z;
        const d = Math.hypot(dx, dz) || 1;
        const vGap = Math.abs(groundY - pos.y);
        a.group.rotation.y = Math.atan2(-dx, -dz);
        if (d > 2.0 || vGap > 1.5) {
          a.rescueTimer = (a.rescueTimer || 0) + dt;
          if (a.rescueBest === undefined || d < a.rescueBest - 0.5) {
            a.rescueBest = d;
            a.rescueTimer = 0;
          }
          if (a.rescueTimer > 3.0 || (d < 3.5 && vGap > 1.5)) {
            // 길이 막혔거나 다른 층이면 계단/창문으로 진입한 것으로 처리하고 바로 옆에 도착
            pos.set(playerPos.x + 1.1, groundY, playerPos.z + 0.6);
            this.map.resolveCircleCollision(pos, 0.45, 1.75, groundY);
            pos.y = this.map.getGroundHeightAt(pos.x, pos.z, groundY + 0.2);
            if (Math.abs(pos.y - groundY) > 1.0) pos.set(playerPos.x + 0.6, groundY, playerPos.z);
            a.rescueTimer = 0;
            a.rescueBest = undefined;
          } else {
            const nd = this._navDir(pos, playerPos.x, playerPos.z, 3);
            pos.x += nd.x * 7.5 * dt;
            pos.z += nd.z * 7.5 * dt;
            this.map.resolveCircleCollision(pos, 0.45, 1.75, pos.y);
            pos.y = this.map.getGroundHeightAt(pos.x, pos.z, pos.y);
          }
          a.walkPhase += dt * 12;
          a.leftLeg.rotation.x = Math.sin(a.walkPhase) * 0.5;
          a.rightLeg.rotation.x = -Math.sin(a.walkPhase) * 0.5;
        } else {
          a.leftLeg.rotation.x = 0;
          a.rightLeg.rotation.x = 0;
        }
        continue;
      }

      // ===== 다운된 팀원 소생 =====
      if (a.revisingTarget) {
        const target = a.revisingTarget;
        // 소생 대상이 이미 살아났거나 완전히 죽었으면 취소
        if (!target.downed) {
          a.revisingTarget = null;
          a.reviveTimer = 0;
          continue;
        }
        const dx = target.group.position.x - pos.x;
        const dz = target.group.position.z - pos.z;
        const d = Math.hypot(dx, dz) || 1;
        a.group.rotation.y = Math.atan2(-dx, -dz);

        if (d > 1.8) {
          // 소생 대상에게 이동 (경로 탐색 + 3초간 가까워지지 못하면 바로 옆으로 진입 처리)
          a.reviveStuckT = (a.reviveStuckT || 0) + dt;
          if (a.reviveBest === undefined || d < a.reviveBest - 0.5) { a.reviveBest = d; a.reviveStuckT = 0; }
          if (a.reviveStuckT > 3) {
            const tp = target.group.position;
            pos.set(tp.x + 1.0, tp.y, tp.z + 0.6);
            this.map.resolveCircleCollision(pos, 0.45, 1.75, tp.y);
            pos.y = this.map.getGroundHeightAt(pos.x, pos.z, tp.y + 0.3);
            a.reviveStuckT = 0;
            a.reviveBest = undefined;
          } else {
            const nd = this._navDir(pos, target.group.position.x, target.group.position.z, 4);
            pos.x += nd.x * 6.5 * dt;
            pos.z += nd.z * 6.5 * dt;
            this.map.resolveCircleCollision(pos, 0.45, 1.75, pos.y);
            pos.y = this.map.getGroundHeightAt(pos.x, pos.z, pos.y);
          }
          a.walkPhase += dt * 10;
          a.leftLeg.rotation.x = Math.sin(a.walkPhase) * 0.5;
          a.rightLeg.rotation.x = -Math.sin(a.walkPhase) * 0.5;
          // 가는 중에도 가끔 엄호 사격
          if (aliveEnemies.length > 0) {
            a.fireCooldown -= dt;
            if (a.fireCooldown <= 0) {
              const nearEnemy = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
              a.fireCooldown = 0.6 + Math.random() * 0.4;
              this.audio.playShot(a.weaponId, pos.distanceTo(playerPos), pos);
            }
          }
        } else {
          a.leftLeg.rotation.x = 0;
          a.rightLeg.rotation.x = 0;
          // 소생 진행: 진행도는 "초" 단위로 통일 (플레이어 [F]와 같은 값을 함께 쌓음 → 정확히 7초)
          a.reviveBest = undefined;
          a.reviveStuckT = 0;
          target.reviveProgress = Math.min(7, (target.reviveProgress || 0) + dt);
          if (target.reviveProgress >= 7.0) {
            this.reviveAlly(target);
            if (this.onAllyEvent) this.onAllyEvent('revived', target, a);
            a.revisingTarget = null;
            a.reviveTimer = 0;
          }
        }
        continue;
      }

      // ===== 적 탐색 =====
      // 적 탐색은 0.25초마다 (가까운 순으로 최대 10명까지 시야 검사)
      a.scanTimer = (a.scanTimer || 0) - dt;
      if (a.scanTimer <= 0 || (a.currentTarget && !a.currentTarget.alive)) {
        a.scanTimer = 0.22 + Math.random() * 0.1;
        a.currentTarget = null;
        const cands = [];
        for (const e of aliveEnemies) {
          const d = Math.hypot(e.group.position.x - pos.x, e.group.position.z - pos.z);
          if (d < this.engageRange) cands.push({ e, d });
        }
        cands.sort((p, q) => p.d - q.d);
        for (let k = 0; k < Math.min(10, cands.length); k++) {
          const e = cands[k].e;
          const eEye = new THREE.Vector3(e.group.position.x, e.group.position.y + 1.35, e.group.position.z);
          if (this._hasLineOfSight(eye, eEye, throwables)) {
            a.currentTarget = e;
            break;
          }
        }
      }
      const targetEnemy = (a.currentTarget && a.currentTarget.alive) ? a.currentTarget : null;
      const bestDist = targetEnemy ? eye.distanceTo(targetEnemy.group.position) : this.engageRange;

      // ===== 플레이어 추종 (항상 15m 이내 유지) =====
      const distToPlayer = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
      // 대형 목표점: 플레이어 기준 오프셋
      // 모든 팀원이 플레이어 근처 대형 유지 (플레이어 다운 시 더 가까이 모여 엄호)
      const formDist = playerDowned ? 3.5 + a.slotIdx * 0.8 : 5 + a.slotIdx * 1.6;
      let goalX = playerPos.x + Math.sin(playerYaw + a.formationAngle) * formDist + a.tacticalOffset.x * (playerDowned ? 0 : 0.2);
      let goalZ = playerPos.z + Math.cos(playerYaw + a.formationAngle) * formDist + a.tacticalOffset.z * (playerDowned ? 0 : 0.2);
      // 지도에서 지정한 집결 지점이 있으면 그곳 주변에 분산 배치 (플레이어 다운 시에는 복귀)
      const tp = this.teamPoints && this.teamPoints[(a.team || 0) % this.teamPoints.length];
      const rally = !playerDowned ? (tp || this.rallyPoint) : null;
      if (rally) {
        // 같은 조 두 사람(슬롯 k, k+4)은 지점 반대편에 자리 잡음
        const ang = a.slotIdx * (Math.PI / 2) + 0.4 + (a.slotIdx >= 4 ? Math.PI : 0);
        goalX = rally.x + Math.cos(ang) * 4.5;
        goalZ = rally.z + Math.sin(ang) * 4.5;
      }
      const toGoalX = goalX - pos.x;
      const toGoalZ = goalZ - pos.z;
      const goalDist = Math.hypot(toGoalX, toGoalZ);

      // 전술 오프셋 갱신 (주기적으로 조금씩 이동)
      a.repositionTimer -= dt;
      if (a.repositionTimer <= 0) {
        a.repositionTimer = 4 + Math.random() * 6;
        a.tacticalOffset.x = (Math.random() - 0.5) * 10;
        a.tacticalOffset.z = (Math.random() - 0.5) * 10;
      }

      let moveX = 0, moveZ = 0;
      // 플레이어와 12m 이상이면 무조건 따라옴 (건물은 경로 탐색으로 우회)
      const refDist = rally ? goalDist : distToPlayer;
      const mustFollow = rally ? goalDist > 4 : distToPlayer > 12;
      const speed = mustFollow ? 7.6 : (refDist > 7 ? 5.4 : 3.6);
      const goalNav = this._navDir(pos, goalX, goalZ, rally ? 4 : 10, !!rally, tp ? this.teamFields[(a.team || 0) % this.teamPoints.length] : null);

      if (targetEnemy) {
        const tx = targetEnemy.group.position.x - pos.x;
        const tz = targetEnemy.group.position.z - pos.z;
        a.group.rotation.y = Math.atan2(-tx, -tz);

        if (mustFollow) {
          // 멀면 먼저 따라오기
          moveX = goalNav.x;
          moveZ = goalNav.z;
        } else {
          // 적 측면 이동 (전술 기동)
          const d = Math.hypot(tx, tz) || 1;
          const sign = a.slotIdx % 2 === 0 ? 1 : -1;
          moveX = (-tz / d) * 0.5 * sign + toGoalX / Math.max(1, goalDist) * 0.4;
          moveZ = (tx / d) * 0.5 * sign + toGoalZ / Math.max(1, goalDist) * 0.4;
        }

        // 사격 (공격적으로: 쿨다운 짧게)
        a.fireCooldown -= dt;
        if (a.fireCooldown <= 0) {
          const baseDelay = Math.max(0.08, 60 / wCfg.rpm);
          a.fireCooldown = baseDelay + Math.random() * 0.16 + this.fireExtra * (0.5 + Math.random());
          if (a.weaponMeshData) {
            a.weaponMeshData.muzzleFlash.visible = true;
            a.weaponMeshData.muzzleFlash.rotation.z = Math.random() * Math.PI;
          }
          a.flashTimer = 0.04;
          this.audio.playShot(a.weaponId, pos.distanceTo(playerPos), pos);

          const muzzleWorld = new THREE.Vector3(0.16, 1.17, wCfg.muzzleZ || -0.78).applyMatrix4(a.group.matrixWorld);
          const ePos = new THREE.Vector3(targetEnemy.group.position.x, targetEnemy.group.position.y + 1.25, targetEnemy.group.position.z);
          this._spawnTracer(muzzleWorld, ePos);

          // 명중률: 거리에 따라 감소
          const hitChance = Math.max(this.hitMin, this.hitBase - bestDist * this.hitFalloff);
          if (Math.random() < hitChance) {
            const killed = enemyManager.damageEnemy(targetEnemy, Math.round(wCfg.damage * this.dmgMul));
            if (killed && onAllyKillEnemy) onAllyKillEnemy(a, targetEnemy);
          }
        }
      } else {
        // 적이 없으면 플레이어 따라오기 (목표점까지 이동)
        if (goalDist > 2.5) {
          moveX = goalNav.x;
          moveZ = goalNav.z;
          a.group.rotation.y = Math.atan2(-moveX, -moveZ);
        } else {
          // 제자리에서 주기적으로 주변 순찰
          a.patrolTimer -= dt;
          if (a.patrolTimer <= 0) {
            a.patrolTimer = 2 + Math.random() * 3;
            a.patrolTarget = new THREE.Vector3(
              pos.x + (Math.random() - 0.5) * 8,
              pos.y,
              pos.z + (Math.random() - 0.5) * 8
            );
          }
          if (a.patrolTarget) {
            const px = a.patrolTarget.x - pos.x;
            const pz = a.patrolTarget.z - pos.z;
            const pd = Math.hypot(px, pz);
            if (pd > 1.5) {
              moveX = (px / pd) * 0.6;
              moveZ = (pz / pd) * 0.6;
              a.group.rotation.y = Math.atan2(-moveX, -moveZ);
            }
          }
        }
      }

      // 분대원끼리 뭉치지 않게: 4m 안의 다른 분대원에게서 밀려남
      let sepX = 0, sepZ = 0;
      for (const o of this.allies) {
        if (o === a || !o.alive) continue;
        const dx = pos.x - o.group.position.x;
        const dz = pos.z - o.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 4 && d > 0.01) { const w = (4 - d) / 4; sepX += (dx / d) * w; sepZ += (dz / d) * w; }
      }
      if (sepX || sepZ) {
        moveX += sepX * 0.9;
        moveZ += sepZ * 0.9;
        const ml = Math.hypot(moveX, moveZ);
        if (ml > 1.2) { moveX *= 1.2 / ml; moveZ *= 1.2 / ml; }
      }

      if (Math.abs(moveX) > 0.01 || Math.abs(moveZ) > 0.01) {
        pos.x += moveX * speed * dt;
        pos.z += moveZ * speed * dt;
        this.map.resolveCircleCollision(pos, 0.45, 1.75, pos.y);
        pos.y = this.map.getGroundHeightAt(pos.x, pos.z, pos.y);

        a.walkPhase += dt * (speed > 5 ? 12 : 9);
        a.leftLeg.rotation.x = Math.sin(a.walkPhase) * 0.48;
        a.rightLeg.rotation.x = -Math.sin(a.walkPhase) * 0.48;
      } else {
        a.leftLeg.rotation.x = THREE.MathUtils.lerp(a.leftLeg.rotation.x, 0, dt * 8);
        a.rightLeg.rotation.x = THREE.MathUtils.lerp(a.rightLeg.rotation.x, 0, dt * 8);
      }
    }

    return rescuer;
  }
};
