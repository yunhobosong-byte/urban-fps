window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 좀비 아포칼립스 전용 '사실적인' 좀비
//  · 각진 상자 대신 둥근 원통 · 구 · 회전체로 몸을 만들고
//  · 캔버스로 그린 피부(핏줄 · 멍 · 상처) · 찢어지고 피 묻은 옷 · 얼굴(퀭한 눈 · 벌어진 입 · 흐르는 피) 텍스처
//  · 리그 구조(골반 · 상체 · 팔 · 무릎 …)는 기존 적과 같아서 걷기 · 공격 · 사망 애니메이션을 그대로 씀
// =====================================================================
(function () {
  const EM = window.UrbanFPS.EnemyManager;
  if (!EM) return;
  const P = EM.prototype;
  const R = Math.random;

  const SKINS = ['#9aa08a', '#a8a596', '#8e957f', '#b3a99a', '#7f8676', '#a39a86'];
  const SHIRTS = ['#5b4b3a', '#3d4a5c', '#6b2f2f', '#4a4a42', '#7a6a50', '#2f3b2f', '#8a8478', '#c9c4b8', '#2b3a55', '#6d5a7a', '#b87c4a', '#d8d4cc'];
  const PANTS = ['#2b3140', '#3a3328', '#2a2a2a', '#4b4436', '#33435e', '#5a5448'];

  const texCache = {};
  function canvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  const splat = (x, cx, cy, r, col) => {
    x.fillStyle = col;
    x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    for (let i = 0; i < 8; i++) {
      const a = R() * 7, d = r * (1 + R() * 1.6);
      x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.12 + R() * 0.3), 0, 7); x.fill();
    }
  };
  const drip = (x, cx, cy, len, w, col) => {
    x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx, cy); x.bezierCurveTo(cx + (R() - 0.5) * 6, cy + len * 0.4, cx + (R() - 0.5) * 6, cy + len * 0.7, cx + (R() - 0.5) * 4, cy + len); x.stroke();
  };
  const mottle = (x, W, H, n, a, light) => {
    for (let i = 0; i < n; i++) {
      x.fillStyle = light ? `rgba(255,250,235,${R() * a})` : `rgba(40,30,30,${R() * a})`;
      x.beginPath(); x.arc(R() * W, R() * H, 2 + R() * 14, 0, 7); x.fill();
    }
  };

  // 피부: 창백한 회녹색 · 얼룩 · 보라색 핏줄 · 멍 · 상처
  function skinTex(i) {
    const k = 'skin' + i;
    if (texCache[k]) return texCache[k];
    texCache[k] = canvas(256, 256, (x, W, H) => {
      x.fillStyle = SKINS[i % SKINS.length]; x.fillRect(0, 0, W, H);
      mottle(x, W, H, 90, 0.08, false); mottle(x, W, H, 60, 0.06, true);
      // 핏줄
      for (let v = 0; v < 10; v++) {
        x.strokeStyle = `rgba(${60 + R() * 30},${40 + R() * 20},${80 + R() * 40},${0.25 + R() * 0.3})`;
        x.lineWidth = 0.6 + R() * 1.2;
        let px = R() * W, py = R() * H;
        x.beginPath(); x.moveTo(px, py);
        for (let s = 0; s < 6; s++) { px += (R() - 0.5) * 40; py += R() * 30; x.lineTo(px, py); }
        x.stroke();
      }
      // 멍 · 썩은 반점
      for (let b = 0; b < 4; b++) {
        const g = x.createRadialGradient(0, 0, 0, 0, 0, 30);
        g.addColorStop(0, 'rgba(70,50,70,0.45)'); g.addColorStop(1, 'rgba(70,50,70,0)');
        x.save(); x.translate(R() * W, R() * H); x.scale(1, 0.6 + R() * 0.6); x.fillStyle = g; x.fillRect(-30, -30, 60, 60); x.restore();
      }
      // 물린 상처 · 긁힌 자국
      for (let w = 0; w < 3; w++) {
        const cx = R() * W, cy = R() * H;
        x.fillStyle = 'rgba(60,8,6,0.9)'; x.beginPath(); x.ellipse(cx, cy, 6 + R() * 10, 3 + R() * 5, R() * 3, 0, 7); x.fill();
        x.strokeStyle = 'rgba(150,40,40,0.6)'; x.lineWidth = 1.5; x.stroke();
        for (let d = 0; d < 3; d++) drip(x, cx + (R() - 0.5) * 10, cy, 10 + R() * 30, 1.5, 'rgba(70,6,4,0.75)');
      }
      for (let s = 0; s < 5; s++) { x.strokeStyle = 'rgba(110,20,18,0.5)'; x.lineWidth = 1; const sx = R() * W, sy = R() * H; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 14 + R() * 10, sy + 6 + R() * 8); x.stroke(); }
      // 흙먼지
      mottle(x, W, H, 40, 0.07, false);
    });
    return texCache[k];
  }

  // 얼굴 (구 UV: u=0.75 가 정면 -z) — 퀭하고 검붉은 눈자위 · 탁한 눈동자 · 찢어진 입 · 턱으로 흐르는 피
  function faceTex(i) {
    const k = 'face' + i;
    if (texCache[k]) return texCache[k];
    texCache[k] = canvas(512, 256, (x, W, H) => {
      x.fillStyle = SKINS[i % SKINS.length]; x.fillRect(0, 0, W, H);
      mottle(x, W, H, 160, 0.08, false); mottle(x, W, H, 90, 0.05, true);
      const fx = W * 0.75;
      // 관자놀이 핏줄
      for (const s of [-1, 1]) for (let v = 0; v < 4; v++) {
        x.strokeStyle = 'rgba(70,45,90,0.35)'; x.lineWidth = 1;
        let px = fx + s * (40 + R() * 16), py = H * 0.3 + R() * 20;
        x.beginPath(); x.moveTo(px, py);
        for (let q = 0; q < 4; q++) { px += s * R() * 10; py += (R() - 0.5) * 16; x.lineTo(px, py); }
        x.stroke();
      }
      // 눈자위 (검게 꺼짐)
      for (const s of [-1, 1]) {
        const ex = fx + s * 19, ey = H * 0.43;
        const g = x.createRadialGradient(ex, ey, 2, ex, ey, 20);
        g.addColorStop(0, 'rgba(20,8,10,0.95)'); g.addColorStop(0.55, 'rgba(60,25,30,0.7)'); g.addColorStop(1, 'rgba(60,25,30,0)');
        x.fillStyle = g; x.beginPath(); x.ellipse(ex, ey, 20, 15, 0, 0, 7); x.fill();
        // 핏발 선 흰자 + 탁한 눈동자
        x.fillStyle = '#c9c2a8'; x.beginPath(); x.ellipse(ex, ey, 8, 4.5, 0, 0, 7); x.fill();
        x.strokeStyle = 'rgba(150,20,20,0.7)'; x.lineWidth = 0.6;
        for (let r = 0; r < 4; r++) { x.beginPath(); x.moveTo(ex - 8 + R() * 3, ey + (R() - 0.5) * 4); x.lineTo(ex - 2, ey + (R() - 0.5) * 2); x.stroke(); }
        x.fillStyle = 'rgba(190,195,170,0.95)'; x.beginPath(); x.arc(ex + (R() - 0.5) * 2, ey, 3, 0, 7); x.fill();
        x.fillStyle = 'rgba(60,60,50,0.6)'; x.beginPath(); x.arc(ex, ey, 1.2, 0, 7); x.fill();
        // 피눈물
        if (R() < 0.6) drip(x, ex + (R() - 0.5) * 6, ey + 5, 18 + R() * 22, 2, 'rgba(90,8,6,0.85)');
      }
      // 코 그림자
      x.fillStyle = 'rgba(40,25,25,0.4)'; x.beginPath(); x.ellipse(fx, H * 0.56, 6, 4, 0, 0, 7); x.fill();
      // 입: 찢어지고 벌어진 입 + 누런 이빨 + 피
      const my = H * 0.68;
      x.fillStyle = '#1a0605'; x.beginPath(); x.ellipse(fx + (R() - 0.5) * 4, my, 17, 9, (R() - 0.5) * 0.2, 0, 7); x.fill();
      x.fillStyle = '#c8b98a';
      for (let t = -4; t <= 4; t++) { if (R() < 0.25) continue; x.fillRect(fx + t * 3.6 - 1.4, my - 8, 2.6, 4 + R() * 2); }
      for (let t = -3; t <= 3; t++) { if (R() < 0.35) continue; x.fillRect(fx + t * 3.6 - 1.4, my + 4, 2.6, 3 + R() * 2); }
      x.strokeStyle = 'rgba(100,10,8,0.9)'; x.lineWidth = 3; x.beginPath(); x.ellipse(fx, my, 18, 10, 0, 0, 7); x.stroke();
      for (let d = 0; d < 6; d++) drip(x, fx + (R() - 0.5) * 30, my + 8, 25 + R() * 50, 2 + R() * 2.5, 'rgba(85,6,4,0.85)');
      splat(x, fx + (R() - 0.5) * 50, my + 20, 6, 'rgba(80,6,4,0.6)');
      // 볼 · 이마 상처
      if (R() < 0.7) { const cx = fx + (R() < 0.5 ? -1 : 1) * (26 + R() * 10), cy = H * (0.35 + R() * 0.3); x.fillStyle = 'rgba(70,10,8,0.9)'; x.beginPath(); x.ellipse(cx, cy, 7, 4, R() * 3, 0, 7); x.fill(); drip(x, cx, cy, 20, 1.5, 'rgba(80,8,6,0.8)'); }
    });
    return texCache[k];
  }

  // 옷: 천 결 · 주름 · 흙 · 피 튄 자국 · 찢어진 구멍 (구멍 사이로 피부)
  function clothTex(col, i, kind) {
    const k = 'cloth' + col + i + kind;
    if (texCache[k]) return texCache[k];
    texCache[k] = canvas(256, 256, (x, W, H) => {
      x.fillStyle = col; x.fillRect(0, 0, W, H);
      // 천 결
      for (let n = 0; n < 2600; n++) { x.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.06})`; x.fillRect(R() * W, R() * H, 1, 1 + R() * 2); }
      if (kind === 'denim') { x.strokeStyle = 'rgba(255,255,255,0.06)'; for (let d = -W; d < W; d += 3) { x.beginPath(); x.moveTo(d, 0); x.lineTo(d + H, H); x.stroke(); } }
      if (kind === 'plaid') {
        for (let p = 0; p < W; p += 32) { x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(p, 0, 10, H); x.fillRect(0, p, W, 10); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(p + 18, 0, 3, H); x.fillRect(0, p + 18, W, 3); }
      }
      // 주름 (세로 그림자)
      for (let f = 0; f < 7; f++) {
        const fx = R() * W;
        const g = x.createLinearGradient(fx - 12, 0, fx + 12, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(fx - 12, 0, 24, H);
      }
      // 흙 · 오물
      for (let d = 0; d < 10; d++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 40); g.addColorStop(0, 'rgba(70,58,40,0.28)'); g.addColorStop(1, 'rgba(70,58,40,0)'); x.save(); x.translate(R() * W, H * (0.4 + R() * 0.6)); x.fillStyle = g; x.fillRect(-40, -40, 80, 80); x.restore(); }
      // 피: 큰 얼룩 + 튄 자국 + 흘러내림
      const bc = () => `rgba(${70 + R() * 40},${4 + R() * 8},${3 + R() * 6},${0.6 + R() * 0.35})`;
      for (let b = 0; b < 2 + Math.floor(R() * 3); b++) splat(x, R() * W, R() * H * 0.7, 8 + R() * 18, bc());
      for (let b = 0; b < 30; b++) { x.fillStyle = bc(); x.beginPath(); x.arc(R() * W, R() * H, 0.8 + R() * 2.2, 0, 7); x.fill(); }
      for (let d = 0; d < 6; d++) drip(x, R() * W, R() * H * 0.5, 20 + R() * 60, 2 + R() * 3, bc());
      // 찢어진 구멍
      for (let t = 0; t < 3; t++) {
        const cx = R() * W, cy = R() * H, rw = 8 + R() * 16, rh = 6 + R() * 12;
        x.fillStyle = '#9a9684';
        x.beginPath();
        for (let a = 0; a < 12; a++) { const ang = (a / 12) * Math.PI * 2, rr = 0.6 + R() * 0.5; x.lineTo(cx + Math.cos(ang) * rw * rr, cy + Math.sin(ang) * rh * rr); }
        x.closePath(); x.fill();
        x.strokeStyle = 'rgba(20,15,10,0.6)'; x.lineWidth = 2; x.stroke();
        x.fillStyle = 'rgba(90,10,8,0.6)'; x.beginPath(); x.arc(cx, cy, Math.min(rw, rh) * 0.35, 0, 7); x.fill();
      }
    });
    return texCache[k];
  }
  function hairTex(i) {
    const k = 'hair' + i;
    if (texCache[k]) return texCache[k];
    const cols = ['#1f1a14', '#3a2a1a', '#6b5536', '#888478', '#2a2420', '#a08860'];
    texCache[k] = canvas(256, 128, (x, W, H) => {
      x.fillStyle = cols[i % cols.length]; x.fillRect(0, 0, W, H);
      for (let n = 0; n < 1400; n++) { x.strokeStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,240,220'},${R() * 0.18})`; x.lineWidth = 0.7; const px = R() * W, py = R() * H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 6, py + 6 + R() * 10); x.stroke(); }
      // 빠진 머리 · 피 엉킴
      for (let b = 0; b < 3; b++) { x.fillStyle = 'rgba(150,140,120,0.85)'; x.beginPath(); x.ellipse(R() * W, R() * H, 8 + R() * 14, 6 + R() * 10, 0, 0, 7); x.fill(); }
      splat(x, R() * W, R() * H, 6, 'rgba(70,6,4,0.7)');
    });
    return texCache[k];
  }

  const matCache = {};
  const M = (key, make) => matCache[key] || (matCache[key] = (() => { const m = make(); m.name = m.name || key; return m; })());

  // 둥근 팔다리 (위아래가 둥근 원통)
  function limbGeo(rTop, rBot, len, seg = 12) {
    const k = `limb${rTop.toFixed(3)}|${rBot.toFixed(3)}|${len.toFixed(3)}`;
    if (matCache[k]) return matCache[k];
    const pts = [];
    const n = 5;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * rBot, -len / 2 - rBot * 0.6 + (1 - Math.cos(a)) * rBot * 0.6)); }
    for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * rTop, len / 2 + rTop * 0.6 - (1 - Math.cos(a)) * rTop * 0.6)); }
    pts.sort((p, q) => p.y - q.y);
    pts[0].x = 0.0001; pts[pts.length - 1].x = 0.0001;
    const g = new THREE.LatheGeometry(pts, seg);
    g.computeVertexNormals();
    return (matCache[k] = g);
  }

  // 몸통: 어깨가 넓고 허리가 좁은 회전체 → 앞뒤로 눌러 납작하게
  function torsoGeo(w, h, d) {
    const k = `torso${w}|${h}|${d}`;
    if (matCache[k]) return matCache[k];
    const r = w / 2;
    const prof = [[0.0001, -h / 2], [r * 0.86, -h / 2], [r * 0.92, -h * 0.3], [r * 0.84, -h * 0.05], [r * 0.9, h * 0.18], [r * 1.0, h * 0.36], [r * 0.82, h / 2 - 0.01], [r * 0.4, h / 2 + 0.04], [0.0001, h / 2 + 0.05]];
    const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 20);
    g.scale(1, 1, d / w);
    g.computeVertexNormals();
    return (matCache[k] = g);
  }

  // =====================================================================
  P._buildRealZombie = function (role) {
    const isBrute = role === 'brute';
    const isRunner = role === 'runner';
    const si = Math.floor(R() * SKINS.length);
    const skinMat = M('zskin' + si, () => new THREE.MeshStandardMaterial({ map: skinTex(si), roughness: 0.62, metalness: 0.0 }));
    const fn = Math.floor(R() * 3);
    const faceMat = M('zface' + si + '_' + fn, () => new THREE.MeshStandardMaterial({ map: faceTex(si + SKINS.length * fn), roughness: 0.58 }));
    const shirtCol = isBrute ? '#3a3530' : SHIRTS[Math.floor(R() * SHIRTS.length)];
    const kind = R() < 0.25 ? 'plaid' : 'plain';
    const ci = Math.floor(R() * 3);
    const shirtMat = M('zshirt' + shirtCol + kind + ci, () => new THREE.MeshStandardMaterial({ map: clothTex(shirtCol, ci, kind), roughness: 0.95 }));
    const pantsCol = PANTS[Math.floor(R() * PANTS.length)];
    const pantsMat = M('zpants' + pantsCol + ci, () => new THREE.MeshStandardMaterial({ map: clothTex(pantsCol, ci + 10, R() < 0.6 ? 'denim' : 'plain'), roughness: 0.95 }));
    const shoeMat = M('zshoe' + (ci % 2), () => new THREE.MeshStandardMaterial({ color: ci % 2 ? 0x2a2622 : 0x8a8478, roughness: 0.85 }));
    const longSleeve = R() < 0.5;

    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);
    const hipY = 0.86;
    const hips = new THREE.Group();
    hips.position.y = hipY;
    body.add(hips);
    const upper = new THREE.Group();
    hips.add(upper);

    const tw = isBrute ? 0.56 : isRunner ? 0.4 : 0.44;
    const td = isBrute ? 0.34 : 0.24;
    const th = 0.6;
    const torso = new THREE.Mesh(torsoGeo(tw, th, td), shirtMat);
    torso.position.y = 0.24;
    torso.castShadow = true;
    upper.add(torso);
    // 찢어진 셔츠 자락 (허리 아래로 늘어진 천 조각)
    for (let i = 0; i < 3; i++) {
      const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.08 + R() * 0.08, 0.1 + R() * 0.12), M('zflap' + shirtCol, () => new THREE.MeshStandardMaterial({ map: shirtMat.map, roughness: 0.95, side: THREE.DoubleSide })));
      flap.position.set((R() - 0.5) * tw * 0.8, -0.1, -td / 2 - 0.005);
      flap.rotation.set(0.15, 0, (R() - 0.5) * 0.4);
      upper.add(flap);
    }
    // 골반
    const pelvis = new THREE.Mesh(limbGeo(tw * 0.42, tw * 0.4, 0.06, 14), pantsMat);
    pelvis.scale.set(1, 1, td / tw * 1.05);
    pelvis.position.y = -0.04;
    hips.add(pelvis);

    // 목 · 머리 (구 + 턱 + 귀 + 머리카락)
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.56;
    upper.add(headGroup);
    const neck = new THREE.Mesh(limbGeo(0.05, 0.058, 0.08, 10), skinMat);
    neck.position.y = -0.01;
    headGroup.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 24, 18), faceMat);
    head.scale.set(0.95, 1.14, 1.06);
    head.position.y = 0.14;
    head.castShadow = true;
    headGroup.add(head);
    // 벌어져 처진 아래턱 (이빨이 보이는 입)
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), skinMat);
    jaw.scale.set(1.05, 0.7, 1.1);
    jaw.position.set(0, 0.06, -0.035);
    jaw.rotation.x = 0.28 + R() * 0.2;
    headGroup.add(jaw);
    const mouthIn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M('zmouth', () => new THREE.MeshStandardMaterial({ color: 0x1a0504, roughness: 0.4 })));
    mouthIn.scale.set(1.2, 0.6, 0.5);
    mouthIn.position.set(0, 0.075, -0.105);
    headGroup.add(mouthIn);
    // 귀
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), skinMat);
      ear.scale.set(0.45, 1, 0.75);
      ear.position.set(s * 0.112, 0.145, 0.005);
      headGroup.add(ear);
    }
    // 코
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 8), skinMat);
    nose.rotation.x = -Math.PI / 2 - 0.3;
    nose.position.set(0, 0.135, -0.128);
    headGroup.add(nose);
    // 탁한 눈 (살짝 들어간 구)
    const eyeMat = M('zeye' + (isRunner ? 'r' : 'w'), () => new THREE.MeshStandardMaterial({ color: isRunner ? 0xd8c070 : 0xc8ccb4, roughness: 0.15, emissive: isRunner ? 0x3a2a00 : 0x101410, emissiveIntensity: 1 }));
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), eyeMat);
      eye.position.set(s * 0.04, 0.155, -0.112);
      headGroup.add(eye);
    }
    // 머리카락 (일부는 빠져서 듬성듬성 · 대머리도 있음)
    let helmet = null;
    if (R() < 0.8) {
      const hi = Math.floor(R() * 6);
      const hairMat = M('zhair' + hi, () => new THREE.MeshStandardMaterial({ map: hairTex(hi), roughness: 0.95 }));
      helmet = new THREE.Mesh(new THREE.SphereGeometry(0.124, 20, 12, 0, Math.PI * 2, 0, Math.PI * (0.38 + R() * 0.12)), hairMat);
      helmet.scale.set(0.97, 1.12, 1.08);
      helmet.position.set(0, 0.145, 0.006);
      helmet.rotation.x = 0.25;
      headGroup.add(helmet);
    }

    // 팔: 어깨(구) → 위팔 → 팔꿈치 → 아래팔 → 손 (손은 기존 손 모델)
    const armW = isBrute ? 0.17 : 0.105;
    const armLen = 0.58;
    const mkArm = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * (tw / 2 + armW / 2 - 0.035), 0.47, 0);
      const ua = armLen * 0.5;
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(armW * 0.62, 12, 10), shirtMat);
      pivot.add(shoulder);
      const upperArm = new THREE.Mesh(limbGeo(armW * 0.55, armW * 0.45, ua - 0.04), longSleeve || R() < 0.3 ? shirtMat : skinMat);
      upperArm.position.y = -ua / 2;
      upperArm.castShadow = true;
      pivot.add(upperArm);
      if (!longSleeve) {
        const cuff = new THREE.Mesh(limbGeo(armW * 0.58, armW * 0.56, 0.05), shirtMat);
        cuff.position.y = -0.04;
        pivot.add(cuff);
      }
      const elbow = new THREE.Group();
      elbow.position.y = -ua;
      pivot.add(elbow);
      const fl = ua * 0.95;
      const fore = new THREE.Mesh(limbGeo(armW * 0.44, armW * 0.34, fl - 0.04), longSleeve ? shirtMat : skinMat);
      fore.position.y = -fl / 2;
      fore.castShadow = true;
      elbow.add(fore);
      const wrist = new THREE.Group();
      wrist.position.y = -fl;
      elbow.add(wrist);
      wrist.add(this._buildHand('open', side, armW * 1.05, skinMat, null));
      upper.add(pivot);
      return { pivot, elbow, meshes: [upperArm, fore], a: ua, b: fl + 0.07 };
    };
    const armR = mkArm(1);
    const armL = mkArm(-1);

    // 다리: 허벅지 → 무릎 → 정강이 → 신발 (한쪽 신발이 벗겨진 좀비도)
    const legW = isBrute ? 0.21 : 0.155;
    const mkLeg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.1, 0, 0);
      const thigh = new THREE.Mesh(limbGeo(legW * 0.56, legW * 0.42, 0.38), pantsMat);
      thigh.position.y = -0.22;
      thigh.castShadow = true;
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -0.44;
      hip.add(knee);
      const shin = new THREE.Mesh(limbGeo(legW * 0.42, legW * 0.33, 0.3), pantsMat);
      shin.position.y = -0.18;
      shin.castShadow = true;
      knee.add(shin);
      const bare = R() < 0.15;
      const shoe = new THREE.Mesh(limbGeo(legW * 0.36, legW * 0.36, 0.14, 10), bare ? skinMat : shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.scale.set(1, 1, 0.55);
      shoe.position.set(0, -0.37, -0.05);
      knee.add(shoe);
      hips.add(hip);
      return { hip, knee, thigh, shin };
    };
    const legL = mkLeg(-1);
    const legR = mkLeg(1);

    return {
      group, body, hips, upper, torso, torsoMat: shirtMat, headGroup, head, helmet,
      armL: armL.pivot, armR: armR.pivot, armMeshes: [...armL.meshes, ...armR.meshes],
      elbowL: armL.elbow, elbowR: armR.elbow, armLenA: armR.a, armLenB: armR.b,
      legL: legL.hip, legR: legR.hip, kneeL: legL.knee, kneeR: legR.knee,
      legMeshes: [legL.thigh, legL.shin, legR.thigh, legR.shin], hipY
    };
  };

  // 좀비 아포칼립스 전용 좀비 생성: walker(대부분) · runner(밤에 가끔) · brute(드묾)
  P._spawnRealZombie = function (x, y, z, role) {
    role = role || 'walker';
    const isBrute = role === 'brute';
    const isRunner = role === 'runner';
    const rig = this._buildRealZombie(role);
    rig.elbowL.rotation.x = 0.25 + R() * 0.25;
    rig.elbowR.rotation.x = 0.2 + R() * 0.3;
    if (isBrute) rig.group.scale.setScalar(1.22);
    rig.headGroup.rotation.z = (R() - 0.5) * 0.55;
    rig.upper.rotation.x = isRunner ? -0.42 : -0.15;
    rig.armL.rotation.x = 0.4 + R() * 0.4;
    rig.armR.rotation.x = 0.3 + R() * 0.4;
    const e = this._registerEnemy(rig, x, y, z, {
      kind: 'zombie', role, melee: true,
      maxHp: isBrute ? 520 : isRunner ? 95 : 150,
      speed: isBrute ? 2.4 : isRunner ? 5.6 + R() * 0.6 : 2.3 + R() * 0.7,
      meleeRange: isBrute ? 2.0 : 1.5,
      meleeDmg: isBrute ? [22, 30] : isRunner ? [7, 10] : [8, 13],
      meleeCd: isBrute ? 1.6 : isRunner ? 0.8 : 1.25,
      limp: R() < 0.45 ? 0.35 + R() * 0.45 : 1,
      bodyMul: isBrute ? 0.75 : 0.85,
      noFlinch: isBrute,
      bloodColor: 0x3a0806,
      leash: Infinity,
      realZ: true
    });
    return e;
  };
})();
