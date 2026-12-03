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
    { id: 'bat', name: '야구 방망이', short: 'BAT', dmg: 70, head: 2.0, range: 2.5, time: 0.72, hitAt: 0.52, arc: 0.85, style: 'swing', desc: '길고 묵직한 타격' }
  ];
  window.UrbanFPS.MELEE_WEAPONS = MELEE;

  // ---------------------------------------------------------------------
  // 공격 동작 키프레임: [진행률 t, [px, py, pz, rx, ry, rz], 다음 구간 보간 방식]
  //  보간: 'in' = 점점 빨라짐(내려치기), 'out' = 점점 느려짐(준비·마무리), 기본 = 부드럽게
  //  REST = 대기 자세. 베기·스윙은 A/B 두 방향을 번갈아 사용 (오른쪽→왼쪽, 왼쪽→오른쪽)
  // ---------------------------------------------------------------------
  const REST = {
    knife: [0.2, -0.25, -0.38, -1.25, 0.2, 0.15],
    machete: [0.24, -0.28, -0.42, -0.45, 0.25, 0.35],
    axe: [0.26, -0.33, -0.44, -0.35, 0.3, 0.35],
    bat: [0.27, -0.32, -0.42, -0.2, 0.35, 0.45]
  };
  const ANIM = {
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
      const grips = { knife: [-0.05], machete: [-0.05], axe: [-0.16, 0.02], bat: [-0.14, 0.02] }[id];
      hand(grips[0], 1);
      if (grips[1] !== undefined) {
        const lh = hand(grips[1], -1);
        lh.rotation.y = 0.4;
        lh.position.x = -0.012;
      }
      if (window.UrbanFPS.weaponEnvMap) g.traverse((o) => { if (o.isMesh && o.material.metalness > 0.5) { o.material.envMap = window.UrbanFPS.weaponEnvMap; o.material.needsUpdate = true; } });
      return g;
    }

    // ---------- 꺼내기 / 집어넣기 / 교체 ----------
    toggle() {
      if (!this.active) this.active = true;
      else this.idx = (this.idx + 1) % MELEE.length;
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
      // 휘두를 동작 선택: 베기·스윙·나이프는 방향을 번갈아
      this.flip = !this.flip;
      const name = m.style === 'stab' ? (this.flip ? 'knifeA' : 'knifeB')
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
      if (this.t >= 0) {
        this.t += adt;
        const k = Math.min(1, this.t / m.time);
        pose = samplePose(this.anim, rest, k);
        // 휘두르는 순간 시점이 무기를 따라 살짝 끌려감
        if (!this.kicked && k >= m.hitAt - 0.08) {
          this.kicked = true;
          if (m.style === 'chop') g.recoilOffsetPitch -= 0.035;
          else if (m.style !== 'stab') g.recoilOffsetYaw += 0.03 * this.animDir;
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
