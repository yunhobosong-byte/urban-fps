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
// 팔 · 손: 위팔 + 아래팔(원통, 관절 공) + 손가락이 총을 감싸 쥔 손 — 2관절 IK 로 총 손잡이 · 총열 덮개에 손을 얹음
// =====================================================================
const ARM_UPPER = 0.31, ARM_FORE = 0.27;
const _handGeos = {};
function _mergeGeos(list) {
  let total = 0;
  const parts = list.map(([geo, m]) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); total += g.attributes.position.count; return g; });
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}
// 손 좌표계: 손목 = 원점, 손가락 = -Y 방향, 손바닥 = +Z 쪽. 쥔 물체 중심 ≈ (0, -0.088, 0.03)
// side: 1 = 오른손 (엄지 -X), -1 = 왼손 (엄지 +X)
const HAND_GRIP = new THREE.Vector3(0, -0.088, 0.03);
function HandGeo(side) {
  if (_handGeos[side]) return _handGeos[side];
  const list = [];
  const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  // 손바닥: 가장자리를 둥글린 두툼한 판 (손등 쪽이 살짝 볼록)
  const palm = new THREE.BoxGeometry(0.076, 0.088, 0.03, 3, 3, 1);
  const pp = palm.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
    const ex = Math.abs(x) / 0.038, ey = Math.abs(y) / 0.044;
    pp.setZ(i, z * (1 - 0.35 * ex * ex) - (z < 0 ? 0.004 * (1 - ex * ex) : 0));
    pp.setX(i, x * (1 - 0.08 * ey * ey));
  }
  palm.computeVertexNormals();
  list.push([palm, M(0, -0.046, 0)]);
  // 손목 (아래팔 소매에서 이어짐)
  list.push([new THREE.CylinderGeometry(0.027, 0.031, 0.03, 10).scale(1.25, 1, 0.8), M(0, 0.002, 0)]);
  const seg = (a, b, r0, r1) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    list.push([new THREE.CylinderGeometry(r1, r0, len, 7), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))]);
    list.push([new THREE.SphereGeometry(r1 * 1.02, 7, 5), M(b.x, b.y, b.z)]);
  };
  // 네 손가락: 세 마디가 점점 말려 들어가 물체를 감쌈 (가운뎃손가락이 가장 김)
  const fx = [0.0275, 0.0095, -0.0095, -0.0275].map((x) => x * side * -1);
  const fl = [0.9, 1.0, 0.96, 0.78];
  const fr = [0.0088, 0.0092, 0.0088, 0.0076];
  for (let k = 0; k < 4; k++) {
    let p = new THREE.Vector3(fx[k], -0.086 + (k === 0 || k === 3 ? 0.006 : 0), 0.002);
    list.push([new THREE.SphereGeometry(fr[k] * 1.12, 7, 5), M(p.x, p.y, p.z)]);
    const lens = [0.042, 0.027, 0.021].map((l) => l * fl[k]);
    const ang = [1.12, 2.3, 3.15];
    for (let j = 0; j < 3; j++) {
      const th = ang[j] + (k - 1.5) * 0.04;
      const q = p.clone().add(new THREE.Vector3(fx[k] * 0.06 * (j === 0 ? 1 : 0), -Math.cos(th) * lens[j], Math.sin(th) * lens[j]));
      seg(p, q, fr[k] * (1 - j * 0.08), fr[k] * (0.92 - j * 0.1));
      p = q;
    }
  }
  // 엄지: 손바닥 옆에서 물체 반대편으로 돌아 감음
  const tx = -side; // 오른손 엄지 = -X
  const t0 = new THREE.Vector3(tx * 0.034, -0.02, 0.006);
  const t1 = new THREE.Vector3(tx * 0.043, -0.05, 0.026);
  const t2 = new THREE.Vector3(tx * 0.03, -0.074, 0.05);
  const t3 = new THREE.Vector3(tx * 0.012, -0.09, 0.064);
  list.push([new THREE.SphereGeometry(0.014, 7, 5).scale(1, 1.4, 1), M(t0.x, t0.y, t0.z)]);
  seg(t0, t1, 0.0125, 0.0115);
  seg(t1, t2, 0.0112, 0.0102);
  seg(t2, t3, 0.0098, 0.0088);
  const g = _mergeGeos(list);
  _handGeos[side] = g;
  return g;
}

let _armGeos = null;
function buildArmRig(sleeveMat, handMat, side) {
  const G = _armGeos || (_armGeos = {
    upper: new THREE.CylinderGeometry(0.05, 0.057, ARM_UPPER, 10),
    fore: new THREE.CylinderGeometry(0.039, 0.048, ARM_FORE, 10),
    shoulder: new THREE.SphereGeometry(0.062, 10, 8),
    elbow: new THREE.SphereGeometry(0.049, 10, 8),
    cuff: new THREE.CylinderGeometry(0.044, 0.044, 0.035, 10)
  });
  const arm = new THREE.Group();
  const upper = new THREE.Mesh(G.upper, sleeveMat);
  const fore = new THREE.Mesh(G.fore, sleeveMat);
  const shoulder = new THREE.Mesh(G.shoulder, sleeveMat);
  const elbow = new THREE.Mesh(G.elbow, sleeveMat);
  const cuff = new THREE.Mesh(G.cuff, sleeveMat);
  cuff.position.y = -ARM_FORE / 2 + 0.012;
  fore.add(cuff);
  const hand = new THREE.Mesh(HandGeo(side), handMat);
  for (const m of [upper, fore, shoulder, elbow, hand]) { m.castShadow = true; arm.add(m); }
  arm.userData = { upper, fore, shoulder, elbow, hand, cuff, side, sleeves: [upper, fore, shoulder, elbow, cuff] };
  return arm;
}

// S: 어깨, T: 쥘 지점(그룹 좌표), palmN: 손바닥이 향할 방향, pole: 팔꿈치가 향할 방향
const _v = () => new THREE.Vector3();
function poseArm(arm, S, T, palmN, pole) {
  const u = arm.userData;
  const a = ARM_UPPER, b = ARM_FORE;
  const Y = _v(), Z = _v(), X = _v(), E = _v(), dir = _v(), pn = _v();
  const basis = new THREE.Matrix4();
  let W = T.clone();
  for (let it = 0; it < 4; it++) {
    dir.subVectors(W, S);
    let d = dir.length();
    dir.normalize();
    d = Math.min(Math.max(d, 0.12), a + b - 0.002);
    const Wc = S.clone().addScaledVector(dir, d);
    const along = (a * a - b * b + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, a * a - along * along));
    pn.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    E.copy(S).addScaledVector(dir, along).addScaledVector(pn, h);
    // 손 방향: 손가락 = 아래팔 방향을 따라가되, 손바닥은 palmN 쪽으로
    Y.subVectors(Wc, E).normalize().negate();
    Z.copy(palmN).addScaledVector(Y, -palmN.dot(Y));
    if (Z.lengthSq() < 1e-4) Z.set(0, 0, 1).addScaledVector(Y, -Y.z);
    Z.normalize();
    X.crossVectors(Y, Z);
    basis.makeBasis(X, Y, Z);
    const off = HAND_GRIP.clone().applyMatrix4(basis);
    const nextW = T.clone().sub(off);
    if (it === 3) { W = Wc; break; }
    W = nextW;
  }
  const up = new THREE.Vector3(0, 1, 0);
  const place = (mesh, A, B) => {
    mesh.position.addVectors(A, B).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(up, _v().subVectors(A, B).normalize());
  };
  place(u.upper, S, E);
  place(u.fore, E, W);
  u.shoulder.position.copy(S);
  u.elbow.position.copy(E);
  u.hand.position.copy(W);
  u.hand.quaternion.setFromRotationMatrix(basis);
  u.pose = { S: S.clone(), E: E.clone(), W: W.clone() };
}

