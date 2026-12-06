window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 쌍안경 (노르망디 저격수 4번 칸)
//  - 들기: 양손으로 쌍안경을 가슴 앞에 듦
//  - 우클릭(누르고 있기): 눈에 대고 7배 확대 — 두 원이 겹친 시야 · 밀(mil) 눈금 · 거리 측정
//  - 좌클릭(확대 중): 십자선 근처의 적을 표시 (8초 동안 머리 위 표식)
// =====================================================================
(function () {
  const ZOOM = 7;

  class BinocManager {
    constructor(game) {
      this.game = game;
      this.active = false;
      this.zoomed = false;
      this.raise = 0;   // 0 = 가슴 앞, 1 = 눈에 댐
      this.drawT = 0;
      this.root = new THREE.Group();
      this.root.visible = false;
      game.camera.add(this.root);
      this.model = this._buildModel();
      this.root.add(this.model);
      this.marks = [];
      this._buildOverlay();
    }

    _buildModel() {
      const g = new THREE.Group();
      const S = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      const body = S(0x2c2e28, 0.75, 0.15);    // 가죽 · 고무 피복
      const metal = S(0x3b3d38, 0.35, 0.8);
      const glass = S(0x1c2a3a, 0.05, 0.9);
      const strap = S(0x4a3524, 0.8, 0);
      const skin = S(0xc29b7c, 0.75, 0);
      const sleeve = S(0x5d5a3a, 0.95, 0);
      const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        g.add(m);
        return m;
      };
      const RX = Math.PI / 2;
      for (const sx of [-1, 1]) {
        // 대물렌즈 쪽 경통 (굵음) → 프리즘 하우징 → 접안부 (가늚)
        add(new THREE.CylinderGeometry(0.026, 0.026, 0.07, 18), body, sx * 0.036, 0, -0.07, RX);
        add(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 18), metal, sx * 0.036, 0, -0.108, RX);
        add(new THREE.CircleGeometry(0.022, 18), glass, sx * 0.036, 0, -0.1145, Math.PI);
        add(new THREE.BoxGeometry(0.05, 0.046, 0.06), body, sx * 0.04, -0.004, -0.012);
        add(new THREE.CylinderGeometry(0.016, 0.018, 0.035, 14), metal, sx * 0.03, 0.004, 0.03, RX);
        add(new THREE.CylinderGeometry(0.019, 0.019, 0.018, 14), body, sx * 0.03, 0.004, 0.054, RX);
        // 손: 경통을 감싸 쥠
        const hand = add(new THREE.BoxGeometry(0.05, 0.06, 0.085), skin, sx * 0.062, -0.022, -0.04, 0, 0, sx * 0.25);
        hand.scale.set(1, 1, 1);
        add(new THREE.BoxGeometry(0.03, 0.02, 0.07), skin, sx * 0.03, 0.03, -0.045);
        add(new THREE.CylinderGeometry(0.04, 0.045, 0.3, 10), sleeve, sx * 0.1, -0.12, 0.1, 0.9, 0, sx * 0.5);
      }
      // 가운데 브리지 · 초점 다이얼
      add(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 10), metal, 0, 0.01, 0.0, 0, 0, RX);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 14), metal, 0, 0.018, 0.012, RX);
      // 목끈
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.008, 0.012, 0.14), strap, sx * 0.068, -0.01, 0.06, 0.6);
      g.traverse((o) => { if (o.isMesh) o.renderOrder = 2; });
      return g;
    }

    _buildOverlay() {
      const el = document.createElement('div');
      el.id = 'binoc-overlay';
      el.className = 'hidden';
      el.innerHTML = `
        <svg class="binoc-reticle" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid meet">
          <g stroke="rgba(20,20,20,0.85)" stroke-width="0.7" fill="none">
            <line x1="-60" y1="0" x2="60" y2="0"/>
            <line x1="0" y1="-8" x2="0" y2="40"/>
            ${[-50, -40, -30, -20, -10, 10, 20, 30, 40, 50].map((x) => `<line x1="${x}" y1="${x % 20 === 0 ? -4 : -2.5}" x2="${x}" y2="0"/>`).join('')}
            ${[10, 20, 30].map((y) => `<line x1="-3" y1="${y}" x2="3" y2="${y}"/>`).join('')}
          </g>
          <g fill="rgba(20,20,20,0.85)" font-size="5" font-family="monospace">
            <text x="20" y="-6" text-anchor="middle">20</text><text x="40" y="-6" text-anchor="middle">40</text>
            <text x="-20" y="-6" text-anchor="middle">20</text><text x="-40" y="-6" text-anchor="middle">40</text>
          </g>
        </svg>
        <div class="binoc-info"><span id="binoc-range">--- m</span><span>7×50 · [좌클릭] 적 표시 · [우클릭 떼기] 내리기</span></div>`;
      document.body.appendChild(el);
      this.overlay = el;
      this.rangeEl = el.querySelector('#binoc-range');
    }

    enter() {
      if (this.active) return true;
      this.active = true;
      this.zoomed = false;
      this.raise = 0;
      this.drawT = 0.35;
      this.root.visible = true;
      this.game.weapons.isAds = false;
      if (this.game.audio.playWeaponSwitch) this.game.audio.playWeaponSwitch();
      return true;
    }

    exit() {
      this.active = false;
      this.zoomed = false;
      this.raise = 0;
      this.root.visible = false;
      this.overlay.classList.add('hidden');
      this.game.weapons.fovOverride = null;
    }

    setZoom(on) {
      if (!this.active) return;
      this.zoomed = !!on;
    }

    // 십자선 근처의 적 표시
    spot() {
      const g = this.game;
      if (!this.active || this.raise < 0.9) return;
      const cam = g.camera;
      const fwd = new THREE.Vector3();
      cam.getWorldDirection(fwd);
      const origin = cam.getWorldPosition(new THREE.Vector3());
      let best = null, bestA = 0.05;
      for (const e of g.enemyManager.enemies) {
        if (!e.alive) continue;
        const p = e.group.position.clone();
        p.y += 1.3;
        const d = p.clone().sub(origin);
        const dist = d.length();
        if (dist > 600) continue;
        const a = d.normalize().angleTo(fwd);
        if (a < bestA) {
          // 벽 뒤는 표시하지 않음
          const hit = g.map.raycast ? g.map.raycast(origin, d, dist - 1) : null;
          if (hit) continue;
          bestA = a; best = e;
        }
      }
      if (!best) { g._showBanner && g._showBanner('표시할 적이 없습니다', 0.9); return; }
      this._mark(best);
      if (g.audio.playHitmarker) g.audio.playHitmarker(false);
    }

    _mark(e) {
      const old = this.marks.find((m) => m.e === e);
      if (old) { old.t = 8; return; }
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const x = c.getContext('2d');
      x.fillStyle = '#ff3b30';
      x.beginPath(); x.moveTo(32, 58); x.lineTo(12, 18); x.lineTo(52, 18); x.closePath(); x.fill();
      x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke();
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
      sp.renderOrder = 10;
      sp.scale.set(0.6, 0.6, 1);
      this.game.scene.add(sp);
      this.marks.push({ e, sp, t: 8 });
    }

    update(dt) {
      const g = this.game;
      // 표식: 적을 따라다니다 시간이 지나거나 적이 죽으면 사라짐 (쌍안경을 내려도 유지)
      for (let i = this.marks.length - 1; i >= 0; i--) {
        const m = this.marks[i];
        m.t -= dt;
        if (m.t <= 0 || !m.e.alive) {
          g.scene.remove(m.sp);
          m.sp.material.map.dispose();
          m.sp.material.dispose();
          this.marks.splice(i, 1);
          continue;
        }
        m.sp.position.copy(m.e.group.position);
        m.sp.position.y += 2.3;
        const d = m.sp.position.distanceTo(g.playerPos);
        m.sp.scale.setScalar(0.35 + d * 0.012);
        m.sp.material.opacity = Math.min(1, m.t * 1.5);
      }
      if (!this.active) return;
      g.weapons.weaponRoot.visible = false;
      g.weapons.isAds = false;
      if (this.drawT > 0) this.drawT -= dt;
      const target = this.zoomed && this.drawT <= 0 ? 1 : 0;
      this.raise += (target - this.raise) * Math.min(1, dt * 9);
      const r = this.raise;
      // 가슴 앞 → 눈앞으로 들어 올림
      const now = performance.now() * 0.001;
      const bob = Math.sin(now * 1.6) * 0.004;
      const draw = Math.max(0, this.drawT) * 1.2;
      this.model.position.set(0.02 * (1 - r), -0.17 * (1 - r) - 0.02 + bob - draw, -0.36 + r * 0.24);
      this.model.rotation.set(0.25 * (1 - r), 0, 0);
      const full = r > 0.88;
      this.root.visible = !full;
      this.overlay.classList.toggle('hidden', !full);
      // 시야: 확대
      const fov = 75 + (2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(37.5)) / ZOOM)) - 75) * Math.max(0, (r - 0.6) / 0.4);
      g.weapons.fovOverride = r > 0.6 ? fov : null;
      if (full) {
        // 거리 측정: 화면 중앙에 보이는 지형 · 건물 · 적까지
        this._rangeT = (this._rangeT || 0) - dt;
        if (this._rangeT <= 0) {
          this._rangeT = 0.15;
          const cam = g.camera;
          const fwd = new THREE.Vector3();
          cam.getWorldDirection(fwd);
          const o = cam.getWorldPosition(new THREE.Vector3());
          const hit = g.map.raycast ? g.map.raycast(o, fwd, 900) : null;
          let dist = hit ? hit.distance : null;
          if (dist == null && fwd.y < -0.001) dist = (o.y - 0) / -fwd.y; // 땅
          this.rangeEl.textContent = dist != null && dist < 1500 ? `${Math.round(dist)} m` : '--- m';
        }
      }
    }
  }

  window.UrbanFPS.BinocManager = BinocManager;
})();
