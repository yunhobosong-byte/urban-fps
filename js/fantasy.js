// 잿빛 전초기지 — 판타지: 활 · 석궁 · 마법 지팡이 · 화승총, 몬스터 외형, 말
(function () {
  const U = window.UrbanFPS;
  const V3 = THREE.Vector3;
  const R = Math.random;

  // kind: bow(누르고 당겼다 놓기) · xbow(클릭 · 자동 장전) · musket(클릭 · 긴 장전) · staff(마나)
  const RANGED = {
    bow: { name: '사냥활', kind: 'bow', ammo: 'arrow', dmg: [22, 80], speed: [24, 62], draw: 0.7, cd: 0.25, desc: '누르고 당겼다 놓기 · 화살' },
    longbow: { name: '장궁', kind: 'bow', ammo: 'arrow', dmg: [30, 125], speed: [28, 82], draw: 1.05, cd: 0.3, desc: '멀리 · 강하게 · 당기는 데 오래 걸림' },
    crossbow: { name: '석궁', kind: 'xbow', ammo: 'arrow', dmg: 115, speed: 88, reload: 1.6, desc: '클릭 발사 · 자동 장전 · 곧게 날아감' },
    musket: { name: '화승총', kind: 'musket', ammo: 'ball', dmg: 185, reload: 3.0, spread: 0.01, desc: '한 발 · 강력 · 장전 3초 · 납탄' },
    staff_frost: { name: '냉기 지팡이', kind: 'staff', mana: 12, dmg: 36, cd: 0.5, speed: 40, color: 0x9fe8ff, desc: '얼음 화살 · 맞은 적이 느려짐' },
    staff_fire: { name: '화염 지팡이', kind: 'staff', mana: 30, dmg: 75, cd: 1.0, speed: 30, color: 0xff7a20, desc: '화염구 · 터지며 주변을 태움' },
    staff_storm: { name: '번개 지팡이', kind: 'staff', mana: 24, dmg: 62, cd: 0.8, color: 0xc8d4ff, desc: '번개 · 가까운 적에게 옮겨 붙음' }
  };
  const AMMO_NAME = { arrow: '화살', ball: '납탄' };
  const MANA_MAX = 100;

  const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o || {}));
  const WOOD = mat(0x6b4526, { roughness: 0.8 });
  const DARKWOOD = mat(0x3e2614, { roughness: 0.85 });
  const LEATHER = mat(0x4a2f1c, { roughness: 0.95 });
  const IRON = mat(0x6d7178, { roughness: 0.4, metalness: 0.7 });
  const BRASS = mat(0xb88a3a, { roughness: 0.35, metalness: 0.8 });
  const HELM = mat(0x8e9298, { roughness: 0.5, metalness: 0.3 });
  const STRING = new THREE.LineBasicMaterial({ color: 0xe8e0c8 });

  function arrowMesh(len) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 5), mat(0x9a7a50));
    shaft.rotation.x = Math.PI / 2; g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 6), IRON);
    tip.rotation.x = -Math.PI / 2; tip.position.z = -len / 2 - 0.02; g.add(tip);
    const fm = mat(0xd8d0c0, { side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 0.06), fm);
      f.position.z = len / 2 - 0.05; f.rotation.z = (i * Math.PI * 2) / 3; f.rotation.y = Math.PI / 2;
      const piv = new THREE.Group(); piv.rotation.z = (i * Math.PI * 2) / 3; f.rotation.set(0, Math.PI / 2, 0); f.position.set(0, 0.016, len / 2 - 0.05); piv.add(f); g.add(piv);
    }
    return g;
  }

  // ---------------------------------------------------------------- 1인칭 손 (가죽 장갑 + 리넨 소매)
  const GLOVE = mat(0x5a3a22, { roughness: 0.85 });
  const SLEEVE = mat(0x4a5a6e, { roughness: 0.95 }); // 청회색 모직 소매 (나무 개머리판과 구분)
  const CUFF = mat(0x3e2614, { roughness: 0.9 });
  // 손잡이는 로컬 y 축 · 팔은 뒤 아래(+z, -y)로
  function gloveHand(side) {
    const h = new THREE.Group();
    const soft = U.softBox || ((w, hh, d) => new THREE.BoxGeometry(w, hh, d));
    h.add(new THREE.Mesh(soft(0.05, 0.075, 0.06), GLOVE));
    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.008, 0.045, 6), GLOVE);
      fin.rotation.x = Math.PI / 2; fin.position.set(-0.018 + f * 0.012, 0.028 - f * 0.018, -0.03); h.add(fin);
    }
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.04, 6), GLOVE); th.rotation.z = 0.9 * side; th.position.set(0.025 * side, 0.03, -0.012); h.add(th);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.05, 0.46, 10), SLEEVE); arm.rotation.x = -1.15; arm.position.set(0.015 * side, -0.08, 0.22); h.add(arm);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.07, 10), CUFF); cuff.rotation.x = -1.15; cuff.position.set(0.01 * side, -0.01, 0.04); h.add(cuff);
    h.traverse((o) => { o.userData.fpOnly = true; });
    return h;
  }
  function addHand(model, side, pos, rot) { const h = gloveHand(side); h.position.set(pos[0], pos[1], pos[2]); h.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); model.add(h); return h; }

  // ---------------------------------------------------------------- 1인칭 모델
  function buildBow(long) {
    const g = new THREE.Group();
    const H = long ? 0.78 : 0.58, bend = long ? 0.07 : 0.09;
    const pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16 * 2 - 1; pts.push(new V3(0, t * H, -bend * (1 - t * t))); }
    const limb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.011, 6), long ? DARKWOOD : WOOD);
    g.add(limb);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), LEATHER);
    grip.position.z = -bend; g.add(grip);
    const sg = new THREE.BufferGeometry().setFromPoints([new V3(0, H, 0), new V3(0, 0, 0), new V3(0, -H, 0)]);
    const str = new THREE.Line(sg, STRING); g.add(str);
    const arr = arrowMesh(long ? 0.8 : 0.66); arr.position.set(0.012, 0, 0); g.add(arr);
    const lh = addHand(g, -1, [0.01, -0.01, -bend + 0.01], [0, -0.75, 0]);
    const rh = addHand(g, 1, [0.03, 0.005, 0.02], [0, -0.6, 0]);
    rh.visible = false; // 당기는 손은 뺨 옆이라 화면 밖
    g.userData = { str, arr, H, bend, alen: long ? 0.8 : 0.66, lh, rh };
    return g;
  }
  function buildCrossbow() {
    const g = new THREE.Group();
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.62), WOOD); stock.position.z = 0.1; g.add(stock);
    const butt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.18), WOOD); butt.position.set(0, -0.04, 0.36); g.add(butt);
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12 * 2 - 1; pts.push(new V3(t * 0.3, 0.02, -0.18 + 0.07 * (1 - t * t))); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.012, 6), IRON));
    const sg = new THREE.BufferGeometry().setFromPoints([new V3(-0.3, 0.02, -0.18), new V3(0, 0.02, 0.05), new V3(0.3, 0.02, -0.18)]);
    const str = new THREE.Line(sg, STRING); g.add(str);
    const bolt = arrowMesh(0.32); bolt.position.set(0, 0.045, -0.1); g.add(bolt);
    const trig = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.02), IRON); trig.position.set(0, -0.05, 0.18); g.add(trig);
    addHand(g, 1, [0.01, -0.07, 0.2], [0.45, 0, 0]);
    addHand(g, -1, [-0.01, -0.06, -0.12], [0.35, -0.55, 0]);
    g.userData = { str, bolt };
    return g;
  }
  function buildStaff(color) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 1.35, 7), DARKWOOD);
    shaft.position.y = -0.3; g.add(shaft);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), BRASS); r.rotation.x = Math.PI / 2; r.position.y = 0.2 - i * 0.05; g.add(r); }
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.12, 5), DARKWOOD);
      const a = (i * Math.PI) / 2; c.position.set(Math.cos(a) * 0.03, 0.42, Math.sin(a) * 0.03); c.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(c);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4, roughness: 0.2, transparent: true, opacity: 0.92 }));
    gem.position.y = 0.43; g.add(gem);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, depthWrite: false }));
    glow.position.y = 0.43; g.add(glow);
    addHand(g, 1, [0.005, -0.02, 0.025], [0, -0.3, 0]);
    g.userData = { gem, glow };
    return g;
  }
  function buildMusket() {
    const g = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.95, 8), IRON); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, -0.25); g.add(barrel);
    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.7), WOOD); fore.position.set(0, -0.005, -0.15); g.add(fore);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.34), WOOD); stock.position.set(0, -0.05, 0.32); stock.rotation.x = 0.18; g.add(stock);
    for (const z of [-0.55, -0.3, -0.05]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 6, 12), BRASS); b.position.set(0, 0.005, z); g.add(b); }
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.08), IRON); lock.position.set(0.03, 0.01, 0.1); g.add(lock);
    const ham = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.04, 0.015), IRON); ham.position.set(0.035, 0.04, 0.12); ham.rotation.x = -0.5; g.add(ham);
    addHand(g, 1, [0.01, -0.06, 0.2], [0.55, 0, 0]);
    addHand(g, -1, [-0.01, -0.05, -0.32], [0.35, -0.55, 0]);
    g.userData = { ham };
    return g;
  }

  // ---------------------------------------------------------------- 원거리 무기 관리자
  class FantasyArms {
    constructor(game) {
      this.game = game;
      this.active = false;
      this.list = [];
      this.id = null;
      this.mana = MANA_MAX;
      this.charge = 0;
      this.cd = 0;
      this.loaded = {};
      this.reloadT = 0;
      this.kick = 0;
      this.proj = [];
      this.fx = [];
      this.root = new THREE.Group();
      this.root.visible = false;
      game.camera.add(this.root);
      this.models = {
        bow: buildBow(false), longbow: buildBow(true), crossbow: buildCrossbow(),
        musket: buildMusket(), staff_frost: buildStaff(RANGED.staff_frost.color),
        staff_fire: buildStaff(RANGED.staff_fire.color), staff_storm: buildStaff(RANGED.staff_storm.color)
      };
      for (const k in this.models) { const m = this.models[k]; m.visible = false; m.traverse((o) => { if (o.material) { o.renderOrder = 5; } }); this.root.add(m); }
      this.ray = new THREE.Raycaster();
      this._buildHud();
    }

    get cur() { return RANGED[this.id]; }
    ammoBag() { const b = this.game.bag; if (!b.ammo) b.ammo = {}; return b.ammo; }

    equip(id) {
      if (!RANGED[id]) return;
      const g = this.game;
      this.id = id; this.active = true;
      this.charge = 0; this.cd = 0.3; this.reloadT = 0;
      if (g.melee) g.melee.exit();
      g.weapons.isAds = false;
      this.root.visible = true;
      for (const k in this.models) this.models[k].visible = k === id;
      const C = this.cur;
      if (C.kind === 'xbow' || C.kind === 'musket') { if (this.loaded[id] === undefined) this.loaded[id] = this._take(C.ammo) ? 1 : 0; }
      this._drawSfx();
      g._showBanner(`${C.name} — ${C.desc}`, 1.3);
      this._hudTick(true);
    }
    exit() { this.active = false; this.root.visible = false; this.charge = 0; this._hudTick(true); }
    show(on) { this.hud.style.display = on ? '' : 'none'; if (!on) this.exit(); }

    _take(type) { const a = this.ammoBag(); if ((a[type] || 0) <= 0) return false; a[type] -= 1; return true; }

    reload() {
      const C = this.cur;
      if (!this.active || !C || (C.kind !== 'xbow' && C.kind !== 'musket')) return;
      if (this.loaded[this.id] || this.reloadT > 0) return;
      if ((this.ammoBag()[C.ammo] || 0) <= 0) { this.game._showBanner(`${AMMO_NAME[C.ammo]}이 없습니다 — 대장간에서 만드세요`, 1.3); return; }
      this.reloadT = C.reload;
      this._reloadSfx(C.kind);
    }

    // 매 프레임 사격 입력
    fire(down, just) {
      if (!this.active) return;
      const C = this.cur, g = this.game;
      if (!C || g.playerDowned) return;
      if (C.kind === 'bow') {
        if (down && this.cd <= 0) {
          if (this.charge === 0) {
            if ((this.ammoBag()[C.ammo] || 0) <= 0) { if (just) g._showBanner('화살이 없습니다 — 대장간에서 만드세요', 1.2); return; }
            this._creakSfx();
          }
          this.charge = Math.min(1, this.charge + this._dt / C.draw);
        } else if (!down && this.charge > 0) {
          const c = this.charge; this.charge = 0;
          if (c < 0.12) return;
          if (!this._take(C.ammo)) return;
          this.cd = C.cd;
          const sp = C.speed[0] + (C.speed[1] - C.speed[0]) * c;
          const dmg = C.dmg[0] + (C.dmg[1] - C.dmg[0]) * c * c;
          this._launch('arrow', sp, dmg, 0.004 + (1 - c) * 0.02);
          this._twangSfx(0.6 + c * 0.6);
          this.kick = 0.4;
          this._noise(18);
        }
        return;
      }
      if (!just) return;
      if (C.kind === 'xbow' || C.kind === 'musket') {
        if (this.reloadT > 0) return;
        if (!this.loaded[this.id]) { this.reload(); return; }
        this.loaded[this.id] = 0;
        if (C.kind === 'xbow') { this._launch('bolt', C.speed, C.dmg, 0.002); this._twangSfx(1.4); this.kick = 0.5; this._noise(15); }
        else {
          this._hitscan(C.dmg, C.spread, 'musket');
          g.audio.playShot('kar98k', 0, null);
          this._smoke();
          this.kick = 1.6; g.shake = Math.max(g.shake, 0.35);
          g.pitch = Math.min(1.45, g.pitch + 0.045);
          this._noise(70);
        }
        setTimeout(() => { if (this.active && this.id && !this.loaded[this.id]) this.reload(); }, 350);
        return;
      }
      if (C.kind === 'staff') {
        if (this.cd > 0) return;
        if (this.mana < C.mana) { g._showBanner('마나가 부족합니다', 0.8); this._fizzleSfx(); return; }
        this.mana -= C.mana; this.cd = C.cd;
        this.kick = 0.7;
        if (this.id === 'staff_storm') { this._lightning(C); this._zapSfx(); this._noise(30); }
        else { this._launch(this.id === 'staff_fire' ? 'fire' : 'frost', C.speed, C.dmg, 0.003); this._castSfx(this.id === 'staff_fire'); this._noise(22); }
      }
    }

    _noise(r) { const o = this.game.outpost; if (o && o.noise) o.noise(this.game.playerPos.x, this.game.playerPos.z, r); }

    _aim(spread) {
      const cam = this.game.camera;
      const d = new V3(0, 0, -1).applyQuaternion(cam.quaternion);
      if (spread) { d.x += (R() - 0.5) * spread * 2; d.y += (R() - 0.5) * spread * 2; d.z += (R() - 0.5) * spread * 2; d.normalize(); }
      return d;
    }

    _launch(type, speed, dmg, spread) {
      const g = this.game, cam = g.camera;
      const dir = this._aim(spread);
      const p = cam.position.clone().addScaledVector(dir, 0.6);
      let mesh;
      if (type === 'arrow' || type === 'bolt') mesh = arrowMesh(type === 'bolt' ? 0.4 : 0.7);
      else {
        const col = type === 'fire' ? 0xff7a20 : 0xa8eeff;
        mesh = new THREE.Group();
        mesh.add(new THREE.Mesh(new THREE.SphereGeometry(type === 'fire' ? 0.16 : 0.09, 10, 8), new THREE.MeshBasicMaterial({ color: type === 'fire' ? 0xffd080 : 0xe8fbff })));
        mesh.add(new THREE.Mesh(new THREE.SphereGeometry(type === 'fire' ? 0.32 : 0.2, 10, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false })));
        if (type === 'frost') { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4, 6), new THREE.MeshBasicMaterial({ color: 0xc8f6ff })); sp.rotation.x = -Math.PI / 2; mesh.add(sp); }
      }
      mesh.position.copy(p);
      g.scene.add(mesh);
      this.proj.push({ type, mesh, p, v: dir.multiplyScalar(speed), dmg, life: 6, grav: type === 'arrow' ? 9.8 : type === 'bolt' ? 3 : 0 });
    }

    // 원거리 맞은 적 처리 (근접무기와 같은 방식으로 점수 · 처치 기록)
    _hurt(enemy, dmg, zone, point, dir, label, noBlood) {
      const g = this.game;
      const mult = zone === 'head' ? 2.2 : zone === 'limb' ? 0.75 : 1;
      const killed = g.enemyManager.damageEnemy(enemy, Math.round(dmg * mult), { dir, zone, point });
      g.audio.playHitmarker(zone === 'head' || killed);
      g._showHitmarker(zone === 'head' || killed);
      if (!noBlood && point && !enemy.flying) g._spawnBloodSpray(point, dir, enemy.faBlood || 0x6a0b0b);
      if (killed) {
        g.kills += 1;
        if (zone === 'head') g.headshots += 1;
        g._creditPlayerKill(zone === 'head');
        g.score += 150;
        g._addKillfeed(`[${label}] ${enemy.tag || g._enemyTag(enemy)} 처치`, zone === 'head' ? 'headshot' : '');
      }
      return killed;
    }

    _hitscan(dmg, spread, label) {
      const g = this.game, cam = g.camera;
      const dir = this._aim(spread);
      this.ray.set(cam.position, dir); this.ray.far = 300;
      const hits = this.ray.intersectObjects(g.enemyManager.hitMeshes, false);
      const env = g.map.raycast(cam.position, dir, 300);
      const envD = env ? (env.distance !== undefined ? env.distance : env.point.distanceTo(cam.position)) : Infinity;
      const h = hits.find((x) => x.object.userData.enemy && x.object.userData.enemy.alive);
      if (h && h.distance < envD) {
        this._hurt(h.object.userData.enemy, dmg, h.object.userData.hitZone, h.point, dir, RANGED.musket.name);
        return h.point;
      }
      if (env) g._spawnImpactSparks(env.point, 0xfff1c2, 4);
      return env ? env.point : cam.position.clone().addScaledVector(dir, 120);
    }

    _lightning(C) {
      const g = this.game, cam = g.camera, em = g.enemyManager;
      const dir = this._aim(0);
      this.ray.set(cam.position, dir); this.ray.far = 60;
      const hits = this.ray.intersectObjects(em.hitMeshes, false);
      const env = g.map.raycast(cam.position, dir, 60);
      const envD = env ? (env.distance !== undefined ? env.distance : env.point.distanceTo(cam.position)) : Infinity;
      let h = hits.find((x) => x.object.userData.enemy && x.object.userData.enemy.alive && x.distance < envD);
      let end, target = null;
      if (h) { target = h.object.userData.enemy; end = h.point; }
      else {
        // 조준선 근처(약 6°)의 적에게 끌려감
        let best = 0.1;
        for (const e of em.enemies) {
          if (!e.alive) continue;
          const q = e.group.position.clone(); q.y += 1.1;
          const to = q.clone().sub(cam.position); const d = to.length();
          if (d > 55) continue;
          const a = to.normalize().angleTo(dir);
          if (a < best && !g.map.isSegmentBlocked(cam.position, q)) { best = a; target = e; end = q; }
        }
        if (!target) end = env ? env.point : cam.position.clone().addScaledVector(dir, 60);
      }
      const start = cam.position.clone().add(new V3(0.25, -0.2, -0.5).applyQuaternion(cam.quaternion));
      this._bolt(start, end);
      if (!target) return;
      const hitList = [target];
      this._hurt(target, C.dmg, h ? h.object.userData.hitZone : 'torso', end, dir, C.name, true);
      let from = target, fromP = end;
      for (let k = 0; k < 3; k++) {
        let nb = null, nd = 9;
        for (const e of em.enemies) {
          if (!e.alive || hitList.includes(e)) continue;
          const q = e.group.position; const d = Math.hypot(q.x - from.group.position.x, q.z - from.group.position.z);
          if (d < nd) { nd = d; nb = e; }
        }
        if (!nb) break;
        const np = nb.group.position.clone(); np.y += 1.1;
        this._bolt(fromP, np);
        this._hurt(nb, C.dmg * (0.7 - k * 0.12), 'torso', np, dir, C.name, true);
        hitList.push(nb); from = nb; fromP = np;
      }
    }

    _bolt(a, b) {
      const pts = [];
      const n = Math.max(4, Math.round(a.distanceTo(b) / 1.5));
      for (let i = 0; i <= n; i++) {
        const p = a.clone().lerp(b, i / n);
        if (i > 0 && i < n) { p.x += (R() - 0.5) * 0.6; p.y += (R() - 0.5) * 0.6; p.z += (R() - 0.5) * 0.6; }
        pts.push(p);
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 1 }));
      const glow = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x7f9cff, transparent: true, opacity: 0.6 }));
      glow.scale.setScalar(1.0);
      const grp = new THREE.Group(); grp.add(line); grp.add(glow);
      this.game.scene.add(grp);
      this.fx.push({ obj: grp, t: 0.16, max: 0.16, fade: [line.material, glow.material] });
      const L = new THREE.PointLight(0x9fb4ff, 3, 14); L.position.copy(b); this.game.scene.add(L);
      this.fx.push({ obj: L, t: 0.12, max: 0.12, light: L });
    }

    _smoke() {
      const g = this.game, cam = g.camera;
      const p = cam.position.clone().add(new V3(0.1, -0.1, -1.4).applyQuaternion(cam.quaternion));
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.18 + R() * 0.15, 8, 6), new THREE.MeshBasicMaterial({ color: 0xcfcac0, transparent: true, opacity: 0.5, depthWrite: false }));
        m.position.copy(p).add(new V3((R() - 0.5) * 0.3, (R() - 0.5) * 0.3, (R() - 0.5) * 0.3));
        g.scene.add(m);
        this.fx.push({ obj: m, t: 1.6, max: 1.6, fade: [m.material], rise: 0.5 + R() * 0.4, grow: 1.2 });
      }
      const L = new THREE.PointLight(0xffb060, 4, 10); L.position.copy(p); g.scene.add(L);
      this.fx.push({ obj: L, t: 0.07, max: 0.07, light: L });
    }

    _impact(pr, point, enemy, zone) {
      const g = this.game;
      if (pr.type === 'fire') {
        g.throwables.detonateAt(point.clone(), g.enemyManager, g.playerPos, (dmg, p) => g._onPlayerHit(Math.round(dmg * 0.35), p), (e) => {
          g.kills += 1; g.score += 150; g._creditPlayerKill(false); g._addKillfeed(`[화염 지팡이] ${e.tag || g._enemyTag(e)} 처치`, '');
        }, { scale: 0.55 });
        if (enemy && enemy.alive) this._hurt(enemy, pr.dmg, zone, point, pr.v.clone().normalize(), RANGED.staff_fire.name, true);
        return;
      }
      if (!enemy) {
        if (pr.type === 'frost') this._shards(point);
        else if (pr.type === 'arrow' || pr.type === 'bolt') {
          // 꽂힌 화살은 잠깐 남음
          pr.mesh.position.copy(point);
          this.fx.push({ obj: pr.mesh, t: 8, max: 8 });
          g.audio._burst && g.audio._burst(g.audio.ctx.currentTime, 'bandpass', 900, 2, 0.05, 0.12);
          return true;
        }
        return;
      }
      const label = pr.type === 'frost' ? RANGED.staff_frost.name : pr.type === 'bolt' ? RANGED.crossbow.name : '활';
      this._hurt(enemy, pr.dmg, zone, point, pr.v.clone().normalize(), label, pr.type === 'frost');
      if (pr.type === 'frost') {
        this._shards(point);
        if (enemy.alive) {
          if (enemy._faBaseSpeed === undefined) enemy._faBaseSpeed = enemy.speed;
          enemy.faSlowT = 3.5;
        }
      }
    }

    _shards(p) {
      const g = this.game;
      for (let i = 0; i < 7; i++) {
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.05 + R() * 0.05, 0), new THREE.MeshBasicMaterial({ color: 0xc8f6ff, transparent: true, opacity: 0.9 }));
        m.position.copy(p);
        g.scene.add(m);
        this.fx.push({ obj: m, t: 0.6, max: 0.6, fade: [m.material], vel: new V3((R() - 0.5) * 5, R() * 4, (R() - 0.5) * 5) });
      }
    }

    _stepProjectiles(dt) {
      const g = this.game, em = g.enemyManager;
      for (let i = this.proj.length - 1; i >= 0; i--) {
        const pr = this.proj[i];
        pr.life -= dt;
        pr.v.y -= pr.grav * dt;
        const step = pr.v.length() * dt;
        const dir = pr.v.clone().normalize();
        this.ray.set(pr.p, dir); this.ray.far = step + 0.05;
        const hits = this.ray.intersectObjects(em.hitMeshes, false);
        const h = hits.find((x) => x.object.userData.enemy && x.object.userData.enemy.alive);
        const env = g.map.raycast(pr.p, dir, step + 0.05);
        const envD = env ? (env.distance !== undefined ? env.distance : env.point.distanceTo(pr.p)) : Infinity;
        const np = pr.p.clone().addScaledVector(dir, step);
        const gy = g.map.getGroundHeightAt(np.x, np.z, np.y + 0.3);
        let done = false, keep = false;
        if (h && h.distance <= envD) { keep = this._impact(pr, h.point, h.object.userData.enemy, h.object.userData.hitZone); done = true; }
        else if (env) { keep = this._impact(pr, env.point, null); done = true; }
        else if (np.y <= gy) { np.y = gy + 0.02; keep = this._impact(pr, np, null); done = true; }
        else if (pr.life <= 0) done = true;
        if (done) { if (!keep) g.scene.remove(pr.mesh); this.proj.splice(i, 1); continue; }
        pr.p.copy(np);
        pr.mesh.position.copy(np);
        pr.mesh.lookAt(np.clone().sub(dir));
      }
    }

    update(dt) {
      const g = this.game;
      this._dt = dt;
      const staffs = this.list.some((id) => RANGED[id] && RANGED[id].kind === 'staff');
      this.mana = Math.min(MANA_MAX, this.mana + dt * (staffs ? 7 : 0));
      if (this.cd > 0) this.cd -= dt;
      if (this.reloadT > 0) {
        this.reloadT -= dt;
        if (this.reloadT <= 0) { const C = this.cur; if (C && this._take(C.ammo)) this.loaded[this.id] = 1; else this.reloadT = 0; }
      }
      this._stepProjectiles(dt);
      // 효과
      for (let i = this.fx.length - 1; i >= 0; i--) {
        const f = this.fx[i];
        f.t -= dt;
        const k = Math.max(0, f.t / f.max);
        if (f.fade) for (const m of f.fade) m.opacity = (m.userData.o0 === undefined ? (m.userData.o0 = m.opacity) : m.userData.o0) * k;
        if (f.light) f.light.intensity *= 0.8;
        if (f.rise) { f.obj.position.y += f.rise * dt; f.obj.scale.multiplyScalar(1 + f.grow * dt); }
        if (f.vel) { f.vel.y -= 9.8 * dt; f.obj.position.addScaledVector(f.vel, dt); }
        if (f.t <= 0) { g.scene.remove(f.obj); this.fx.splice(i, 1); }
      }
      // 냉기 감속 풀림
      for (const e of g.enemyManager.enemies) {
        if (e.faSlowT > 0) e.faSlowT -= dt;
      }
      animateReactions(g.enemyManager.enemies, dt, g.map); // 모든 모드 · em.update 뒤에 덮어씀
      if (this.active) {
        g.weapons.weaponRoot.visible = false;
        this._pose(dt);
      }
      this._hudTick();
    }

    _pose(dt) {
      const g = this.game, C = this.cur, m = this.models[this.id];
      if (!m) return;
      this.kick = Math.max(0, this.kick - dt * 5);
      const t = performance.now() / 1000;
      const mv = g.isMoving ? 1 : 0.2;
      const bob = Math.sin(t * 8) * 0.008 * mv, sway = Math.cos(t * 4) * 0.006 * mv;
      const ads = g.weapons.isAds;
      if (C.kind === 'bow') {
        const c = this.charge;
        m.position.set((ads ? 0.02 : 0.1) + sway, -0.06 + bob, -0.55 + this.kick * 0.03);
        m.rotation.set(0, 0, ads ? 0.05 : 0.3);
        const U2 = m.userData, pull = c * (U2.alen * 0.55);
        const pos = U2.str.geometry.attributes.position;
        pos.setXYZ(1, 0, 0, pull); pos.needsUpdate = true;
        U2.arr.visible = c > 0 || ((this.ammoBag().arrow || 0) > 0 && this.cd <= 0);
        U2.arr.position.set(0.014, 0, pull - U2.alen / 2 + 0.01);
        U2.rh.position.z = 0.02 + pull;
        if (c > 0.85) m.position.x += (R() - 0.5) * 0.002; // 오래 당기면 떨림
      } else if (C.kind === 'xbow') {
        m.position.set((ads ? 0 : 0.16) + sway, (ads ? -0.08 : -0.17) + bob - this.reloadT * 0.05, -0.42 + this.kick * 0.05);
        m.rotation.set(this.reloadT > 0 ? 0.6 : this.kick * 0.1, 0, 0);
        const ld = !!this.loaded[this.id];
        m.userData.bolt.visible = ld;
        const pos = m.userData.str.geometry.attributes.position; pos.setXYZ(1, 0, 0.02, ld ? 0.05 : -0.16); pos.needsUpdate = true;
      } else if (C.kind === 'musket') {
        m.position.set((ads ? 0 : 0.15) + sway, (ads ? -0.075 : -0.16) + bob - (this.reloadT > 0 ? 0.12 : 0), -0.38 + this.kick * 0.06);
        m.rotation.set(this.reloadT > 0 ? 0.9 : this.kick * 0.12, 0, this.reloadT > 0 ? 0.3 : 0);
      } else {
        m.position.set(0.28 + sway, -0.32 + bob, -0.55 - this.kick * 0.08);
        m.rotation.set(-0.25 - this.kick * 0.3, 0, -0.15);
        const ok = this.mana >= C.mana;
        m.userData.glow.material.opacity = (ok ? 0.18 : 0.05) + Math.sin(t * 5) * 0.05 + this.kick * 0.3;
        m.userData.gem.rotation.y += dt * 1.5;
      }
    }

    // ---------------- 소리 (합성)
    _a() { const a = this.game.audio; return a && a.ctx && a.masterGain ? a : null; }
    _twangSfx(p) { const a = this._a(); if (!a) return; const t = a.ctx.currentTime; a._tone(t, 180 * p, 0.18, 0.18, 'triangle', 90 * p); a._burst(t, 'bandpass', 2400, 1.5, 0.08, 0.2); a._burst(t + 0.02, 'highpass', 3000, 0.7, 0.18, 0.05, 6000); }
    _creakSfx() { const a = this._a(); if (!a) return; const t = a.ctx.currentTime; a._burst(t, 'bandpass', 500, 8, 0.35, 0.05, 900); }
    _drawSfx() { const a = this._a(); if (!a) return; const t = a.ctx.currentTime; a._burst(t, 'bandpass', 1200, 2, 0.12, 0.08); }
    _reloadSfx(kind) { const a = this._a(); if (!a) return; const t = a.ctx.currentTime; if (kind === 'xbow') { a._burst(t + 0.2, 'bandpass', 700, 4, 0.5, 0.06, 1400); a._tone(t + 1.3, 1600, 0.05, 0.12, 'square'); } else { for (let i = 0; i < 3; i++) a._burst(t + 0.4 + i * 0.6, 'bandpass', 1800, 3, 0.06, 0.12); a._tone(t + 2.6, 900, 0.05, 0.12, 'square'); } }
    _castSfx(fire) { const a = this._a(); if (!a) return; const t = a.ctx.currentTime; if (fire) { a._burst(t, 'lowpass', 600, 1, 0.5, 0.35, 200); a._tone(t, 220, 0.3, 0.1, 'sawtooth', 110); } else { a._tone(t, 1400, 0.25, 0.08, 'sine', 2600); a._burst(t, 'highpass', 4000, 1, 0.25, 0.12); } }
    _zapSfx() { const a = this._a(); if (!a) return; const t = a.ctx.currentTime; a._burst(t, 'highpass', 1500, 0.6, 0.25, 0.4); a._tone(t, 90, 0.3, 0.2, 'sawtooth', 50); a._burst(t + 0.05, 'lowpass', 300, 1, 0.6, 0.3, 80); }
    _fizzleSfx() { const a = this._a(); if (!a) return; a._burst(a.ctx.currentTime, 'bandpass', 800, 3, 0.2, 0.06, 300); }

    // ---------------- HUD
    _buildHud() {
      const st = document.createElement('style');
      st.textContent = `#fa-hud{position:fixed;right:24px;bottom:22px;z-index:30;font:600 13px/1.3 system-ui,sans-serif;color:#f3ead6;text-shadow:0 1px 2px #000;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
#fa-hud .fa-slots{display:flex;gap:6px}#fa-hud .fa-slot{background:rgba(30,22,14,.72);border:1px solid rgba(214,180,120,.35);border-radius:6px;padding:4px 9px;opacity:.7}
#fa-hud .fa-slot.on{opacity:1;border-color:#e9c27a;box-shadow:0 0 8px rgba(233,194,122,.5)}#fa-hud .fa-big{font-size:20px;color:#ffe3a8}
#fa-hud .fa-bar{width:200px;height:9px;background:rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.2);border-radius:5px;overflow:hidden}#fa-hud .fa-bar>i{display:block;height:100%;background:linear-gradient(90deg,#3a6cff,#9fd2ff)}
#fa-hud .fa-draw>i{background:linear-gradient(90deg,#c9963f,#ffe08a)}
#fa-boss{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;width:420px;text-align:center;font:700 15px system-ui;color:#ffd9c2;text-shadow:0 1px 3px #000;pointer-events:none;display:none}
#fa-boss .fa-bar{width:100%;height:12px;background:rgba(0,0,0,.6);border:1px solid #a33;border-radius:6px;overflow:hidden;margin-top:4px}#fa-boss .fa-bar>i{display:block;height:100%;background:linear-gradient(90deg,#7a0d0d,#e03a2a)}
#hud[data-mode="outpost"] .ammo-panel,#hud[data-mode="outpost"] .weapon-slots{display:none!important}`;
      document.head.appendChild(st);
      this.hud = document.createElement('div');
      this.hud.id = 'fa-hud';
      this.hud.style.display = 'none';
      this.hud.innerHTML = '<div class="fa-slots"></div><div class="fa-big"></div><div class="fa-sub"></div><div class="fa-bar fa-draw"><i></i></div><div class="fa-bar fa-mana"><i></i></div>';
      document.body.appendChild(this.hud);
      this.boss = document.createElement('div');
      this.boss.id = 'fa-boss';
      this.boss.innerHTML = '<div class="fa-bn"></div><div class="fa-bar"><i></i></div>';
      document.body.appendChild(this.boss);
    }
    setSlots(slots) { this.slots = slots; this._hudTick(true); }
    _hudTick(force) {
      this._ht = (this._ht || 0) - (this._dt || 0.016);
      if (!force && this._ht > 0) return;
      this._ht = 0.1;
      const g = this.game, h = this.hud;
      if (!h || h.style.display === 'none') return;
      const slots = this.slots || [];
      const meleeOn = g.melee && g.melee.active;
      h.querySelector('.fa-slots').innerHTML = slots.map((s, i) => {
        const on = (s.melee && meleeOn) || (!s.melee && this.active && s.id === this.id);
        return `<span class="fa-slot${on ? ' on' : ''}">${i + 1} ${s.name}</span>`;
      }).join('');
      const C = this.active ? this.cur : null;
      let big = '', sub = '';
      if (meleeOn) { big = g.melee.cur.name; sub = `근접 · 피해 ${g.melee.cur.dmg}`; }
      else if (C) {
        big = C.name;
        if (C.ammo) {
          const have = this.ammoBag()[C.ammo] || 0;
          sub = C.kind === 'bow' ? `${AMMO_NAME[C.ammo]} ${have}` : `${this.loaded[this.id] ? '장전됨' : this.reloadT > 0 ? '장전 중…' : '[R] 장전'} · ${AMMO_NAME[C.ammo]} ${have}`;
        } else sub = `마나 ${Math.floor(this.mana)} / ${MANA_MAX} · 1회 ${C.mana}`;
      }
      h.querySelector('.fa-big').textContent = big;
      h.querySelector('.fa-sub').textContent = sub;
      const draw = h.querySelector('.fa-draw');
      draw.style.display = C && C.kind === 'bow' ? '' : 'none';
      draw.firstChild.style.width = Math.round(this.charge * 100) + '%';
      const staffs = this.list.some((id) => RANGED[id] && RANGED[id].kind === 'staff');
      const mana = h.querySelector('.fa-mana');
      mana.style.display = staffs ? '' : 'none';
      mana.firstChild.style.width = Math.round((this.mana / MANA_MAX) * 100) + '%';
      // 보스 체력
      let boss = null;
      for (const e of g.enemyManager.enemies) if (e.alive && e.faBoss && Math.hypot(e.group.position.x - g.playerPos.x, e.group.position.z - g.playerPos.z) < 60) { boss = e; break; }
      this.boss.style.display = boss ? 'block' : 'none';
      if (boss) { this.boss.querySelector('.fa-bn').textContent = boss.tag; this.boss.querySelector('i').style.width = Math.max(0, (boss.hp / boss.maxHp) * 100) + '%'; }
    }

    clearAll() {
      for (const p of this.proj) this.game.scene.remove(p.mesh);
      for (const f of this.fx) this.game.scene.remove(f.obj);
      this.proj = []; this.fx = [];
      this.loaded = {};
      this.mana = MANA_MAX;
    }
  }

  // ---------------------------------------------------------------- 몬스터 외형
  const skinCache = {};
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding || t.encoding; return t;
  }
  function noiseFill(x, W, H, base, n, a) {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${a * R()})`; x.beginPath(); x.arc(R() * W, R() * H, 2 + R() * 10, 0, 7); x.fill(); }
  }
  // 얼굴 텍스처: 512x256, 앞면 중심 x = 0.75W (zrig 과 같은 배치)
  function faceTexFor(type) {
    return canvasTex(512, 256, (x, W, H) => {
      const T = TYPES[type];
      noiseFill(x, W, H, T.skin, 120, 0.08);
      const fx = W * 0.75;
      for (const s of [-1, 1]) {
        const ex = fx + s * 19, ey = H * 0.43;
        if (type === 'skeleton') { x.fillStyle = '#0d0a08'; x.beginPath(); x.ellipse(ex, ey, 13, 12, 0, 0, 7); x.fill(); x.fillStyle = '#7fe8ff'; x.beginPath(); x.arc(ex, ey, 3, 0, 7); x.fill(); continue; }
        x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.ellipse(ex, ey, 14, 9, 0, 0, 7); x.fill();
        x.fillStyle = T.eye; x.beginPath(); x.ellipse(ex, ey, 7, 4.5, s * -0.25, 0, 7); x.fill();
        x.fillStyle = '#100'; x.beginPath(); x.ellipse(ex, ey, 1.6, 4, 0, 0, 7); x.fill();
        x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(ex - 12 * s, ey - 12); x.lineTo(ex + 8 * s, ey - 7); x.stroke(); // 찌푸린 눈썹
      }
      const my = H * 0.68;
      if (type === 'skeleton') {
        x.fillStyle = '#0d0a08'; x.beginPath(); x.moveTo(fx - 5, H * 0.52); x.lineTo(fx + 5, H * 0.52); x.lineTo(fx, H * 0.6); x.fill();
        x.fillStyle = '#e8e0c8'; for (let t = -5; t <= 5; t++) { x.fillRect(fx + t * 4 - 1.5, my - 6, 3, 10); x.fillStyle = t % 2 ? '#e8e0c8' : '#d8cfb4'; }
        x.strokeStyle = '#2a2018'; x.lineWidth = 1; for (let t = -5; t <= 6; t++) { x.beginPath(); x.moveTo(fx + t * 4 - 2, my - 7); x.lineTo(fx + t * 4 - 2, my + 5); x.stroke(); }
        return;
      }
      x.fillStyle = '#1a0605'; x.beginPath(); x.ellipse(fx, my, 15, type === 'ghoul' ? 10 : 6, 0, 0, 7); x.fill();
      x.fillStyle = '#e6dcb0';
      for (let t = -3; t <= 3; t++) { const tall = type === 'ghoul' ? 7 : 4; x.beginPath(); x.moveTo(fx + t * 4 - 2, my - 5); x.lineTo(fx + t * 4 + 2, my - 5); x.lineTo(fx + t * 4, my - 5 + tall); x.fill(); }
    });
  }
  const TYPES = {
    goblin: { skin: '#6f9a42', eye: '#ffd23a', top: '#8a6a44', pants: '#6a5638', boot: 0x2a2018, scale: 0.72, hp: 0.55, speed: 1.15, role: 'runner', tag: '고블린', blood: 0x3a5a10, ears: true },
    orc: { skin: '#5a7a3c', eye: '#ff5a2a', top: '#7a5434', pants: '#5a4630', boot: 0x1e1a16, scale: 1.16, hp: 1.5, speed: 1.0, role: 'walker', tag: '오크 전사', blood: 0x5a0a08, tusks: true, helm: true, weapon: 'axe' },
    orcArcher: { skin: '#62843f', eye: '#ffb02a', top: '#6e7a48', pants: '#5a4a32', boot: 0x1e1a16, scale: 1.1, hp: 1.1, speed: 1.0, role: 'walker', tag: '오크 궁수', blood: 0x5a0a08, tusks: true, weapon: 'bow', shooter: 'arrow' },
    skeleton: { skin: '#d8d0b8', eye: '#7fe8ff', top: '#cfc6aa', pants: '#bdb398', boot: 0xc8bfa4, scale: 1.0, hp: 0.8, speed: 1.0, role: 'walker', tag: '해골 병사', blood: 0xbdb7a8, bone: true, weapon: 'sword' },
    ghoul: { skin: '#9aa498', eye: '#e8f0a0', top: '#6a6458', pants: '#504c44', boot: 0x222220, scale: 1.0, hp: 0.9, speed: 1.0, role: 'runner', tag: '구울', blood: 0x2a3a20 },
    troll: { skin: '#7f8a6e', eye: '#ffcc33', top: '#7a5a3a', pants: '#5e4a32', boot: 0x2a2018, scale: 2.1, hp: 1, speed: 1.0, role: 'brute', tag: '동굴 트롤', blood: 0x5a1a10, tusks: true, weapon: 'club', boss: true }
  };
  function typeMats(type) {
    if (skinCache[type]) return skinCache[type];
    const T = TYPES[type];
    const skinT = canvasTex(256, 256, (x, W, H) => noiseFill(x, W, H, T.skin, 160, 0.1));
    const clothT = (c) => canvasTex(128, 128, (x, W, H) => { noiseFill(x, W, H, c, 90, 0.12); x.strokeStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 16); x.lineTo(W, i * 16 + 4); x.stroke(); } });
    return (skinCache[type] = {
      skin: new THREE.MeshStandardMaterial({ map: skinT, roughness: T.bone ? 0.55 : 0.75 }),
      face: new THREE.MeshStandardMaterial({ map: faceTexFor(type), roughness: 0.7 }),
      top: new THREE.MeshStandardMaterial({ map: clothT(T.top), roughness: 0.9, side: THREE.DoubleSide }),
      pants: new THREE.MeshStandardMaterial({ map: clothT(T.pants), roughness: 0.92 }),
      boot: new THREE.MeshStandardMaterial({ color: T.boot, roughness: 0.85 }),
      eye: new THREE.MeshStandardMaterial({ color: new THREE.Color(T.eye), emissive: new THREE.Color(T.eye), emissiveIntensity: 1.2 })
    });
  }
  function handWeapon(kind) {
    const g = new THREE.Group();
    if (kind === 'axe') {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), WOOD); h.position.y = -0.2; g.add(h);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.22), IRON); b.position.set(0, -0.52, 0.1); g.add(b);
    } else if (kind === 'sword') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.75, 0.05), mat(0x9a9488, { metalness: 0.6, roughness: 0.45 })); b.position.y = -0.45; g.add(b);
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.18), IRON); c.position.y = -0.06; g.add(c);
    } else if (kind === 'club') {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.04, 0.9, 7), DARKWOOD); h.position.y = -0.4; g.add(h);
      for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 5), IRON); const a = R() * 6; s.position.set(Math.cos(a) * 0.08, -0.6 - R() * 0.2, Math.sin(a) * 0.08); s.rotation.set(Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4); g.add(s); }
    } else if (kind === 'bow') {
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * 2 - 1; pts.push(new V3(0, t * 0.55, -0.1 * (1 - t * t))); }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.012, 5), WOOD));
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, 0.55, 0), new V3(0, -0.55, 0)]), STRING));
      g.rotation.x = Math.PI / 2; g.position.y = -0.05;
    }
    return g;
  }

  // 사람형 몬스터: zrig 좀비의 재질 이름(zskin · zface · zshirt …)으로 갈아입힘
  function skinMonster(e, type) {
    const T = TYPES[type];
    if (!T || !e || !e.group) return e;
    const M = typeMats(type);
    e.group.traverse((o) => {
      if (!o.isMesh || !o.material || !o.material.name) return;
      const n = o.material.name;
      if (/^zskin/.test(n)) o.material = M.skin;
      else if (/^zface/.test(n)) o.material = M.face;
      else if (/^zshirt|^zflap/.test(n)) o.material = M.top;
      else if (/^zpants/.test(n)) o.material = M.pants;
      else if (/^zshoe/.test(n)) o.material = M.boot;
      else if (/^zeye/.test(n)) o.material = M.eye;
      else if (/^zhair/.test(n)) { if (T.helm) o.material = HELM; else if (T.bone || type === 'goblin' || type === 'troll') o.visible = false; }
    });
    const hg = e.headGroup;
    if (hg && T.ears) for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 6), M.skin); ear.position.set(s * 0.14, 0.17, 0.01); ear.rotation.z = s * -1.25; ear.rotation.x = 0.2; hg.add(ear); }
    if (hg && T.tusks) for (const s of [-1, 1]) { const tk = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.06, 6), mat(0xeee6c8)); tk.position.set(s * 0.035, 0.07, -0.1); tk.rotation.x = -0.25; hg.add(tk); }
    if (hg && T.helm) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), HELM); h.position.y = 0.17; hg.add(h); for (const s of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 6), mat(0xd8ccb0)); horn.position.set(s * 0.12, 0.25, 0); horn.rotation.z = s * -0.7; hg.add(horn); } }
    if (T.bone && e.upper) { for (let i = 0; i < 4; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.15 - i * 0.01, 0.012, 5, 14, Math.PI * 1.3), M.skin); rib.rotation.set(Math.PI / 2, 0, Math.PI * 0.85); rib.position.set(0, 0.38 - i * 0.07, 0); rib.scale.z = 0.6; e.upper.add(rib); } }
    if (T.weapon && e.elbowR) {
      const w = handWeapon(T.weapon);
      const host = T.weapon === 'bow' ? (e.elbowL || e.elbowR) : e.elbowR;
      w.position.y = -(e.armLenB || 0.26);
      host.add(w);
    }
    if (T.scale !== 1) e.group.scale.setScalar(T.scale);
    if (e.maxHp) { e.maxHp = Math.round(e.maxHp * T.hp); e.hp = e.maxHp; }
    e.speed *= T.speed;
    e.tag = T.tag;
    e.faType = type;
    e.faBlood = T.blood;
    e.bloodColor = T.blood;
    if (T.shooter) { e.spitter = true; e.spitKind = T.shooter; e.spitCd = 1 + R() * 2; }
    if (type === 'goblin') { e.meleeDmg = [5, 8]; }
    if (type === 'orc') { e.meleeDmg = [14, 20]; e.meleeRange = 1.8; }
    return e;
  }

  // 짐승: 사람형을 숨기고 늑대 · 거미 모형을 씌움 (판정 상자는 납작하게 눌러 몸높이에 맞춤)
  function beastMesh(type) {
    const g = new THREE.Group();
    const legs = [];
    if (type === 'wolf' || type === 'direwolf') {
      const fur = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (x, W, H) => noiseFill(x, W, H, type === 'direwolf' ? '#2e2a28' : '#6a625a', 200, 0.15)), roughness: 0.95 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), fur); body.scale.set(0.8, 0.75, 1.6); body.position.y = 0.62; g.add(body);
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), fur); chest.position.set(0, 0.68, -0.3); g.add(chest);
      const head = new THREE.Group(); head.position.set(0, 0.85, -0.6); g.add(head);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), fur); skull.scale.set(1, 0.9, 1.1); head.add(skull);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.22), fur); snout.position.set(0, -0.04, -0.17); head.add(snout);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), mat(0x111111)); nose.position.set(0, -0.01, -0.28); head.add(nose);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 4), fur); ear.position.set(s * 0.08, 0.14, 0.02); head.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd040 })); eye.position.set(s * 0.06, 0.03, -0.12); head.add(eye);
      }
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), fur); tail.position.set(0, 0.7, 0.62); tail.rotation.x = -2.2; g.add(tail);
      for (const [x, z] of [[-0.14, -0.35], [0.14, -0.35], [-0.14, 0.35], [0.14, 0.35]]) {
        const piv = new THREE.Group(); piv.position.set(x, 0.6, z); g.add(piv);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.6, 6), fur); leg.position.y = -0.3; piv.add(leg);
        legs.push(piv);
      }
      g.userData = { legs, head, gait: 'quad' };
      if (type === 'direwolf') g.scale.setScalar(1.35);
    } else {
      const chit = new THREE.MeshStandardMaterial({ color: type === 'queen' ? 0x2a1030 : 0x24201c, roughness: 0.45, metalness: 0.1 });
      const ab = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), chit); ab.scale.set(1, 0.85, 1.2); ab.position.set(0, 0.6, 0.45); g.add(ab);
      const mark = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xb01818 })); mark.scale.set(1, 0.3, 1.4); mark.position.set(0, 0.92, 0.45); g.add(mark);
      const th = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), chit); th.position.set(0, 0.5, -0.1); g.add(th);
      const head = new THREE.Group(); head.position.set(0, 0.5, -0.33); g.add(head);
      for (let i = 0; i < 6; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff2020 })); e.position.set((i % 3 - 1) * 0.05, 0.06 + Math.floor(i / 3) * 0.04, -0.06); head.add(e); }
      for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 5), chit); f.position.set(s * 0.05, -0.06, -0.08); f.rotation.x = Math.PI * 0.9; head.add(f); }
      for (let i = 0; i < 8; i++) {
        const s = i < 4 ? -1 : 1, k = i % 4;
        const piv = new THREE.Group(); piv.position.set(s * 0.18, 0.55, -0.25 + k * 0.15); piv.rotation.y = s * (-0.6 + k * 0.4); g.add(piv);
        const up = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.55, 5), chit); up.rotation.z = s * -1.0; up.position.set(s * 0.23, 0.15, 0); piv.add(up);
        const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.01, 0.75, 5), chit); lo.rotation.z = s * 0.45; lo.position.set(s * 0.55, -0.15, 0); piv.add(lo);
        legs.push(piv);
      }
      g.userData = { legs, head, gait: 'spider' };
      if (type === 'queen') g.scale.setScalar(2.6);
    }
    return g;
  }
  const BEASTS = {
    wolf: { tag: '늑대', hp: 0.6, speed: 1.3, role: 'runner', sq: [1, 0.5, 1], blood: 0x6a0b0b, dmg: [7, 11] },
    direwolf: { tag: '흑늑대', hp: 1.2, speed: 1.25, role: 'runner', sq: [1.2, 0.65, 1.2], blood: 0x6a0b0b, dmg: [12, 17] },
    spider: { tag: '독거미', hp: 0.7, speed: 1.1, role: 'runner', sq: [1.2, 0.45, 1.2], blood: 0x3a6a10, dmg: [6, 10], shooter: 'web' },
    queen: { tag: '거미 여왕', hp: 1, speed: 1.0, role: 'brute', sq: [2.6, 1.0, 2.6], blood: 0x3a6a10, dmg: [30, 42], shooter: 'web', boss: true }
  };
  function makeBeast(e, type) {
    const B = BEASTS[type];
    if (!B || !e || !e.group) return e;
    for (const c of e.group.children) c.visible = false;
    e.group.scale.set(B.sq[0], B.sq[1], B.sq[2]);
    const m = beastMesh(type === 'queen' ? 'queen' : type === 'spider' ? 'spider' : type);
    const holder = new THREE.Group();
    holder.scale.set(1 / B.sq[0], 1 / B.sq[1], 1 / B.sq[2]);
    holder.add(m);
    e.group.add(holder);
    e.faBeast = m;
    e._faLast = e.group.position.clone();
    e.faPhase = R() * 6;
    if (e.maxHp) { e.maxHp = Math.round(e.maxHp * B.hp); e.hp = e.maxHp; }
    e.speed *= B.speed;
    e.meleeDmg = B.dmg;
    e.tag = B.tag; e.faType = type; e.faBlood = B.blood; e.bloodColor = B.blood;
    if (B.shooter) { e.spitter = true; e.spitKind = B.shooter; e.spitCd = 1 + R() * 2; }
    return e;
  }
  function animateBeasts(enemies, dt) {
    for (const e of enemies) {
      const m = e.faBeast;
      if (!m || !e.alive) continue;
      const p = e.group.position;
      const d = Math.hypot(p.x - e._faLast.x, p.z - e._faLast.z);
      e._faLast.copy(p);
      const sp = d / Math.max(dt, 1e-3);
      e.faPhase += d * (m.userData.gait === 'quad' ? 2.6 : 3.5);
      const amp = Math.min(1, sp / 3);
      const L = m.userData.legs;
      if (m.userData.gait === 'quad') {
        L.forEach((l, i) => { l.rotation.x = Math.sin(e.faPhase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * amp; });
        m.position.y = Math.abs(Math.sin(e.faPhase)) * 0.05 * amp;
        if (e.attackT >= 0) m.userData.head.rotation.x = -0.4; else m.userData.head.rotation.x *= 0.9;
      } else {
        L.forEach((l, i) => { l.rotation.x = Math.sin(e.faPhase + i * 1.3) * 0.35 * amp; l.position.y = 0.55 + Math.max(0, Math.sin(e.faPhase + i * 1.3)) * 0.06 * amp; });
      }
    }
    // 죽은 짐승: 옆으로 넘어가며 다리를 버둥거림
    for (const e of enemies) {
      if (!e.faBeast || e.alive) continue;
      const m = e.faBeast;
      if (e._faDownT === undefined) { e._faDownT = 0; e._faDownS = R() < 0.5 ? -1 : 1; }
      if (e._faDownT > 2.2) continue;
      e._faDownT += dt;
      const k = Math.min(1, e._faDownT / 0.45);
      m.rotation.z = e._faDownS * k * k * Math.PI / 2;
      m.position.y = -k * (m.userData.gait === 'quad' ? 0.28 : 0.35) * (m.scale.y || 1);
      const tw = Math.max(0, 1 - e._faDownT / 2) ;
      m.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(e._faDownT * 22 + i * 1.7) * 0.5 * tw; });
    }
  }

  // ---------------------------------------------------------------- 피격 모션
  // 맞은 방향으로 밀리고 · 몸이 젖혀지고 · 팔이 휘청 · 잠깐 멈칫(경직). 큰 피해면 무릎이 꺾였다 일어남
  function onMonsterHit(e, hit, dmg, from) {
    if (!e || !e.group) return;
    const p = e.group.position;
    let dx, dz;
    if (hit && hit.dir) { dx = hit.dir.x; dz = hit.dir.z; } else { dx = p.x - from.x; dz = p.z - from.z; }
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const boss = !!e.faBoss || e.faType === 'troll' || e.faType === 'queen' || !!e.isBoss || (!e.faType && e.noFlinch);
    const frac = dmg / Math.max(1, e.maxHp || 100);
    let str = Math.min(1, 0.35 + frac * 2.2 + (hit && hit.zone === 'head' ? 0.3 : 0) + (hit && hit.melee ? 0.15 : 0));
    if (boss) str *= 0.35;
    const R0 = e.faReact;
    // 몸 기준 방향: 앞(-z)에서 맞으면 뒤로 젖혀짐
    const ry = e.group.rotation.y;
    const lz = dx * Math.sin(ry) + dz * Math.cos(ry);   // +면 뒤로 밀림
    const lx = dx * Math.cos(ry) - dz * Math.sin(ry);
    e.faReact = { t: 0, dur: 0.35 + str * 0.35, str: Math.max(str, R0 && R0.t < R0.dur ? R0.str * 0.6 : 0), dx, dz, lx, lz, side: R() < 0.5 ? -1 : 1, kneel: !boss && frac > 0.3 && e.alive && !e.faBeast };
    e.faStun = Math.max(e.faStun || 0, boss ? 0.08 : 0.15 + str * 0.35);
  }
  function animateReactions(enemies, dt, map) {
    for (const e of enemies) {
      const r = e.faReact;
      if (!r) {
        if (e.faType && e._faBaseSpeed && e.alive) { /* 속도 복구는 아래에서 */ }
        continue;
      }
      r.t += dt;
      const u = Math.min(1, r.t / r.dur);
      const env = u < 0.18 ? u / 0.18 : Math.pow(1 - (u - 0.18) / 0.82, 2); // 확 젖혀졌다 천천히 복귀
      const a = env * r.str;
      // 밀려남 (처음 0.15초)
      if (e.alive && r.t < 0.15) {
        const p = e.group.position, push = (e.faBeast ? 3.2 : 2.4) * r.str * (1 - r.t / 0.15);
        p.x += r.dx * push * dt; p.z += r.dz * push * dt;
        if (map && map.resolveCircleCollision) map.resolveCircleCollision(p, 0.4, 1.7, p.y);
      }
      if (e.faBeast) {
        const m = e.faBeast;
        if (e.alive) { m.rotation.x = -a * 0.45 * Math.sign(r.lz || 1); m.rotation.z = a * 0.35 * r.side; m.userData.head.rotation.y = a * 0.6 * r.side; }
      } else if (e.body && e.alive) {
        e.body.rotation.x = a * 0.3 * (r.lz >= 0 ? -1 : 1);      // 앞에서 맞으면 뒤로
        e.body.rotation.z = a * 0.16 * (r.lx >= 0 ? -1 : 1);
        if (e.armL && (e.faType || e.kind === 'zombie')) { e.armL.rotation.z = -a * 0.7; e.armR.rotation.z = a * 0.7; }
        if (e.headGroup) e.headGroup.rotation.y = a * 0.5 * r.side;
        if (r.kneel) { const kk = u < 0.5 ? Math.min(1, u / 0.12) : Math.max(0, 1 - (u - 0.5) / 0.5); e.body.position.y = -0.28 * kk; if (e.kneeL) { e.kneeL.rotation.x = -1.4 * kk; e.kneeR.rotation.x = -0.9 * kk; } }
      }
      if (u >= 1 || !e.alive) {
        if (e.faBeast) { if (e.alive) { e.faBeast.rotation.x = 0; e.faBeast.rotation.z = 0; e.faBeast.userData.head.rotation.y = 0; } }
        else if (e.body && e.alive) { e.body.rotation.x = 0; e.body.rotation.z = 0; e.body.position.y = 0; if (e.armL && (e.faType || e.kind === 'zombie')) { e.armL.rotation.z = 0; e.armR.rotation.z = 0; } }
        e.faReact = null;
      }
    }
    // 경직 · 냉기 감속을 합쳐 이동 속도 결정
    for (const e of enemies) {
      if (!e.faType || !e.alive) continue;
      if (e._faBaseSpeed === undefined) e._faBaseSpeed = e.speed;
      if (e.faStun > 0) e.faStun -= dt;
      const mul = (e.faStun > 0 ? 0 : 1) * (e.faSlowT > 0 ? 0.4 : 1);
      e.speed = e._faBaseSpeed * mul;
    }
  }

  // ---------------------------------------------------------------- 말 · 마차 (탈것 모형)
  function horseMesh(kind) {
    const g = new THREE.Group();
    const coat = mat(kind === 'pony' ? 0x8a6038 : kind === 'warhorse' ? 0x2a1e18 : 0x6a4a2e, { roughness: 0.75 });
    const mane = mat(kind === 'pony' ? 0xe8d8b0 : 0x111111, { roughness: 0.95 });
    const S = kind === 'pony' ? 0.85 : 1.05;
    const horse = new THREE.Group(); horse.scale.setScalar(S); g.add(horse);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), coat); body.scale.set(0.85, 0.9, 2.0); body.position.y = 1.25; horse.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 0.8, 8), coat); neck.position.set(0, 1.65, -0.85); neck.rotation.x = -0.6; horse.add(neck);
    const head = new THREE.Group(); head.position.set(0, 1.98, -1.18); horse.add(head);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.55), coat); hd.rotation.x = 0.6; hd.position.z = -0.12; head.add(hd);
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), coat); ear.position.set(s * 0.07, 0.17, 0.05); head.add(ear); }
    const mn = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.75), mane); mn.position.set(0, 1.85, -0.72); mn.rotation.x = -0.6; horse.add(mn);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.7, 6), mane); tail.position.set(0, 1.15, 0.9); tail.rotation.x = -2.6; horse.add(tail);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.55), LEATHER); saddle.position.set(0, 1.62, -0.05); horse.add(saddle);
    if (kind === 'warhorse') { const bard = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(0x7a1a1a, { side: THREE.DoubleSide })); bard.scale.set(0.95, 0.7, 2.05); bard.position.y = 1.28; horse.add(bard); const cf = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.3), IRON); cf.position.set(0, 2.05, -1.25); cf.rotation.x = 0.6; horse.add(cf); }
    const legs = [];
    for (const [x, z] of [[-0.2, -0.6], [0.2, -0.6], [-0.2, 0.6], [0.2, 0.6]]) {
      const piv = new THREE.Group(); piv.position.set(x, 1.05, z); horse.add(piv);
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.55, 6), coat); up.position.y = -0.27; piv.add(up);
      const knee = new THREE.Group(); knee.position.y = -0.55; piv.add(knee);
      const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.45, 6), coat); lo.position.y = -0.22; knee.add(lo);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 6), mat(0x1a1410)); hoof.position.y = -0.47; knee.add(hoof);
      legs.push({ piv, knee });
    }
    let wagon = null;
    if (kind === 'wagon') {
      horse.position.z = -1.5;
      wagon = new THREE.Group(); g.add(wagon);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 2.4), WOOD); bed.position.set(0, 0.85, 1.2); wagon.add(bed);
      for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 2.4), WOOD); side.position.set(s * 0.74, 1.15, 1.2); wagon.add(side); }
      const front = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.08), WOOD); front.position.set(0, 1.15, 0); wagon.add(front);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.6, 0.06), IRON); plate.position.set(0, 1.25, -0.05); wagon.add(plate);
      wagon.userData.wheels = [];
      for (const [x, z] of [[-0.82, 0.4], [0.82, 0.4], [-0.82, 2.0], [0.82, 2.0]]) {
        const w = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 16), DARKWOOD); w.rotation.y = Math.PI / 2; w.position.set(x, 0.45, z); wagon.add(w);
        for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.82, 0.03), WOOD); sp.rotation.x = (k * Math.PI) / 4; w.add(sp); sp.rotation.set(0, 0, 0); const holder = new THREE.Group(); holder.rotation.z = (k * Math.PI) / 4; holder.add(sp); w.add(holder); }
        wagon.userData.wheels.push(w);
      }
      for (const s of [-1, 1]) { const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 5), WOOD); shaft.rotation.x = Math.PI / 2 - 0.15; shaft.position.set(s * 0.35, 1.0, -0.8); wagon.add(shaft); }
    }
    const rider = riderMesh();
    if (wagon) { rider.position.set(0, 1.15, 0.35); wagon.add(rider); }
    else { rider.position.set(0, 1.72, -0.05); horse.add(rider); }
    rider.visible = false;
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.userData = { legs, head, horse, wagon, phase: 0, rider };
    return g;
  }
  // 말 위의 기사 (내 캐릭터 · 3인칭)
  function riderMesh() {
    const g = new THREE.Group();
    const tunic = mat(0x6a2a24, { roughness: 0.9 }), cloakM = mat(0x2a3a5a, { roughness: 0.95, side: THREE.DoubleSide });
    const skin = mat(0xc09070, { roughness: 0.7 }), pants = mat(0x4a3a2a, { roughness: 0.95 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.6, 10), tunic); torso.position.y = 0.42; g.add(torso);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 10), LEATHER); belt.position.y = 0.16; g.add(belt);
    const mail = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 10), HELM); mail.position.y = 0.66; g.add(mail); // 사슬 어깨
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), skin); head.position.y = 0.9; g.add(head);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), HELM); helm.position.y = 0.92; g.add(helm);
    const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), HELM); nasal.position.set(0, 0.88, -0.125); g.add(nasal);
    const cloak = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.85), cloakM); cloak.position.set(0, 0.36, 0.2); cloak.rotation.x = -0.25; g.add(cloak);
    for (const s of [-1, 1]) {
      const th = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.45, 8), pants); th.position.set(s * 0.2, 0.05, -0.12); th.rotation.set(Math.PI / 2 - 0.3, 0, s * 0.5); g.add(th);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.45, 8), LEATHER); sh.position.set(s * 0.33, -0.3, -0.12); sh.rotation.z = s * 0.12; g.add(sh);
      const ua = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.32, 8), tunic); ua.position.set(s * 0.24, 0.52, -0.1); ua.rotation.set(0.7, 0, s * 0.2); g.add(ua);
      const fa = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.3, 8), GLOVE); fa.position.set(s * 0.2, 0.36, -0.32); fa.rotation.x = 1.3; g.add(fa);
    }
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.8, 0.06), IRON); sword.position.set(-0.24, 0.05, 0.1); sword.rotation.x = 0.5; g.add(sword);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  function animateHorse(m, speed, dt) {
    if (!m || !m.userData.legs) return;
    const u = m.userData;
    const sp = Math.abs(speed);
    u.phase += dt * (sp > 0.3 ? 2.2 + sp * 0.45 : 0);
    const amp = Math.min(1, sp / 6);
    u.legs.forEach((l, i) => {
      const ph = u.phase + (i === 0 ? 0 : i === 1 ? 0.6 : i === 2 ? Math.PI : Math.PI + 0.6);
      l.piv.rotation.x = Math.sin(ph) * 0.65 * amp;
      l.knee.rotation.x = Math.max(0, -Math.cos(ph)) * 0.9 * amp;
    });
    u.horse.position.y = Math.abs(Math.sin(u.phase)) * 0.07 * amp;
    u.head.rotation.x = Math.sin(u.phase * 2) * 0.08 * amp;
    if (u.wagon) for (const w of u.wagon.userData.wheels) w.rotation.x -= (speed * dt) / 0.42;
  }

  // ---------------------------------------------------------------- 몬스터 소리 (합성 · 좀비 녹음 대신)
  // ev: idle(가끔) · alert(발견) · death(쓰러짐) · attack
  function monsterSound(A, type, dist, ev) {
    if (!A || !A.ctx || !A.masterGain) return;
    const big = type === 'troll' || type === 'queen';
    const maxD = big ? 60 : 40;
    if (dist > maxD) return;
    const k = big ? 14 : 8;
    const a = dist > 0 ? 1 / (1 + (dist / k) * (dist / k)) : 1;
    if (a < 0.04) return;
    const ctx = A.ctx, t = ctx.currentTime, r = Math.random;
    const out = (node, vol, dur) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * a, t + Math.min(0.08, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      let n = node;
      if (dist > 3) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(600, 14000 / (1 + dist * 0.07)); n.connect(lp); n = lp; }
      n.connect(g); g.connect(A.masterGain);
    };
    // 목소리: 톱니파 + 떨림 + 공명 필터
    const voice = (f0, f1, dur, q, form, vol, wob, type2) => {
      const o = ctx.createOscillator(); o.type = type2 || 'sawtooth';
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      if (wob) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = wob; lg.gain.value = f0 * 0.12; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = form; bp.Q.value = q;
      o.connect(bp); out(bp, vol, dur); o.start(t); o.stop(t + dur + 0.05);
    };
    const noise = (type2, f0, f1, q, dur, vol) => {
      const n = A._noise(A.longNoiseBuffer); const f = ctx.createBiquadFilter(); f.type = type2;
      f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q;
      n.connect(f); out(f, vol, dur); n.start(t, r() * 2); n.stop(t + dur + 0.05);
    };
    const j = 0.9 + r() * 0.2;
    switch (type) {
      case 'wolf': case 'direwolf': {
        const low = type === 'direwolf' ? 0.75 : 1;
        if (ev === 'alert' && r() < 0.5) { const o = ctx.createOscillator(); o.type = 'triangle'; const d = 1.6; o.frequency.setValueAtTime(380 * low * j, t); o.frequency.linearRampToValueAtTime(720 * low * j, t + 0.5); o.frequency.linearRampToValueAtTime(560 * low * j, t + d); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900 * low; bp.Q.value = 1.5; o.connect(bp); out(bp, 0.35, d); o.start(t); o.stop(t + d + 0.05); } // 하울링
        else if (ev === 'death') voice(900 * low * j, 380 * low, 0.35, 3, 1200, 0.35, 0, 'triangle'); // 깨갱
        else if (ev === 'attack') { voice(160 * low * j, 120 * low, 0.25, 4, 600, 0.4, 30); noise('bandpass', 1500, 600, 2, 0.15, 0.25); }
        else voice(95 * low * j, 80 * low, 0.8, 5, 420, 0.45, 24); // 으르렁
        break;
      }
      case 'goblin': {
        if (ev === 'death') voice(1100 * j, 400, 0.45, 4, 1500, 0.35, 12, 'square');
        else { const n = ev === 'alert' ? 4 : 2; for (let i = 0; i < n; i++) { const o = ctx.createOscillator(); o.type = 'square'; const tt = t + i * 0.13; o.frequency.setValueAtTime((750 + r() * 350) * j, tt); o.frequency.exponentialRampToValueAtTime((500 + r() * 200) * j, tt + 0.11); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 3; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.22 * a, tt + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, tt + 0.12); o.connect(bp); bp.connect(g); g.connect(A.masterGain); o.start(tt); o.stop(tt + 0.14); } } // 낄낄 · 끽끽
        break;
      }
      case 'orc': case 'orcArcher': {
        if (ev === 'death') voice(140 * j, 60, 0.9, 3, 500, 0.5, 8);
        else if (ev === 'alert') { voice(120 * j, 95, 1.0, 2.5, 650, 0.55, 14); noise('bandpass', 700, 400, 1.5, 0.9, 0.2); } // 우오오!
        else voice(105 * j, 85, 0.45, 3, 520, 0.4, 10); // 흥 · 끄응
        break;
      }
      case 'troll': {
        voice(62 * j, 40, ev === 'death' ? 2.2 : 1.6, 2, 300, 0.75, 7); noise('lowpass', 500, 150, 1, ev === 'death' ? 2 : 1.4, 0.4); // 쿠오오
        break;
      }
      case 'skeleton': {
        // 뼈 덜그럭 (목소리 없음)
        const n = ev === 'death' ? 9 : 5;
        for (let i = 0; i < n; i++) { const tt = t + i * (0.05 + r() * 0.05); const nn = A._noise(A.longNoiseBuffer); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800 + r() * 1800; f.Q.value = 6; const g = ctx.createGain(); g.gain.setValueAtTime(0.3 * a, tt); g.gain.exponentialRampToValueAtTime(0.0005, tt + 0.04); nn.connect(f); f.connect(g); g.connect(A.masterGain); nn.start(tt, r() * 2); nn.stop(tt + 0.06); }
        if (ev === 'alert') noise('bandpass', 400, 200, 2, 0.8, 0.12); // 낮은 바람 소리
        break;
      }
      case 'ghoul': {
        noise('highpass', 1800, 3500, 0.8, ev === 'death' ? 0.9 : 0.6, 0.25); voice(180 * j, 120, 0.6, 6, 800, 0.2, 18); // 쉬익 · 그르륵
        break;
      }
      case 'spider': case 'queen': {
        const low = type === 'queen' ? 0.5 : 1;
        noise('highpass', 3500 * low, 2200 * low, 1, ev === 'death' ? 0.7 : 0.45, type === 'queen' ? 0.4 : 0.25); // 쉬이익
        for (let i = 0; i < 4; i++) { const tt = t + 0.05 + i * 0.07; const nn = A._noise(A.longNoiseBuffer); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500 * low; f.Q.value = 8; const g = ctx.createGain(); g.gain.setValueAtTime(0.2 * a, tt); g.gain.exponentialRampToValueAtTime(0.0005, tt + 0.03); nn.connect(f); f.connect(g); g.connect(A.masterGain); nn.start(tt, r() * 2); nn.stop(tt + 0.05); } // 딱딱 (집게)
        break;
      }
      default: voice(110, 80, 0.5, 3, 500, 0.3, 10);
    }
  }

  U.FANTASY = { monsterSound, onMonsterHit, animateReactions, RANGED, AMMO_NAME, TYPES, BEASTS, FantasyArms, skinMonster, makeBeast, animateBeasts, horseMesh, animateHorse, arrowMesh, handWeapon };
})();
