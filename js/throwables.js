window.UrbanFPS = window.UrbanFPS || {};

window.UrbanFPS.ThrowableManager = class ThrowableManager {
  constructor(scene, map, audio) {
    this.scene = scene;
    this.map = map;
    this.audio = audio;
    this.projectiles = [];
    this.smokeClouds = []; // { x, y, z, radius, life, group }
    this.explosions = []; // visual spheres
  }

  clearAll() {
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const s of this.smokeClouds) this.scene.remove(s.group);
    for (const e of this.explosions) this.scene.remove(e.mesh);
    this.projectiles = [];
    this.smokeClouds = [];
    this.explosions = [];
  }

  throwGrenade(type, origin, forwardDir) {
    const color = type === 'frag' ? 0x3f5236 : 0x64748b;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.16, 8),
      new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
    );
    mesh.position.copy(origin).addScaledVector(forwardDir, 0.6);
    this.scene.add(mesh);

    const vel = forwardDir.clone().multiplyScalar(17.5);
    vel.y += 4.5;

    this.projectiles.push({
      type,
      mesh,
      vel,
      fuse: type === 'frag' ? 2.4 : 1.5
    });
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

  _deploySmoke(pos, playerPos) {
    this.audio.playSmokeHiss(pos.distanceTo(playerPos));
    const group = new THREE.Group();
    group.position.copy(pos);

    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0x9aa2ab,
      transparent: true,
      opacity: 0.72,
      roughness: 1.0,
      depthWrite: false
    });
    for (let i = 0; i < 12; i++) {
      const r = 1.6 + Math.random() * 1.4;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), smokeMat);
      puff.position.set(
        (Math.random() - 0.5) * 4.5,
        0.9 + Math.random() * 2.2,
        (Math.random() - 0.5) * 4.5
      );
      group.add(puff);
    }
    this.scene.add(group);
    this.smokeClouds.push({
      x: pos.x, y: pos.y, z: pos.z,
      radius: 5.4,
      life: 16.0,
      group
    });
  }

  update(dt, enemyManager, playerPos, onPlayerDamaged, onEnemyKilled) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.fuse -= dt;
      p.vel.y -= 16.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 8;

      const floorY = this.map.getGroundHeightAt(p.mesh.position.x, p.mesh.position.z, p.mesh.position.y);
      if (p.mesh.position.y <= floorY + 0.08) {
        p.mesh.position.y = floorY + 0.08;
        p.vel.y = Math.abs(p.vel.y) * 0.35;
        p.vel.x *= 0.65;
        p.vel.z *= 0.65;
      }

      if (p.fuse <= 0) {
        const pos = p.mesh.position.clone();
        this.scene.remove(p.mesh);
        if (p.type === 'frag') {
          this._detonateFrag(pos, enemyManager, playerPos, onPlayerDamaged, onEnemyKilled);
        } else {
          this._deploySmoke(pos, playerPos);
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
        this.smokeClouds.splice(i, 1);
      }
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.life -= dt;
      const t = 1 - ex.life / ex.maxLife;
      if (ex.smoke) {
        ex.mesh.scale.setScalar(1 + t * 2.5);
        ex.mesh.position.y += dt * 1.2;
        ex.mesh.material.opacity = Math.max(0, 0.55 * (1 - t));
      } else {
        ex.mesh.scale.setScalar(1 + t * 8);
        ex.mesh.material.opacity = Math.max(0, 0.9 * (1 - t));
      }
      if (ex.life <= 0) {
        this.scene.remove(ex.mesh);
        if (ex.smoke) ex.mesh.material.dispose();
        this.explosions.splice(i, 1);
      }
    }
  }
};
