window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 보급 투하: 수송기가 상공을 지나가며 낙하산 보급 상자를 떨어뜨림
//   · heavy   (중화기 보급)  — 기관총 2정 + 대량 탄약 + 공습 요청기
//   · standard(일반 보급)    — 각종 총기 · 탄약 · 소모품
//   · medical (의무 보급)    — 구급상자 · 방탄판 · 아드레날린
// =====================================================================
window.UrbanFPS.SUPPLY_TYPES = {
  heavy: { label: '중화기 보급 (기관총)', color: 0x7f1d1d, strap: 0xef4444, beacon: 0xef4444, css: '#ef4444' },
  standard: { label: '일반 보급', color: 0x3b4d34, strap: 0xeab308, beacon: 0x22c55e, css: '#22c55e' },
  medical: { label: '의무 보급', color: 0xd6d3d1, strap: 0xdc2626, beacon: 0x38bdf8, css: '#38bdf8' }
};

window.UrbanFPS.SupplyManager = class SupplyManager {
  constructor(scene, map, audio) {
    this.scene = scene;
    this.map = map;
    this.audio = audio;
    this.dropInterval = 240; // 4분
    this.timer = this.dropInterval;
    this.crates = [];
    this.planes = [];
    this.dropCount = 0;
    this.enabled = true;
  }

  reset() {
    for (const c of this.crates) this.scene.remove(c.group);
    for (const p of this.planes) this.scene.remove(p.mesh);
    this.crates = [];
    this.planes = [];
    this.timer = this.dropInterval;
    this.dropCount = 0;
  }

  _nextType() {
    this.dropCount += 1;
    if (this.dropCount === 1) return 'heavy';
    const r = Math.random();
    return r < 0.4 ? 'heavy' : r < 0.8 ? 'standard' : 'medical';
  }

  // 수송기 (C-130 형태의 일반 수송기)
  _buildPlane() {
    const g = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: 0x5b6450, roughness: 0.6, metalness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2f3329, roughness: 0.7 });
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.0, 30, 14).rotateX(Math.PI / 2), body);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), body);
    nose.position.z = -15;
    const tailCone = new THREE.Mesh(new THREE.ConeGeometry(2.0, 8, 14).rotateX(Math.PI / 2), body);
    tailCone.position.set(0, 0.8, 18.5);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(40, 0.5, 4.5), body);
    wing.position.set(0, 1.6, -2);
    const hstab = new THREE.Mesh(new THREE.BoxGeometry(14, 0.35, 3), body);
    hstab.position.set(0, 1.4, 20);
    const vstab = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7, 4), body);
    vstab.position.set(0, 5, 20);
    g.add(fus, nose, tailCone, wing, hstab, vstab);
    const props = [];
    for (const ex of [-13, -7, 7, 13]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 4, 10).rotateX(Math.PI / 2), dark);
      eng.position.set(ex, 1.2, -3.5);
      g.add(eng);
      const prop = new THREE.Mesh(new THREE.BoxGeometry(5, 0.25, 0.1), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.45 }));
      prop.position.set(ex, 1.2, -5.6);
      g.add(prop);
      props.push(prop);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.userData.props = props;
    return g;
  }

  spawnDropNow(forceType = null) {
    const zones = this.map.supplyDropZones;
    const zone = zones[Math.floor(Math.random() * zones.length)];
    const x = zone.x + (Math.random() - 0.5) * 4;
    const z = zone.z + (Math.random() - 0.5) * 4;
    const type = forceType || this._nextType();

    // 수송기 비행 경로: 투하 지점 상공을 직선 통과
    const ang = Math.random() * Math.PI * 2;
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const half = 420;
    const mesh = this._buildPlane();
    mesh.position.set(x - dx * half, 78, z - dz * half);
    mesh.rotation.y = Math.atan2(-dx, -dz);
    this.scene.add(mesh);
    const plane = { mesh, dx, dz, speed: 85, traveled: 0, total: half * 2, dropAt: half, dropped: false, drop: { x, z, type } };
    this.planes.push(plane);
    if (this.audio.playAircraft) this.audio.playAircraft((half * 2) / plane.speed);
    return { x, z, type };
  }

  _dropCrate(x, y, z, type) {
    const T = window.UrbanFPS.SUPPLY_TYPES[type];
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const crateMat = new THREE.MeshStandardMaterial({ color: T.color, roughness: 0.72, metalness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: T.strap, roughness: 0.6 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 1.4), crateMat);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 1.45), trimMat);
    strap.position.y = 0.25;
    group.add(strap);
    const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.08, 1.45), trimMat);
    group.add(strap2);
    if (type === 'medical') {
      const crossMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
      for (const sz of [-0.71, 0.71]) {
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.01), crossMat);
        c1.position.set(0, 0.0, sz);
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.01), crossMat);
        c2.position.set(0, 0.0, sz);
        group.add(c1, c2);
      }
    }

    const chute = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: type === 'heavy' ? 0x9ca38f : 0xd1d5db, side: THREE.DoubleSide, roughness: 0.9 })
    );
    chute.position.y = 4.8;
    group.add(chute);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x444444 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(Math.cos(a) * 0.7, 0.5, Math.sin(a) * 0.7), new THREE.Vector3(Math.cos(a) * 2.5, 4.8, Math.sin(a) * 2.5)]);
      const l = new THREE.Line(geo, lineMat);
      chute.userData.lines = chute.userData.lines || [];
      chute.userData.lines.push(l);
      group.add(l);
    }

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.36, 26, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: T.beacon, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
    );
    beacon.position.y = 13.5;
    group.add(beacon);

    this.scene.add(group);
    const crate = { group, chute, beacon, landed: false, collected: false, x, z, type, loot: this._generateLoot(type) };
    this.crates.push(crate);
    return crate;
  }

  findNearbyCrate(playerPos, maxDist = 3.4) {
    for (const c of this.crates) {
      if (c.collected || !c.landed) continue;
      const d = Math.hypot(c.group.position.x - playerPos.x, c.group.position.z - playerPos.z);
      if (d <= maxDist && playerPos.y < 3.0) return c;
    }
    return null;
  }

  removeCrate(crate) {
    crate.collected = true;
    this.scene.remove(crate.group);
    this.crates = this.crates.filter((c) => c !== crate);
  }

  _generateLoot(type) {
    const pick = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
    const cat = window.UrbanFPS.WEAPON_CATALOG;
    const boxRounds = { '5.56mm': 90, '7.62x51mm': 60, '7.62x39mm': 90, '9mm': 96, '.45ACP': 75, '9x39mm': 60, '.408': 21, '12ga': 28, '.50AE': 28, '.50BMG': 20, '7.62x54R': 100, '.30-06': 64, '.30Carbine': 75, '7.92x57mm': 75, '7.92x33mm': 90 };
    const ww2 = window.UrbanFPS.MAP_THEME === 'normandy';
    const loot = [];

    if (type === 'heavy') {
      const mgs = ww2 ? ['mg42', 'bar'] : ['pkm', 'm240', 'm60', 'mg3', 'rpk', 'm249'];
      const weapons = pick(mgs, 2);
      if (!ww2 && Math.random() < 0.35) weapons.push('m134');
      for (const id of weapons) loot.push({ kind: 'weapon', id });
      const types = [...new Set(weapons.map((id) => cat[id].ammoType))];
      for (const t of types) loot.push({ kind: 'ammo', type: t, rounds: Math.round((boxRounds[t] || 60) * 2.5) });
      loot.push(
        { kind: 'materials', n: 100 },
        { kind: 'ammocrate' },
        { kind: 'airstrike', n: 1 },
        { kind: 'plate', n: 2 },
        { kind: 'frag', n: 3 },
        { kind: 'vest' }
      );
      return loot;
    }

    if (type === 'medical') {
      loot.push(
        { kind: 'heal' },
        { kind: 'vest' },
        { kind: 'medkit', n: 4 },
        { kind: 'plate', n: 3 },
        { kind: 'adrenaline', n: 2 },
        { kind: 'smoke', n: 2 }
      );
      return loot;
    }

    const primaries = ww2 ? ['garand', 'm1carbine', 'thompson', 'bar', 'm1903', 'kar98k', 'mp40', 'stg44'] : ['scar', 'psg1', 'm24', 'cheytac', 'vss', 'mpx', 'hk416', 'mk14', 'm82', 'benelli', 'vector', 'mp5', 'pkm', 'rpk'];
    const pistols = ww2 ? ['m1911', 'luger'] : ['deagle', 'm1911', 'glock19', 'p320'];
    const weapons = [...pick(primaries, 3), pick(pistols, 1)[0]];
    for (const id of weapons) loot.push({ kind: 'weapon', id });
    const ammoTypes = [...new Set(weapons.map((id) => cat[id].ammoType).concat(ww2 ? ['.30-06', '.45ACP'] : ['5.56mm', '9mm']))];
    for (const t of ammoTypes.slice(0, 4)) loot.push({ kind: 'ammo', type: t, rounds: boxRounds[t] || 60 });
    loot.push(
      { kind: 'materials', n: 60 },
      { kind: 'heal' },
      { kind: 'medkit', n: 2 },
      { kind: 'plate', n: 2 },
      { kind: 'adrenaline', n: 1 },
      { kind: 'frag', n: 2 },
      { kind: 'smoke', n: 1 }
    );
    if (Math.random() < 0.5) loot.push({ kind: 'airstrike', n: 1 });
    return loot;
  }

  update(dt, onDropSpawned, onCrateReleased) {
    if (this.enabled) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = this.dropInterval;
        const info = this.spawnDropNow();
        if (onDropSpawned) onDropSpawned(info);
      }
    }

    for (let i = this.planes.length - 1; i >= 0; i--) {
      const p = this.planes[i];
      const step = p.speed * dt;
      p.traveled += step;
      p.mesh.position.x += p.dx * step;
      p.mesh.position.z += p.dz * step;
      for (const pr of p.mesh.userData.props) pr.rotation.z += dt * 40;
      if (!p.dropped && p.traveled >= p.dropAt) {
        p.dropped = true;
        const crate = this._dropCrate(p.drop.x, p.mesh.position.y - 4, p.drop.z, p.drop.type);
        if (onCrateReleased) onCrateReleased(crate);
      }
      if (p.traveled >= p.total) {
        this.scene.remove(p.mesh);
        this.planes.splice(i, 1);
      }
    }

    for (const c of this.crates) {
      if (!c.landed) {
        c.group.position.y -= 7.2 * dt;
        c.group.rotation.y += 0.4 * dt;
        c.chute.rotation.z = Math.sin(performance.now() * 0.0015) * 0.08;
        if (c.group.position.y <= 0.52) {
          c.group.position.y = 0.52;
          c.landed = true;
          c.chute.visible = false;
          if (c.chute.userData.lines) for (const l of c.chute.userData.lines) l.visible = false;
        }
      } else {
        c.beacon.material.opacity = 0.2 + Math.sin(performance.now() * 0.005) * 0.1;
      }
    }
  }
};
