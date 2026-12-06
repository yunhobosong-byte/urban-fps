window.UrbanFPS = window.UrbanFPS || {};

window.UrbanFPS.ThrowableManager = class ThrowableManager {
  constructor(scene, map, audio) {
    this.scene = scene;
    this.map = map;
    this.audio = audio;
    this.projectiles = [];
    this.smokeClouds = []; // { x, y, z, radius, life, group }
    this.explosions = []; // visual spheres
    this.debris = []; // 날아간 스푼 등
  }

  clearAll() {
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const s of this.smokeClouds) this.scene.remove(s.group);
    for (const e of this.explosions) this.scene.remove(e.mesh);
    for (const d of this.debris) this.scene.remove(d.mesh);
    for (const s of this.smokeClouds) if (s.can) this.scene.remove(s.can);
    this.debris = [];
    this.projectiles = [];
    this.smokeClouds = [];
    this.explosions = [];
  }

  throwGrenade(type, origin, forwardDir, opts = {}) {
    // 실물형 모델 (던진 뒤라 핀·스푼은 없음)
    const model = window.UrbanFPS.buildGrenadeModel(type);
    model.pin.parent.remove(model.pin);
    model.spoon.parent.remove(model.spoon);
    if (model.clip) model.clip.parent.remove(model.clip);
    if (model.cap) model.cap.parent.remove(model.cap);
    const mesh = model.group;
    mesh.scale.setScalar(model.stick ? 1.1 : 1.25);
    mesh.position.copy(origin).addScaledVector(forwardDir, 0.6);
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    this.scene.add(mesh);

    const vel = forwardDir.clone().multiplyScalar(17.5);
    vel.y += 4.5;

    this.projectiles.push({
      type,
      mesh,
      vel,
      stick: !!model.stick,
      spin: model.stick
        ? new THREE.Vector3(9 + Math.random() * 3, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5) // 막대는 앞으로 빙글빙글
        : new THREE.Vector3(7 + Math.random() * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6),
      fuse: opts.fuse != null ? opts.fuse : (type === 'frag' ? 2.4 : 1.5)
    });
  }

  // 손에서 놓는 순간 튕겨 나가는 안전손잡이(스푼)
  spawnSpoon(type, origin, forwardDir) {
    if (window.UrbanFPS.isStickGrenade(type)) return; // 막대 수류탄은 스푼이 없음
    const model = window.UrbanFPS.buildGrenadeModel(type);
    const sp = model.spoon;
    sp.parent.remove(sp);
    const g = new THREE.Group();
    g.add(sp);
    sp.position.set(-0.03, -model.topY, 0);
    g.scale.setScalar(1.25);
    const right = new THREE.Vector3(-forwardDir.z, 0, forwardDir.x).normalize();
    g.position.copy(origin).addScaledVector(forwardDir, 0.55).addScaledVector(right, 0.12);
    this.scene.add(g);
    const vel = forwardDir.clone().multiplyScalar(4.5).addScaledVector(right, 2.2);
    vel.y += 3.2;
    this.debris.push({ mesh: g, vel, spin: new THREE.Vector3(18, 9, 25), life: 6, rest: false });
  }

  isLineBlockedBySmoke(fromPos, toPos) {
    for (const sc of this.smokeClouds) {
      const center = new THREE.Vector3(sc.x, sc.y + 1.4, sc.z);
      const line = new THREE.Line3(fromPos, toPos);
      const closest = new THREE.Vector3();
      line.closestPointToPoint(center, true, closest);
      if (closest.distanceTo(center) < sc.radius) return true;
    }
    return false;
  }

  isPointInSmoke(pos) {
    for (const sc of this.smokeClouds) {
      const d = Math.hypot(pos.x - sc.x, pos.z - sc.z);
      if (d < sc.radius * 0.85 && Math.abs(pos.y - sc.y) < 4.5) return true;
    }
    return false;
  }

  _detonateFrag(pos, enemyManager, playerPos, onPlayerDamaged, onEnemyKilled, opts = {}) {
    const scale = opts.scale || 1;
    this.audio.playExplosion(pos.distanceTo(playerPos), pos);
    if (this.onExplosion) this.onExplosion(pos, scale);

    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.8 * scale, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.9 })
    );
    flash.position.copy(pos);
    this.scene.add(flash);
    this.explosions.push({ mesh: flash, life: 0.35, maxLife: 0.35 });
    // 폭연 (검은 연기 기둥)
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0x2a2a2e, transparent: true, opacity: 0.55, depthWrite: false });
    for (let k = 0; k < 6; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry((0.6 + Math.random() * 0.6) * scale, 8, 6), smokeMat.clone());
      puff.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 2 * scale, Math.random() * 1.5 * scale, (Math.random() - 0.5) * 2 * scale));
      this.scene.add(puff);
      this.explosions.push({ mesh: puff, life: 1.8, maxLife: 1.8, smoke: true });
    }

    // 폭발 피해 (적은 폭풍 방향으로 날아가며 쓰러짐)
    const radius = 9.5 * Math.sqrt(scale);
    for (const e of enemyManager.enemies) {
      if (!e.alive) continue;
      const d = e.group.position.distanceTo(pos);
      if (d < radius) {
        const dmg = Math.round(160 * scale * (1 - d / (radius + 1)));
        const killed = enemyManager.damageEnemy(e, dmg, { explosive: true, origin: pos });
        if (killed && onEnemyKilled) onEnemyKilled(e);
      }
    }

    const pd = playerPos.distanceTo(pos);
    if (pd < 7.5 * Math.sqrt(scale) && onPlayerDamaged && !opts.noPlayerDamage) {
      onPlayerDamaged(Math.round(55 * scale * (1 - pd / (8.0 * Math.sqrt(scale)))), pos);
    }
  }

  // 공습 등 외부에서 즉시 폭발을 일으킬 때 사용
  detonateAt(pos, enemyManager, playerPos, onPlayerDamaged, onEnemyKilled, opts = {}) {
    this._detonateFrag(pos, enemyManager, playerPos, onPlayerDamaged, onEnemyKilled, opts);
  }

  _deploySmoke(pos, playerPos, can = null) {
    this.audio.playSmokeHiss(pos.distanceTo(playerPos));
    const group = new THREE.Group();
    group.position.copy(pos);

    // M18 SMOKE YELLOW: 바닥은 진한 노랑, 위로 갈수록 옅어짐
    const mats = [0xc9b04e, 0xc4b67c, 0xb9b499].map((c) => new THREE.MeshStandardMaterial({
      color: c,
      transparent: true,
      opacity: 0.74,
      roughness: 1.0,
      depthWrite: false
    }));
    for (let i = 0; i < 12; i++) {
      const r = 1.6 + Math.random() * 1.4;
      const hy = 0.9 + Math.random() * 2.2;
      const smokeMat = mats[hy < 1.6 ? 0 : hy < 2.4 ? 1 : 2];
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), smokeMat);
      puff.position.set(
        (Math.random() - 0.5) * 4.5,
        hy,
        (Math.random() - 0.5) * 4.5
      );
      group.add(puff);
    }
    this.scene.add(group);
    this.smokeClouds.push({
      x: pos.x, y: pos.y, z: pos.z,
      radius: 5.4,
      life: 16.0,
      group,
      can
    });
  }

  update(dt, enemyManager, playerPos, onPlayerDamaged, onEnemyKilled) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.fuse -= dt;
      p.vel.y -= 16.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.spin) {
        p.mesh.rotation.x += dt * p.spin.x;
        p.mesh.rotation.y += dt * p.spin.y;
        p.mesh.rotation.z += dt * p.spin.z;
      } else p.mesh.rotation.x += dt * 8;

      const floorY = this.map.getGroundHeightAt(p.mesh.position.x, p.mesh.position.z, p.mesh.position.y);
      if (p.mesh.position.y <= floorY + 0.08) {
        p.mesh.position.y = floorY + 0.08;
        p.vel.y = Math.abs(p.vel.y) * 0.35;
        p.vel.x *= 0.65;
        p.vel.z *= 0.65;
        if (p.spin) p.spin.multiplyScalar(0.6);
        // 막대 수류탄은 바닥에서 옆으로 눕는다
        if (p.stick && p.vel.lengthSq() < 4) {
          p.spin.set(0, p.spin.y * 0.5, 0);
          p.mesh.rotation.x = Math.PI / 2; p.mesh.rotation.z = 0;
          p.mesh.position.y = floorY + 0.04;
        }
      }
      // 타고 있는 시한 신관: 손잡이 끝에서 가는 연기
      if (p.stick && Math.random() < dt * 14) {
        const tail = new THREE.Vector3(0, -0.15, 0).applyQuaternion(p.mesh.quaternion).add(p.mesh.position);
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshBasicMaterial({ color: 0xbdbab2, transparent: true, opacity: 0.35, depthWrite: false }));
        puff.position.copy(tail);
        this.scene.add(puff);
        this.explosions.push({ mesh: puff, life: 0.9, maxLife: 0.9, smoke: true, wisp: true });
      }

      if (p.fuse <= 0) {
        const pos = p.mesh.position.clone();
        if (p.type === 'frag') {
          this.scene.remove(p.mesh);
          this._detonateFrag(pos, enemyManager, playerPos, onPlayerDamaged, onEnemyKilled);
        } else {
          // 연막탄 깡통은 연기를 뿜는 동안 바닥에 남음
          this._deploySmoke(pos, playerPos, p.mesh);
        }
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      const sc = this.smokeClouds[i];
      sc.life -= dt;
      sc.group.rotation.y += dt * 0.12;
      if (sc.life <= 0) {
        this.scene.remove(sc.group);
        if (sc.can) this.scene.remove(sc.can);
        this.smokeClouds.splice(i, 1);
      }
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      if (!d.rest) {
        d.vel.y -= 16.5 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        d.mesh.rotation.x += dt * d.spin.x;
        d.mesh.rotation.y += dt * d.spin.y;
        d.mesh.rotation.z += dt * d.spin.z;
        const fy = this.map.getGroundHeightAt(d.mesh.position.x, d.mesh.position.z, d.mesh.position.y);
        if (d.mesh.position.y <= fy + 0.01) {
          d.mesh.position.y = fy + 0.01;
          if (!d.clinked && this.audio.playSpoonClink) { d.clinked = true; this.audio.playSpoonClink(d.mesh.position.distanceTo(playerPos)); }
          d.vel.y = Math.abs(d.vel.y) * 0.25;
          d.vel.x *= 0.5; d.vel.z *= 0.5;
          d.spin.multiplyScalar(0.4);
          if (d.vel.lengthSq() < 0.5) { d.rest = true; d.mesh.rotation.x = Math.PI / 2; d.mesh.rotation.z = 0; }
        }
      }
      if (d.life <= 0) { this.scene.remove(d.mesh); this.debris.splice(i, 1); }
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.life -= dt;
      const t = 1 - ex.life / ex.maxLife;
      if (ex.smoke) {
        ex.mesh.scale.setScalar(1 + t * 2.5);
        ex.mesh.position.y += dt * 1.2;
        ex.mesh.material.opacity = Math.max(0, (ex.wisp ? 0.35 : 0.55) * (1 - t));
      } else {
        ex.mesh.scale.setScalar(1 + t * 8);
        ex.mesh.material.opacity = Math.max(0, 0.9 * (1 - t));
      }
      if (ex.life <= 0) {
        this.scene.remove(ex.mesh);
        if (ex.smoke) { ex.mesh.material.dispose(); if (ex.wisp) ex.mesh.geometry.dispose(); }
        this.explosions.splice(i, 1);
      }
    }
  }
};
// ---------- 실물형 수류탄 모델 (M67 세열 / M18 연막) ----------
// 원점 = 몸통 중심, +Y = 신관 방향. 반환: { group, pin(링+안전핀), spoon(안전손잡이), clip }
(function () {
  const texCache = {};
  function labelTex(type) {
    if (texCache[type]) return texCache[type];
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    if (type === 'frag') {
      // 올리브 몸통 + 노란 띠/글씨 (M67)
      x.fillStyle = '#4b5532'; x.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '20,24,10' : '120,130,90'},0.08)`; x.fillRect(Math.random() * 256, Math.random() * 128, 2, 2); }
      x.fillStyle = '#d8b829'; x.fillRect(0, 40, 256, 5);
      x.font = 'bold 11px Arial'; x.textAlign = 'center';
      x.fillText('GRENADE HAND FRAG DELAY M67', 128, 60);
      x.fillText('LOT KM-25-11', 128, 74);
    } else {
      // 올리브 캔 + 위쪽 노란 띠 + 흰 글씨 (M18 SMOKE YELLOW)
      x.fillStyle = '#4a5030'; x.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '20,24,10' : '120,130,90'},0.08)`; x.fillRect(Math.random() * 256, Math.random() * 128, 2, 2); }
      x.fillStyle = '#e2c21c'; x.fillRect(0, 0, 256, 17);
      x.fillStyle = '#e2c21c'; x.fillRect(0, 120, 256, 8);
      x.fillStyle = '#f1efe6'; x.textAlign = 'center';
      x.font = 'bold 17px Arial';
      x.fillText('SMOKE', 64, 52); x.fillText('SMOKE', 192, 52);
      x.fillText('YELLOW', 64, 72); x.fillText('YELLOW', 192, 72);
      x.font = 'bold 9px Arial';
      x.fillText('GRENADE HAND M18', 64, 92); x.fillText('GRENADE HAND M18', 192, 92);
      x.fillRect(0, 100, 256, 3);
    }
    const t = new THREE.CanvasTexture(c);
    texCache[type] = t;
    return t;
  }

  // 두 점 사이에 얇은 판(안전손잡이 조각)
  function strip(mat, ax, ay, bx, by, w, th) {
    const len = Math.hypot(bx - ax, by - ay);
    const m = new THREE.Mesh(new THREE.BoxGeometry(th, len, w), mat);
    m.position.set((ax + bx) / 2, (ay + by) / 2, 0);
    m.rotation.z = Math.atan2(-(bx - ax), by - ay);
    return m;
  }

  // 나뭇결 텍스처 (막대 수류탄 손잡이)
  function woodTex() {
    if (texCache.wood) return texCache.wood;
    const c = document.createElement('canvas');
    c.width = 64; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#7a4529'; x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 26; i++) {
      x.strokeStyle = `rgba(${Math.random() < 0.5 ? '60,28,14' : '150,90,55'},${0.18 + Math.random() * 0.22})`;
      x.lineWidth = 1 + Math.random() * 2;
      const x0 = Math.random() * 64;
      x.beginPath(); x.moveTo(x0, 0);
      for (let y = 0; y <= 256; y += 32) x.lineTo(x0 + Math.sin(y * 0.03 + i) * 3, y);
      x.stroke();
    }
    for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(40,20,10,0.08)'; x.fillRect(Math.random() * 64, Math.random() * 256, 1, 3); }
    const t = new THREE.CanvasTexture(c);
    texCache.wood = t;
    return t;
  }
  // 막대 수류탄 머리 (회녹색 깡통 + 흰 스텐실)
  function stickHeadTex() {
    if (texCache.stick) return texCache.stick;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#4f5444'; x.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 1200; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '25,28,20' : '120,125,105'},0.08)`; x.fillRect(Math.random() * 256, Math.random() * 128, 2, 2); }
    x.fillStyle = '#e9e6da'; x.textAlign = 'center';
    x.font = 'bold 15px Arial';
    x.fillText('VORGEBRAUCH', 96, 34);
    x.fillText('SPRENGKAPSEL', 96, 54);
    x.fillText('EINSETZEN', 96, 74);
    x.font = 'bold 10px Arial';
    x.fillText('Stg. 24', 96, 94);
    const t = new THREE.CanvasTexture(c);
    texCache.stick = t;
    return t;
  }

  // 막대형 수류탄 (Stielhandgranate 24): 원점 = 손잡이 쥐는 곳, +Y = 머리 쪽.
  // pin = 손잡이 끝에서 늘어진 당김 끈 + 사기 구슬, cap = 손잡이 끝 마개
  function buildStickGrenade() {
    const g = new THREE.Group();
    const S = (c, r, m, map) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, map: map || null });
    const headMat = S(0x5a5f4c, 0.6, 0.35);
    const metal = S(0x8c8f88, 0.4, 0.8);
    const wood = S(0xffffff, 0.7, 0.02, woodTex());
    // 머리: 지름 70mm · 높이 100mm 깡통
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 26, 1, true), S(0xffffff, 0.6, 0.3, stickHeadTex()));
    head.position.y = 0.187; g.add(head);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.035, 0.006, 26), headMat);
    top.position.y = 0.24; g.add(top);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0018, 6, 26), headMat);
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.237; g.add(lip);
    // 아래쪽: 머리 → 손잡이로 좁아지는 받침 + 금속 칼라
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 0.012, 26), headMat);
    base.position.y = 0.131; g.add(base);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.022, 18), headMat);
    collar.position.y = 0.114; g.add(collar);
    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.0188, 0.0016, 6, 18), headMat);
    collarRing.rotation.x = Math.PI / 2; collarRing.position.y = 0.106; g.add(collarRing);
    // 나무 손잡이 (아래로 갈수록 약간 굵어짐)
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0168, 0.215, 16), wood);
    handle.position.y = -0.003; g.add(handle);
    // 손잡이 끝 금속 고리 (나사산)
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.0178, 0.0178, 0.02, 18), metal);
    ferrule.position.y = -0.119; g.add(ferrule);
    for (let i = 0; i < 3; i++) {
      const th = new THREE.Mesh(new THREE.TorusGeometry(0.0179, 0.0009, 4, 18), metal);
      th.rotation.x = Math.PI / 2; th.position.y = -0.124 + i * 0.004; g.add(th);
    }
    // 끝 마개 (오톨도톨한 나사 뚜껑)
    const cap = new THREE.Group();
    const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0186, 0.0186, 0.014, 18), S(0x55584a, 0.5, 0.7));
    cap.add(capBody);
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.0188, 0.0011, 4, 18), metal);
      r.rotation.x = Math.PI / 2; r.position.y = -0.004 + i * 0.004; cap.add(r);
    }
    cap.position.y = -0.135;
    g.add(cap);
    // 당김 끈 + 사기 구슬 (마개를 열면 늘어짐)
    const pin = new THREE.Group();
    pin.position.set(0, -0.129, 0);
    const cordMat = S(0xe8e2d0, 0.9, 0);
    const cord1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0011, 0.03, 5), cordMat);
    cord1.position.set(0.004, -0.015, 0); cord1.rotation.z = -0.25; pin.add(cord1);
    const cord2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0011, 0.026, 5), cordMat);
    cord2.position.set(0.004, -0.04, 0); cord2.rotation.z = 0.35; pin.add(cord2);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 12, 10), S(0xcfe3d6, 0.25, 0.05));
    bead.position.set(-0.0005, -0.054, 0); pin.add(bead);
    pin.visible = false; // 마개가 닫혀 있는 동안은 손잡이 안에 들어 있음
    g.add(pin);
    const spoon = new THREE.Group(); // 막대 수류탄엔 안전손잡이가 없음
    g.add(spoon);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return { group: g, pin, spoon, clip: null, ring: bead, cap, topY: 0.24, stick: true };
  }
  window.UrbanFPS.buildStickGrenade = buildStickGrenade;
  // 노르망디에서는 세열 수류탄이 모두 막대형
  window.UrbanFPS.isStickGrenade = (type) => type === 'frag' && window.UrbanFPS.MAP_THEME === 'normandy';

  window.UrbanFPS.buildGrenadeModel = function (type) {
    if (window.UrbanFPS.isStickGrenade(type)) return buildStickGrenade();
    const g = new THREE.Group();
    const S = (c, r, m, map) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, map: map || null });
    const fuzeMat = S(0x6b6e58, 0.45, 0.6);
    const spoonMat = S(0x58603f, 0.5, 0.55);
    const steel = S(0xb9bcc0, 0.3, 0.9);
    let topY, sideX;
    if (type === 'frag') {
      // M67: 지름 64mm 구형 몸통
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.032, 22, 16), S(0xffffff, 0.72, 0.1, labelTex('frag')));
      body.scale.set(1, 1.04, 1);
      g.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.015, 0.012, 14), fuzeMat);
      neck.position.y = 0.034; g.add(neck);
      topY = 0.04; sideX = 0.031;
    } else {
      // M18: 지름 63.5mm, 높이 약 115mm 원통 캔
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.112, 24, 1, true), S(0xffffff, 0.75, 0.15, labelTex('smoke')));
      g.add(body);
      const capMat = S(0x454a2c, 0.7, 0.3);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.0295, 0.031, 0.004, 24), capMat);
      top.position.y = 0.058; g.add(top);
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.0295, 0.004, 24), capMat);
      bot.position.y = -0.058; g.add(bot);
      // 위 뚜껑의 연기 분출구
      const holeMat = S(0x111111, 0.9, 0);
      for (let i = 0; i < 4; i++) {
        const h = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.001, 8), holeMat);
        const a = i * Math.PI / 2 + Math.PI / 4;
        h.position.set(Math.cos(a) * 0.019, 0.0605, Math.sin(a) * 0.019);
        g.add(h);
      }
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.013, 0.008, 14), fuzeMat);
      neck.position.y = 0.064; g.add(neck);
      topY = 0.068; sideX = 0.032;
    }
    // 신관 몸체
    const fuze = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.0125, 0.02, 14), fuzeMat);
    fuze.position.y = topY + 0.01; g.add(fuze);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.005, 14), fuzeMat);
    cap.position.y = topY + 0.0225; g.add(cap);
    // 공이 덮개(스트라이커 힌지) — 스푼 쪽
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.016), fuzeMat);
    hinge.position.set(0.012, topY + 0.016, 0); g.add(hinge);

    // 안전손잡이(스푼): 신관 위에서 몸통 옆면을 따라 내려감 (+X 쪽)
    const spoon = new THREE.Group();
    const w = 0.012, th = 0.0022;
    spoon.add(strip(spoonMat, 0.004, topY + 0.026, 0.017, topY + 0.026, w, th));
    spoon.add(strip(spoonMat, 0.017, topY + 0.026, 0.024, topY + 0.012, w, th));
    if (type === 'frag') {
      spoon.add(strip(spoonMat, 0.024, topY + 0.012, 0.034, topY - 0.02, w * 0.9, th));
      spoon.add(strip(spoonMat, 0.034, topY - 0.02, 0.0355, topY - 0.055, w * 0.8, th));
    } else {
      spoon.add(strip(spoonMat, 0.024, topY + 0.012, sideX + 0.002, topY - 0.012, w * 0.9, th));
      spoon.add(strip(spoonMat, sideX + 0.002, topY - 0.012, sideX + 0.002, topY - 0.07, w * 0.85, th));
    }
    g.add(spoon);

    // 안전 클립(세열 수류탄): 스푼을 신관에 묶는 철사
    let clip = null;
    if (type === 'frag') {
      clip = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0012, 5, 16, Math.PI * 1.3), steel);
      clip.rotation.x = Math.PI / 2;
      clip.position.set(0.004, topY + 0.006, 0);
      g.add(clip);
    }

    // 안전핀 + 당김 고리: 신관을 Z축으로 관통, 고리는 -X(화면 안쪽)로 매달림
    const pin = new THREE.Group();
    pin.position.set(-0.006, topY + 0.012, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.034, 6), steel);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0.0, 0, 0.0);
    pin.add(shaft);
    const bend = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.012, 6), steel);
    bend.rotation.z = Math.PI / 2;
    bend.position.set(-0.006, 0, 0.017);
    pin.add(bend);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0017, 6, 22), steel);
    ring.position.set(-0.024, -0.004, 0.017);
    ring.rotation.y = 0.35;
    pin.add(ring);
    g.add(pin);

    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return { group: g, pin, spoon, clip, ring, topY };
  };
})();

