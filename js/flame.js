window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 화염방사기: 불줄기 입자 · 원뿔 피해 · 불붙은 적(지속 피해) · 바닥에 남는 불 · 분사 소리
// =====================================================================
(function () {
  const RANGE = 20;          // 불줄기가 닿는 최대 거리 (m)
  const CONE = 0.16;         // 피해 원뿔 반각 (rad)
  const BURN_TIME = 4.5;     // 불붙은 상태 지속 (초)
  const BURN_DPS = 16;       // 불붙은 적의 초당 피해
  const MAX_FIRE = 320;
  const MAX_SMOKE = 140;

  function flameTex() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,235,1)');
    g.addColorStop(0.25, 'rgba(255,220,120,0.95)');
    g.addColorStop(0.55, 'rgba(255,120,30,0.55)');
    g.addColorStop(1, 'rgba(160,30,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    // 불꽃 결 (얼룩)
    for (let i = 0; i < 26; i++) {
      x.fillStyle = `rgba(255,${120 + Math.random() * 100},40,${0.08 + Math.random() * 0.12})`;
      x.beginPath();
      x.arc(32 + (Math.random() - 0.5) * 34, 32 + (Math.random() - 0.5) * 34, 3 + Math.random() * 7, 0, Math.PI * 2);
      x.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  function smokeTex() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    for (let i = 0; i < 14; i++) {
      const px = 32 + (Math.random() - 0.5) * 22, py = 32 + (Math.random() - 0.5) * 22, r = 10 + Math.random() * 12;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(40,36,32,0.35)');
      g.addColorStop(1, 'rgba(40,36,32,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(c);
  }

  class FlameManager {
    constructor(game) {
      this.game = game;
      this.fireTex = flameTex();
      this.smokeTex = smokeTex();
      this.fire = [];
      this.smoke = [];
      this.burning = new Map();   // enemy → { t, tick, sprites }
      this.patches = [];          // 바닥에 남은 불 { p, t, spawn }
      this.firingT = 0;
      this.light = new THREE.PointLight(0xff8a2a, 0, 14, 2);
      game.scene.add(this.light);
      this.col = new THREE.Color();
      this._tmp = new THREE.Vector3();
    }

    _sprite(pool, max, tex, additive) {
      let s;
      if (pool.length >= max) { s = pool.shift(); } else {
        s = { sp: new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })) };
        s.sp.renderOrder = 3;
        this.game.scene.add(s.sp);
      }
      s.sp.visible = true;
      pool.push(s);
      return s;
    }

    _emitFire(p, v, life, size, opts = {}) {
      const s = this._sprite(this.fire, MAX_FIRE, this.fireTex, true);
      s.sp.position.copy(p);
      s.v = v.clone();
      s.life = life;
      s.t = 0;
      s.size = size;
      s.stopAt = opts.stopAt || Infinity;
      s.from = p.clone();
      s.rot = Math.random() * Math.PI * 2;
      s.sp.material.rotation = s.rot;
      s.spin = (Math.random() - 0.5) * 4;
      s.lift = opts.lift == null ? 1.6 : opts.lift;
      s.drag = opts.drag == null ? 1.6 : opts.drag;
      return s;
    }

    _emitSmoke(p, size) {
      const s = this._sprite(this.smoke, MAX_SMOKE, this.smokeTex, false);
      s.sp.position.copy(p);
      s.v = new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.2 + Math.random() * 0.8, (Math.random() - 0.5) * 0.6);
      s.life = 1.6 + Math.random() * 1.2;
      s.t = 0;
      s.size = size;
      s.sp.material.rotation = Math.random() * Math.PI * 2;
    }

    // 플레이어가 방아쇠를 당긴 한 틱 (600rpm → 초당 10번)
    fireTick(weapon) {
      const g = this.game;
      const cam = g.camera;
      cam.updateMatrixWorld();
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()));
      const eye = cam.getWorldPosition(new THREE.Vector3());
      const muzzle = (g._muzzleWorld && g._muzzleWorld()) || eye.clone().addScaledVector(dir, 0.9).add(new THREE.Vector3(0, -0.2, 0));
      this.firingT = 0.14;
      // 벽 · 땅까지 거리 (불줄기는 거기서 퍼짐)
      const env = g.map.raycast(eye, dir, RANGE);
      const wallD = env ? env.distance : RANGE;
      this._stream(muzzle, dir, wallD, eye);
      // 피해: 원뿔 안의 적 (벽 너머 제외)
      for (const e of g.enemyManager.enemies) {
        if (!e.alive || !e.group) continue;
        const ep = this._tmp.copy(e.group.position);
        ep.y += 1.0;
        const to = ep.sub(eye);
        const d = to.length();
        if (d > Math.min(RANGE, wallD + 1.2) || d < 0.1) continue;
        const ang = to.normalize().angleTo(dir);
        // 가까울수록 넓게 맞음 (몸 폭)
        if (ang > CONE + Math.atan(0.45 / d)) continue;
        const near = 1 - d / RANGE;
        const dmg = Math.max(2, Math.round(weapon.damage * (0.55 + near * 0.8)));
        this._hurt(e, dmg, dir);
        this.ignite(e);
      }
      // 땅 · 벽에 닿은 곳에 불이 남음
      if (env && (!this._lastPatch || performance.now() - this._lastPatch > 380)) {
        this._lastPatch = performance.now();
        this.patches.push({ p: env.point.clone(), t: 6 + Math.random() * 2, spawn: 0 });
        if (this.patches.length > 14) this.patches.shift();
      }
      // 온라인: 다른 사람 화면에도 불줄기
      if (g.net && g.net.sendShot) g.net.sendShot(muzzle, eye.clone().addScaledVector(dir, wallD), 'm2flame');
    }

    // 불줄기 입자 (다른 플레이어 화면에서도 씀)
    _stream(muzzle, dir, wallD, eye) {
      const speed = 26;
      for (let i = 0; i < 6; i++) {
        const v = dir.clone().multiplyScalar(speed * (0.85 + Math.random() * 0.3));
        v.x += (Math.random() - 0.5) * 1.6;
        v.y += (Math.random() - 0.5) * 1.2 + 0.6;
        v.z += (Math.random() - 0.5) * 1.6;
        const p = muzzle.clone().addScaledVector(dir, i * 0.06);
        this._emitFire(p, v, 0.55 + Math.random() * 0.35, 0.22 + Math.random() * 0.12, { stopAt: Math.max(0.5, wallD - (eye ? eye.distanceTo(muzzle) : 0)), lift: 0.4 });
      }
    }

    // 다른 플레이어의 화염방사 (net shot)
    remoteStream(a, b) {
      const dir = new THREE.Vector3().subVectors(b, a);
      const d = dir.length();
      dir.normalize();
      this._stream(a, dir, d, null);
      this.firingRemoteT = 0.14;
      this.light.position.copy(a).addScaledVector(dir, Math.min(4, d));
    }

    _hurt(e, dmg, dir) {
      const g = this.game;
      const killed = g.enemyManager.damageEnemy(e, dmg, { dir, zone: 'body', point: e.group.position.clone().setY(e.group.position.y + 1), burn: true });
      g._showHitmarker && g._showHitmarker(killed);
      if (killed) {
        g.kills += 1;
        g._creditPlayerKill && g._creditPlayerKill(false);
        g.score += 120;
        g._addKillfeed && g._addKillfeed(`[M2-2 화염방사기] ${g._enemyTag ? g._enemyTag(e) : '적'} 소각`, '');
      }
      return killed;
    }

    ignite(e) {
      const b = this.burning.get(e);
      if (b) { b.t = BURN_TIME; return; }
      const sprites = [];
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.fireTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        sp.position.set((Math.random() - 0.5) * 0.3, 0.6 + i * 0.35, (Math.random() - 0.5) * 0.3);
        sp.scale.setScalar(0.5);
        e.group.add(sp);
        sprites.push(sp);
      }
      this.burning.set(e, { t: BURN_TIME, tick: 0.25, sprites });
    }

    _extinguish(e, b) {
      for (const sp of b.sprites) { if (sp.parent) sp.parent.remove(sp); sp.material.dispose(); }
      this.burning.delete(e);
    }

    reset() {
      for (const [e, b] of this.burning) this._extinguish(e, b);
      this.patches = [];
      for (const s of [...this.fire, ...this.smoke]) s.sp.visible = false;
      this.firingT = 0;
      this._stopSound();
    }

    update(dt) {
      const g = this.game;
      // 분사 소리 · 노즐 불빛
      this.firingT = Math.max(0, this.firingT - dt);
      this.firingRemoteT = Math.max(0, (this.firingRemoteT || 0) - dt);
      if (this.firingT > 0) this._startSound(); else this._stopSound();
      const flick = 0.75 + Math.random() * 0.5;
      if (this.firingT > 0) {
        const m = (g._muzzleWorld && g._muzzleWorld()) || g.playerPos;
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(g.camera.quaternion);
        this.light.position.copy(m).addScaledVector(dir, 3);
        this.light.intensity = 5 * flick;
      } else this.light.intensity = this.firingRemoteT > 0 ? 4 * flick : 0;
      // 들고 있는 화염방사기의 점화 불꽃 깜빡임
      const w = g.weapons && g.weapons.getCurrentWeapon && g.weapons.getCurrentWeapon();
      const pilot = w && w.flame && w.meshData && w.meshData.group.userData.pilot;
      if (pilot) {
        pilot.scale.set(0.03 * flick, 0.05 * (0.8 + Math.random() * 0.5), 1);
        pilot.visible = !(g.weapons.reloading);
      }

      // 불 입자
      for (const s of this.fire) {
        if (!s.sp.visible) continue;
        s.t += dt;
        const k = s.t / s.life;
        if (k >= 1) {
          s.sp.visible = false;
          if (Math.random() < 0.25) this._emitSmoke(s.sp.position, s.size * 3);
          continue;
        }
        // 이동: 공기 저항 + 위로 뜨는 열기, 벽에 닿으면 옆으로 퍼짐
        s.v.multiplyScalar(Math.max(0, 1 - s.drag * dt));
        s.v.y += s.lift * dt * 3;
        s.sp.position.addScaledVector(s.v, dt);
        if (s.stopAt < Infinity && s.sp.position.distanceTo(s.from) > s.stopAt) {
          s.stopAt = Infinity;
          const sp = s.v.length() * 0.25;
          s.v.set((Math.random() - 0.5) * sp, Math.random() * sp * 0.6 + 0.5, (Math.random() - 0.5) * sp);
          s.lift = 1.4;
        }
        const terr = g.map.terrainY ? g.map.terrainY(s.sp.position.x, s.sp.position.z) : 0;
        if (s.sp.position.y < terr + 0.08) { s.sp.position.y = terr + 0.08; s.v.y = Math.abs(s.v.y) * 0.2 + 0.4; s.v.x *= 0.6; s.v.z *= 0.6; }
        const size = s.size * (1 + k * 7);
        s.sp.scale.set(size, size, 1);
        s.rot += s.spin * dt;
        s.sp.material.rotation = s.rot;
        // 색: 흰 노랑 → 주황 → 어두운 빨강
        if (k < 0.2) this.col.setRGB(1, 0.95, 0.75); else if (k < 0.6) this.col.setRGB(1, 0.62 - (k - 0.2) * 0.5, 0.22); else this.col.setRGB(0.8 - (k - 0.6), 0.25, 0.08);
        s.sp.material.color.copy(this.col);
        s.sp.material.opacity = k < 0.1 ? k * 10 : 1 - Math.pow(k, 1.6);
      }
      // 연기
      for (const s of this.smoke) {
        if (!s.sp.visible) continue;
        s.t += dt;
        const k = s.t / s.life;
        if (k >= 1) { s.sp.visible = false; continue; }
        s.sp.position.addScaledVector(s.v, dt);
        const size = s.size * (1 + k * 2.2);
        s.sp.scale.set(size, size, 1);
        s.sp.material.opacity = 0.75 * (1 - k);
      }
      // 바닥에 남은 불: 작은 불꽃을 계속 피우고, 들어온 적에게 불을 붙임
      for (let i = this.patches.length - 1; i >= 0; i--) {
        const pt = this.patches[i];
        pt.t -= dt;
        if (pt.t <= 0) { this.patches.splice(i, 1); continue; }
        pt.spawn -= dt;
        if (pt.spawn <= 0) {
          pt.spawn = 0.07;
          const strength = Math.min(1, pt.t / 2);
          const p = pt.p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.05, (Math.random() - 0.5) * 1.4));
          this._emitFire(p, new THREE.Vector3((Math.random() - 0.5) * 0.3, 1.2 + Math.random(), (Math.random() - 0.5) * 0.3), 0.5 + Math.random() * 0.4, 0.12 + 0.12 * strength, { lift: 1.2, drag: 0.5 });
          if (Math.random() < 0.08) this._emitSmoke(p.clone().setY(p.y + 0.6), 0.6);
        }
        if (!g.enemyManager.puppet) {
          for (const e of g.enemyManager.enemies) {
            if (e.alive && e.group && Math.hypot(e.group.position.x - pt.p.x, e.group.position.z - pt.p.z) < 1.3) this.ignite(e);
          }
        }
      }
      // 불붙은 적: 지속 피해 + 몸에서 타오르는 불꽃
      for (const [e, b] of this.burning) {
        b.t -= dt;
        if (!e.alive) {
          // 쓰러진 뒤에도 잠깐 타다 꺼짐
          if (b.dead == null) b.dead = 2.5;
          b.dead -= dt;
          if (b.dead <= 0) this._extinguish(e, b);
          else for (const sp of b.sprites) sp.material.opacity = b.dead / 2.5;
          continue;
        }
        if (b.t <= 0) { this._extinguish(e, b); continue; }
        b.tick -= dt;
        if (b.tick <= 0) {
          b.tick = 0.25;
          this._hurt(e, Math.round(BURN_DPS * 0.25), new THREE.Vector3(0, 1, 0));
          if (Math.random() < 0.5) this._emitSmoke(e.group.position.clone().setY(e.group.position.y + 1.8), 0.7);
        }
        for (const sp of b.sprites) {
          const s = 0.45 + Math.random() * 0.35;
          sp.scale.set(s, s * 1.4, 1);
          sp.material.rotation = Math.random() * 0.4 - 0.2;
          sp.material.opacity = Math.min(1, b.t);
        }
      }
    }

    // 분사음: 낮게 으르렁거리는 연소음 + 쉬익 (반복 재생)
    _startSound() {
      const a = this.game.audio;
      if (!a || !a.ctx || !a.noiseBuffer || this.snd) return;
      const ctx = a.ctx;
      const src = ctx.createBufferSource();
      src.buffer = a.noiseBuffer;
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 520;
      const hiss = ctx.createBiquadFilter();
      hiss.type = 'bandpass';
      hiss.frequency.value = 2600;
      hiss.Q.value = 0.7;
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      const out = ctx.createGain();
      g1.gain.value = 0.9;
      g2.gain.value = 0.18;
      out.gain.setValueAtTime(0.0001, ctx.currentTime);
      out.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 0.08);
      // 연소음 일렁임
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 7;
      lfoG.gain.value = 140;
      lfo.connect(lfoG); lfoG.connect(lp.frequency);
      src.connect(lp); lp.connect(g1); g1.connect(out);
      src.connect(hiss); hiss.connect(g2); g2.connect(out);
      out.connect(a.masterGain);
      src.start();
      lfo.start();
      this.snd = { src, lfo, out };
      // 점화 '퍽'
      if (a.playExplosion) { /* 너무 큼 — 생략 */ }
    }

    _stopSound() {
      const s = this.snd;
      if (!s) return;
      this.snd = null;
      const ctx = this.game.audio.ctx;
      const t = ctx.currentTime;
      s.out.gain.cancelScheduledValues(t);
      s.out.gain.setValueAtTime(Math.max(0.0001, s.out.gain.value), t);
      s.out.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      s.src.stop(t + 0.3);
      s.lfo.stop(t + 0.3);
    }
  }

  window.UrbanFPS.FlameManager = FlameManager;
})();
