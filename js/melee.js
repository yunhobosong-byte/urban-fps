window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 근접무기 — 5번 키로 꺼내고, 다시 누르면 다음 근접무기로 교체
//  좌클릭: 휘두르기 (휘두르는 중 타격 순간에 앞쪽 부채꼴 범위 판정)
//  나이프: 빠르고 약함 · 마체테: 균형 · 도끼: 느리지만 강력 · 야구방망이: 길고 묵직
// =====================================================================
(function () {
  const V3 = THREE.Vector3;

  const MELEE = [
    { id: 'knife', name: '전투 나이프', short: 'KNIFE', dmg: 55, head: 2.0, range: 1.9, time: 0.5, hitAt: 0.4, arc: 0.6, style: 'stab', desc: '빠른 찌르기' },
    { id: 'machete', name: '마체테', short: 'MACHETE', dmg: 80, head: 1.8, range: 2.2, time: 0.62, hitAt: 0.5, arc: 0.75, style: 'slash', desc: '넓은 베기' },
    { id: 'axe', name: '소방 도끼', short: 'AXE', dmg: 135, head: 1.7, range: 2.3, time: 0.95, hitAt: 0.6, arc: 0.6, style: 'chop', desc: '느리지만 일격 필살' },
    { id: 'bat', name: '야구 방망이', short: 'BAT', dmg: 70, head: 2.0, range: 2.5, time: 0.72, hitAt: 0.52, arc: 0.85, style: 'swing', desc: '길고 묵직한 타격' },
    // 좀비 아포칼립스 전용: 맨주먹 (다른 모드의 5번 순환에는 나오지 않음)
    { id: 'fists', name: '주먹', short: 'FISTS', dmg: 20, head: 1.5, range: 1.55, time: 0.46, hitAt: 0.3, arc: 0.6, style: 'punch', desc: '맨주먹 — 칼·도끼를 찾아보세요' },
    // 좀비 아포칼립스 제작 무기: 나무창 (길게 찌르기)
    { id: 'spear', name: '나무창', short: 'SPEAR', dmg: 62, head: 2.2, range: 2.9, time: 0.72, hitAt: 0.42, arc: 0.42, style: 'thrust', desc: '멀리서 찌르기' },
    // 판타지 (잿빛 숲) 전용
    { id: 'sword', name: '장검', short: 'SWORD', dmg: 90, head: 1.8, range: 2.5, time: 0.6, hitAt: 0.5, arc: 0.85, style: 'slash', desc: '균형 잡힌 베기' },
    { id: 'dagger', name: '단검', short: 'DAGGER', dmg: 60, head: 2.4, range: 1.9, time: 0.42, hitAt: 0.38, arc: 0.6, style: 'stab', desc: '빠른 찌르기 · 머리에 치명적' },
    { id: 'battleaxe', name: '전투 도끼', short: 'B.AXE', dmg: 150, head: 1.7, range: 2.5, time: 0.95, hitAt: 0.6, arc: 0.7, style: 'chop', desc: '느리지만 묵직한 일격' },
    { id: 'warhammer', name: '전투 망치', short: 'HAMMER', dmg: 175, head: 1.6, range: 2.4, time: 1.1, hitAt: 0.62, arc: 0.75, style: 'chop', desc: '가장 강하지만 가장 느림' }
  ];
  window.UrbanFPS.MELEE_WEAPONS = MELEE;

  // ---------------------------------------------------------------------
  // 1인칭 손 (마디 3개 손가락 · 엄지 · 손등 뼈 · 손목 · 소매)
  //  기준 자세: 손등이 위(+Y), 손가락이 앞(-Z). side = 1 오른손, -1 왼손
  //  pose: 'fist' 주먹 · 'open' 편 손 · 'grip' 막대 쥐기 · 'cup' 물건 받치기
  // ---------------------------------------------------------------------
  let _skinTex = null;
  function skinTexture() {
    if (_skinTex) return _skinTex;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#c99b80';
    x.fillRect(0, 0, 128, 128);
    // 피부 결 · 미세한 붉은 기 · 잔털 느낌
    for (let i = 0; i < 1400; i++) {
      const r = Math.random();
      x.fillStyle = r < 0.4 ? 'rgba(150,90,70,0.10)' : r < 0.75 ? 'rgba(235,200,180,0.10)' : 'rgba(110,70,55,0.12)';
      x.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    for (let i = 0; i < 26; i++) {
      x.strokeStyle = 'rgba(120,75,60,0.16)';
      x.lineWidth = 0.6;
      x.beginPath();
      const y = Math.random() * 128;
      x.moveTo(0, y);
      x.bezierCurveTo(40, y + 3, 80, y - 3, 128, y + 1);
      x.stroke();
    }
    _skinTex = new THREE.CanvasTexture(c);
    _skinTex.wrapS = _skinTex.wrapT = THREE.RepeatWrapping;
    return _skinTex;
  }
  const HAND_POSES = {
    fist: { f: [[-1.45, -1.75, -1.15], [-1.5, -1.8, -1.15], [-1.5, -1.75, -1.1], [-1.4, -1.7, -1.05]], th: [0, 0.75, 0.55], thY: 0.95, thX: 0.55 },
    open: { f: [[-0.12, -0.1, -0.06], [-0.08, -0.08, -0.05], [-0.12, -0.1, -0.06], [-0.2, -0.12, -0.08]], th: [0, 0.1, 0.08], thY: 0.3, thX: 0.15 },
    grip: { f: [[-1.25, -1.45, -0.9], [-1.3, -1.5, -0.9], [-1.3, -1.45, -0.85], [-1.2, -1.4, -0.85]], th: [0, 0.55, 0.4], thY: 0.75, thX: 0.5 },
    cup: { f: [[-0.55, -0.6, -0.4], [-0.55, -0.65, -0.4], [-0.6, -0.6, -0.4], [-0.6, -0.55, -0.35]], th: [0, 0.3, 0.2], thY: 0.5, thX: 0.35 }
  };
  window.UrbanFPS.buildFPHand = function buildFPHand(side = 1, opts = {}) {
    const root = new THREE.Group();
    const skin = opts.skinMat || new THREE.MeshStandardMaterial({ color: opts.skin || 0xb88a70, map: skinTexture(), roughness: 0.72, metalness: 0 });
    const nailM = new THREE.MeshStandardMaterial({ color: 0xe2c0b0, roughness: 0.35 });
    const sleeveM = opts.sleeveMat || new THREE.MeshStandardMaterial({ color: opts.sleeve || 0x3b4450, roughness: 0.95 });
    const soft = window.UrbanFPS.softBox || ((w, h, d) => new THREE.BoxGeometry(w, h, d));
    // 손바닥 · 손등 (살짝 둥근 상자 + 엄지두덩)
    const palm = new THREE.Mesh(soft(0.072, 0.026, 0.078, 0.009), skin);
    palm.position.set(0, 0, -0.005);
    root.add(palm);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), skin);
    pad.scale.set(1, 0.7, 1.35);
    pad.position.set(-0.024 * side, -0.006, 0.012);
    root.add(pad);
    // 손등 힘줄 (아주 얇게)
    for (let f = 0; f < 4; f++) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.06, 5), skin);
      t.rotation.x = Math.PI / 2;
      t.position.set((-0.025 + f * 0.017) * side, 0.0135, -0.01);
      root.add(t);
    }
    const fingers = [];
    const LEN = [0.047, 0.052, 0.049, 0.039];
    const RAD = [0.0088, 0.0091, 0.0086, 0.0075];
    for (let f = 0; f < 4; f++) {
      const x = (-0.026 + f * 0.0175) * side;
      const knuck = new THREE.Mesh(new THREE.SphereGeometry(RAD[f] * 1.25, 10, 8), skin);
      knuck.position.set(x, 0.004, -0.044);
      root.add(knuck);
      let parent = root;
      const segs = [];
      const ratio = [0.44, 0.31, 0.25];
      let z0 = -0.044;
      for (let s = 0; s < 3; s++) {
        const piv = new THREE.Group();
        piv.position.set(s === 0 ? x : 0, s === 0 ? 0.002 : 0, s === 0 ? z0 : -LEN[f] * ratio[s - 1]);
        const L = LEN[f] * ratio[s];
        const r0 = RAD[f] * (1 - s * 0.1), r1 = RAD[f] * (0.92 - s * 0.1);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, L, 9), skin);
        seg.rotation.x = Math.PI / 2;
        seg.position.z = -L / 2;
        piv.add(seg);
        const joint = new THREE.Mesh(new THREE.SphereGeometry(r1, 9, 7), skin);
        joint.position.z = -L;
        piv.add(joint);
        if (s === 2) {
          const nail = new THREE.Mesh(soft(r1 * 1.5, 0.002, L * 0.55, 0.0008), nailM);
          nail.position.set(0, r1 * 0.82, -L * 0.62);
          piv.add(nail);
        }
        parent.add(piv);
        segs.push(piv);
        parent = piv;
      }
      fingers.push(segs);
    }
    // 엄지 (2마디 + 손바닥 쪽 뿌리)
    const thBase = new THREE.Group();
    thBase.position.set(-0.034 * side, -0.004, -0.006);
    root.add(thBase);
    const thSegs = [];
    let tp = thBase;
    const thL = [0.03, 0.026, 0.022];
    for (let s = 0; s < 3; s++) {
      const piv = new THREE.Group();
      if (s > 0) piv.position.z = -thL[s - 1];
      const r = 0.0105 - s * 0.0009;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, thL[s], 9), skin);
      seg.rotation.x = Math.PI / 2;
      seg.position.z = -thL[s] / 2;
      piv.add(seg);
      const j = new THREE.Mesh(new THREE.SphereGeometry(r * 0.92, 9, 7), skin);
      j.position.z = -thL[s];
      piv.add(j);
      if (s === 2) {
        const nail = new THREE.Mesh(soft(r * 1.5, 0.002, thL[s] * 0.6, 0.0008), nailM);
        nail.position.set(0, r * 0.8, -thL[s] * 0.6);
        piv.add(nail);
      }
      tp.add(piv);
      thSegs.push(piv);
      tp = piv;
    }
    // 손목 · 팔뚝 · 소매 (소매 끝단 접힘)
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.03, 0.06, 14), skin);
    wrist.scale.set(1.2, 0.85, 1);
    wrist.rotation.x = Math.PI / 2;
    wrist.position.set(0, -0.002, 0.055);
    root.add(wrist);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.032, 0.12, 14), skin);
    fore.scale.set(1.15, 0.9, 1);
    fore.rotation.x = Math.PI / 2;
    fore.position.set(0, -0.004, 0.13);
    root.add(fore);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.4, 16), sleeveM);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0, -0.006, 0.36);
    root.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.007, 8, 18), sleeveM);
    cuff.position.set(0, -0.006, 0.165);
    root.add(cuff);
    root.userData.fingers = fingers;
    root.userData.thumb = thSegs;
    root.userData.thBase = thBase;
    root.userData.side = side;
    root.userData.skin = skin;
    window.UrbanFPS.poseFPHand(root, opts.pose || 'fist');
    root.traverse((o) => { o.userData.fpOnly = true; });
    return root;
  };
  // 손가락 굽힘 (pose 이름 또는 0~1 보간: a → b)
  window.UrbanFPS.poseFPHand = function poseFPHand(hand, pose, pose2, k = 0) {
    const A = HAND_POSES[pose] || HAND_POSES.fist;
    const B = pose2 ? HAND_POSES[pose2] : A;
    const U = hand.userData;
    const side = U.side;
    for (let f = 0; f < 4; f++) for (let s = 0; s < 3; s++) U.fingers[f][s].rotation.x = A.f[f][s] + (B.f[f][s] - A.f[f][s]) * k;
    // 엄지: 뿌리에서 안쪽으로 돌고, 마디는 굽힘
    // 엄지: 손바닥 아래쪽으로 내려가면서 안쪽(검지 앞)으로 감김
    const thX = A.thX + (B.thX - A.thX) * k, thY = A.thY + (B.thY - A.thY) * k;
    U.thBase.rotation.set(-thX, -thY * side, -0.35 * side);
    for (let s = 0; s < 3; s++) {
      const v = A.th[s] + (B.th[s] - A.th[s]) * k;
      U.thumb[s].rotation.set(0, -v * side, 0);
    }
  };

  // ---------------------------------------------------------------------
  // 공격 동작 키프레임: [진행률 t, [px, py, pz, rx, ry, rz], 다음 구간 보간 방식]
  //  보간: 'in' = 점점 빨라짐(내려치기), 'out' = 점점 느려짐(준비·마무리), 기본 = 부드럽게
  //  REST = 대기 자세. 베기·스윙은 A/B 두 방향을 번갈아 사용 (오른쪽→왼쪽, 왼쪽→오른쪽)
  // ---------------------------------------------------------------------
  const REST = {
    knife: [0.2, -0.25, -0.38, -1.25, 0.2, 0.15],
    machete: [0.24, -0.28, -0.42, -0.45, 0.25, 0.35],
    axe: [0.26, -0.33, -0.44, -0.35, 0.3, 0.35],
    bat: [0.27, -0.32, -0.42, -0.2, 0.35, 0.45],
    fists: [0, -0.02, 0, 0, 0, 0],
    spear: [0.17, -0.27, -0.12, -1.5, 0.06, 0.02],
    sword: [0.25, -0.3, -0.42, -0.4, 0.25, 0.35],
    dagger: [0.2, -0.25, -0.38, -1.25, 0.2, 0.15],
    battleaxe: [0.26, -0.34, -0.44, -0.3, 0.3, 0.35],
    warhammer: [0.26, -0.35, -0.44, -0.3, 0.3, 0.35]
  };
  const ANIM = {
    // 나무창: 뒤로 당겼다가 멀리 찌르기
    thrust: [
      [0, null, 'out'],
      [0.3, [0.2, -0.24, 0.04, -1.47, 0.1, 0.02], 'in'],
      [0.44, [0.05, -0.19, -0.6, -1.56, 0.02, 0.0], 'out'],
      [0.6, [0.05, -0.19, -0.57, -1.56, 0.02, 0.0], 'out'],
      [1, null]
    ],
    // 나이프 A: 뒤로 당겼다가 앞으로 찌르기
    knifeA: [
      [0, null, 'out'],
      [0.28, [0.24, -0.22, -0.26, -1.15, 0.25, 0.1], 'in'],
      [0.4, [0.05, -0.15, -0.72, -1.55, 0.05, 0.0], 'out'],
      [0.55, [0.04, -0.16, -0.7, -1.55, 0.05, 0.0], 'out'],
      [1, null]
    ],
    // 나이프 B: 오른쪽 위에서 왼쪽 아래로 짧게 긋기
    knifeB: [
      [0, null, 'out'],
      [0.26, [0.34, -0.1, -0.34, -0.6, 0.7, -0.5], 'in'],
      [0.42, [-0.14, -0.3, -0.5, -1.2, -0.6, 1.0], 'out'],
      [0.6, [-0.18, -0.34, -0.44, -1.25, -0.7, 1.1], 'out'],
      [1, null]
    ],
    // 마체테 A: 오른쪽 어깨 위로 들었다가 왼쪽 아래로 크게 베기
    slashA: [
      [0, null, 'out'],
      [0.32, [0.38, -0.04, -0.28, 0.25, 0.85, -0.55], 'in'],
      [0.52, [-0.24, -0.32, -0.52, -1.0, -0.85, 1.25], 'out'],
      [0.7, [-0.32, -0.4, -0.42, -1.2, -1.0, 1.4], 'out'],
      [1, null]
    ],
    // 마체테 B: 왼쪽에서 오른쪽으로 되돌려 베기 (백핸드)
    slashB: [
      [0, null, 'out'],
      [0.32, [-0.18, -0.08, -0.32, 0.1, -0.9, 0.8], 'in'],
      [0.52, [0.38, -0.32, -0.5, -0.95, 0.9, -1.0], 'out'],
      [0.7, [0.44, -0.38, -0.42, -1.1, 1.0, -1.2], 'out'],
      [1, null]
    ],
    // 도끼: 머리 위로 크게 들어 올렸다가 정면으로 내려찍기
    chop: [
      [0, null, 'out'],
      [0.42, [0.2, 0.06, -0.16, 0.95, 0.15, 0.2], 'in'],
      [0.62, [0.06, -0.34, -0.64, -1.5, 0.05, 0.12], 'out'],
      [0.74, [0.05, -0.42, -0.58, -1.7, 0.05, 0.12], 'out'],
      [1, null]
    ],
    // 야구방망이 A: 오른쪽 뒤로 크게 돌렸다가 수평으로 휘두르기
    swingA: [
      [0, null, 'out'],
      [0.36, [0.44, -0.08, -0.16, 0.2, 1.35, -0.35], 'in'],
      [0.54, [-0.18, -0.2, -0.6, -0.35, -0.75, 1.45], 'out'],
      [0.72, [-0.36, -0.26, -0.42, -0.4, -1.1, 1.6], 'out'],
      [1, null]
    ],
    swingB: [
      [0, null, 'out'],
      [0.36, [-0.22, -0.08, -0.22, 0.15, -1.2, 0.6], 'in'],
      [0.54, [0.38, -0.2, -0.58, -0.35, 0.8, -1.2], 'out'],
      [0.72, [0.46, -0.26, -0.42, -0.4, 1.1, -1.4], 'out'],
      [1, null]
    ]
  };
  const easeIn = (k) => k * k * k;
  const easeOut = (k) => 1 - Math.pow(1 - k, 3);
  const smooth = (k) => k * k * (3 - 2 * k);
  function samplePose(keys, rest, t) {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const span = Math.max(1e-4, b[0] - a[0]);
    let k = Math.min(1, Math.max(0, (t - a[0]) / span));
    k = a[2] === 'in' ? easeIn(k) : a[2] === 'out' ? easeOut(k) : smooth(k);
    const pa = a[1] || rest;
    const pb = b[1] || rest;
    return pa.map((v, j) => v + (pb[j] - v) * k);
  }

  window.UrbanFPS.MeleeManager = class MeleeManager {
    constructor(game) {
      this.game = game;
      this.active = false;
      this.idx = 0;
      this.t = -1;       // 휘두르기 진행 시간 (-1 = 대기)
      this.drawT = 0;
      this.hitDone = false;
      this.root = new THREE.Group();
      this.root.visible = false;
      game.camera.add(this.root);
      this.models = MELEE.map((m) => this._buildModel(m.id));
      this.models.forEach((g) => { g.visible = false; this.root.add(g); });
      this.ray = new THREE.Raycaster();
    }

    get cur() { return MELEE[this.idx]; }

    // ---------- 1인칭 모델 ----------
    _buildModel(id) {
      const g = new THREE.Group();
      const S = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      const steel = S(0xc8ccd2, 0.22, 0.95);
      const dark = S(0x1d1f22, 0.7, 0.3);
      const wood = S(0x8a5a32, 0.65, 0.05);
      const red = S(0xb91c1c, 0.45, 0.3);
      const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        g.add(m);
        return m;
      };
      const soft = window.UrbanFPS.softBox || ((w, h, d) => new THREE.BoxGeometry(w, h, d));
      if (id === 'knife') {
        add(new THREE.CylinderGeometry(0.016, 0.018, 0.12, 10), dark, 0, -0.04, 0);
        for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.018, 0.003, 4, 10), dark, 0, -0.085 + i * 0.03, 0, Math.PI / 2);
        add(soft(0.06, 0.012, 0.03), steel, 0, 0.025, 0); // 날밑
        // 날: 끝이 비스듬한 탄토형
        const s = new THREE.Shape();
        s.moveTo(-0.012, 0); s.lineTo(0.012, 0); s.lineTo(0.012, 0.13); s.lineTo(-0.004, 0.17); s.lineTo(-0.012, 0.15); s.closePath();
        add(new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.001, bevelSegments: 1 }), steel, 0, 0.03, -0.002);
      } else if (id === 'machete') {
        add(soft(0.03, 0.13, 0.024), dark, 0, -0.05, 0);
        const s = new THREE.Shape();
        s.moveTo(-0.018, 0); s.lineTo(0.018, 0); s.quadraticCurveTo(0.03, 0.25, 0.035, 0.38); s.quadraticCurveTo(0.01, 0.43, -0.02, 0.4); s.lineTo(-0.018, 0);
        add(new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1 }), steel, 0, 0.015, -0.0015);
      } else if (id === 'axe') {
        add(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 10), wood, 0, 0.1, 0);
        add(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 10), dark, 0, -0.15, 0);
        // 도끼머리: 붉은 몸통 + 은색 날 + 뒤쪽 꼬챙이 (소방 도끼)
        const headParts = [
          add(soft(0.07, 0.06, 0.04), red, 0, 0.38, 0)
        ];
        const blade = new THREE.Shape();
        blade.moveTo(0, -0.03); blade.lineTo(0.09, -0.06); blade.quadraticCurveTo(0.115, 0, 0.09, 0.06); blade.lineTo(0, 0.03); blade.closePath();
        headParts.push(add(new THREE.ExtrudeGeometry(blade, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1 }), steel, 0.025, 0.38, -0.006));
        headParts.push(add(new THREE.ConeGeometry(0.014, 0.1, 6), red, -0.075, 0.38, 0, 0, 0, Math.PI / 2));
        // 도끼머리를 손잡이 축으로 90° 돌려 날이 앞(-Z, 내려찍는 방향)을 향하게 → 옆면이 아니라 날로 찍음
        const head = new THREE.Group();
        head.rotation.y = Math.PI / 2;
        for (const hp of headParts) { g.remove(hp); head.add(hp); }
        g.add(head);
      } else if (id === 'fists') {
        return this._buildFists();
      } else if (id === 'spear') {
        // 나무 자루 + 테이프로 묶은 고철 촉
        add(new THREE.CylinderGeometry(0.017, 0.019, 1.5, 9), wood, 0, 0.12, 0);
        for (const y of [0.74, 0.79, -0.02, 0.05, 0.3]) add(new THREE.CylinderGeometry(0.0205, 0.0205, 0.035, 9), dark, 0, y, 0);
        const tip = new THREE.Shape();
        tip.moveTo(-0.022, 0); tip.lineTo(0.022, 0); tip.lineTo(0.006, 0.17); tip.lineTo(0, 0.2); tip.lineTo(-0.006, 0.17); tip.closePath();
        add(new THREE.ExtrudeGeometry(tip, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.001, bevelSegments: 1 }), S(0x8d8f8c, 0.5, 0.75), 0, 0.84, -0.002);
      } else if (id === 'sword') {
        // 장검: 가죽 감은 손잡이 · 둥근 폼멜 · 십자 날밑 · 가운데 홈이 있는 긴 날
        const leather = S(0x4a3020, 0.8, 0.05), gold = S(0xb8923a, 0.35, 0.85);
        add(new THREE.CylinderGeometry(0.017, 0.017, 0.16, 10), leather, 0, -0.06, 0);
        add(new THREE.SphereGeometry(0.026, 12, 10), gold, 0, -0.155, 0);
        add(soft(0.2, 0.022, 0.03), gold, 0, 0.03, 0);
        const s = new THREE.Shape();
        s.moveTo(-0.022, 0); s.lineTo(0.022, 0); s.lineTo(0.019, 0.62); s.lineTo(0, 0.7); s.lineTo(-0.019, 0.62); s.closePath();
        add(new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.002, bevelSegments: 1 }), S(0xc9cdd3, 0.28, 0.5), 0, 0.04, -0.002);
        add(soft(0.006, 0.5, 0.0095), S(0x8a9098, 0.3, 0.6), 0, 0.33, 0);
      } else if (id === 'dagger') {
        const leather = S(0x3a2618, 0.8, 0.05), brass = S(0xa8823a, 0.35, 0.85);
        add(new THREE.CylinderGeometry(0.015, 0.016, 0.11, 10), leather, 0, -0.04, 0);
        add(new THREE.SphereGeometry(0.02, 10, 8), brass, 0, -0.1, 0);
        add(soft(0.1, 0.016, 0.024), brass, 0, 0.022, 0);
        const s = new THREE.Shape();
        s.moveTo(-0.016, 0); s.lineTo(0.016, 0); s.lineTo(0.004, 0.2); s.lineTo(0, 0.215); s.lineTo(-0.004, 0.2); s.closePath();
        add(new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 1 }), steel, 0, 0.03, -0.002);
      } else if (id === 'battleaxe') {
        // 양날 전투 도끼
        add(new THREE.CylinderGeometry(0.017, 0.02, 0.74, 10), wood, 0, 0.13, 0);
        for (const y of [-0.17, -0.12, -0.07]) add(new THREE.CylinderGeometry(0.021, 0.021, 0.03, 10), S(0x3a2618, 0.8, 0.05), 0, y, 0);
        const head = new THREE.Group();
        head.position.set(0, 0.44, 0);
        head.rotation.y = Math.PI / 2;
        g.add(head);
        const blade = new THREE.Shape();
        blade.moveTo(0, -0.03); blade.lineTo(0.06, -0.05); blade.quadraticCurveTo(0.13, -0.09, 0.12, 0); blade.quadraticCurveTo(0.13, 0.09, 0.06, 0.05); blade.lineTo(0, 0.03); blade.closePath();
        for (const sx of [1, -1]) {
          const m = new THREE.Mesh(new THREE.ExtrudeGeometry(blade, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1 }), steel);
          m.position.set(0.012 * sx, 0, -0.005); m.scale.x = sx;
          head.add(m);
        }
        head.add(new THREE.Mesh(soft(0.05, 0.075, 0.045), dark));
      } else if (id === 'warhammer') {
        // 전투 망치: 네모난 쇠머리 + 뒤쪽 갈고리
        add(new THREE.CylinderGeometry(0.018, 0.021, 0.72, 10), wood, 0, 0.12, 0);
        for (const y of [-0.17, -0.12, -0.07, 0.3]) add(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 10), S(0x3a2618, 0.8, 0.05), 0, y, 0);
        const iron = S(0x6a6e72, 0.4, 0.85);
        add(soft(0.08, 0.08, 0.16), iron, 0, 0.47, -0.02);
        add(soft(0.1, 0.1, 0.03), iron, 0, 0.47, -0.11);
        add(new THREE.ConeGeometry(0.02, 0.1, 6), iron, 0, 0.47, 0.1, Math.PI / 2, 0, 0);
        add(new THREE.ConeGeometry(0.018, 0.08, 6), iron, 0, 0.55, -0.02);
      } else {
        // 야구 방망이 (나무, 테이프 손잡이)
        const prof = [[0, 0], [0.019, 0], [0.019, 0.02], [0.016, 0.03], [0.014, 0.2], [0.022, 0.34], [0.032, 0.5], [0.034, 0.6], [0.03, 0.625], [0, 0.63]];
        const lathe = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])), 14);
        add(lathe, wood, 0, -0.18, 0);
        add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.16, 10), dark, 0, -0.08, 0);
      }
      // 1인칭 손·팔: 손잡이를 감싼 장갑 + 화면 아래로 이어지는 소매 (양손 무기는 왼손도)
      const glove = S(0x2a2620, 0.85, 0.05);
      const sleeve = S(0x5b5a45, 0.95, 0);
      const hand = (y, side) => {
        const h = new THREE.Group();
        const palm = new THREE.Mesh(soft(0.05, 0.075, 0.06), glove);
        h.add(palm);
        for (let f = 0; f < 4; f++) {
          const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.008, 0.045, 6), glove);
          fin.rotation.x = Math.PI / 2;
          fin.position.set(-0.018 + f * 0.012, 0.028 - f * 0.018, -0.03);
          h.add(fin);
        }
        const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.04, 6), glove);
        thumb.rotation.z = 0.9 * side;
        thumb.position.set(0.025 * side, 0.03, -0.012);
        h.add(thumb);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.42, 10), sleeve);
        arm.rotation.x = -1.15;
        arm.position.set(0.015 * side, -0.07, 0.2);
        h.add(arm);
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.05, 10), glove);
        cuff.rotation.x = -1.15;
        cuff.position.set(0.01 * side, -0.005, 0.03);
        h.add(cuff);
        h.position.set(0, y, 0.012);
        h.traverse((o) => { o.userData.fpOnly = true; });
        h.userData.fpOnly = true;
        g.add(h);
        return h;
      };
      const grips = { knife: [-0.05], machete: [-0.05], axe: [-0.16, 0.02], bat: [-0.14, 0.02], spear: [-0.12], sword: [-0.04], dagger: [-0.04], battleaxe: [-0.16, 0.02], warhammer: [-0.16, 0.02] }[id];
      hand(grips[0], 1);
      if (grips[1] !== undefined) {
        const lh = hand(grips[1], -1);
        lh.rotation.y = 0.4;
        lh.position.x = -0.012;
      }
      if (window.UrbanFPS.weaponEnvMap) g.traverse((o) => { if (o.isMesh && o.material.metalness > 0.5) { o.material.envMap = window.UrbanFPS.weaponEnvMap; o.material.needsUpdate = true; } });
      return g;
    }

    // ---------- 맨주먹 (좀비 아포칼립스): 오른손 주먹 + 왼손 주먹 또는 손전등 ----------
    _buildFists() {
      const g = new THREE.Group();
      const mkFist = (side) => {
        const h = window.UrbanFPS.buildFPHand(side, { pose: 'fist', skin: 0xb08670, sleeve: 0x3b4450 });
        // 주먹은 손등이 바깥 위쪽을 향하도록 살짝 세움
        const holder = new THREE.Group();
        h.rotation.set(0, 0, -0.5 * side);
        holder.add(h);
        holder.userData.hand = h;
        holder.traverse((o) => { o.userData.fpOnly = true; });
        g.add(holder);
        return holder;
      };
      const R = mkFist(1);
      const L = mkFist(-1);
      R.userData.rest = new THREE.Vector3(0.17, -0.235, -0.36);
      L.userData.rest = new THREE.Vector3(-0.17, -0.245, -0.38);
      R.position.copy(R.userData.rest);
      L.position.copy(L.userData.rest);
      // 손전등 (왼손에 쥠) — 켜져 있으면 왼손이 손전등을 앞으로 비춤
      const torch = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.17, 14), new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.4, metalness: 0.6 }));
      body.rotation.x = Math.PI / 2;
      torch.add(body);
      const headM = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.019, 0.05, 14), new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.35, metalness: 0.7 }));
      headM.rotation.x = Math.PI / 2;
      headM.position.z = -0.1;
      torch.add(headM);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.023, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
      lens.position.z = -0.126;
      lens.rotation.y = Math.PI;
      torch.add(lens);
      torch.position.set(0.006, -0.004, -0.03);
      torch.visible = false;
      torch.traverse((o) => { o.userData.fpOnly = true; });
      L.userData.hand.add(torch);
      g.userData = { R, L, torch, lens };
      return g;
    }

    _updateFists(dt, adt, m) {
      const g = this.game;
      const U = this.models[this.idx].userData;
      const now = performance.now() * 0.001;
      const moving = g.keys && (g.keys.KeyW || g.keys.KeyA || g.keys.KeyS || g.keys.KeyD);
      U.torch.visible = !!this.torchOn;
      if (U._torchPose !== !!this.torchOn) { U._torchPose = !!this.torchOn; window.UrbanFPS.poseFPHand(U.L.userData.hand, this.torchOn ? 'grip' : 'fist'); }
      const bob = moving ? Math.sin(now * 9) * 0.012 : Math.sin(now * 1.6) * 0.004;
      const draw = this.drawT > 0 ? easeOut(Math.min(1, this.drawT / 0.35)) : 0;
      this.root.position.set(0, -draw * 0.35, 0);
      this.root.rotation.set(-draw * 0.5, 0, 0);
      // 대기: 권투 자세 (손전등이 켜지면 왼손은 앞으로 뻗어 비춤)
      const rR = U.R.userData.rest, rL = U.L.userData.rest;
      U.R.position.set(rR.x, rR.y + bob, rR.z);
      U.R.rotation.set(0.35, -0.2, 0.45);
      if (this.torchOn) { U.L.position.set(-0.16, -0.17 + bob * 0.6, -0.42); U.L.rotation.set(0.04, 0.12, 0); }
      else { U.L.position.set(rL.x, rL.y + bob, rL.z); U.L.rotation.set(0.35, 0.2, -0.45); }
      if (this.t >= 0) {
        this.t += adt;
        const k = Math.min(1, this.t / m.time);
        // 0~0.3: 앞으로 뻗기 · 0.3~1: 거둬들이기
        const ext = k < 0.3 ? easeIn(k / 0.3) : 1 - easeOut((k - 0.3) / 0.7);
        const hand = this.flip ? U.R : U.L;
        const side = this.flip ? 1 : -1;
        const rest = hand.userData.rest;
        hand.position.set(rest.x - side * 0.15 * ext, rest.y + 0.06 * ext, rest.z - 0.34 * ext);
        hand.rotation.set(0.35 - 0.3 * ext, -side * (0.2 + 0.1 * ext), side * 0.45 * (1 - ext) - side * 0.3 * ext);
        if (!this.kicked && k >= m.hitAt - 0.05) { this.kicked = true; g.recoilOffsetYaw += 0.012 * side; }
        if (!this.hitDone && k >= m.hitAt) { this.hitDone = true; this._strike(); }
        if (this.t >= m.time) this.t = -1;
      }
    }

    // ---------- 꺼내기 / 집어넣기 / 교체 ----------
    toggle() {
      // 순환 목록: 기본은 주먹을 뺀 4종 · 좀비 아포칼립스는 주운 근접무기만 (allowed)
      const list = this.allowed || [0, 1, 2, 3];
      if (!this.active) { this.active = true; if (!list.includes(this.idx)) this.idx = list[0]; }
      else this.idx = list[(list.indexOf(this.idx) + 1) % list.length];
      this._equip();
    }

    // 인벤토리에서 5번 칸 근접무기 지정 (들고 있지 않으면 지정만)
    select(i) {
      if (i < 0 || i >= MELEE.length) return;
      this.idx = i;
      if (this.active) this._equip();
      else this.game._showBanner(`5번 칸: ${this.cur.name} 장착`, 1.1);
    }

    _equip() {
      const g = this.game;
      g.weapons.isAds = false;
      g.weapons.reloading = false;
      this.t = -1;
      this.drawT = 0.35;
      this.hitStop = 0;
      this.root.visible = true;
      this.models.forEach((m, i) => { m.visible = i === this.idx; });
      if (g.audio.playMeleeDraw) g.audio.playMeleeDraw(this.cur.id);
      g._showBanner(`근접무기: ${this.cur.name} — ${this.cur.desc} [5: 교체]`, 1.3);
    }

    exit() {
      this.active = false;
      this.root.visible = false;
      this.t = -1;
    }

    attack() {
      if (!this.active || this.t >= 0 || this.drawT > 0) return;
      const m = this.cur;
      if (this.onSwing && this.onSwing(m) === false) return; // 좀비 아포칼립스: 스태미나 부족 시 휘두르지 못함
      if (m.style === 'punch') {
        this.flip = !this.flip;
        if (this.torchOn) this.flip = true; // 손전등을 든 왼손은 쓰지 않음
        this.anim = null;
        this.t = 0;
        this.hitDone = false;
        this.kicked = false;
        if (this.game.audio.playMeleeSwing) this.game.audio.playMeleeSwing('knife');
        return;
      }
      // 휘두를 동작 선택: 베기·스윙·나이프는 방향을 번갈아
      this.flip = !this.flip;
      const name = m.style === 'thrust' ? 'thrust' : m.style === 'stab' ? (this.flip ? 'knifeA' : 'knifeB')
        : m.style === 'slash' ? (this.flip ? 'slashA' : 'slashB')
          : m.style === 'swing' ? (this.flip ? 'swingA' : 'swingB') : 'chop';
      this.anim = ANIM[name];
      this.animDir = /B$/.test(name) ? -1 : 1;
      this.t = 0;
      this.hitDone = false;
      this.kicked = false;
      if (this.game.audio.playMeleeSwing) this.game.audio.playMeleeSwing(m.id);
    }

    // ---------- 타격 판정 ----------
    _strike() {
      const g = this.game;
      const m = this.cur;
      const cam = g.camera;
      const fwd = new V3(0, 0, -1).applyQuaternion(cam.quaternion);
      // 1) 조준선 정확히 맞은 부위 (머리 판정 가능)
      this.ray.set(cam.position, fwd);
      this.ray.far = m.range + 0.3;
      const hits = this.ray.intersectObjects(g.enemyManager.hitMeshes, false);
      let enemy = null;
      let zone = 'torso';
      let point = null;
      if (hits.length) {
        enemy = hits[0].object.userData.enemy;
        zone = hits[0].object.userData.hitZone;
        point = hits[0].point;
      } else {
        // 2) 앞쪽 부채꼴 안의 가장 가까운 적 (근접무기는 조금 빗나가도 맞음)
        let best = Infinity;
        for (const e of g.enemyManager.enemies) {
          if (!e.alive) continue;
          const p = e.group.position;
          const to = new V3(p.x - cam.position.x, p.y + 1.1 - cam.position.y, p.z - cam.position.z);
          const d = to.length();
          if (d > m.range + 0.6 || d >= best) continue;
          const ang = to.normalize().angleTo(fwd);
          if (ang < m.arc) { best = d; enemy = e; point = new V3(p.x, p.y + 1.1, p.z); }
        }
      }
      if (enemy) {
        if (g.map.isSegmentBlocked(cam.position, point)) enemy = null;
      }
      if (enemy) {
        const mult = zone === 'head' ? m.head : zone === 'limb' ? 0.8 : 1;
        const killed = g.enemyManager.damageEnemy(enemy, Math.round(m.dmg * mult), { dir: fwd, zone, point, melee: true });
        g.audio.playMeleeImpact && g.audio.playMeleeImpact(m.id, true);
        g.audio.playHitmarker(zone === 'head' || killed);
        g._showHitmarker(zone === 'head' || killed);
        const blood = enemy.kind === 'alien' ? 0x19c79a : enemy.kind === 'zombie' ? 0x5a1208 : 0x8a0b0b;
        if (!enemy.flying) g._spawnBloodSpray(point, fwd, blood);
        g.shake = Math.max(g.shake, m.id === 'axe' ? 0.3 : 0.15);
        this.hitStop = m.id === 'axe' || m.id === 'bat' ? 0.09 : 0.06; // 맞는 순간 잠깐 멈칫
        if (killed) {
          g.kills += 1;
          if (zone === 'head') g.headshots += 1;
          g._creditPlayerKill(zone === 'head');
          g.score += 150;
          g._addKillfeed(`[${m.name}] ${g._enemyTag(enemy)} 처치`, 'headshot');
        }
        return;
      }
      // 벽·드럼통 타격
      const env = g.map.raycast(cam.position, fwd, m.range);
      if (env) {
        g.audio.playMeleeImpact && g.audio.playMeleeImpact(m.id, false);
        g._spawnImpactSparks(env.point, m.id === 'bat' ? 0x8a6a44 : 0xfff1c2, m.id === 'bat' ? 2 : 4);
        this.hitStop = 0.05;
        const drum = g.map.explosiveDrumAt(env.point);
        if (drum) g._damageDrum(drum, m.dmg * 0.5, true);
      }
    }

    // ---------- 매 프레임 ----------
    update(dt) {
      if (!this.active) return;
      const g = this.game;
      g.weapons.weaponRoot.visible = false;
      if (this.drawT > 0) this.drawT -= dt;
      const m = this.cur;
      const rest = REST[m.id];
      // 맞는 순간 히트스톱: 애니메이션을 잠깐 거의 멈춤
      let adt = dt;
      if (this.hitStop > 0) { this.hitStop -= dt; adt = dt * 0.12; }
      let pose = rest;
      if (m.style === 'punch') { this._updateFists(dt, adt, m); return; }
      if (this.t >= 0) {
        this.t += adt;
        const k = Math.min(1, this.t / m.time);
        pose = samplePose(this.anim, rest, k);
        // 휘두르는 순간 시점이 무기를 따라 살짝 끌려감
        if (!this.kicked && k >= m.hitAt - 0.08) {
          this.kicked = true;
          if (m.style === 'chop') g.recoilOffsetPitch -= 0.035;
          else if (m.style !== 'stab' && m.style !== 'thrust') g.recoilOffsetYaw += 0.03 * this.animDir;
          else g.recoilOffsetPitch += 0.012;
        }
        if (!this.hitDone && k >= m.hitAt) { this.hitDone = true; this._strike(); }
        if (this.t >= m.time) this.t = -1;
      }
      // 대기 중 호흡 · 걷기 흔들림
      const now = performance.now() * 0.001;
      const moving = g.keys && (g.keys.KeyW || g.keys.KeyA || g.keys.KeyS || g.keys.KeyD);
      const bob = this.t < 0 ? (moving ? Math.sin(now * 9) * 0.012 : Math.sin(now * 1.6) * 0.004) : 0;
      const sway = this.t < 0 && moving ? Math.cos(now * 4.5) * 0.008 : 0;
      const draw = this.drawT > 0 ? easeOut(Math.min(1, this.drawT / 0.35)) : 0;
      const r = this.root;
      r.position.set(pose[0] + sway, pose[1] + bob - draw * 0.35, pose[2] + draw * 0.1);
      r.rotation.set(pose[3] - draw * 0.6, pose[4], pose[5]);
    }
  };
})();