// 총 모양 측정 (무기 그룹 좌표): 꼬리(개머리) 끝 z · 길이 · 단면별 위아래
const _gunProfiles = new Map();
function gunProfile(id, wgroup) {
  if (id && _gunProfiles.has(id)) return _gunProfiles.get(id);
  const pts = [];
  const prevParent = wgroup.parent;
  if (prevParent) prevParent.remove(wgroup);
  wgroup.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  wgroup.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    for (let p = o; p && p !== wgroup; p = p.parent) if (p.visible === false || p.userData.fpOnly || (p.isLight)) return;
    if (o.material && (o.material.blending === THREE.AdditiveBlending || o.material.transparent && o.material.opacity < 0.5)) return;
    const pa = o.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pa.count / 300));
    for (let i = 0; i < pa.count; i += step) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); pts.push(v.x, v.y, v.z); }
  });
  if (prevParent) prevParent.add(wgroup);
  let zmin = 1e9, zmax = -1e9;
  for (let i = 2; i < pts.length; i += 3) { zmin = Math.min(zmin, pts[i]); zmax = Math.max(zmax, pts[i]); }
  if (!pts.length) { zmin = -0.7; zmax = 0.45; }
  const slice = (z) => {
    for (const w of [0.02, 0.04, 0.08]) {
      let mn = 1e9, mx = -1e9, sx = 0, n = 0;
      for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 2] - z) < w) { mn = Math.min(mn, pts[i + 1]); mx = Math.max(mx, pts[i + 1]); sx += pts[i]; n++; }
      if (n) return { min: mn, max: mx, x: sx / n };
    }
    return { min: -0.05, max: 0.03, x: 0 };
  };
  const prof = { zmin, zmax, L: zmax - zmin, slice, butt: slice(zmax - 0.02) };
  if (id) _gunProfiles.set(id, prof);
  return prof;
}