// ---------- 1인칭 투척 동작: 꺼내기 → 왼손으로 핀 뽑기(소리) → 뒤로 젖히기 → 던지기(스푼 튕김) ----------
window.UrbanFPS.GrenadeThrowView = class GrenadeThrowView {
  constructor(camera) {
    this.camera = camera;
    this.root = new THREE.Group();
    this.root.visible = false;
    camera.add(this.root);
    this.active = false;
    const glove = new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.85, metalness: 0.05 });
    const sleeve = new THREE.MeshStandardMaterial({ color: 0x5b5a45, roughness: 0.95, metalness: 0 });
    this.gloveMat = glove;
    this.sleeveMat = sleeve;
    const cyl = (r, l, mat) => new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, l, 7), mat);

    // 오른손: 수류탄을 손바닥에 쥐고 손가락으로 스푼을 눌러 잡음
    this.rh = new THREE.Group();
    this.rhand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.07, 0.058), glove);
    palm.position.set(0.045, -0.006, 0.006);
    this.rhand.add(palm);
    for (let f = 0; f < 4; f++) {
      const fin = cyl(0.0088, 0.05, glove);
      fin.rotation.z = Math.PI / 2;
      fin.rotation.y = 0.35;
      fin.position.set(0.018, 0.022 - f * 0.0165, -0.027);
      this.rhand.add(fin);
    }
    const thumb = cyl(0.0095, 0.045, glove);
    thumb.rotation.set(0.5, 0, 0.9);
    thumb.position.set(0.03, 0.03, 0.026);
    this.rhand.add(thumb);
    // 팔: 손목에서 화면 아래·뒤쪽으로 뻗는 소매
    const limb = (parent, wx, wy, wz, dx, dy, dz) => {
      const d = new THREE.Vector3(dx, dy, dz).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.028, 0.05, 10), glove);
      cuff.quaternion.copy(q);
      cuff.position.set(wx + d.x * 0.025, wy + d.y * 0.025, wz + d.z * 0.025);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.033, 0.36, 10), sleeve);
      arm.quaternion.copy(q);
      arm.position.set(wx + d.x * 0.22, wy + d.y * 0.22, wz + d.z * 0.22);
      parent.add(cuff, arm);
    };
    limb(this.rhand, 0.05, -0.04, 0.02, 0.3, -0.6, 0.75);
    this.rh.add(this.rhand);
    this.root.add(this.rh);

    // 왼손: 검지를 고리에 걸어 당김
    this.lh = new THREE.Group();
    const lpalm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.022, 0.055), glove);
    this.lh.add(lpalm);
    const index = cyl(0.0085, 0.05, glove);
    index.rotation.z = Math.PI / 2;
    index.position.set(0.05, 0.002, -0.006);
    this.lh.add(index);
    for (let f = 0; f < 3; f++) {
      const fin = cyl(0.0088, 0.026, glove);
      fin.rotation.set(Math.PI / 2, 0, 0.4);
      fin.position.set(0.032, -0.008, 0.006 + f * 0.015);
      this.lh.add(fin);
    }
    const lthumb = cyl(0.0095, 0.04, glove);
    lthumb.rotation.set(0, 0.6, Math.PI / 2);
    lthumb.position.set(0.035, 0.008, -0.03);
    this.lh.add(lthumb);
    limb(this.lh, -0.03, -0.012, 0.01, -0.45, -0.55, 0.7);
    this.root.add(this.lh);
    this.root.traverse((o) => { o.userData.fpOnly = true; });
  }

  // 노르망디 병과 복장: 맨손 + M1941 상의 소매 (저격수는 길리슈트 삼베) / null = 기본 장갑 · 전투복
  setOutfit(cls) {
    if (!cls) { this.gloveMat.color.setHex(0x2a2620); this.sleeveMat.color.setHex(0x5b5a45); return; }
    this.gloveMat.color.setHex(0xc29b7c);
    this.sleeveMat.color.setHex(cls === 'sniper' ? 0x5d5a3a : 0x8a7d58);
  }

  start(type, onRelease, onPin) {
    if (this.active) return false;
    this.type = type;
    this.onRelease = onRelease;
    this.onPin = onPin;
    this.t = 0;
    this.pinned = false;
    this.released = false;
    if (this.model) { this.rh.remove(this.model.group); this.lh.remove(this.model.pin); if (this.model.clip) this.lh.remove(this.model.clip); }
    this.model = window.UrbanFPS.buildGrenadeModel(type);
    this.model.group.traverse((o) => { o.userData.fpOnly = true; o.castShadow = false; });
    this.model.group.rotation.y = 0.25;
    if (this.model.stick) {
      // 막대 수류탄: 머리를 위·안쪽으로 세워 손잡이를 쥐고, 끝 마개는 이미 돌려 열어 구슬이 늘어진 상태
      this.model.group.rotation.set(-0.3, 0.2, -0.85);
      this.model.group.position.set(0.03, 0.0, -0.01);
      this.model.cap.visible = false;
      this.model.pin.visible = true;
    }
    this.rh.add(this.model.group);
    // 고리 위치(오른손 기준) → 왼손 검지 끝이 여기에 오도록
    const ring = new THREE.Vector3();
    this.model.group.updateMatrix();
    this.model.pin.updateMatrix();
    ring.copy(this.model.ring.position).applyMatrix4(this.model.pin.matrix).applyMatrix4(this.model.group.matrix);
    const R = this.model.stick ? [0.16, -0.08, -0.42] : [0.135, -0.13, -0.34];
    const hook = [R[0] + ring.x - 0.074, R[1] + ring.y - 0.002, R[2] + ring.z + 0.006];
    // [t, x, y, z, rx, ry, rz]
    this.rk = [
      [0.0, 0.24, -0.46, -0.28, 0.5, 0, 0],
      [0.2, ...R, 0, 0, 0],
      [0.56, ...R, 0, 0, 0.05],
      [0.62, R[0] + 0.01, R[1] - 0.01, R[2], 0, 0, 0.05],
      [0.84, 0.24, -0.01, -0.3, 0.55, 0, -0.2],
      [0.96, 0.03, -0.03, -0.56, -0.7, 0, 0.1],
      [1.16, 0.1, -0.5, -0.42, -1.2, 0, 0.2]
    ];
    this.lk = [
      [0.0, -0.36, -0.42, -0.22, 0, 0, 0.4],
      [0.16, -0.36, -0.42, -0.22, 0, 0, 0.4],
      [0.38, ...hook, 0, 0, 0],
      [0.44, ...hook, 0, 0, 0],
      [0.58, hook[0] - 0.15, hook[1] - 0.03, hook[2] + 0.02, 0, 0.3, 0.35],
      [0.8, -0.38, -0.4, -0.2, 0, 0.3, 0.6]
    ];
    this.root.visible = true;
    this.active = true;
    this._pose(0);
    return true;
  }

  _sample(keys, t) {
    if (t <= keys[0][0]) return keys[0];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i];
        let k = (t - a[0]) / (b[0] - a[0]);
        k = k * k * (3 - 2 * k);
        return a.map((v, j) => v + (b[j] - v) * k);
      }
    }
    return keys[keys.length - 1];
  }

  _pose(t) {
    const r = this._sample(this.rk, t);
    this.rh.position.set(r[1], r[2], r[3]);
    this.rh.rotation.set(r[4], r[5], r[6]);
    const l = this._sample(this.lk, t);
    this.lh.position.set(l[1], l[2], l[3]);
    this.lh.rotation.set(l[4], l[5], l[6]);
  }

  // 반환: 진행 중이면 true
  update(dt) {
    if (!this.active) return false;
    this.t += dt;
    const t = this.t;
    // 핀 뽑기: 고리를 왼손으로 넘겨 함께 빠져나가게
    if (!this.pinned && t >= 0.44) {
      this.pinned = true;
      this._pose(0.44);
      this.root.updateMatrixWorld(true);
      this.lh.attach(this.model.pin);
      if (this.model.clip) this.lh.attach(this.model.clip);
      if (this.onPin) this.onPin();
    }
    if (this.pinned && t >= 0.8) { this.model.pin.visible = false; if (this.model.clip) this.model.clip.visible = false; }
    if (!this.released && t >= 0.9) {
      this.released = true;
      this.model.group.visible = false;
      if (this.onRelease) this.onRelease();
    }
    this._pose(t);
    if (t >= 1.16) { this.finish(); return false; }
    return true;
  }

  finish() {
    this.active = false;
    this.root.visible = false;
  }

  cancel() {
    const wasPinned = this.pinned && !this.released;
    this.finish();
    return wasPinned;
  }
};