// 소총 낮은 견착(low ready): 개머리판을 오른쪽 어깨 오목한 곳에, 총구는 살짝 아래로
const SHOULDER_R = new THREE.Vector3(0.212, 1.365, -0.03);
const SHOULDER_L = new THREE.Vector3(-0.2, 1.365, -0.06);
function poseSoldierHold(parts, prof, pistol) {
  const mount = parts.weaponMount;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let rLocal, lLocal, palmR, palmL;
  if (pistol) {
    // 권총: 두 손으로 감싸 쥐고 가슴 앞에서 총구를 약간 아래로
    mount.rotation.set(-0.32, 0, 0);
    mount.position.set(0.07, 1.16, -0.34);
    const zr = prof.zmax - prof.L * 0.2;
    const sr = prof.slice(zr);
    rLocal = new THREE.Vector3(sr.x + 0.004, clamp(sr.min + 0.05, sr.max - 0.11, sr.max - 0.045), zr);
    lLocal = new THREE.Vector3(sr.x - 0.018, rLocal.y - 0.022, zr - 0.012);
    palmR = new THREE.Vector3(-0.9, 0.25, -0.1).normalize();
    palmL = new THREE.Vector3(0.75, 0.6, -0.1).normalize();
  } else {
    const pitch = -0.2;
    mount.rotation.set(pitch, 0, 0);
    const butt = new THREE.Vector3(0, (prof.butt.min + prof.butt.max) / 2, prof.zmax);
    butt.applyEuler(mount.rotation);
    mount.position.set(0.13 - butt.x, 1.29 - butt.y, -0.135 - butt.z);
    const zr = prof.zmax - prof.L * 0.25;
    const sr = prof.slice(zr);
    rLocal = new THREE.Vector3(sr.x, clamp(sr.min + 0.045, sr.max - 0.14, sr.max - 0.04), zr);
    // 왼손: 앞으로 뻗을 수 있는 만큼 (긴 총은 탄창 앞 총열 덮개)
    const zl = prof.zmax - Math.min(prof.L * 0.44, 0.56);
    const sl = prof.slice(zl);
    lLocal = new THREE.Vector3(sl.x, clamp(sl.min + 0.015, sl.max - 0.09, sl.max - 0.03), zl);
    palmR = new THREE.Vector3(-0.85, 0.35, 0).normalize();
    palmL = new THREE.Vector3(0.35, 1, -0.05).normalize();
  }
  mount.updateMatrix();
  const toGroup = (p) => p.clone().applyMatrix4(mount.matrix);
  // 아래로 내린 총구 방향에 맞춰 손바닥 방향도 기울임
  const q = mount.quaternion;
  poseArm(parts.rightArm, SHOULDER_R, toGroup(rLocal), palmR.clone().applyQuaternion(q), new THREE.Vector3(0.75, -0.6, 0.25).normalize());
  poseArm(parts.leftArm, SHOULDER_L, toGroup(lLocal), palmL.clone().applyQuaternion(q), new THREE.Vector3(-0.55, -0.8, 0.15).normalize());
}
window.UrbanFPS.poseSoldierHold = poseSoldierHold;
window.UrbanFPS.gunProfile = gunProfile;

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
        m.emissive.setHex(on ? (this.thermalColor ? 0x9c9c9c : 0xd6d6d6) : m.userData.origEmissive);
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

    // 팔: 위팔 · 아래팔 · 손 (총을 쥔 자세는 무기를 들 때 holdWeapon 이 다시 잡음)
    const handMat = ww2 ? skinMat : new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.8 });
    const rightArm = buildArmRig(blackUniform, handMat, 1);
    const leftArm = buildArmRig(blackUniform, handMat, -1);
    group.add(rightArm, leftArm);

    // 무기 마운트 + 기본 자세 (소총 기준) — 길리슈트 술이 이 자세에 맞춰 붙음
    const weaponMount = new THREE.Group();
    group.add(weaponMount);
    poseSoldierHold({ rightArm, leftArm, weaponMount }, { zmin: -0.76, zmax: 0.47, L: 1.23, butt: { min: -0.16, max: -0.03 }, slice: (z) => (z > 0.1 ? { min: -0.11, max: -0.03, x: 0 } : { min: -0.03, max: 0.035, x: 0 }) }, false);

    const parts = { leftLeg, rightLeg, leftArm, rightArm, helmet, head, skinMat, slotIdx, cls, bootMat, faceGroup };
    if (ww2) this._dressGI(group, parts);
    if (ww2 && cls) this._dressClass(group, parts, cls);

    return { group, leftLeg, rightLeg, leftArm, rightArm, head, helmet, nvg, healCross, iffTag, weaponMount, faceGroup };
  }

  _spawnAlly(name, weaponIds, x, z, slotIdx) {
    const ww2 = window.UrbanFPS.MAP_THEME === 'normandy';
    const cls = ww2 ? ({ thompson: 'assault', bar: 'mg', stg44: 'auto', m1903: 'sniper', mg42: 'mg' }[weaponIds[0]] || 'rifle') : null;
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
      name, slotIdx, group, cls,
      leftLeg, rightLeg, leftArm, rightArm, nvg, healCross,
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
      wood: new THREE.MeshStandardMaterial({ color: 0x6b4e32, roughness: 0.8 }),
      leather: new THREE.MeshStandardMaterial({ color: 0x5a3e26, roughness: 0.7 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x23251f, roughness: 0.75 })
    });
    // 병과별 복장: 상의 · 바지 · 철모 색, 각반/장화, 탄띠, 배낭, 무릎 보호대, 부대 마크
    const ST = {
      rifle: { jacket: 0x8a7d58, pants: 0x5e573f, helmet: 0x4b4e36, net: true, gaiter: 0xa79a72, belt: 'cart', pack: 'haversack', patch: 'div29', helmetMark: 'div29' },
      assault: { jacket: 0x6b6748, pants: 0x54503a, helmet: 0x45473a, net: false, boots: 'buckle', boot: 0x4a3320, belt: 'pistol', pack: 'vest', patch: 'ranger', helmetMark: 'diamond', long: true },
      auto: { jacket: 0xa79f7c, pants: 0x9a9170, helmet: 0x50523a, net: true, boots: 'jump', boot: 0x6a4428, belt: 'pistol', pack: 'musette', patch: 'eagle', patchR: 'flag', knee: 0x8a8264, cargo: true },
      mg: { jacket: 0x59603f, pants: 0x555b3c, helmet: 0x3f4430, net: true, gaiter: 0x8c8462, belt: 'none', pack: 'frame', patch: 'bigred1', knee: 0x4e3a26 },
      sniper: { jacket: 0x8a7d58, pants: 0x5e573f, helmet: 0x4b4e36, net: true, gaiter: 0xa79a72, belt: 'cart', pack: 'haversack', patch: null },
      flame: { jacket: 0x7c7553, pants: 0x6d6748, helmet: 0x4b4e36, net: false, gaiter: 0x9a8e68, belt: 'pistol', pack: 'tanks', patch: 'esb', helmetMark: 'castle', gasmask: true, gauntlet: true }
    };
    const st = ST[o.cls] || ST.rifle;
    const jacket = new THREE.MeshStandardMaterial({ color: st.jacket, roughness: 0.95 });
    o.jacketMat = jacket;
    o.leftLeg.material.color.setHex(st.pants);
    if (o.helmet && o.helmet.material) o.helmet.material.color.setHex(st.helmet);
    if (o.bootMat && st.boot) o.bootMat.color.setHex(st.boot);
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
    add(group, B(0.5, st.long ? 0.6 : 0.5, 0.3), jacket, 0, st.long ? 1.15 : 1.2, 0);
    add(group, B(0.3, 0.06, 0.24), jacket, 0, 1.47, 0, 0.1, 0, 0);
    for (let k = 0; k < (st.long ? 5 : 4); k++) add(group, B(0.022, 0.022, 0.01), C.metal, 0, 1.4 - k * 0.1, -0.153);
    if (o.cls !== 'auto') for (const sx of [-1, 1]) add(group, B(0.12, 0.05, 0.012), jacket, sx * 0.12, 1.33, -0.156);
    // 허리띠: 소총 탄띠(10칸) · 권총 벨트(작은 주머니 2) · 없음(BAR 탄띠를 따로 맴)
    if (st.belt !== 'none') {
      add(group, B(0.52, st.belt === 'cart' ? 0.08 : 0.05, 0.32), C.web, 0, 0.86, 0);
      add(group, B(0.06, 0.05, 0.02), C.metal, 0, 0.86, -0.17);
      if (st.belt === 'cart') for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) add(group, B(0.065, 0.075, 0.04), C.webDark, sx * (0.04 + k * 0.05), 0.86, -0.175);
      else for (const sx of [-1, 1]) add(group, B(0.07, 0.09, 0.04), C.webDark, sx * 0.17, 0.85, -0.17);
    }
    // 멜빵 (앞 두 줄 · 뒤 X) — 강습 조끼 · 화염방사기 멜빵을 입은 병과는 생략
    if (st.pack !== 'vest' && st.pack !== 'tanks') for (const sx of [-1, 1]) {
      add(group, B(0.045, 0.5, 0.012), C.web, sx * 0.12, 1.13, -0.157, 0, 0, sx * 0.05);
      add(group, B(0.045, 0.52, 0.012), C.web, sx * 0.05, 1.12, 0.157, 0, 0, sx * 0.35);
    }
    // 등짐
    if (st.pack === 'haversack') {
      add(group, B(0.3, 0.3, 0.12), C.webDark, 0, 1.2, 0.22);
      add(group, new THREE.CylinderGeometry(0.06, 0.06, 0.38, 10), C.blanket, 0, 1.4, 0.23, 0, 0, Math.PI / 2);
      add(group, B(0.14, 0.2, 0.03), C.webDark, 0, 1.0, 0.29);
      add(group, B(0.03, 0.18, 0.03), C.wood, 0, 0.84, 0.3);
    } else if (st.pack === 'vest') {
      // 오마하 강습 조끼: 앞에 큰 주머니 4개 + 등 쪽 큰 주머니
      add(group, B(0.46, 0.42, 0.04), C.web, 0, 1.17, -0.16);
      for (const sx of [-1, 1]) for (const y of [1.3, 1.08]) {
        add(group, B(0.15, 0.15, 0.06), C.webDark, sx * 0.12, y, -0.19);
        add(group, B(0.155, 0.045, 0.064), C.web, sx * 0.12, y + 0.065, -0.19);
      }
      add(group, B(0.36, 0.26, 0.1), C.web, 0, 1.12, 0.2);
    } else if (st.pack === 'musette') {
      // 공수부대: 엉덩이 쪽 머세트 가방 + 다리에 묶은 방독면 가방 · 반달형 쌍 주머니
      add(group, B(0.26, 0.22, 0.1), C.webDark, 0, 0.98, 0.22);
      add(group, B(0.27, 0.06, 0.105), C.web, 0, 1.08, 0.22);
      add(group, B(0.09, 0.16, 0.12), C.rubber, -0.24, 0.92, 0.0);
      add(o.leftLeg, B(0.05, 0.16, 0.13), C.webDark, -0.12, 0.12, 0.0);
    } else if (st.pack === 'frame') {
      add(group, B(0.34, 0.4, 0.07), C.wood, 0, 1.18, 0.2);
      add(group, B(0.3, 0.26, 0.12), C.webDark, 0, 1.12, 0.26);
    } else if (st.pack === 'tanks') {
      // M2-2 화염방사기 등짐: 연료통 2개 + 가운데 위 질소 압축 구 + 지게 틀 + 호스
      const tankM = new THREE.MeshStandardMaterial({ color: 0x4b5236, roughness: 0.6, metalness: 0.35 });
      for (const sx of [-1, 1]) {
        add(group, new THREE.CylinderGeometry(0.1, 0.1, 0.56, 16), tankM, sx * 0.11, 1.12, 0.26);
        add(group, new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), tankM, sx * 0.11, 1.4, 0.26);
        add(group, new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), tankM, sx * 0.11, 0.84, 0.26);
        add(group, new THREE.CylinderGeometry(0.02, 0.02, 0.05, 10), C.metal, sx * 0.11, 1.52, 0.26);
        // 어깨 멜빵
        add(group, B(0.05, 0.5, 0.014), C.web, sx * 0.12, 1.15, -0.158, 0, 0, sx * 0.04);
      }
      add(group, new THREE.SphereGeometry(0.075, 14, 10), C.metal, 0, 1.33, 0.32);
      add(group, B(0.36, 0.04, 0.05), C.metal, 0, 0.92, 0.2);
      add(group, B(0.36, 0.04, 0.05), C.metal, 0, 1.36, 0.2);
      const hp = [new THREE.Vector3(0.11, 0.82, 0.3), new THREE.Vector3(0.22, 0.72, 0.18), new THREE.Vector3(0.26, 0.85, -0.05), new THREE.Vector3(0.2, 1.0, -0.2)];
      add(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 16, 0.016, 8, false), C.rubber, 0, 0, 0);
    }
    // 수통 (오른쪽 엉덩이) · 구급 주머니 (왼쪽 앞)
    add(group, new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), C.webDark, 0.24, 0.76, 0.08);
    if (st.belt !== 'none') add(group, B(0.09, 0.07, 0.04), C.web, -0.2, 0.78, -0.15);
    // 다리: 캔버스 각반 · 버클 전투화 · 점프 부츠 · 무릎 보호대 · 건빵 주머니
    for (const leg of [o.leftLeg, o.rightLeg]) {
      if (st.gaiter) {
        const gm = new THREE.MeshStandardMaterial({ color: st.gaiter, roughness: 0.95 });
        add(leg, B(0.21, 0.24, 0.23), gm, 0, -0.25, 0);
        for (let k = 0; k < 3; k++) add(leg, B(0.215, 0.012, 0.235), C.webDark, 0, -0.33 + k * 0.08, 0);
      } else if (st.boots === 'buckle') {
        add(leg, B(0.205, 0.2, 0.225), o.bootMat, 0, -0.26, 0);
        for (const y of [-0.21, -0.29]) {
          add(leg, B(0.21, 0.02, 0.23), C.leather, 0, y, 0);
          add(leg, B(0.035, 0.03, 0.012), C.metal, 0.07, y, -0.118);
        }
      } else if (st.boots === 'jump') {
        add(leg, B(0.205, 0.26, 0.225), o.bootMat, 0, -0.24, 0);
        for (let k = 0; k < 5; k++) add(leg, B(0.06, 0.008, 0.008), C.rubber, 0, -0.33 + k * 0.045, -0.115);
      }
      if (st.knee) {
        const km = new THREE.MeshStandardMaterial({ color: st.knee, roughness: 0.8 });
        add(leg, B(0.17, 0.12, 0.03), km, 0, 0.06, -0.115);
        for (const y of [0.1, 0.02]) add(leg, B(0.2, 0.014, 0.225), C.webDark, 0, y, 0);
      }
      if (st.cargo) {
        const sx = leg === o.leftLeg ? -1 : 1;
        add(leg, B(0.035, 0.15, 0.15), o.leftLeg.material, sx * 0.105, 0.06, -0.01);
        add(leg, B(0.038, 0.04, 0.155), jacket, sx * 0.106, 0.13, -0.01);
      }
    }
    // 소매: 상의와 같은 천 (손은 buildArmRig 에서 피부로)
    for (const arm of [o.leftArm, o.rightArm]) for (const m of arm.userData.sleeves) m.material = jacket;
    // 어깨 부대 마크 (왼쪽 위팔) · 공수부대는 오른쪽 어깨에 성조기 완장
    if (st.patch) this._onSleeve(o.leftArm, o.leftArm.userData.upper, new THREE.Mesh(new THREE.PlaneGeometry(0.075, st.patch === 'eagle' ? 0.095 : 0.075), this._insignia(st.patch)), 0.085, 0.053);
    if (st.patchR) this._onSleeve(o.rightArm, o.rightArm.userData.upper, new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.055), this._insignia(st.patchR)), 0.08, 0.053);
    // 화염방사병: 방염 가죽 장갑(긴 소매 덮개)
    if (st.gauntlet) {
      for (const arm of [o.leftArm, o.rightArm]) {
        arm.userData.hand.material = C.leather;
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.05, 0.11, 12), C.leather);
        cuff.position.y = -ARM_FORE / 2 + 0.05;
        cuff.castShadow = true;
        arm.userData.fore.add(cuff);
      }
    }
    // 철모: 그물 · 턱끈 · 마크
    if (st.net) {
      const net = add(group, new THREE.SphereGeometry(0.178, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), C.net, 0, 1.66, 0);
      net.scale.set(1, 0.86, 1.06);
      net.castShadow = false;
    }
    for (const sx of [-1, 1]) add(group, B(0.012, 0.12, 0.018), C.webDark, sx * 0.16, 1.6, 0.02, 0, 0, sx * 0.15);
    const helmetDecal = (kind, back) => {
      const el = 0.42;
      const n = new THREE.Vector3(0, Math.sin(el), (back ? 1 : -1) * Math.cos(el) * 1.06).normalize();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(kind === 'diamond' ? 0.07 : 0.06, kind === 'diamond' ? 0.07 : 0.06), this._insignia(kind));
      m.position.set(0, 1.66 + Math.sin(el) * 0.148, (back ? 1 : -1) * Math.cos(el) * 0.185);
      m.lookAt(m.position.clone().add(n));
      group.add(m);
      return m;
    };
    if (st.helmetMark) helmetDecal(st.helmetMark, st.helmetMark === 'diamond');
    // 화염방사병: M2 강습용 방독면 (얼굴을 덮는 고무 면체 + 두 눈 렌즈 + 정화통)
    if (st.gasmask) {
      const face = add(group, new THREE.SphereGeometry(0.13, 16, 10, Math.PI * 1.12, Math.PI * 0.76, Math.PI * 0.28, Math.PI * 0.5), C.rubber, 0, 1.585, 0.0);
      face.scale.set(1.05, 1.15, 1.08);
      const lensM = new THREE.MeshStandardMaterial({ color: 0x3a4a50, roughness: 0.05, metalness: 0.7 });
      for (const sx of [-1, 1]) {
        add(group, new THREE.CylinderGeometry(0.032, 0.032, 0.02, 16).rotateX(Math.PI / 2), C.metal, sx * 0.048, 1.615, -0.135);
        add(group, new THREE.CircleGeometry(0.026, 16), lensM, sx * 0.048, 1.615, -0.146, 0, Math.PI, 0);
      }
      add(group, new THREE.CylinderGeometry(0.03, 0.036, 0.06, 14).rotateX(Math.PI / 2), C.metal, 0, 1.525, -0.155);
      add(group, new THREE.CylinderGeometry(0.038, 0.038, 0.05, 14).rotateX(Math.PI / 2), C.rubber, 0, 1.52, -0.19);
      for (const sx of [-1, 1]) add(group, B(0.012, 0.012, 0.2), C.rubber, sx * 0.125, 1.6, 0.0);
      if (o.faceGroup) o.faceGroup.visible = false;
    }
    // 분대원마다 조금씩 다르게: 수류탄을 멜빵에 · 탄약 띠(반도리어)
    if (o.cls === 'rifle' || !o.cls) {
      if (o.slotIdx % 2 === 0) for (const sx of [-1, 1]) add(group, new THREE.SphereGeometry(0.035, 8, 6), C.metal, sx * 0.12, 1.24, -0.18);
    }
  }

  // 팔(위팔 · 아래팔 메시)의 바깥쪽 면에 붙이기: 팔 자세가 바뀌어도 함께 움직임
  _onSleeve(arm, seg, mesh, along, out = 0.052) {
    const side = arm.userData.side;
    const outL = new THREE.Vector3(side, 0, 0).applyQuaternion(seg.quaternion.clone().invert());
    outL.y = 0; outL.normalize();
    const Y = new THREE.Vector3(0, 1, 0);
    const X = new THREE.Vector3().crossVectors(Y, outL);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, outL));
    mesh.position.copy(outL).multiplyScalar(out).addScaledVector(Y, along);
    seg.add(mesh);
    return mesh;
  }

  // 부대 마크 · 철모 표식 (캔버스로 그림, 종류별 1번만 생성)
  _insignia(kind) {
    this._insig = this._insig || {};
    if (this._insig[kind]) return this._insig[kind];
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    const circ = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
    if (kind === 'div29') {
      // 29사단: 파랑 · 회색 태극 모양
      circ(32, 32, 30, '#1f3a7a');
      x.fillStyle = '#9aa0a6';
      x.beginPath(); x.arc(32, 32, 30, -Math.PI / 2, Math.PI / 2); x.arc(32, 47, 15, Math.PI / 2, -Math.PI / 2, true); x.arc(32, 17, 15, Math.PI / 2, -Math.PI / 2, false); x.fill();
    } else if (kind === 'ranger') {
      // 레인저 두루마리 마크
      x.fillStyle = '#111'; x.beginPath(); x.moveTo(2, 18); x.quadraticCurveTo(32, 6, 62, 18); x.lineTo(62, 46); x.quadraticCurveTo(32, 34, 2, 46); x.closePath(); x.fill();
      x.strokeStyle = '#e8892b'; x.lineWidth = 3; x.stroke();
      x.fillStyle = '#e8892b'; x.font = 'bold 11px sans-serif'; x.textAlign = 'center'; x.fillText('RANGER', 32, 36);
    } else if (kind === 'diamond') {
      // 2레인저 대대: 철모 뒤 주황 마름모
      x.fillStyle = '#e8892b'; x.beginPath(); x.moveTo(32, 4); x.lineTo(60, 32); x.lineTo(32, 60); x.lineTo(4, 32); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.fillRect(29, 18, 6, 28);
    } else if (kind === 'eagle') {
      // 공수사단: 검은 방패 + 흰 독수리 머리 + 위에 AIRBORNE 탭
      x.fillStyle = '#111'; x.fillRect(4, 0, 56, 12);
      x.fillStyle = '#e8d488'; x.font = 'bold 8px sans-serif'; x.textAlign = 'center'; x.fillText('AIRBORNE', 32, 9);
      x.fillStyle = '#111'; x.beginPath(); x.moveTo(6, 14); x.lineTo(58, 14); x.lineTo(58, 44); x.quadraticCurveTo(32, 66, 6, 44); x.closePath(); x.fill();
      circ(30, 34, 12, '#f4f1e8');
      x.fillStyle = '#e0a020'; x.beginPath(); x.moveTo(38, 32); x.lineTo(50, 38); x.lineTo(38, 40); x.closePath(); x.fill();
      circ(33, 31, 2, '#111');
    } else if (kind === 'flag') {
      x.fillStyle = '#f4f1e8'; x.fillRect(0, 8, 64, 48);
      x.fillStyle = '#b22234'; for (let k = 0; k < 7; k++) x.fillRect(0, 8 + k * 7, 64, 3.5);
      x.fillStyle = '#3c3b6e'; x.fillRect(0, 8, 28, 24);
      x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) x.fillRect(3 + i * 7, 11 + j * 7, 2, 2);
    } else if (kind === 'bigred1') {
      // 1사단: 올리브 방패 + 빨간 1
      x.fillStyle = '#4a5034'; x.beginPath(); x.moveTo(6, 4); x.lineTo(58, 4); x.lineTo(58, 44); x.quadraticCurveTo(32, 66, 6, 44); x.closePath(); x.fill();
      x.fillStyle = '#c0201c'; x.fillRect(27, 12, 10, 38); x.beginPath(); x.moveTo(27, 12); x.lineTo(19, 20); x.lineTo(27, 22); x.fill();
    } else if (kind === 'esb') {
      // 공병 특수여단: 파란 원 + 금색 닻
      circ(32, 32, 29, '#1d4f91');
      x.strokeStyle = '#e6c25a'; x.lineWidth = 4;
      x.beginPath(); x.moveTo(32, 12); x.lineTo(32, 50); x.moveTo(20, 20); x.lineTo(44, 20); x.stroke();
      x.beginPath(); x.arc(32, 36, 14, 0.2, Math.PI - 0.2); x.stroke();
    } else if (kind === 'castle') {
      // 공병 성 표식 (흰색)
      x.fillStyle = '#eeeadc';
      x.fillRect(10, 26, 44, 26);
      for (const cx of [10, 26, 42]) x.fillRect(cx, 14, 12, 14);
      x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(28, 38, 8, 14);
    }
    const t = new THREE.CanvasTexture(c);
    const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    this._insig[kind] = m;
    return m;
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
    const leather = M.leather || (M.leather = new THREE.MeshStandardMaterial({ color: 0x5a3e26, roughness: 0.7 }));
    // 팔(위팔 · 아래팔 메시)의 바깥쪽 면에 붙이기: 팔 자세가 바뀌어도 함께 움직임
    const onSleeve = (arm, seg, mesh, along, out = 0.052) => {
      const side = arm.userData.side;
      const outL = new THREE.Vector3(side, 0, 0).applyQuaternion(seg.quaternion.clone().invert());
      outL.y = 0; outL.normalize();
      const Y = new THREE.Vector3(0, 1, 0);
      const X = new THREE.Vector3().crossVectors(Y, outL);
      mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, outL));
      mesh.position.copy(outL).multiplyScalar(out).addScaledVector(Y, along);
      seg.add(mesh);
      return mesh;
    };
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
      // BAR 탄띠 (M1937): 허리 앞에 20발 탄창 주머니 6칸
      for (let k = 0; k < 6; k++) {
        const x = -0.19 + k * 0.076;
        add(group, B(0.068, 0.12, 0.05), M.webDark, x, 0.86, -0.2);
        add(group, B(0.07, 0.03, 0.054), M.web, x, 0.93, -0.2);
        add(group, new THREE.CylinderGeometry(0.007, 0.007, 0.006, 8).rotateX(Math.PI / 2), M.brass, x, 0.92, -0.228);
      }
      // 철모 위 방풍 고글 (가죽 띠로 철모를 두름)
      const band = add(group, new THREE.TorusGeometry(0.172, 0.009, 6, 28), leather, 0, 1.675, 0, Math.PI / 2 - 0.12, 0, 0);
      band.scale.set(1, 1.06, 1);
      for (const sx of [-1, 1]) {
        add(group, new THREE.CylinderGeometry(0.03, 0.033, 0.03, 14).rotateX(Math.PI / 2), M.link, sx * 0.045, 1.705, -0.165, -0.45, 0, 0);
        const lens = add(group, new THREE.CircleGeometry(0.024, 14), M.lens || (M.lens = new THREE.MeshStandardMaterial({ color: 0x9fb8b0, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.75 })), sx * 0.045, 1.712, -0.181, -0.45 + Math.PI, 0, 0);
        lens.rotation.set(Math.PI + 0.45, 0, 0);
      }
      // 배낭 위에 담요 말이 (무거운 짐)
      add(group, new THREE.CylinderGeometry(0.06, 0.06, 0.46, 12).rotateZ(Math.PI / 2), M.hood, 0, 1.4, 0.22);
      for (const sx of [-0.15, 0.15]) add(group, new THREE.TorusGeometry(0.062, 0.006, 4, 14).rotateY(Math.PI / 2), leather, sx, 1.4, 0.22);
      add(group, new THREE.CylinderGeometry(0.035, 0.035, 0.5, 10), M.webDark, 0.08, 1.15, 0.33, 0, 0, 0.5);
    } else if (cls === 'sniper') {
      // 길리슈트: 위장 작업복 위에 삼베 술 수백 가닥이 층층이 늘어져 몸 윤곽을 지움 (InstancedMesh 로 가볍게)
      const camo = window.UrbanFPS.camoPaintTex ? window.UrbanFPS.camoPaintTex() : null;
      const smock = new THREE.MeshStandardMaterial({ map: camo, color: 0x9a9480, roughness: 1 });
      for (const m of [o.leftLeg, o.rightLeg]) m.material = smock;
      for (const arm of [o.leftArm, o.rightArm]) for (const m of arm.userData.sleeves) m.material = smock;
      for (const c of group.children) if (c.material === o.jacketMat) c.material = smock;
      const stripMat = new THREE.MeshStandardMaterial({
        map: window.UrbanFPS.burlapStripTex ? window.UrbanFPS.burlapStripTex() : null,
        alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1
      });
      const depthMat = window.UrbanFPS.burlapDepthMat ? window.UrbanFPS.burlapDepthMat() : null;
      const fiberMat = new THREE.MeshStandardMaterial({ map: window.UrbanFPS.burlapFiberTex ? window.UrbanFPS.burlapFiberTex() : null, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
      // 얼굴: 위장 크림을 바른 피부 · 가죽 장갑
      if (o.skinMat) o.skinMat.color.setHex(0x8a7556);
      const glove = new THREE.MeshStandardMaterial({ color: 0x4e3d2b, roughness: 0.85 });
      for (const arm of [o.leftArm, o.rightArm]) arm.userData.hand.material = glove;
      const pal = [0x5b5a3c, 0x6e5f40, 0x8a7a55, 0x3d4a2c, 0x7d7650, 0x4a3d2c, 0x6b6a45, 0x9a8a62, 0x535a36].map((h) => new THREE.Color(h));
      // 한 가닥: 위쪽 끝이 원점, 아래로 늘어지며 끝이 바깥(+Z)으로 휨. 모양 3종 (곧음 · 왼쪽 말림 · 오른쪽 말림 + 비틀림)
      const mkStrip = (curl, twistAmt) => {
        const geo = new THREE.PlaneGeometry(1, 1, 2, 7);
        geo.translate(0, -0.5, 0);
        const sp = geo.attributes.position;
        for (let i = 0; i < sp.count; i++) {
          const y = -sp.getY(i), xx = sp.getX(i);
          // 가로로 살짝 오목(골) + 아래로 갈수록 바깥으로 휨 + 말림 · 비틀림
          const tw = y * twistAmt;
          const nx = xx * Math.cos(tw), nz = xx * Math.sin(tw);
          sp.setX(i, nx + curl * y * y * 0.35);
          sp.setZ(i, nz + y * y * 0.3 - Math.abs(xx) * 0.12);
        }
        geo.computeVertexNormals();
        return geo;
      };
      const stripGeos = [mkStrip(0, 0.4), mkStrip(0.5, 1.6), mkStrip(-0.5, -1.4)];
      const fiberGeo = mkStrip(0.2, 0.8);
      const R = (a, b) => a + Math.random() * (b - a);
      const tmpY = new THREE.Vector3(), tmpZ = new THREE.Vector3(), tmpX = new THREE.Vector3();
      const basis = new THREE.Matrix4(), twist = new THREE.Quaternion(), qq = new THREE.Quaternion();
      const AXY = new THREE.Vector3(0, 1, 0);
      // place(i) → { p: 붙는 점, n: 바깥 방향, d: 아래 방향(부모 기준), len, w, tilt }
      const strips = (parent, n, place, tag) => {
        // 모양 3종으로 나눠 InstancedMesh 3개 + 잔 실오라기 1개
        const parts = stripGeos.map((g) => ({ geo: g, list: [] }));
        for (let i = 0; i < n; i++) parts[i % 3].list.push(place(i));
        const fibers = [];
        for (let i = 0; i < Math.round(n * 0.35); i++) { const f = place(i); f.w *= 0.45; f.len *= R(0.9, 1.3); f.fiber = true; fibers.push(f); }
        let first = null;
        for (const part of [...parts, { geo: fiberGeo, list: fibers, fiber: true }]) {
          if (!part.list.length) continue;
          const im = buildIM(part.geo, part.fiber ? fiberMat : stripMat, part.list);
          if (tag) im.userData.headGear = true;
          parent.add(im);
          if (!first) first = im;
        }
        return first;
      };
      const buildIM = (geo, mat, list) => {
        const n = list.length;
        const im = new THREE.InstancedMesh(geo, mat, n);
        const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), col = new THREE.Color();
        for (let i = 0; i < n; i++) {
          const s = list[i];
          // 늘어지는 방향 = 아래 + 바깥으로 약간
          const dir = s.d.clone().addScaledVector(s.n, s.tilt).normalize();
          tmpY.copy(dir).negate();
          tmpZ.copy(s.n).addScaledVector(tmpY, -s.n.dot(tmpY)).normalize();
          tmpX.crossVectors(tmpY, tmpZ);
          basis.makeBasis(tmpX, tmpY, tmpZ);
          qq.setFromRotationMatrix(basis);
          twist.setFromAxisAngle(AXY, R(-0.6, 0.6));
          qq.multiply(twist);
          sc.set(s.w, s.len, s.len);
          m4.compose(s.p, qq, sc);
          im.setMatrixAt(i, m4);
          col.copy(pal[Math.floor(Math.random() * pal.length)]).multiplyScalar(R(0.78, 1.15) * (s.inner ? 0.55 : 1));
          if (s.fiber) col.lerp(new THREE.Color(0xb8aa82), 0.4);
          im.setColorAt(i, col);
        }
        im.castShadow = true;
        im.receiveShadow = true;
        if (depthMat) im.customDepthMaterial = depthMat;
        return im;
      };
      const DOWN = new THREE.Vector3(0, -1, 0);
      const ell = (rx, rz, a) => ({ p: new THREE.Vector3(Math.cos(a) * rx, 0, Math.sin(a) * rz), n: new THREE.Vector3(Math.cos(a) / rx, 0, Math.sin(a) / rz).normalize() });
      // 몸통: 어깨부터 허벅지까지 여러 층 (위층일수록 길게 덮음)
      strips(group, 460, () => {
        const a = Math.random() * Math.PI * 2;
        const e = ell(R(0.26, 0.3), R(0.18, 0.22), a);
        const inner = Math.random() < 0.35; // 안쪽 층: 몸에 붙어 짧고 그늘져 어두움
        if (inner) e.p.multiplyScalar(0.93);
        e.p.y = R(0.78, 1.48);
        return { p: e.p, n: e.n, d: DOWN, len: inner ? R(0.14, 0.28) : R(0.2, 0.46), w: R(0.035, 0.065), tilt: inner ? R(0.0, 0.12) : R(0.1, 0.45), inner };
      });
      // 어깨 위: 바깥으로 넘겨 덮음
      strips(group, 90, () => {
        const a = Math.random() * Math.PI * 2;
        const e = ell(R(0.12, 0.24), R(0.08, 0.15), a);
        e.p.y = R(1.47, 1.53);
        return { p: e.p, n: e.n, d: DOWN, len: R(0.16, 0.3), w: R(0.04, 0.06), tilt: R(0.6, 1.1) };
      });
      // 두건: 위장 천 두건 + 머리 위 · 옆 · 뒤로 수북한 술 (얼굴 앞은 짧게)
      const hood = add(group, new THREE.SphereGeometry(0.195, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.58), smock, 0, 1.64, 0.005);
      hood.scale.set(1, 0.95, 1.1);
      hood.userData.headGear = true;
      strips(group, 230, () => {
        const a = Math.random() * Math.PI * 2;
        const el = R(0, 1.35);
        const n = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el) * 1.1).normalize();
        const p = new THREE.Vector3(Math.cos(a) * Math.cos(el) * 0.2, 1.64 + Math.sin(el) * 0.19, Math.sin(a) * Math.cos(el) * 0.22);
        // 얼굴(-Z 방향) 앞쪽 낮은 곳은 짧은 술만
        const face = n.z < -0.55 && el < 0.7;
        const nh = new THREE.Vector3(n.x, 0, n.z).normalize();
        return { p, n: nh.lengthSq() > 0.01 ? nh : new THREE.Vector3(0, 0, 1), d: DOWN, len: face ? R(0.03, 0.07) : R(0.14, 0.34), w: R(0.035, 0.055), tilt: R(0.1, 0.5) + Math.sin(el) * 0.4 };
      }, true);
      // 얼굴 가리개: 두건 앞에서 코 아래로 늘어진 위장 그물 (눈은 보이게)
      {
        const nc = document.createElement('canvas');
        nc.width = 128; nc.height = 128;
        const x = nc.getContext('2d');
        x.strokeStyle = 'rgba(70,72,50,1)'; x.lineWidth = 2.2;
        for (let k = -128; k < 256; k += 12) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 128, 128); x.stroke(); x.beginPath(); x.moveTo(k + 128, 0); x.lineTo(k, 128); x.stroke(); }
        for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '95,90,60' : '60,70,40'},1)`; x.fillRect(Math.random() * 128, Math.random() * 128, 4 + Math.random() * 8, 2 + Math.random() * 4); }
        const nt = new THREE.CanvasTexture(nc);
        nt.wrapS = nt.wrapT = THREE.RepeatWrapping;
        nt.repeat.set(2, 1.2);
        const veilMat = new THREE.MeshStandardMaterial({ map: nt, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, transparent: false });
        const vg = new THREE.CylinderGeometry(0.15, 0.17, 0.13, 16, 3, true, Math.PI * 0.62, Math.PI * 0.76);
        const vp = vg.attributes.position;
        for (let i = 0; i < vp.count; i++) { const y = vp.getY(i); if (y < 0) vp.setZ(i, vp.getZ(i) * (1 + Math.sin(vp.getX(i) * 20) * 0.04)); }
        vg.computeVertexNormals();
        const veil = new THREE.Mesh(vg, veilMat);
        veil.position.set(0, 1.5, 0.0);
        veil.userData.headGear = true;
        group.add(veil);
      }
      // 팔: 팔이 앞으로 들려 있으므로 '세계 기준 아래'를 팔 좌표로 바꿔 늘어뜨림
      for (const arm of [o.leftArm, o.rightArm]) {
        for (const [seg, n, rad, half] of [[arm.userData.upper, 55, 0.07, 0.15], [arm.userData.fore, 40, 0.058, 0.12]]) {
          const dLocal = DOWN.clone().applyQuaternion(seg.quaternion.clone().invert());
          strips(seg, n, () => {
            const a = Math.random() * Math.PI * 2;
            const nn = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
            const p = new THREE.Vector3(Math.cos(a) * rad, R(-half, half), Math.sin(a) * rad);
            return { p, n: nn, d: dLocal, len: R(0.08, 0.2), w: R(0.03, 0.05), tilt: R(0.1, 0.4) };
          });
        }
      }
      // 다리: 정강이까지 덮음 (다리와 함께 흔들림)
      for (const leg of [o.leftLeg, o.rightLeg]) {
        strips(leg, 140, () => {
          const a = Math.random() * Math.PI * 2;
          const e = ell(0.105, 0.115, a);
          e.p.y = R(-0.16, 0.37);
          const inner = Math.random() < 0.3;
          return { p: e.p, n: e.n, d: DOWN, len: R(0.12, 0.32), w: R(0.03, 0.055), tilt: inner ? R(0, 0.08) : R(0.06, 0.3), inner };
        });
      }
    } else if (cls === 'assault') {
      // 톰슨 30발 탄창 주머니 (허리 앞 양쪽) + 멜빵에 수류탄 4개
      for (const sx of [-1, 1]) {
        add(group, B(0.15, 0.17, 0.05), M.webDark, sx * 0.15, 0.86, -0.2);
        for (let k = 0; k < 3; k++) add(group, B(0.045, 0.012, 0.052), M.web, sx * 0.15 - 0.05 + k * 0.05, 0.945, -0.2);
        for (const dy of [1.32, 1.2]) add(group, new THREE.SphereGeometry(0.036, 8, 6), M.grenade, sx * 0.12, dy, -0.19);
      }
      // 분대장: 양 소매에 하사 계급장(갈매기 3줄), 철모 뒤에 흰 가로줄(부사관 표시)
      const chev = M.chev || (M.chev = (() => {
        const c = document.createElement('canvas'); c.width = 64; c.height = 64;
        const x = c.getContext('2d');
        x.strokeStyle = '#c9b984'; x.lineWidth = 7; x.lineJoin = 'miter';
        for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(6, 22 + k * 15); x.lineTo(32, 6 + k * 15); x.lineTo(58, 22 + k * 15); x.stroke(); }
        x.strokeStyle = '#2f3a24'; x.lineWidth = 2;
        for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(6, 22 + k * 15); x.lineTo(32, 6 + k * 15); x.lineTo(58, 22 + k * 15); x.stroke(); }
        const t = new THREE.CanvasTexture(c);
        return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: 0.9, side: THREE.DoubleSide });
      })());
      for (const arm of [o.leftArm, o.rightArm]) onSleeve(arm, arm.userData.upper, new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), chev), 0.02, 0.054);
      const stripe = add(group, new THREE.CylinderGeometry(0.176, 0.176, 0.022, 20, 1, true, -0.45, 0.9), M.white || (M.white = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.8 })), 0, 1.68, 0);
      stripe.rotation.y = 0;
      stripe.scale.set(1.0, 1, 1.06);
      // 쌍안경 케이스(가슴) · M3 참호용 칼(오른다리) · 지도 주머니
      add(group, B(0.12, 0.09, 0.06), leather, -0.1, 1.27, -0.185);
      add(group, B(0.012, 0.2, 0.012), M.webDark, -0.1, 1.38, -0.17, 0, 0, 0.5);
      add(o.rightLeg, B(0.035, 0.2, 0.025), leather, 0.105, -0.02, -0.02);
      add(o.rightLeg, B(0.03, 0.06, 0.03), M.link, 0.105, 0.11, -0.02);
      add(group, B(0.2, 0.15, 0.03), M.webDark, -0.27, 0.86, 0.03, 0, Math.PI / 2, 0);
    } else if (cls === 'auto') {
      // StG44 탄창 주머니: 길쭉한 3칸 주머니 좌우 (30발 탄창)
      for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) {
        add(group, B(0.075, 0.18, 0.05), M.webDark, sx * (0.06 + k * 0.09), 0.88, -0.2);
        add(group, B(0.075, 0.03, 0.053), M.web, sx * (0.06 + k * 0.09), 0.965, -0.2);
      }
      // 공수부대 풍: 걷어 올린 소매(아래팔 맨살), 낙하산 비단 스카프, 턱받이 달린 철모, 사선 가슴 주머니, 다리 칼
      for (const arm of [o.leftArm, o.rightArm]) {
        const u = arm.userData;
        u.fore.material = o.skinMat;
        u.cuff.visible = false;
        const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.054, 0.06, 12), o.jacketMat || M.web);
        roll.position.y = ARM_FORE / 2 - 0.035;
        roll.castShadow = true;
        u.fore.add(roll);
        u.sleeves = u.sleeves.filter((m) => m !== u.fore);
      }
      const silk = M.silk || (M.silk = new THREE.MeshStandardMaterial({ color: 0xd9d3bd, roughness: 0.6 }));
      const scarf = add(group, new THREE.TorusGeometry(0.105, 0.03, 8, 20), silk, 0, 1.455, 0, Math.PI / 2, 0, 0);
      scarf.scale.set(1.05, 0.95, 1);
      add(group, new THREE.ConeGeometry(0.06, 0.13, 4), silk, 0.02, 1.38, -0.13, -0.2, Math.PI / 4, Math.PI);
      for (const sx of [-1, 1]) add(group, B(0.12, 0.13, 0.03), M.webDark, sx * 0.11, 1.27, -0.155, 0, 0, sx * 0.22);
      add(group, B(0.07, 0.045, 0.06), leather, 0, 1.44, -0.075);
      for (const sx of [-1, 1]) add(group, B(0.014, 0.13, 0.014), leather, sx * 0.105, 1.5, -0.04, 0.3, 0, -sx * 0.2);
      add(o.rightLeg, B(0.035, 0.22, 0.025), leather, 0.105, -0.12, -0.02);
      add(o.rightLeg, B(0.042, 0.012, 0.032), M.webDark, 0.105, -0.18, -0.02);
      add(o.rightLeg, B(0.042, 0.012, 0.032), M.webDark, 0.105, -0.05, -0.02);
      // 노획한 독일군 막대 수류탄을 탄띠에 꽂음
      add(group, new THREE.CylinderGeometry(0.014, 0.014, 0.25, 8), M.hood, 0.2, 0.92, -0.17, 0, 0, 0.15);
      add(group, new THREE.CylinderGeometry(0.035, 0.035, 0.08, 10), M.grenade, 0.218, 1.05, -0.17, 0, 0, 0.15);
    } else if (cls === 'flame') {
      // 화염방사병: 연료통 · 방독면 · 방염 장갑은 _dressGI 에서. 권총 탄창 주머니 + 소화용 모래주머니 대신 예비 점화 카트리지 상자
      add(group, B(0.1, 0.07, 0.06), M.can, 0.2, 0.86, -0.16);
      add(group, B(0.05, 0.05, 0.04), M.webDark, -0.12, 0.85, -0.17);
    } else {
      // 소총수: 어깨에 M1 클립 탄띠 (반도리어)
      add(group, B(0.06, 0.62, 0.02), M.webDark, 0.02, 1.15, -0.175, 0, 0, -0.62);
      for (let k = -2; k <= 2; k++) add(group, B(0.055, 0.06, 0.03), M.web, 0.02 + Math.sin(0.62) * k * 0.1, 1.15 + Math.cos(0.62) * k * 0.1, -0.185, 0, 0, -0.62);
      // 반대 어깨에도 탄띠 한 줄 (X자) + 총검(왼쪽 허리)
      add(group, B(0.06, 0.62, 0.02), M.webDark, -0.02, 1.15, -0.172, 0, 0, 0.62);
      for (let k = -2; k <= 2; k++) if (k) add(group, B(0.055, 0.06, 0.03), M.web, -0.02 - Math.sin(0.62) * k * 0.1, 1.15 + Math.cos(0.62) * k * 0.1, -0.18, 0, 0, 0.62);
      add(group, B(0.03, 0.3, 0.02), leather, -0.27, 0.72, -0.02, 0.12, 0, 0);
      add(group, B(0.06, 0.03, 0.03), M.link, -0.27, 0.88, -0.02);
      // 철모 그물에 꽂은 풀 · 나뭇잎 (해변 뒤 생울타리 지대 위장)
      const leafMats = M.leaves || (M.leaves = [0x4f6a2e, 0x627a35, 0x3f5525, 0x7a7a3a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide })));
      const leafGeo = M.leafGeo || (M.leafGeo = (() => { const g = new THREE.PlaneGeometry(0.035, 0.13, 1, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.065; p.setX(i, p.getX(i) * (1 - y / 0.15)); p.setZ(i, y * y * 1.2); } g.translate(0, 0.065, 0); g.computeVertexNormals(); return g; })());
      for (let k = 0; k < 22; k++) {
        const a = (k / 22) * Math.PI * 2 + (k % 3) * 0.2;
        const el = 0.35 + (k % 4) * 0.22;
        const r = 0.17;
        const leaf = add(group, leafGeo, leafMats[k % leafMats.length], Math.cos(a) * r * Math.cos(el), 1.66 + Math.sin(el) * r * 0.86, Math.sin(a) * r * Math.cos(el) * 1.06);
        leaf.rotation.set(0, -a + Math.PI / 2, 0);
        leaf.rotateX(-(Math.PI / 2 - el) - 0.55 - (k % 2) * 0.3);
        leaf.scale.setScalar(0.8 + (k % 3) * 0.12);
        leaf.castShadow = false;
      }
    }
  }

  _equipAllyWeapon(ally, weaponId) {
    while (ally.weaponMount.children.length > 0) {
      ally.weaponMount.remove(ally.weaponMount.children[0]);
    }
    ally.weaponId = weaponId;
    const prevCamo = window.UrbanFPS.sniperCamo;
    window.UrbanFPS.sniperCamo = ally.cls === 'sniper'; // 저격수 팀원의 저격총도 위장
    ally.weaponMeshData = window.UrbanFPS.buildWeaponMesh(weaponId);
    window.UrbanFPS.sniperCamo = prevCamo;
    this.holdWeapon(ally, ally.weaponMeshData, weaponId);
  }

  // 무기를 쥐여 주고 양손을 손잡이 · 총열 덮개에 맞춤 (팀원 · 병과 미리보기 · 인벤토리 초상화 공용)
  holdWeapon(parts, md, weaponId) {
    md.group.scale.setScalar(1.05);
    if (md.muzzleFlash) md.muzzleFlash.visible = false;
    const prof = gunProfile(weaponId, md.group);
    poseSoldierHold(parts, prof, !!(window.UrbanFPS.isPistol && window.UrbanFPS.isPistol(weaponId)));
    parts.weaponMount.add(md.group);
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

          const muzzleWorld = a.weaponMeshData && a.weaponMeshData.muzzleFlash ? a.weaponMeshData.muzzleFlash.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0.16, 1.17, wCfg.muzzleZ || -0.78).applyMatrix4(a.group.matrixWorld);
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
