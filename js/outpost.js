window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 잿빛 전초기지 (Ashen Outpost) — 마을 건설 + 원정 (한 맵 · js/forest.js)
//  · 마을: 숲 한가운데 빈터. 대장간(제작 · 시설) · 무기고(무기 · 무장) · 침대(아침까지 자기) · 마구간(탈것)
//          망치(4번 칸)로 고철을 써서 방벽을 쌓음 — 구조물은 저장됨
//  · 원정: 같은 맵의 오두막 · 야영지 · 추락지 · 숲에 잠긴 폐허 · 오크 요새까지 걸어가거나 탈것으로 감
//          마을에서 멀수록 위험(몬스터가 많고 강함)하지만 보물 상자가 좋아짐 · 보물 상자는 하루마다 다시 참
//          가방에 든 물건은 마을 빈터로 돌아와야 창고에 들어감
//  · 쓰러지면 마을에서 깨어나고, 가방은 '유품 가방'으로 쓰러진 자리에 남음 (다시 쓰러지기 전에 회수)
//  · 하루 16분 (낮 12분 · 밤 4분). 며칠마다 밤에 몬스터가 마을를 습격
// =====================================================================
(function () {
  const KEY = 'urbanops-outpost';
  const R = Math.random;
  const RES = { scrap: '목재', parts: '철', cloth: '가죽', chem: '마나석', food: '식량', fuel: '건초' };
  const RES_KEYS = Object.keys(RES);
  const PACK_CAP = [0, 40, 70, 110, 160];
  const LEASH = 70;
  const DAY_LEN = 960;      // 하루 16분
  const NIGHT_AT = 720;     // 12분부터 밤
  const MORNING = 60;       // 아침 시작 시각
  const BASE_R = 32;        // 이 안으로 들어오면 가방이 창고로
  const MAP_V = 3;          // 숲 맵 배치가 바뀌면 올림 → 예전 위치는 버리고 마을에서 시작

  // 판타지 무기: melee = 근접(melee.js) · ranged = 활 · 석궁 · 지팡이 · 화승총(fantasy.js)
  const ARMS = [
    { id: 'sword', type: 'melee', lv: 1, cost: null },
    { id: 'bow', type: 'ranged', lv: 1, cost: null },
    { id: 'dagger', type: 'melee', lv: 1, cost: { parts: 3, scrap: 15 } },
    { id: 'staff_frost', type: 'ranged', lv: 1, cost: { chem: 6, scrap: 20 } },
    { id: 'battleaxe', type: 'melee', lv: 2, cost: { parts: 8, scrap: 30 } },
    { id: 'longbow', type: 'ranged', lv: 2, cost: { scrap: 45, cloth: 4 } },
    { id: 'crossbow', type: 'ranged', lv: 2, cost: { parts: 10, scrap: 40 } },
    { id: 'warhammer', type: 'melee', lv: 3, cost: { parts: 14, scrap: 40 } },
    { id: 'staff_fire', type: 'ranged', lv: 3, cost: { chem: 14, parts: 6, scrap: 30 } },
    { id: 'musket', type: 'ranged', lv: 3, cost: { parts: 18, scrap: 50, chem: 4 } },
    { id: 'staff_storm', type: 'ranged', lv: 4, cost: { chem: 22, parts: 12, scrap: 40 } }
  ];
  const AMMO_CRAFT = {
    arrow: { n: 20, cost: { scrap: 4, parts: 1 } },
    ball: { n: 10, cost: { parts: 2, chem: 1 } }
  };
  const CRAFT = [
    { id: 'meds', name: '치유 물약', desc: '체력 +50 ([H])', lv: 1, cost: { food: 1, chem: 1 } },
    { id: 'fuel', name: '건초 25단', desc: '말 먹이 (마구간에서 먹이기)', lv: 1, cost: { food: 1, scrap: 2 }, n: 25 },
    { id: 'frag', name: '화약 폭탄', desc: '[G] 투척', lv: 2, cost: { chem: 3, parts: 2 } },
    { id: 'plates', name: '갑옷 조각', desc: '방어력 보충 ([J])', lv: 2, cost: { parts: 6, cloth: 3 } }
  ];
  const UPG = {
    bench: { name: '대장간', max: 4, info: (l) => `제작 단계 ${l} — 더 좋은 무기 · 물품 · 말`, cost: [null, null, { scrap: 70, parts: 5 }, { scrap: 140, parts: 12 }, { scrap: 260, parts: 24 }] },
    pack: { name: '가방', max: 4, info: (l) => `가방 ${PACK_CAP[l]}칸`, cost: [null, null, { cloth: 6, scrap: 25 }, { cloth: 14, scrap: 50, parts: 3 }, { cloth: 24, scrap: 90, parts: 8 }] },
    farm: { name: '밭', max: 3, info: (l) => `하루마다 식량 +${l}`, cost: [null, { scrap: 30, cloth: 3 }, { scrap: 70, cloth: 6, parts: 3 }, { scrap: 130, parts: 8, chem: 4 }] },
    med: { name: '치유소', max: 3, info: (l) => `최대 체력 +${l * 20}`, cost: [null, { cloth: 6, chem: 3 }, { cloth: 12, chem: 6, parts: 4 }, { cloth: 20, chem: 10, parts: 10 }] },
    turret: { name: '화살탑', max: 4, need: 2, info: (l) => `마을을 지키는 화살탑 ${l}개`, cost: [null, { scrap: 80, parts: 10, chem: 4 }, { scrap: 120, parts: 16, chem: 6 }, { scrap: 170, parts: 24, chem: 8 }, { scrap: 230, parts: 32, chem: 10 }] }
  };
  // 탈것: speed m/s · accel · turn rad/s · hp · armor(받는 피해 배율) · tank L · eff L/m
  const VEH = {
    bike: { name: '조랑말', lv: 1, cost: { cloth: 6, food: 6, scrap: 30 }, speed: 22, accel: 12, turn: 2.3, hp: 140, armor: 0.85, tank: 60, eff: 0.045, r: 0.8, desc: '가장 빠름 · 몸이 드러남' },
    buggy: { name: '군마', lv: 2, cost: { cloth: 14, food: 10, parts: 10, scrap: 50 }, speed: 20, accel: 11, turn: 1.9, hp: 300, armor: 0.55, tank: 90, eff: 0.07, r: 1.2, desc: '마갑을 두른 군마 · 몬스터를 들이받음' },
    truck: { name: '전투 마차', lv: 3, cost: { parts: 30, scrap: 160, cloth: 10, food: 12 }, speed: 17, accel: 8, turn: 1.5, hp: 600, armor: 0.3, tank: 140, eff: 0.1, r: 1.45, desc: '철판을 두른 마차 · 화살과 몬스터를 막음' }
  };
  const DANGER_TXT = ['안전', '낮음', '보통', '높음', '매우 높음', '극도'];

  function defaultState() {
    return {
      v: 3, day: 1, clock: MORNING + 60,
      stash: { scrap: 60, parts: 4, cloth: 4, chem: 4, food: 4, fuel: 0, meds: 2, frag: 0, plates: 0, ammo: { arrow: 40, ball: 0 } },
      lv: { bench: 1, pack: 1, farm: 0, med: 0, turret: 0 },
      unlocked: ['sword', 'bow'],
      loadout: ['bow', 'sword'],
      structures: [],
      garage: { owned: [], active: null, car: null },
      carry: null, pos: null, deathBag: null,
      looted: { day: 1, ids: [] },
      nextRaid: 3, hungry: false, best: 0, notice: null
    };
  }

  const FA = () => window.UrbanFPS.FANTASY;
  const meleeList = () => window.UrbanFPS.MELEE_WEAPONS || [];
  const meleeIdx = (id) => meleeList().findIndex((m) => m.id === id);
  const armOf = (id) => ARMS.find((a) => a.id === id);
  const wname = (id) => { const r = FA() && FA().RANGED[id]; if (r) return r.name; const m = meleeList()[meleeIdx(id)]; return m ? m.name : id; };
  const winfo = (id) => { const r = FA() && FA().RANGED[id]; if (r) return r.desc; const m = meleeList()[meleeIdx(id)]; return m ? `근접 · 피해 ${m.dmg}` : ''; };
  const ammoLabel = (t) => (FA() && FA().AMMO_NAME[t]) || t;
  const emptyCarry = () => ({ scrap: 0, parts: 0, cloth: 0, chem: 0, food: 0, fuel: 0, bp: [] });

  class AshenOutpost {
    constructor(game) {
      this.game = game;
      this.active = false;
      this.uiOpen = false;
      this.S = this._load() || defaultState();
      this.objs = []; this.boxes = []; this.stations = []; this.turrets = []; this.spits = [];
      this.cacheMeshes = new Map();
      this.time = 0;
      this.driving = false;
      this.steerer = { steer: (e, c, chosen, dist, sameLevel, dt) => this._steer(e, chosen, dist, sameLevel, dt) };
      this._v1 = new THREE.Vector3();
      this._v2 = new THREE.Vector3();
      this._buildDom();
      window.addEventListener('beforeunload', () => { if (this.active) this.save(); });
    }

    // ------------------------------------------------------------ 저장
    _load() {
      try {
        const s = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (!s) return null;
        const d = defaultState();
        // 멸망 후 세계(v1 · v2) 저장은 무기 · 물자가 달라 판타지에서 새로 시작
        if (s.v !== 3) { d.notice = '세계가 판타지로 바뀌어 1일째부터 새로 시작합니다'; return d; }
        s.stash = Object.assign(d.stash, s.stash || {});
        s.stash.ammo = s.stash.ammo || {};
        s.lv = Object.assign(d.lv, s.lv || {});
        s.garage = Object.assign(d.garage, s.garage || {});
        s.looted = s.looted || d.looted;
        return Object.assign(d, s);
      } catch (e) { return null; }
    }
    save() {
      if (!this.active) { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { /* 무시 */ } return; }
      const g = this.game, S = this.S;
      this._captureStructures();
      S.carry = this.carry;
      if (this.car) { const c = this.car; S.garage.car = { t: c.t, x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.yaw.toFixed(3), hp: Math.round(c.hp), fuel: +c.fuel.toFixed(1), broken: !!c.broken }; }
      if (!g.playerDead) S.pos = { x: +g.playerPos.x.toFixed(2), y: +(g.playerPos.y - g.eyeCur).toFixed(2), z: +g.playerPos.z.toFixed(2), yaw: +g.yaw.toFixed(3) };
      // 총에 장전된 탄도 창고 탄약으로 저장
      const out = JSON.parse(JSON.stringify(S));
      const F = g.fantasy;
      if (F) for (const id in F.loaded) if (F.loaded[id] && FA().RANGED[id]) { const t = FA().RANGED[id].ammo; out.stash.ammo[t] = (out.stash.ammo[t] || 0) + 1; }
      try { localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) { /* 저장 불가 */ }
    }
    neededMap() { return 'forest'; }
    resetSave() { this.S = defaultState(); try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ } }

    // ------------------------------------------------------------ 시작 · 종료
    start() {
      const g = this.game, S = (this.S = this._load() || this.S);
      this.stop();
      this.active = true;
      this.time = 0;
      this.raid = null;
      this.carry = Object.assign(emptyCarry(), S.carry || {});
      g.enemyManager.zsurv = this.steerer;
      g.enemyManager.monsterSound = (e, d, ev) => this._mSound(e, d, ev);
      g.enemyManager.onFaHit = (e, hit, dmg) => {
        if (!FA()) return;
        FA().onMonsterHit(e, hit, dmg, g.playerPos);
        // 맞은 소리 (몬스터마다 · 너무 자주 나지 않게)
        if (e.alive && (e._faHurtCd || 0) < this.time) { e._faHurtCd = this.time + 0.5; const d = Math.hypot(e.group.position.x - g.playerPos.x, e.group.position.z - g.playerPos.z); this._mSound(e, d, /wolf|goblin/.test(e.faType) ? 'death' : 'attack'); }
      };
      this._origKilled = g.enemyManager.onKilled;
      g.enemyManager.onKilled = (e, hit) => { if (this._origKilled) this._origKilled(e, hit); this._onKill(e); };
      g.supplyManager.enabled = false;
      g.builder.noRegen = true;
      g.dom.hud.dataset.mode = 'outpost';
      this.hud.classList.remove('hidden');
      g.maxHp = 150 + (S.lv.med || 0) * 20 - (S.hungry ? 40 : 0);
      g.hp = g.maxHp;
      const sp = window.UrbanFPS.PLAYER_SPAWN;
      this.base = { x: sp.x, z: sp.z - 8 };
      g.map.setModeAtmosphere('outpost');
      this._night = S.clock >= NIGHT_AT;
      g.map.setNightMode(this._night, true);
      // 무장 · 창고 탄약 (탄약 · 치유 물약 · 폭탄 · 갑옷 조각은 창고와 하나로 씀)
      if (g.fantasy) { g.fantasy.clearAll(); g.fantasy.show(true); }
      this._tintMelee(true);
      this._pushBaseItems();
      this._equip(S.loadout);
      g._updateWeaponUI();
      this._buildBase();
      this._buildCaches();
      this._spawnCar();
      this._spawnOutlaws(true);
      this._makeDeathBag();
      // 마지막 위치에서 이어서
      if (S.mapV !== MAP_V) { S.pos = null; S.deathBag = null; if (S.garage.car) S.garage.car = null; S.mapV = MAP_V; this._makeDeathBag(); this._spawnCar(); }
      this._resumed = false;
      if (S.pos && Math.hypot(S.pos.x, S.pos.z) < 430 && Math.hypot(S.pos.x - this.base.x, S.pos.z - this.base.z) > BASE_R) {
        const gy = g.map.getGroundHeightAt(S.pos.x, S.pos.z, (S.pos.y || 0) + 0.5);
        g.playerPos.set(S.pos.x, Math.max(gy, S.pos.y || 0) + 1.72, S.pos.z); g.yaw = S.pos.yaw || 0;
        this._resumed = true;
      }
      this._intro();
    }

    stop() {
      const g = this.game;
      if (!this.active && !this.objs.length) return;
      if (this.active) { if (this.driving) this._exitCar(true); this.save(); }
      this.active = false;
      for (const o of this.objs) g.scene.remove(o);
      for (const h of this.boxes) g.map.removeDynamicBox(h);
      for (const s of this.spits) g.scene.remove(s.mesh);
      for (const m of this.cacheMeshes.values()) g.scene.remove(m);
      if (this.car) g.scene.remove(this.car.mesh);
      if (this.bagMesh) g.scene.remove(this.bagMesh);
      this.objs = []; this.boxes = []; this.stations = []; this.turrets = []; this.spits = [];
      this.cacheMeshes.clear(); this.car = null; this.bagMesh = null;
      this.raid = null;
      if (g.enemyManager.zsurv === this.steerer) g.enemyManager.zsurv = null;
      g.enemyManager.monsterSound = null;
      g.enemyManager.onFaHit = null;
      if (this._origKilled !== undefined) { g.enemyManager.onKilled = this._origKilled; this._origKilled = undefined; }
      g.builder.noRegen = false;
      if (g.fantasy) { g.fantasy.clearAll(); g.fantasy.show(false); }
      if (g.melee) { g.melee.allowed = null; g.melee.exit(); }
      this._tintMelee(false);
      this.hud.classList.add('hidden');
      this._stopEngine();
      this._closeModal(true);
    }

    // ------------------------------------------------------------ 마을
    _buildBase() {
      const g = this.game;
      const st = (id, name, dx, dz, build) => {
        const p = this._freeSpot(this.base.x + dx, this.base.z + dz, 1.4);
        const y = g.map.getGroundHeightAt(p.x, p.z, 0.6);
        const grp = build();
        grp.position.set(p.x, y, p.z);
        grp.rotation.y = Math.atan2(this.base.x - p.x, this.base.z - p.z);
        this._add(grp);
        this.boxes.push(g.map.addDynamicBox(p.x - 0.75, p.x + 0.75, y, y + 1.1, p.z - 0.75, p.z + 0.75));
        this.stations.push({ id, name, x: p.x, y, z: p.z });
      };
      st('bench', '대장간', -4.5, -3.5, () => this._meshBench());
      st('armory', '무기고', 4.5, -3.5, () => this._meshArmory());
      st('bed', '짚 침대', -5, 4.5, () => this._meshBed());
      st('garage', '마구간', 7.5, 6.5, () => this._meshGarage());
      const gs = this.stations.find((s) => s.id === 'garage');
      this.carSpot = this._freeSpot(gs.x + 3.5, gs.z + 3, 2);
      const fp = this._freeSpot(this.base.x, this.base.z, 1);
      const fire = this._meshFire();
      fire.position.set(fp.x, g.map.getGroundHeightAt(fp.x, fp.z, 0.6), fp.z);
      this._add(fire);
      this.fire = fire;
      this._placeTurrets();
      const types = window.UrbanFPS.BUILD_TYPES || [];
      (this.S.structures || []).forEach((s, i) => {
        const idx = types.findIndex((t) => t.id === s.t);
        if (idx >= 0) { try { g.builder.placeRemote(`O-${i}`, idx, { x: s.x, y: s.y, z: s.z, angle: s.a }); } catch (e) { /* 무시 */ } }
      });
      this._syncScrap();
    }

    _placeTurrets() {
      const g = this.game;
      for (const t of this.turrets) g.scene.remove(t.mesh);
      this.turrets = [];
      const n = this.S.lv.turret || 0;
      const offs = [[-9, -9], [9, -9], [9, 9], [-9, 9]];
      for (let i = 0; i < n; i++) {
        const p = this._freeSpot(this.base.x + offs[i][0], this.base.z + offs[i][1], 1.2);
        const y = g.map.getGroundHeightAt(p.x, p.z, 0.6);
        const m = this._meshTurret();
        m.position.set(p.x, y, p.z);
        this._add(m);
        this.turrets.push({ mesh: m, head: m.userData.head, flash: m.userData.flash, x: p.x, y: y + 3.05, z: p.z, cd: R() * 0.5, ft: 0 });
      }
    }

    _captureStructures() {
      const b = this.game.builder;
      this.S.structures = (b.structures || []).filter((s) => s.type && s.pl).map((s) => ({ t: s.type.id, x: +s.pl.x.toFixed(2), y: +s.pl.y.toFixed(2), z: +s.pl.z.toFixed(2), a: +s.pl.angle.toFixed(4) }));
    }

    _syncScrap() {
      const b = this.game.builder;
      b.materials = this.S.stash.scrap;
      this._lastMat = b.materials;
      if (b.active && b._renderPanel) b._renderPanel();
    }

    // 무장 = 1 · 2 · 3번 칸 (근접무기 · 원거리 무기 섞어서). 총 체계에는 보이지 않는 권총 한 자루만 둠
    _equip(ids) {
      const g = this.game;
      if (!g.weapons.weapons.length || g.weapons.weapons[0].id !== 'glock19') {
        g.weapons.weapons = [g.weapons.instantiateWeapon('glock19', 0, 0)];
        g.weapons.currentIndex = 0;
        g.weapons._attachCurrentMesh();
      }
      g.weapons.weapons[0].mag = 0;
      g.weapons.reloading = false;
      const list = (ids && ids.length ? ids : ['sword']).filter((id) => armOf(id));
      this.slots = list.map((id) => ({ id, name: wname(id), melee: armOf(id).type === 'melee' }));
      if (g.fantasy) { g.fantasy.list = list.filter((id) => armOf(id).type === 'ranged'); g.fantasy.setSlots(this.slots); }
      this._selectSlot(Math.min(this.slot || 0, this.slots.length - 1), true);
      g._updateWeaponUI();
    }
    // 근접무기 1인칭 손: 군용 장갑 · 올리브 소매 ↔ 가죽 장갑 · 리넨 소매
    _tintMelee(on) {
      const m = this.game.melee;
      if (!m || !m.models) return;
      const map = { 0x2a2620: 0x5a3a22, 0x5b5a45: 0x4a5a6e };
      for (const md of m.models) md.traverse((o) => {
        if (!o.isMesh || !o.material || !o.material.color) return;
        const mt = o.material;
        if (mt.userData.faOrig === undefined) { const h = mt.color.getHex(); if (!(h in map)) return; mt.userData.faOrig = h; }
        mt.color.setHex(on ? map[mt.userData.faOrig] : mt.userData.faOrig);
      });
    }
    _selectSlot(i, quiet) {
      const g = this.game, sl = this.slots && this.slots[i];
      if (!sl) return;
      this.slot = i;
      if (g.builder.active && g._exitBuild) g._exitBuild();
      if (g.binoc && g.binoc.active && g._exitBinoc) g._exitBinoc();
      if (sl.melee) {
        if (g.fantasy) g.fantasy.exit();
        const mi = meleeIdx(sl.id);
        g.melee.allowed = [mi];
        g.melee.idx = mi;
        g.melee.active = true;
        g.melee._equip();
      } else {
        g.melee.exit();
        if (g.fantasy) g.fantasy.equip(sl.id);
      }
      if (g.fantasy) g.fantasy._hudTick(true);
    }

    // 가방(치유 물약 · 폭탄 · 갑옷 조각 · 탄약) = 창고
    _pullBaseItems() { const g = this.game, s = this.S.stash; s.meds = g.bag.medkits; s.plates = g.bag.plates; s.frag = g.fragCount; }
    _pushBaseItems() {
      const g = this.game, s = this.S.stash;
      g.bag.medkits = s.meds; g.bag.plates = s.plates; g.fragCount = s.frag; g.smokeCount = 0;
      g.bag.ammo = s.ammo; g.weapons.ammoPool = s.ammo;
      g._updateWeaponUI();
    }
    _unloadToStash() {
      const g = this.game, a = this.S.stash.ammo;
      void a; void g; // 총 탄창은 쓰지 않음 (판타지 무기는 창고 화살 · 납탄을 바로 씀)
    }

    // ------------------------------------------------------------ 보물 상자 (맵 전체 · 하루마다 다시 참)
    _buildCaches() {
      const map = this.game.map;
      this.caches = [];
      (map.itemSpawnSpots || []).forEach((s, i) => {
        if (Math.hypot(s.x - this.base.x, s.z - this.base.z) < 40) return;
        const d = map.fDanger ? map.fDanger(s.x, s.z) : 2;
        const y = map.getGroundHeightAt(s.x, s.z, (s.y || 0) + 0.4);
        this.caches.push({ id: i, x: s.x, y, z: s.z, d: Math.max(1, d), mil: d >= 5 || (i % 3 === 0 && d >= 2), rot: (i * 2.39) % 6.28 });
      });
      if (this.S.looted.day !== this.S.day) this.S.looted = { day: this.S.day, ids: [] };
      this._lootedSet = new Set(this.S.looted.ids);
    }

    _streamCaches() {
      const g = this.game, pp = g.playerPos;
      const all = this.caches.concat(this.drops || []);
      for (const c of all) {
        const near = Math.abs(c.x - pp.x) < 90 && Math.abs(c.z - pp.z) < 90;
        const key = c.drop ? c.drop : c.id;
        const has = this.cacheMeshes.get(key);
        const done = c.drop ? c.done : this._lootedSet.has(c.id);
        if (near && !has) {
          const m = this._meshCache(c.mil);
          m.position.set(c.x, c.y, c.z); m.rotation.y = c.rot || 0;
          if (done) this._openCacheMesh(m);
          g.scene.add(m); this.cacheMeshes.set(key, m);
        } else if (!near && has) { g.scene.remove(has); this.cacheMeshes.delete(key); }
      }
    }
    _openCacheMesh(m) { if (m.userData.lid) m.userData.lid.rotation.x = -1.9; if (m.userData.tag) m.userData.tag.visible = false; }

    carried() { const c = this.carry; return c ? RES_KEYS.reduce((a, k) => a + (c[k] || 0), 0) : 0; }
    cap() { return PACK_CAP[this.S.lv.pack || 1] || 40; }

    _loot(c) {
      const g = this.game, d = c.d || 1;
      if (c.drop) c.done = true; else { this._lootedSet.add(c.id); this.S.looted.ids.push(c.id); }
      const m = this.cacheMeshes.get(c.drop ? c.drop : c.id);
      if (m) this._openCacheMesh(m);
      const got = {};
      const n = 2 + Math.floor(R() * 3) + d + (c.mil ? 3 : 0);
      let full = false;
      for (let i = 0; i < n; i++) {
        if (this.carried() >= this.cap()) { full = true; break; }
        const r = R();
        const pParts = 0.1 + d * 0.03 + (c.mil ? 0.1 : 0);
        const k = r < 0.38 ? 'scrap' : r < 0.38 + pParts ? 'parts' : r < 0.52 + pParts ? 'cloth' : r < 0.66 + pParts ? 'chem' : r < 0.86 + pParts * 0.5 ? 'food' : 'fuel';
        const q = k === 'scrap' ? 2 + Math.floor(R() * 3) : k === 'fuel' ? 5 : 1;
        const add = Math.min(q, this.cap() - this.carried());
        this.carry[k] += add; got[k] = (got[k] || 0) + add;
      }
      const parts = Object.keys(got).map((k) => `${RES[k]} +${got[k]}`);
      if (R() < 0.35 + (c.mil ? 0.35 : 0)) {
        // 화살은 늘 · 납탄은 화승총이 있을 때만
        const t = this.S.unlocked.includes('musket') && R() < 0.35 ? 'ball' : 'arrow';
        const k = t === 'ball' ? 3 + Math.floor(R() * 5) : 6 + Math.floor(R() * 10);
        g.bag.ammo[t] = (g.bag.ammo[t] || 0) + k; parts.push(`${ammoLabel(t)} ${k}개`);
      }
      if (R() < 0.1 + (c.mil ? 0.12 : 0)) { g.bag.medkits += 1; parts.push('치유 물약 1'); }
      if (R() < (c.mil ? 0.05 : 0.012) * d) {
        const locked = ARMS.filter((a) => a.cost && !this.S.unlocked.includes(a.id) && !this.carry.bp.includes(a.id));
        if (locked.length) { const a = locked[Math.floor(R() * Math.min(locked.length, 2 + d))]; this.carry.bp.push(a.id); parts.push(`📜 ${wname(a.id)} 설계도`); }
      }
      g.audio.playPickupChime();
      g._addKillfeed(`[수색] ${parts.length ? parts.join(' · ') : '빈 상자'}${full ? ' — 가방이 가득 찼습니다' : ''}`, 'supply');
      if (full) g._showBanner(`가방이 가득 찼습니다 (${this.carried()}/${this.cap()}) — 마을로 돌아가 창고에 넣으세요`, 2);
      g._updateWeaponUI();
    }

    _deposit() {
      const g = this.game, S = this.S;
      const got = {};
      for (const k of RES_KEYS) { if (this.carry[k]) { S.stash[k] += this.carry[k]; got[k] = this.carry[k]; this.carry[k] = 0; } }
      const bp = this.carry.bp.splice(0);
      for (const id of bp) if (!S.unlocked.includes(id)) S.unlocked.push(id);
      this._syncScrap();
      g.audio.playPickupChime();
      g._addKillfeed(`[창고] ${this._costText(got, true)}${bp.length ? ` · 설계도 해금: ${bp.map(wname).join(', ')}` : ''}`, 'supply');
      g._showBanner(`마을 귀환 — 가방 물건을 창고에 넣었습니다${bp.length ? ' · 새 무기 설계도 해금!' : ''}`, 2.2);
      this.save();
    }

    // ------------------------------------------------------------ 유품 가방
    _makeDeathBag() {
      const g = this.game;
      if (this.bagMesh) { g.scene.remove(this.bagMesh); this.bagMesh = null; }
      const B = this.S.deathBag;
      if (!B) return;
      const grp = new THREE.Group();
      this._box(grp, 0.5, 0.55, 0.32, this._m(0x3e4a2e, 0.9), 0, 0.28, 0);
      this._box(grp, 0.4, 0.2, 0.08, this._m(0x2e3822, 0.9), 0, 0.3, 0.2);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 12, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      glow.position.y = 6; grp.add(glow);
      const L = this._label('유품 가방', '#ffd23a'); L.position.y = 1.1; grp.add(L);
      grp.position.set(B.x, B.y, B.z);
      g.scene.add(grp);
      this.bagMesh = grp;
    }

    // ------------------------------------------------------------ 오크 요새
    _spawnOutlaws(initial) {
      const g = this.game, em = g.enemyManager, D = g.map.fDen;
      if (!D || !D.guards || !em._spawnRealZombie) return;
      const alive = em.enemies.filter((e) => e.alive && e.outlaw).length;
      const want = 12 - alive;
      if (want <= 0) return;
      if (!initial && Math.hypot(g.playerPos.x - D.x, g.playerPos.z - D.z) < 130) return; // 보는 앞에서 생마을 않게
      const kinds = ['orc', 'orc', 'orcArcher', 'orc', 'goblin', 'orcArcher', 'orc', 'goblin', 'orc', 'orcArcher', 'orc', 'goblin'];
      const spots = D.guards.slice().sort(() => R() - 0.5);
      for (let i = 0; i < want; i++) {
        const s = spots[i % spots.length];
        const x = s.x + (R() - 0.5) * 2, z = s.z + (R() - 0.5) * 2;
        const y = g.map.getGroundHeightAt(x, z, 0.5) + 0.16;
        const e = this._spawnMonster(x, y, z, kinds[(alive + i) % kinds.length], false, 4);
        if (!e) continue;
        e.outlaw = true; e.guard = true;
        e.home = { x, z }; e.homeLeash = 14 + R() * 10;
      }
    }

    // 동굴 끝 트롤 · 광산 끝 거미 여왕 (하루 한 번)
    _mSound(e, d, ev) { if (FA() && e) FA().monsterSound(this.game.audio, e.faType, d, ev); }

    _bosses(dt) {
      this._bossT = (this._bossT || 0) - dt;
      if (this._bossT > 0 || this.raid) return;
      this._bossT = 1;
      const g = this.game, map = g.map, S = this.S, pp = g.playerPos;
      S.boss = S.boss || {};
      for (const T of map._fTunnels || []) {
        const key = T.style;
        const bx = T.x + T.dir * (T.len + (T.style === 'mine' ? 6 : 8)), bz = T.z;
        if (S.boss[key] === S.day) continue;
        if (this.bossE && this.bossE[key] && this.bossE[key].alive) continue;
        if (Math.hypot(pp.x - bx, pp.z - bz) > 34 || Math.abs(pp.y - 1.7 - T.F) > 5) continue;
        const e = this._spawnMonster(bx, T.F + 0.16, bz, key === 'mine' ? 'queen' : 'troll', false, 5);
        if (!e) continue;
        e.faBoss = key; e.outlaw = true; e.guard = true; e.home = { x: bx, z: bz }; e.homeLeash = 30;
        e.maxHp = e.hp = key === 'mine' ? 2600 : 4000;
        if (key !== 'mine') { e.meleeDmg = [32, 45]; e.meleeRange = 3.4; e.meleeCd = 1.8; e.speed = 2.8; }
        else { e.meleeRange = 3.2; e.speed = 3.2; }
        e.noFlinch = true;
        e.tag = key === 'mine' ? '거미 여왕' : '동굴 트롤';
        this.bossE = this.bossE || {}; this.bossE[key] = e;
        const Z = e.z || (e.z = this._zState()); Z.state = 'chase'; Z.lastSeen = this.time; Z.tx = pp.x; Z.tz = pp.z;
        g._showBanner(`⚠ ${e.tag}이(가) 깨어났습니다!`, 2.5);
        this._mSound(e, 10, 'alert');
      }
    }

    // 몬스터 하나 생성: 사람형(고블린 · 오크 · 해골 · 구울 · 트롤) 또는 짐승(늑대 · 거미)
    _spawnMonster(x, y, z, type, raid, d) {
      const em = this.game.enemyManager, F = FA();
      if (!F || !em._spawnRealZombie) return null;
      const T = F.TYPES[type], B = F.BEASTS[type];
      const e = em._spawnRealZombie(x, y, z, (T || B).role);
      if (!e) return null;
      e.realZ = true;
      if (T) F.skinMonster(e, type); else F.makeBeast(e, type);
      const mul = raid ? 1 + Math.min(1.2, (this.S.day - 1) * 0.06) : 1 + (Math.min(5, d || 1) - 1) * 0.1;
      if (e.maxHp) { e.maxHp = Math.round(e.maxHp * mul); e.hp = e.maxHp; }
      if (raid) e.raidZ = true;
      return e;
    }

    _onKill(e) {
      if (!this.active || !e) return;
      if (e.faBoss) {
        this.S.boss = this.S.boss || {}; this.S.boss[e.faBoss] = this.S.day;
        const p = e.group.position;
        this.drops = this.drops || [];
        for (let k = 0; k < 3; k++) this.drops.push({ drop: 'b' + (this._dropN = (this._dropN || 0) + 1), x: p.x + (k - 1) * 1.4, y: this.game.map.getGroundHeightAt(p.x, p.z, p.y + 0.5), z: p.z + 1, d: 5, mil: true, done: false, rot: R() * 6 });
        this.game._showBanner(`🏆 ${e.tag} 처치! 보물 상자 3개가 남았습니다`, 3);
        this.game.score += 2000;
        this.save();
        return;
      }
      if (e.outlaw) {
        // 오크 시체에서 전리품 상자
        const p = e.group.position;
        this.drops = this.drops || [];
        this.drops.push({ drop: 'k' + (this._dropN = (this._dropN || 0) + 1), x: p.x, y: this.game.map.getGroundHeightAt(p.x, p.z, p.y + 0.5), z: p.z, d: 5, mil: true, done: false, rot: R() * 6 });
      }
    }

    // ------------------------------------------------------------ 몬스터 (플레이어 주변에만 유지)
    _population(dt) {
      this._popT = (this._popT || 0) - dt;
      if (this._popT > 0) return;
      this._popT = 1.2;
      const g = this.game, em = g.enemyManager, map = g.map, pp = g.playerPos;
      // 멀리 떨어진(추적 중이 아닌) 몬스터는 정리
      em.pruneWhere((e) => e.kind === 'zombie' && !e.raidZ && !e.outlaw && !(e.z && e.z.state === 'chase') && Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) > 200);
      if (this.raid) return;
      const d = map.fDanger ? map.fDanger(pp.x, pp.z) : 2;
      const night = this._night;
      const base = [3, 10, 15, 20, 28, 8][d] || 12;
      const target = Math.min(42, Math.round(base * (night ? 1.45 : 1)));
      let near = 0;
      for (const e of em.enemies) if (e.alive && e.kind === 'zombie' && !e.raidZ && Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) < 160) near++;
      for (let k = 0; k < 3 && near < target; k++) {
        const p = this._ring(pp.x, pp.z, 60, 120);
        if (!p) continue;
        const pd = map.fDanger ? map.fDanger(p.x, p.z) : 2;
        if (pd === 0 || pd === 5) continue;
        if (Math.hypot(p.x - this.base.x, p.z - this.base.z) < 55) continue;
        this._spawnMutant(p.x, map.getGroundHeightAt(p.x, p.z, 0.4) + 0.16, p.z, pd + (night ? 1 : 0), false);
        near++;
      }
    }

    // 장소 · 밤낮에 따라 나오는 몬스터
    _pickType(x, z, d, raid) {
      const map = this.game.map, r = R(), night = this._night;
      const inR = (o) => o && Math.abs(x - o.x) < o.w / 2 + 10 && Math.abs(z - o.z) < o.d / 2 + 10;
      const near = (o, rad) => o && Math.hypot(x - o.x, z - o.z) < rad;
      const pick = (tbl) => { let t = R() * tbl.reduce((a, b) => a + b[1], 0); for (const [k, w] of tbl) { if ((t -= w) <= 0) return k; } return tbl[0][0]; };
      if (raid) return pick([['skeleton', 4], ['ghoul', 2], ['goblin', 3], ['wolf', 2], ['orc', d >= 3 ? 1.5 : 0.3], ['direwolf', d >= 4 ? 1 : 0]]);
      if (inR(map.fRuins)) return pick([['skeleton', 4], ['ghoul', night ? 3 : 1.5], ['goblin', 2], ['orcArcher', 0.6], ['orc', 0.5]]);
      if (near(map.fQuarry, (map.fQuarry && map.fQuarry.r + 20) || 0)) return pick([['goblin', 5], ['spider', 2], ['orc', 0.8]]);
      if (near(map.fCave, 45)) return pick([['spider', 4], ['skeleton', 2], ['goblin', 1]]);
      if (night) return pick([['skeleton', 3], ['ghoul', 2], ['wolf', 2], ['direwolf', d >= 3 ? 1 : 0.2], ['goblin', 1]]);
      return pick([['wolf', 3], ['goblin', 3], ['spider', d >= 2 ? 1 : 0.2], ['orc', d >= 3 ? 1 : 0], ['direwolf', d >= 4 ? 0.8 : 0], ['skeleton', d >= 3 ? 0.8 : 0]]);
    }

    _spawnMutant(x, y, z, d, raid) {
      return this._spawnMonster(x, y, z, this._pickType(x, z, d, raid), raid, d);
    }

    // ------------------------------------------------------------ 하루 · 시간
    _clockTick(dt) {
      const S = this.S, g = this.game;
      S.clock += dt;
      if (S.clock >= DAY_LEN) this._newDay(false);
      const night = S.clock >= NIGHT_AT;
      if (night !== this._night) {
        this._night = night;
        g.map.setNightMode(night, false);
        if (night) {
          g._showBanner(`🌙 ${S.day}일째 밤 — 몬스터가 많아지고 사나워집니다`, 3);
          if (S.day >= S.nextRaid && !this.raid) {
            if (this._atBase()) this._startRaid();
            else {
              // 마을를 비운 채 습격 → 창고 일부를 잃음
              const loss = {};
              for (const k of ['scrap', 'food', 'chem']) { const q = Math.floor(S.stash[k] * 0.15); S.stash[k] -= q; if (q) loss[k] = q; }
              S.nextRaid = S.day + 3;
              this._syncScrap();
              g._addKillfeed(`[습격] 비어 있던 마을를 몬스터가 휩쓸었습니다 — 잃은 물자: ${this._costText(loss, true)}`, 'headshot');
              g._showBanner('⚠ 마을를 비운 사이 습격당했습니다!', 3);
            }
          }
        }
      }
    }
    clockText() { const c = this.S.clock; const t = c < NIGHT_AT ? 6 + c / NIGHT_AT * 12 : 18 + (c - NIGHT_AT) / (DAY_LEN - NIGHT_AT) * 12; const h = Math.floor(t) % 24, m = Math.floor((t % 1) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }

    _newDay(slept) {
      const g = this.game, S = this.S;
      if (S.stash.food > 0) { S.stash.food--; S.hungry = false; } else S.hungry = true;
      S.stash.food += S.lv.farm || 0;
      S.day++;
      S.clock = MORNING;
      S.looted = { day: S.day, ids: [] };
      this._lootedSet = new Set();
      for (const m of this.cacheMeshes.values()) g.scene.remove(m);
      this.cacheMeshes.clear();
      this.drops = (this.drops || []).filter((d) => !d.done);
      g.maxHp = 150 + (S.lv.med || 0) * 20 - (S.hungry ? 40 : 0);
      if (slept) { g.hp = g.maxHp; g.armor = Math.max(g.armor, 25); }
      g.hp = Math.min(g.hp, g.maxHp);
      this._spawnOutlaws(false);
      if (this._night) { this._night = false; g.map.setNightMode(false, !!slept); }
      g._showBanner(`☀ ${S.day}일째 아침 — 숲의 보물 상자가 다시 찼습니다${S.hungry ? ' · 배가 고픕니다 (최대 체력 -40)' : ''} · 습격까지 ${Math.max(0, S.nextRaid - S.day)}일`, 3.2);
      this.save();
    }

    _atBase() { const pp = this.game.playerPos; return Math.hypot(pp.x - this.base.x, pp.z - this.base.z) < BASE_R + 18; }

    // ------------------------------------------------------------ 매 프레임
    update(dt) {
      if (!this.active) return;
      const g = this.game;
      this.time += dt;
      if (!this.uiOpen) this._clockTick(dt);
      if (g.builder.materials !== this._lastMat) { this.S.stash.scrap = Math.max(0, g.builder.materials); this._lastMat = g.builder.materials; }
      this._pullBaseItems();
      if (this.fire) { const f = this.fire.userData; f.light.intensity = 1.6 + Math.sin(this.time * 13) * 0.25 + Math.sin(this.time * 7.3) * 0.2; f.flame.scale.y = 1 + Math.sin(this.time * 11) * 0.12; }
      this._updateTurrets(dt);
      if (this.raid) this._updateRaid(dt);
      this._population(dt);
      this._streamT = (this._streamT || 0) - dt;
      if (this._streamT <= 0) { this._streamT = 0.5; this._streamCaches(); }
      if (this.carried() > 0 && this._atBaseCore()) this._deposit();
      if (this.car && !this.driving) this._idleCar(dt);
      this._updateSpits(dt);
      if (FA()) FA().animateBeasts(g.enemyManager.enemies, dt);
      this._bosses(dt);
      // 손이 비면(망치 · 쌍안경을 내려놓은 뒤) 마지막 무장 칸을 다시 듦
      if (!this.driving && !this.uiOpen && !g.playerDead && !g.builder.active && !g.melee.active && g.fantasy && !g.fantasy.active && !(g.binoc && g.binoc.active) && !g.mountedM2) this._selectSlot(this.slot || 0, true);
      this._saveT = (this._saveT || 30) - dt;
      if (this._saveT <= 0) { this._saveT = 30; this.save(); }
      this._hudTick(dt);
    }
    _atBaseCore() { const pp = this.game.playerPos; return Math.hypot(pp.x - this.base.x, pp.z - this.base.z) < BASE_R && !this.game.playerDead; }

    // F 상호작용. 처리했으면 true
    interact(dt) {
      const g = this.game;
      if (!this.active || this.uiOpen || g.playerDead) return false;
      const pp = g.playerPos, feet = pp.y - g.eyeCur;
      const prompt = (txt, key = 'F') => { g.dom.interactPrompt.classList.remove('hidden'); g.dom.interactKey.textContent = key; g.dom.interactText.textContent = txt; };
      const pressed = () => { if (g.justPressedInteract) { g.justPressedInteract = false; return true; } return false; };
      if (this.driving) {
        prompt(`${VEH[this.car.t].name}에서 내리기`);
        if (pressed()) this._exitCar();
        return true;
      }
      // 시설
      let best = null, bd = 2.6;
      for (const s of this.stations) { const q = Math.hypot(s.x - pp.x, s.z - pp.z); if (q < bd && Math.abs(feet - s.y) < 1.5) { bd = q; best = s; } }
      if (best) {
        prompt(best.name + (best.id === 'bed' ? ' — 아침까지 자기' : best.id === 'garage' ? ' — 말 · 마차 · 먹이 · 치료' : ''));
        if (pressed()) this.openStation(best.id);
        return true;
      }
      // 탈것 타기
      if (this.car && Math.hypot(this.car.x - pp.x, this.car.z - pp.z) < VEH[this.car.t].r + 1.6) {
        const c = this.car;
        if (c.broken) prompt(`${VEH[c.t].name} — 다쳐서 못 탐 (마구간에서 치료)`, '…');
        else if (c.fuel <= 0) prompt(`${VEH[c.t].name} — 지쳐서 못 달림 (마구간에서 건초 먹이기)`, '…');
        else { prompt(`${VEH[c.t].name} 타기 · 건초 ${Math.round(c.fuel)}단`); if (pressed()) this._enterCar(); }
        return true;
      }
      // 유품 가방
      const B = this.S.deathBag;
      if (B && Math.hypot(B.x - pp.x, B.z - pp.z) < 2 && Math.abs(feet - B.y) < 1.5) {
        prompt('유품 가방 회수');
        if (pressed()) {
          for (const k of RES_KEYS) this.carry[k] += B.carry[k] || 0;
          for (const id of B.carry.bp || []) if (!this.carry.bp.includes(id)) this.carry.bp.push(id);
          this.S.deathBag = null; this._makeDeathBag();
          g.audio.playPickupChime();
          g._showBanner('유품 가방을 되찾았습니다!', 1.8);
          this.save();
        }
        return true;
      }
      // 보물 상자: F 길게
      let c = null, cd = 1.9;
      for (const k of this.caches.concat(this.drops || [])) {
        if (Math.abs(k.x - pp.x) > 2 || Math.abs(k.z - pp.z) > 2) continue;
        if (k.drop ? k.done : this._lootedSet.has(k.id)) continue;
        const q = Math.hypot(k.x - pp.x, k.z - pp.z);
        if (q < cd && Math.abs(feet - k.y) < 1.3) { cd = q; c = k; }
      }
      if (!c) { this.searchT = 0; return false; }
      if (g.keys['KeyF']) {
        this.searchT = (this.searchT || 0) + (dt || 0.016);
        const T = c.mil ? 2.2 : 1.5;
        prompt(`뒤지는 중… ${Math.min(100, Math.round(this.searchT / T * 100))}%`);
        if (this.searchT >= T) { this.searchT = 0; this._loot(c); }
      } else {
        this.searchT = 0;
        prompt((c.drop ? '오크 전리품' : c.mil ? '쇠테 보물 상자' : '보물 상자') + ' 뒤지기 (길게)');
      }
      g.justPressedInteract = false;
      return true;
    }

    // 죽음 (game.triggerGameOver 에서 호출)
    onDeath() {
      const g = this.game, S = this.S;
      if (this.driving) this._exitCar(true);
      g.state = 'gameover';
      g.dom.hud.classList.add('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
      const pp = g.playerPos;
      let html = '';
      if (this.raid) {
        const loss = {};
        for (const k of ['scrap', 'food', 'chem']) { const q = Math.floor(S.stash[k] * 0.3); S.stash[k] -= q; if (q) loss[k] = q; }
        this.raid = null;
        g.enemyManager.pruneWhere((e) => e.raidZ);
        S.nextRaid = S.day + 3;
        this._syncScrap();
        html += `<p>몬스터가 마을를 휩쓸고 지나갔습니다.</p><p class="op-bad">빼앗긴 물자: ${this._costText(loss, true)}</p>`;
      }
      const n = this.carried() + this.carry.bp.length;
      if (n > 0) {
        S.deathBag = { x: pp.x, y: g._groundAt(pp.x, pp.z, pp.y - 1), z: pp.z, carry: JSON.parse(JSON.stringify(this.carry)) };
        this.carry = emptyCarry();
        html += `<p class="op-bad">가방(물건 ${n}개)을 쓰러진 자리에 떨어뜨렸습니다 — 노란 빛기둥의 <b>유품 가방</b>을 다시 쓰러지기 전에 되찾으세요.</p>`;
      } else if (S.deathBag) html += '<p class="op-dim">이전 유품 가방은 아직 그 자리에 있습니다.</p>';
      this._makeDeathBag();
      S.pos = null;
      this.save();
      this._showModal('쓰러졌습니다…', `<p>동료가 당신을 마을로 끌고 왔습니다. 침대에서 깨어납니다.</p>${html}`, [{ label: '마을에서 깨어나기', act: () => this._respawn() }]);
    }

    _respawn() {
      const g = this.game;
      const bed = this.stations.find((s) => s.id === 'bed') || this.base;
      const p = this._freeSpot(bed.x + 1.8, bed.z + 1.8, 0.6);
      g.playerPos.set(p.x, g.map.getGroundHeightAt(p.x, p.z, 0.5) + 1.72, p.z);
      g.state = 'playing';
      g.playerDead = false; g.playerDowned = false; g.deathCam = null; g.downAnim = 0;
      g.eyeCur = 1.72; g.stance = 'stand'; g.velocityY = 0; g.isGrounded = true; g.leanHold = 0; g.leanValue = 0;
      g.pitch = 0; g.camera.rotation.z = 0;
      g.hp = g.maxHp; g.armor = 25; g.stamina = g.staminaMax || 100; g.exhausted = false;
      g.hitTint = 0; g.hitPulse = 0; g.damageFlashTimer = 0;
      g.dom.downedOverlay.classList.add('hidden');
      g.dom.hud.classList.remove('hidden');
      g.enemyManager.pruneWhere((e) => e.kind === 'zombie' && Math.hypot(e.group.position.x - this.base.x, e.group.position.z - this.base.z) < 70);
      this._closeModal();
    }

    // ------------------------------------------------------------ 습격
    _startRaid() {
      const g = this.game, S = this.S;
      const waves = Math.min(6, 2 + Math.floor(S.day / 6));
      this.raid = { wave: 0, waves, left: 0, t: 4, spawnT: 0 };
      g.audio.playScreech(30);
      g._showBanner(`🌑 ${S.day}일째 밤 — 몬스터 습격! (${waves}차례) 마을를 지키세요`, 4);
      g._addKillfeed('[습격] 사방에서 비명이 들립니다 — 방벽 · 화살탑 · 모든 화력으로 버티세요', 'headshot');
    }

    _raidAlive() { let n = 0; for (const e of this.game.enemyManager.enemies) if (e.alive && e.raidZ) n++; return n; }

    _updateRaid(dt) {
      const g = this.game, Rd = this.raid, S = this.S;
      if (Rd.left > 0) {
        Rd.spawnT -= dt;
        if (Rd.spawnT <= 0) {
          Rd.spawnT = 1.1;
          for (let i = 0; i < 3 && Rd.left > 0; i++) {
            const p = this._ring(this.base.x, this.base.z, 55, 85);
            if (p) this._spawnMutant(p.x, g.map.getGroundHeightAt(p.x, p.z, 0.4) + 0.16, p.z, Math.min(5, 1 + Math.floor(S.day / 3)), true);
            Rd.left--;
          }
        }
        return;
      }
      if (this._raidAlive() > 0) return;
      Rd.t -= dt;
      if (Rd.t > 0) return;
      if (Rd.wave >= Rd.waves) { this._endRaid(); return; }
      Rd.wave++;
      Rd.left = Math.min(32, Math.round(6 + S.day * 1.2 + Rd.wave * 3));
      Rd.t = 7;
      g._showBanner(`습격 ${Rd.wave}/${Rd.waves}차 — 몬스터 ${Rd.left}마리 접근`, 2.2);
    }

    _endRaid() {
      const g = this.game, S = this.S;
      this.raid = null;
      const rw = { scrap: 15 + S.day * 4, parts: 1 + Math.floor(S.day / 3) };
      S.stash.scrap += rw.scrap; S.stash.parts += rw.parts;
      S.nextRaid = S.day + 3;
      this._syncScrap();
      g._showBanner(`습격을 막아냈습니다! 잔해에서 ${this._costText(rw, true)} 회수`, 4);
      this.save();
    }

    _updateTurrets(dt) {
      const g = this.game, em = g.enemyManager;
      for (const t of this.turrets) {
        t.cd -= dt;
        if (t.ft > 0) { t.ft -= dt; if (t.ft <= 0) t.flash.visible = false; }
        if (t.cd <= 0 || !t.tgt || !t.tgt.alive) {
          let best = null, bd = 26;
          for (const e of em.enemies) {
            if (!e.alive || e.outlaw) continue;
            const p = e.group.position;
            const q = Math.hypot(p.x - t.x, p.z - t.z);
            if (q < bd) { this._v1.set(t.x, t.y, t.z); this._v2.set(p.x, p.y + 1.2, p.z); if (!g.map.isSegmentBlocked(this._v1, this._v2)) { bd = q; best = e; } }
          }
          t.tgt = best;
        }
        const e = t.tgt;
        if (!e || !e.alive) continue;
        const p = e.group.position;
        const want = Math.atan2(p.x - t.x, p.z - t.z);
        t.head.rotation.y += Math.atan2(Math.sin(want - t.head.rotation.y), Math.cos(want - t.head.rotation.y)) * Math.min(1, dt * 8);
        if (t.cd <= 0) {
          t.cd = 0.45;
          t.flash.visible = true; t.ft = 0.05;
          t.cd = 1.1;
          em.damageEnemy(e, 34 + R() * 12, { zone: 'body' });
          const A = g.audio, dd = Math.hypot(t.x - g.playerPos.x, t.z - g.playerPos.z);
          if (A.ctx && A._burst) { const vol = Math.max(0.02, 0.22 - dd / 150); A._tone(A.ctx.currentTime, 140, 0.2, vol, 'triangle', 70); A._burst(A.ctx.currentTime, 'bandpass', 2000, 1.5, 0.08, vol); }
          if (FA()) { const a = FA().arrowMesh(0.9); a.position.set(t.x, t.y + 0.1, t.z); a.lookAt(p.x, p.y + 1, p.z); a.rotateY(Math.PI); g.scene.add(a); this.spits.push({ mesh: a, v: new THREE.Vector3(0, 0, 0), life: 0.08, kind: 'fx' }); }
        }
      }
    }

    // ------------------------------------------------------------ 탈것
    _spawnCar() {
      const g = this.game, G = this.S.garage;
      if (this.car) { g.scene.remove(this.car.mesh); this.car = null; }
      if (!G.active || !VEH[G.active]) return;
      const V = VEH[G.active];
      const saved = G.car && G.car.t === G.active ? G.car : null;
      const x = saved ? saved.x : this.carSpot.x, z = saved ? saved.z : this.carSpot.z;
      const mesh = this._meshVehicle(G.active);
      g.scene.add(mesh);
      this.car = { t: G.active, x, z, y: g.map.getGroundHeightAt(x, z, 1), yaw: saved ? saved.yaw : Math.PI, v: 0, hp: saved ? saved.hp : V.hp, fuel: saved ? saved.fuel : Math.min(20, V.tank), broken: saved ? !!saved.broken : false, mesh, wheels: mesh.userData.wheels, spin: 0, steer: 0 };
      this._placeCarMesh();
    }
    _placeCarMesh() {
      const c = this.car;
      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.rotation.order = 'YXZ';
      c.mesh.rotation.set(c.pitch || 0, c.yaw, c.roll || 0);
    }
    _idleCar() { /* 세워 둔 탈것: 움직이지 않음 */ }

    _enterCar() {
      const g = this.game, c = this.car;
      if (g.builder.active && g.builder.exit) g.builder.exit();
      this.driving = true;
      if (c.mesh.userData.rider) c.mesh.userData.rider.visible = true;
      c.v = 0;
      g.yaw = c.yaw;
      g.pitch = -0.12;
      g.weapons.isAds = false;
      g.stance = 'stand';
      this._startEngine();
      g._showBanner(`${VEH[c.t].name} — [W/S] 가속·후진 · [A/D] 조향 · [Space] 브레이크 · 마우스로 둘러보기 · [F] 내리기`, 3);
    }

    _exitCar(silent) {
      const g = this.game, c = this.car;
      this.driving = false;
      this._stopEngine();
      if (!c) return;
      if (c.mesh.userData.rider) c.mesh.userData.rider.visible = false;
      c.v = 0;
      const side = [[Math.cos(c.yaw), -Math.sin(c.yaw)], [-Math.cos(c.yaw), Math.sin(c.yaw)], [Math.sin(c.yaw), Math.cos(c.yaw)]];
      let p = null;
      for (const [sx, sz] of side) { const px = c.x + sx * (VEH[c.t].r + 1.2), pz = c.z + sz * (VEH[c.t].r + 1.2); if (!g.map.isNavFree || g.map.isNavFree(px, pz)) { p = { x: px, z: pz }; break; } }
      if (!p) p = { x: c.x + side[0][0] * 2.5, z: c.z + side[0][1] * 2.5 };
      g.playerPos.set(p.x, g.map.getGroundHeightAt(p.x, p.z, c.y + 1) + 1.72, p.z);
      g.velocityY = 0; g.isGrounded = true;
      g.yaw = c.yaw; g.pitch = 0;
      g.camera.rotation.z = 0;
      g.weapons.weaponRoot.visible = true;
      if (!silent) this.save();
    }

    absorb(dmg) {
      const c = this.car;
      if (!this.driving || !c) return dmg;
      const V = VEH[c.t];
      c.hp -= dmg * (1 - V.armor) * 1.2;
      if (c.hp <= 0) this._wreck();
      return Math.max(1, Math.round(dmg * V.armor));
    }

    _wreck() {
      const g = this.game, c = this.car;
      c.hp = 0; c.broken = true;
      g.audio.playExplosion && g.audio.playExplosion(0);
      this._exitCar(true);
      g._onPlayerHit(25, new THREE.Vector3(c.x, c.y, c.z));
      // 부서진 탈것은 마구간으로 돌아감 (치료 필요)
      c.x = this.carSpot.x; c.z = this.carSpot.z; c.y = g.map.getGroundHeightAt(c.x, c.z, 1); c.yaw = Math.PI;
      this._placeCarMesh();
      g._showBanner(`🐴 ${VEH[c.t].name}이(가) 쓰러졌습니다 — 마구간으로 돌아감 (치료 필요)`, 3);
      this.save();
    }

    // _updatePlayer 대신 운전 (game.js 에서 호출)
    updateDrive(dt) {
      const g = this.game, c = this.car, V = VEH[c.t], map = g.map, K = g.keys;
      g.mouseDownLeft = false;
      g.weapons.isAds = false;
      g.weapons.weaponRoot.visible = false;
      let thr = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0);
      if (c.fuel <= 0) { thr = 0; if (!this._fuelWarn) { this._fuelWarn = true; g._showBanner('건초가 떨어졌습니다 — 내려서 걸어가세요', 2); } } else this._fuelWarn = false;
      const brake = !!K.Space;
      if (thr > 0) c.v += (c.v < 0 ? V.accel * 2 : V.accel) * dt;
      else if (thr < 0) c.v -= (c.v > 0 ? V.accel * 2 : V.accel * 0.6) * dt;
      else c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 3.5 * dt);
      if (brake) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 22 * dt);
      c.v = Math.max(-V.speed * 0.35, Math.min(V.speed, c.v));
      const st = (K.KeyA ? 1 : 0) - (K.KeyD ? 1 : 0);
      c.steer += (st - c.steer) * Math.min(1, dt * 6);
      const grip = Math.min(1, Math.abs(c.v) / 5);
      c.yaw += c.steer * V.turn * grip * dt * Math.sign(c.v || 1) * (1 - Math.min(0.4, Math.abs(c.v) / V.speed * 0.4));
      // 이동 · 충돌
      const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
      const wantX = c.x + fx * c.v * dt, wantZ = c.z + fz * c.v * dt;
      const p = this._v1.set(wantX, 0, wantZ);
      map.resolveCircleCollision(p, V.r, 1.4, c.y + 0.1);
      const B = map.bounds;
      p.x = Math.max(B.minX + 2, Math.min(B.maxX - 2, p.x)); p.z = Math.max(B.minZ + 2, Math.min(B.maxZ - 2, p.z));
      const blocked = Math.hypot(p.x - wantX, p.z - wantZ);
      if (blocked > 0.02 && Math.abs(c.v) > 2) {
        const hit = Math.abs(c.v);
        if (hit > 10) { c.hp -= (hit - 10) * 3 * (1 - V.armor * 0.5); g.shake = Math.max(g.shake, Math.min(0.6, hit / 30)); g.audio.playLand && g.audio.playLand(1); if (hit > 14) g._onPlayerHit(Math.round((hit - 14) * 2 * V.armor), new THREE.Vector3(wantX, c.y, wantZ)); }
        c.v *= hit > 10 ? -0.25 : 0.6;
        if (c.hp <= 0) { this._wreck(); return this._driveVis(); }
      }
      const moved = Math.hypot(p.x - c.x, p.z - c.z);
      c.x = p.x; c.z = p.z;
      const gy = map.getGroundHeightAt(c.x, c.z, c.y + 0.8);
      c.y += (gy - c.y) * Math.min(1, dt * 12);
      // 경사: 앞뒤 · 좌우 땅 높이로 기울기 · 오르막은 느려지고 내리막은 빨라짐
      const hl = c.t === 'truck' ? 2.4 : c.t === 'buggy' ? 1.5 : 0.9, hw = V.r * 0.8;
      const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
      const gF = map.getGroundHeightAt(c.x + fx * hl, c.z + fz * hl, c.y + 1.2), gB = map.getGroundHeightAt(c.x - fx * hl, c.z - fz * hl, c.y + 1.2);
      const gR = map.getGroundHeightAt(c.x + rx * hw, c.z + rz * hw, c.y + 1.2), gL = map.getGroundHeightAt(c.x - rx * hw, c.z - rz * hw, c.y + 1.2);
      const pitch = Math.atan2(gF - gB, hl * 2), roll = Math.atan2(gR - gL, hw * 2);
      c.pitch = (c.pitch || 0) + (pitch - (c.pitch || 0)) * Math.min(1, dt * 8);
      c.roll = (c.roll || 0) + (roll - (c.roll || 0)) * Math.min(1, dt * 8);
      c.v -= 9.8 * Math.sin(c.pitch) * 0.55 * dt;
      c.fuel = Math.max(0, c.fuel - moved * V.eff);
      // 들이받기
      if (Math.abs(c.v) > 5) {
        for (const e of g.enemyManager.enemies) {
          if (!e.alive) continue;
          const q = e.group.position;
          if (Math.abs(q.y - c.y) > 2) continue;
          const dx = q.x - c.x, dz = q.z - c.z;
          if (dx * dx + dz * dz > (V.r + 0.9) * (V.r + 0.9)) continue;
          if (dx * fx + dz * fz < -0.3 * Math.sign(c.v)) continue;
          g.enemyManager.damageEnemy(e, Math.abs(c.v) * (c.t === 'bike' ? 7 : 13), { zone: 'body', explosive: true });
          c.hp -= c.t === 'bike' ? 8 : 4;
          c.v *= c.t === 'bike' ? 0.7 : 0.88;
          g.shake = Math.max(g.shake, 0.25);
        }
        if (c.hp <= 0) { this._wreck(); return this._driveVis(); }
      }
      // 메시
      c.spin += c.v * dt / 0.38;
      for (const w of c.wheels) { w.rotation.x = -c.spin; if (w.userData.front) w.rotation.y = c.steer * 0.45; }
      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.rotation.order = 'YXZ';
      c.mesh.rotation.set(c.pitch, c.yaw, c.roll + (c.t === 'bike' ? -c.steer * Math.min(0.35, Math.abs(c.v) / 50) : 0));
      // 플레이어 위치 = 탈것 (적이 탈것을 노림)
      g.playerPos.set(c.x, c.y + 1.72, c.z);
      // 3인칭 추적 카메라 (마우스로 둘러보기)
      const dist = c.t === 'truck' ? 8 : c.t === 'buggy' ? 6.8 : 5.6;
      const cy = Math.max(-0.6, Math.min(0.35, g.pitch));
      const camX = c.x + Math.sin(g.yaw) * dist * Math.cos(cy), camZ = c.z + Math.cos(g.yaw) * dist * Math.cos(cy);
      let camY = c.y + 2.6 - Math.sin(cy) * dist;
      camY = Math.max(camY, map.getGroundHeightAt(camX, camZ, camY + 1) + 0.8);
      g.camera.position.set(camX, camY, camZ);
      g.camera.rotation.set(cy - 0.12, g.yaw, 0);
      if (FA()) FA().animateHorse(c.mesh, c.v, dt);
      this._hooves(dt, c);
      return this._driveVis();
    }
    _driveVis() { return { weaponVis: { usingScopeOverlay: false }, isMoving: false, isSprinting: false }; }

    // 말발굽 소리 (엔진 대신)
    _startEngine() {
      const A = this.game.audio;
      try { A.init(); } catch (e) { /* 무시 */ }
      this.engine = { t: 0 };
      if (A.ctx && A._tone) { const t = A.ctx.currentTime; A._tone(t, 520, 0.25, 0.06, 'sawtooth', 380); A._tone(t + 0.2, 430, 0.35, 0.05, 'sawtooth', 300); } // 히힝
    }
    _stopEngine() { this.engine = null; }
    _hooves(dt, c) {
      const A = this.game.audio;
      if (!this.engine || !A.ctx || !A._burst) return;
      const sp = Math.abs(c.v);
      if (sp < 0.5) return;
      this.engine.t -= dt;
      if (this.engine.t > 0) return;
      const gallop = sp > 9;
      this.engine.t = gallop ? 0.34 : 0.52 - Math.min(0.2, sp * 0.02);
      const t = A.ctx.currentTime;
      const n = gallop ? 3 : 2;
      for (let k = 0; k < n; k++) { A._burst(t + k * (gallop ? 0.07 : 0.2), 'bandpass', 380 + R() * 120, 2.5, 0.06, 0.16); A._tone(t + k * (gallop ? 0.07 : 0.2), 140, 0.05, 0.08, 'sine', 90); }
      if (c.t === 'truck') A._burst(t, 'bandpass', 900, 3, 0.12, 0.05);
    }

    // ------------------------------------------------------------ 몬스터 인지
    noise(x, z, radius) {
      if (!this.active) return;
      for (const e of this.game.enemyManager.enemies) {
        if (!e.alive || e.kind !== 'zombie' || e.raidZ) continue;
        const p = e.group.position;
        const d = Math.hypot(p.x - x, p.z - z);
        if (d > radius) continue;
        const Z = e.z || (e.z = this._zState());
        if (Z.state === 'chase') continue;
        Z.state = 'investigate';
        Z.tx = x + (R() - 0.5) * Math.min(8, d * 0.15);
        Z.tz = z + (R() - 0.5) * Math.min(8, d * 0.15);
        Z.t = 0;
      }
    }
    onShot(w) {
      const g = this.game;
      let r = !w ? 90 : w.ammoType === '9mm' || w.ammoType === '.45ACP' ? 70 : w.ammoType === '7.62x51mm' ? 140 : 110;
      if (w && w.suppressed) r *= 0.35;
      this.noise(g.playerPos.x, g.playerPos.z, r);
    }
    _zState() { return { state: 'idle', t: R() * 4, tx: 0, tz: 0, pt: R() * 0.3, lastSeen: -99, idleFor: 2 + R() * 6 }; }

    _steer(e, chosen, dist, sameLevel, dt) {
      if (!this.active || !e.realZ || e.raidZ) return false;
      if (e.attackT >= 0) return false;
      const g = this.game, em = g.enemyManager, map = g.map;
      const Z = e.z || (e.z = this._zState());
      const pos = e.group.position, pp = g.playerPos;
      Z.pt -= dt;
      if (Z.pt <= 0 && !g.playerDead) {
        Z.pt = 0.22 + R() * 0.12;
        const dx = pp.x - pos.x, dz = pp.z - pos.z;
        const d = Math.hypot(dx, dz);
        let range = map.nightBlend > 0.5 ? 13 : 32;
        if (this.driving) range = Math.max(range, 40); // 엔진 소리
        if (g.stance === 'crouch') range *= 0.6; else if (g.stance === 'prone') range *= 0.4;
        if (Z.state === 'chase') range *= 1.5;
        if (d > LEASH) range = 0;
        let seen = false;
        if (d < 1.9 && sameLevel) seen = true;
        else if (d < range && Math.abs((pp.y - 1.7) - pos.y) < 4) {
          const ry = e.group.rotation.y;
          const cos = (dx * -Math.sin(ry) + dz * -Math.cos(ry)) / (d || 1);
          if (cos > 0.42 || d < 3.5 || this.driving || (Z.state === 'chase' && cos > -0.3)) {
            seen = !map.isSegmentBlocked(this._v1.set(pos.x, pos.y + 1.6, pos.z), this._v2.set(pp.x, pp.y - 0.1, pp.z));
          }
        }
        Z.los = seen;
        if (seen) {
          if (Z.state !== 'chase') {
            if ((this._alertCd || 0) < this.time) { this._alertCd = this.time + 1.2; this._mSound(e, d, 'alert'); }
            for (const o of em.enemies) {
              if (o === e || !o.alive || o.kind !== 'zombie' || o.raidZ) continue;
              const q = o.group.position;
              if (Math.hypot(q.x - pos.x, q.z - pos.z) < 10) { const OZ = o.z || (o.z = this._zState()); if (OZ.state !== 'chase') { OZ.state = 'investigate'; OZ.tx = pp.x; OZ.tz = pp.z; OZ.t = 0; } }
            }
          }
          Z.state = 'chase'; Z.lastSeen = this.time; Z.tx = pp.x; Z.tz = pp.z;
        } else if (Z.state === 'chase' && d > LEASH) { Z.state = 'idle'; Z.t = 0; Z.idleFor = 2 + R() * 5; }
        else if (Z.state === 'chase' && e.home && Math.hypot(pos.x - e.home.x, pos.z - e.home.z) > e.homeLeash + 30) { Z.state = 'investigate'; Z.tx = e.home.x; Z.tz = e.home.z; Z.t = 0; }
        else if (Z.state === 'chase' && this.time - Z.lastSeen > 6) { Z.state = 'investigate'; Z.t = 0; }
      }
      if (Z.state === 'chase') {
        if (e.spitter && Z.los && dist > 4.5 && dist < (e.spitKind === 'arrow' ? 32 : 18)) {
          e.spitCd -= dt;
          em._faceToward(e, pp.x - pos.x, pp.z - pos.z, dt, 6);
          em._animateWalk(e, false, 0, dt);
          if (e.spitKind === 'arrow' && e.armL) { e.armL.rotation.x = 1.5; e.armR.rotation.x = 1.3; }
          if (e.spitCd <= 0) { e.spitCd = (e.spitKind === 'arrow' ? 2.0 : 2.6) + R() * 1.2; this._spit(e); }
          return true;
        }
        return false;
      }
      Z.t += dt;
      let tx = 0, tz = 0, sp = 0;
      if (Z.state === 'investigate') {
        tx = Z.tx - pos.x; tz = Z.tz - pos.z;
        const d = Math.hypot(tx, tz);
        if (d < 1.4 || Z.t > 25) { Z.state = 'idle'; Z.t = 0; Z.idleFor = 3 + R() * 6; }
        else {
          sp = e.speed * 0.75 * (e.speedJitter || 1);
          tx /= d; tz /= d;
          if (Math.hypot(Z.tx - pp.x, Z.tz - pp.z) < 12 && d > 4) { const f = map.getFlowDirection(pos.x, pos.z); if (f && f.steps > 1) { tx = f.x; tz = f.z; } }
        }
      } else if (Z.state === 'wander') {
        tx = Z.tx - pos.x; tz = Z.tz - pos.z;
        const d = Math.hypot(tx, tz);
        if (d < 0.9 || Z.t > 14) { Z.state = 'idle'; Z.t = 0; Z.idleFor = 2 + R() * 7; }
        else { sp = e.speed * 0.32; tx /= d; tz /= d; }
      } else if (Z.t > Z.idleFor) {
        for (let k = 0; k < 6; k++) {
          const a = R() * Math.PI * 2, r = 3 + R() * 10;
          const ox = e.home ? e.home.x : pos.x, oz = e.home ? e.home.z : pos.z; // 오크는 요새 근처만 돌아다님
          const nx = ox + Math.cos(a) * r, nz = oz + Math.sin(a) * r;
          if (!map.isNavFree || map.isNavFree(nx, nz)) { Z.tx = nx; Z.tz = nz; break; }
        }
        Z.state = 'wander'; Z.t = 0;
      }
      if (sp > 0) {
        if (e.stuckTimer > 0) { e.stuckTimer -= dt; tx = e.stuckDir.x; tz = e.stuckDir.z; }
        em._moveEntity(e, tx, tz, sp, dt);
        em._faceToward(e, tx, tz, dt, 4);
        em._animateWalk(e, true, sp, dt, 'walker');
      } else {
        em._animateWalk(e, false, 0, dt);
        const k = Math.min(1, dt * 2);
        e.armL.rotation.x += (0.45 - e.armL.rotation.x) * k;
        e.armR.rotation.x += (0.35 - e.armR.rotation.x) * k;
        e.upper.rotation.z = Math.sin(this.time * 0.9 + (e.walkPhase || 0)) * 0.06;
      }
      return true;
    }

    // 원거리 공격: 오크 화살(빠르고 낮게) · 거미줄(느리게 포물선)
    _spit(e) {
      const g = this.game;
      const p = e.group.position;
      const arrow = e.spitKind === 'arrow';
      const s = e.group.scale.y || 1;
      const from = new THREE.Vector3(p.x, p.y + (arrow ? 1.45 * s : 0.7), p.z);
      const to = new THREE.Vector3(g.playerPos.x + (R() - 0.5) * 0.8, g.playerPos.y - 0.4, g.playerPos.z + (R() - 0.5) * 0.8);
      const flight = Math.max(0.3, from.distanceTo(to) / (arrow ? 34 : 15));
      const v = to.clone().sub(from).divideScalar(flight);
      v.y += 0.5 * 9.8 * flight;
      let m;
      if (arrow && FA()) { m = FA().arrowMesh(0.7); }
      else m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe8e8e0, transparent: true, opacity: 0.85 }));
      m.position.copy(from);
      g.scene.add(m);
      this.spits.push({ mesh: m, v, life: flight + 1.2, kind: arrow ? 'arrow' : 'web' });
      const dist = Math.hypot(p.x - g.playerPos.x, p.z - g.playerPos.z);
      const A = g.audio;
      if (arrow && A.ctx && A._burst) { const vol = Math.max(0.02, 0.2 - dist / 200); A._tone(A.ctx.currentTime, 160, 0.15, vol, 'triangle', 80); A._burst(A.ctx.currentTime, 'bandpass', 2200, 1.5, 0.07, vol); }
      else this._mSound(e, dist, 'attack');
    }

    _updateSpits(dt) {
      const g = this.game;
      for (let i = this.spits.length - 1; i >= 0; i--) {
        const s = this.spits[i];
        s.v.y -= 9.8 * dt;
        s.mesh.position.addScaledVector(s.v, dt);
        if (s.kind === 'arrow') s.mesh.lookAt(s.mesh.position.clone().sub(s.v));
        s.life -= dt;
        const mp = s.mesh.position;
        const hitP = s.kind !== 'fx' && Math.hypot(mp.x - g.playerPos.x, mp.z - g.playerPos.z) < (this.driving ? 1.6 : 0.75) && mp.y < g.playerPos.y + 0.3 && mp.y > g.playerPos.y - g.eyeCur - 0.2;
        const ground = g.map.getGroundHeightAt(mp.x, mp.z, mp.y + 0.2);
        if (hitP || mp.y <= ground + 0.05 || s.life <= 0) {
          g.scene.remove(s.mesh);
          this.spits.splice(i, 1);
          if (hitP && g.state === 'playing') {
            const arrow = s.kind === 'arrow';
            g._onPlayerHit(Math.round((arrow ? 10 + R() * 7 : 6 + R() * 4) * (g.diff ? g.diff.dmg + 0.35 : 1)), mp.clone());
            g._showBanner(arrow ? '🏹 화살에 맞았습니다!' : '🕸 독 거미줄에 맞았습니다!', 0.9);
          }
        }
      }
    }

    // ------------------------------------------------------------ 시설 창
    openStation(id) {
      this._pullBaseItems();
      if (id === 'bench') this._uiBench();
      else if (id === 'armory') this._uiArmory();
      else if (id === 'bed') this._uiBed();
      else if (id === 'garage') this._uiGarage();
    }

    _can(cost) { const s = this.S.stash; for (const k in cost) if ((s[k] || 0) < cost[k]) return false; return true; }
    _pay(cost) { const s = this.S.stash; for (const k in cost) s[k] -= cost[k]; this._syncScrap(); }
    _costText(cost, plain) {
      const s = this.S.stash;
      return Object.keys(cost || {}).map((k) => {
        const ok = plain || (s[k] || 0) >= cost[k];
        return `<span class="${ok ? '' : 'op-bad'}">${RES[k] || k} ${cost[k]}</span>`;
      }).join(' · ') || '없음';
    }
    _stashLine() {
      const s = this.S.stash;
      const ammo = Object.keys(s.ammo).filter((t) => s.ammo[t] > 0).map((t) => `${ammoLabel(t)} ${s.ammo[t]}`).join(' · ') || '없음';
      return `<div class="op-stash">${RES_KEYS.map((k) => `<b>${RES[k]}</b> ${s[k]}`).join(' &nbsp; ')} &nbsp; <b>물약</b> ${s.meds} &nbsp; <b>폭탄</b> ${s.frag} &nbsp; <b>갑옷 조각</b> ${s.plates}<br><b>탄약</b> ${ammo}</div>`;
    }

    _uiBench() {
      const S = this.S, lv = S.lv.bench;
      const rows = ['<h4>제작</h4>'];
      for (const c of CRAFT) {
        const lock = lv < c.lv;
        rows.push(this._row(c.name, lock ? `대장간 ${c.lv}단계 필요` : c.desc, c.cost, lock || !this._can(c.cost), `craft:${c.id}`, '제작'));
      }
      const types = [...new Set(S.unlocked.map((id) => FA().RANGED[id] && FA().RANGED[id].ammo).filter(Boolean))];
      for (const t of types) {
        const A = AMMO_CRAFT[t];
        rows.push(this._row(`${ammoLabel(t)} ${A.n}개`, `보유 ${S.stash.ammo[t] || 0}개`, A.cost, !this._can(A.cost), `ammo:${t}`, '제작'));
      }
      rows.push('<h4>시설 업그레이드</h4>');
      for (const k of Object.keys(UPG)) {
        const U = UPG[k], cur = S.lv[k] || 0;
        if (cur >= U.max) { rows.push(this._row(`${U.name} (최고 ${cur}단계)`, U.info(cur), {}, true, '', '완료')); continue; }
        const need = U.need && lv < U.need;
        const cost = U.cost[cur + 1];
        rows.push(this._row(`${U.name} ${cur}→${cur + 1}단계`, need ? `대장간 ${U.need}단계 필요` : `${cur ? U.info(cur) + ' → ' : ''}${U.info(cur + 1)}`, cost, need || !this._can(cost), `upg:${k}`, '업그레이드'));
      }
      this._showModal(`⚒ 대장간 (${lv}단계)`, this._stashLine() + rows.join(''), [{ label: '닫기', act: () => this._closeModal() }], (act) => {
        const [a, b] = act.split(':');
        if (a === 'craft') { const c = CRAFT.find((x) => x.id === b); if (c && this._can(c.cost)) { this._pay(c.cost); S.stash[b] += c.n || 1; this._done(`${c.name} 제작`); } }
        else if (a === 'ammo') { const A = AMMO_CRAFT[b]; if (A && this._can(A.cost)) { this._pay(A.cost); S.stash.ammo[b] = (S.stash.ammo[b] || 0) + A.n; this._done(`${ammoLabel(b)} ${A.n}개 제작`); } }
        else if (a === 'upg') {
          const U = UPG[b], cur = S.lv[b] || 0, cost = U.cost[cur + 1];
          if (cost && cur < U.max && this._can(cost)) {
            this._pay(cost); S.lv[b] = cur + 1;
            if (b === 'turret') this._placeTurrets();
            if (b === 'med') { this.game.maxHp += 20; this.game.hp = Math.min(this.game.maxHp, this.game.hp + 20); }
            this._done(`${U.name} ${cur + 1}단계 완성!`);
          }
        }
        this._pushBaseItems();
        this.save();
        this._uiBench();
      });
    }

    _uiArmory() {
      const S = this.S, lv = S.lv.bench;
      const rows = ['<p class="op-dim">무기를 눌러 무장(최대 3개)에 넣거나 뺍니다. 순서 = 1 · 2 · 3번 칸 · 근접무기와 활 · 지팡이를 섞어 들 수 있습니다 · 새 무기 설계도는 보물 상자 · 오크에게서</p>'];
      rows.push(`<div class="op-loadout">무장: ${S.loadout.map((id, i) => `<span class="op-chip">${i + 1}. ${wname(id)}</span>`).join(' ') || '<span class="op-bad">없음</span>'}</div>`);
      for (const A of ARMS) {
        const R2 = FA().RANGED[A.id];
        const have = S.unlocked.includes(A.id);
        const info = (A.type === 'melee' ? '⚔ ' : R2 && R2.kind === 'staff' ? '✨ ' : '🏹 ') + winfo(A.id) + (R2 && R2.ammo ? ` · 보유 ${ammoLabel(R2.ammo)} ${S.stash.ammo[R2.ammo] || 0}` : '');
        if (have) {
          const inL = S.loadout.includes(A.id);
          rows.push(this._row(`${inL ? '✔ ' : ''}${wname(A.id)}`, info, {}, false, `toggle:${A.id}`, inL ? '빼기' : '장착'));
        } else {
          const lock = lv < A.lv;
          rows.push(this._row(wname(A.id), lock ? `대장간 ${A.lv}단계 필요 · ${info}` : info, A.cost, lock || !this._can(A.cost), `make:${A.id}`, '제작'));
        }
      }
      this._showModal('🗡 무기고', this._stashLine() + rows.join(''), [{ label: '닫기', act: () => this._closeModal() }], (act) => {
        const [a, id] = act.split(':');
        if (a === 'make') { const A = ARMS.find((x) => x.id === id); if (A && this._can(A.cost) && lv >= A.lv) { this._pay(A.cost); S.unlocked.push(id); this._done(`${wname(id)} 제작 완료!`); } }
        else if (a === 'toggle') {
          const i = S.loadout.indexOf(id);
          if (i >= 0) { if (S.loadout.length > 1) S.loadout.splice(i, 1); }
          else if (S.loadout.length < 3) S.loadout.push(id);
          else this.game._showBanner('무장은 최대 3개입니다 — 먼저 하나를 빼세요', 1.4);
          this._equip(S.loadout);
        }
        this._pushBaseItems();
        this.save();
        this._uiArmory();
      });
    }

    // [Tab] 가방: 무장 · 화살 · 물약 · 들고 있는 물자 (총 인벤토리 대신)
    _uiBag() {
      const S = this.S, s = S.stash, c = this.carry, g = this.game;
      const slots = (this.slots || []).map((sl, i) => `<span class="op-chip">${i + 1}. ${sl.name}</span>`).join(' ');
      const res = RES_KEYS.map((k) => `<b>${RES[k]}</b> ${c[k] || 0}`).join(' &nbsp; ');
      const html = `<div class="op-loadout">무장: ${slots}</div>
        <p>🏹 화살 <b>${s.ammo.arrow || 0}</b> &nbsp; ⚫ 납탄 <b>${s.ammo.ball || 0}</b> &nbsp; 🧪 치유 물약 <b>${g.bag.medkits}</b> [H] &nbsp; 💣 화약 폭탄 <b>${g.fragCount}</b> [G] &nbsp; 🛡 갑옷 조각 <b>${g.bag.plates}</b> [J]</p>
        <p>🎒 가방 (${this.carried()}/${this.cap()}): ${res}${c.bp.length ? ` &nbsp; 📜 설계도: ${c.bp.map(wname).join(', ')}` : ''}</p>
        <p class="op-dim">가방 물자는 마을 빈터로 돌아오면 창고에 들어갑니다 · 무장은 마을 무기고에서 바꿉니다 · 화살 · 납탄은 대장간에서 만듭니다</p>`;
      this._showModal(`🎒 가방 — ${S.day}일째 ${this.clockText()}`, html, [{ label: '닫기 (Tab)', act: () => { this._closeModal(); this.game._relockHint(); } }]);
      this._closable = true;
    }

    _uiBed() {
      const S = this.S;
      if (this.raid) { this.game._showBanner('습격 중에는 잘 수 없습니다!', 1.4); return; }
      const raidIn = S.nextRaid - S.day;
      const html = `<p><b>${S.day}일째 ${this.clockText()}</b> — 자면 다음 날 아침이 되고 체력이 모두 회복됩니다.</p>
        <p>· 아침마다 식량 1개를 먹습니다 (식량 ${S.stash.food}개${S.stash.food <= 0 ? ' — <span class="op-bad">굶으면 최대 체력 -40</span>' : ''}) · 텃밭 ${S.lv.farm}단계: 하루마다 +${S.lv.farm}</p>
        <p>· 아침이 되면 숲의 보물 상자가 다시 찹니다</p>
        <p>· ${raidIn <= 0 ? '<span class="op-bad">⚠ 오늘 밤 몬스터 습격이 옵니다! 자면 습격이 시작됩니다</span>' : `다음 습격까지 ${raidIn}일 (습격 밤에는 마을에 있어야 창고를 지킬 수 있습니다)`}</p>`;
      this._showModal('🛏 침대', html, [
        { label: '아침까지 자기', act: () => this._sleep() },
        { label: '닫기', act: () => this._closeModal() },
        { label: '🗑 저장 지우기', act: () => this._askWipe(() => this._uiBed()) }
      ]);
    }

    _sleep() {
      const g = this.game, S = this.S;
      this._closeModal();
      if (S.day >= S.nextRaid && !this.raid) {
        // 습격 날: 밤으로 건너뛰고 바로 습격
        S.clock = NIGHT_AT; this._night = true; g.map.setNightMode(true, true);
        g.hp = g.maxHp;
        this._startRaid();
        return;
      }
      this._newDay(true);
    }

    _uiGarage() {
      const S = this.S, G = S.garage, lv = S.lv.bench, c = this.car;
      const rows = [];
      if (c) {
        const V = VEH[c.t];
        const near = Math.hypot(c.x - this.carSpot.x, c.z - this.carSpot.z) < 12;
        const needFuel = Math.max(0, Math.floor(V.tank - c.fuel));
        const give = Math.min(needFuel, S.stash.fuel);
        rows.push(`<h4>${V.name} — 체력 ${Math.max(0, Math.round(c.hp))}/${V.hp} · 건초 ${Math.round(c.fuel)}/${V.tank}단${c.broken ? ' · <span class="op-bad">부상</span>' : ''}${near ? '' : ' · <span class="op-bad">마구간 근처에 없음</span>'}</h4>`);
        rows.push(this._row('먹이 주기', `창고 건초 ${S.stash.fuel}단 → ${give}단 넣기 (건초는 대장간에서 제작 · 숲에서 줍기)`, {}, !near || give <= 0, 'fuel', '먹이기'));
        const rc = { scrap: Math.ceil((V.hp - c.hp) / 8) + 5, parts: Math.ceil((V.hp - c.hp) / 60) };
        rows.push(this._row('치료', c.hp >= V.hp ? '다친 곳 없음' : `체력 ${V.hp}까지`, c.hp >= V.hp ? {} : rc, !near || c.hp >= V.hp || !this._can(rc), 'repair', '치료'));
        if (!near) rows.push(this._row('마구간으로 데려오기', '어디에 두었든 마구간 앞으로 가져옴', { scrap: 15 }, !this._can({ scrap: 15 }), 'tow', '데려오기'));
      }
      rows.push('<h4>탈것 제작 · 선택</h4><p class="op-dim">한 번에 한 대만 꺼내 둘 수 있습니다. 들이받으면 몬스터가 쓰러지지만 탈것도 상합니다.</p>');
      for (const id of Object.keys(VEH)) {
        const V = VEH[id];
        const own = G.owned.includes(id);
        const info = `최고 ${Math.round(V.speed * 3.6)}km/h · 체력 ${V.hp} · 건초통 ${V.tank}단 · ${V.desc}`;
        if (own) rows.push(this._row(`${G.active === id ? '✔ ' : ''}${V.name}`, info, {}, G.active === id, `use:${id}`, G.active === id ? '사용 중' : '꺼내기'));
        else { const lock = lv < V.lv; rows.push(this._row(V.name, lock ? `대장간 ${V.lv}단계 필요 · ${info}` : info, V.cost, lock || !this._can(V.cost), `build:${id}`, '제작')); }
      }
      this._showModal('🐎 마구간', this._stashLine() + rows.join(''), [{ label: '닫기', act: () => this._closeModal() }], (act) => {
        const [a, id] = act.split(':');
        const car = this.car;
        if (a === 'fuel' && car) { const V = VEH[car.t]; const give = Math.min(Math.max(0, Math.floor(V.tank - car.fuel)), S.stash.fuel); S.stash.fuel -= give; car.fuel += give; this._done(`건초 ${give}단을 먹였습니다`); }
        else if (a === 'repair' && car) { const V = VEH[car.t]; const rc = { scrap: Math.ceil((V.hp - car.hp) / 8) + 5, parts: Math.ceil((V.hp - car.hp) / 60) }; if (this._can(rc)) { this._pay(rc); car.hp = V.hp; car.broken = false; this._done('치료 완료'); } }
        else if (a === 'tow' && car && this._can({ scrap: 15 })) { this._pay({ scrap: 15 }); car.x = this.carSpot.x; car.z = this.carSpot.z; car.y = this.game.map.getGroundHeightAt(car.x, car.z, 1); car.yaw = Math.PI; this._placeCarMesh(); this._done('마구간 앞으로 데려옴'); }
        else if (a === 'build') { const V = VEH[id]; if (V && this._can(V.cost) && lv >= V.lv) { this._pay(V.cost); G.owned.push(id); G.active = id; G.car = null; this._spawnCar(); this.car.fuel = Math.min(V.tank, 20); this._done(`${V.name} 완성! 마구간 앞에 있습니다 (건초 20L)`); } }
        else if (a === 'use') { if (G.owned.includes(id)) { if (this.car) this.save(); G.active = id; G.car = null; this._spawnCar(); this._done(`${VEH[id].name}을(를) 꺼냈습니다`); } }
        this.save();
        this._uiGarage();
      });
    }

    _intro() {
      const S = this.S, g = this.game;
      const pp = g.playerPos;
      const zone = g.map.fZoneName ? g.map.fZoneName(pp.x, pp.z) : '';
      let html = '';
      if (S.notice) { html += `<div class="op-good">${S.notice}</div>`; S.notice = null; }
      html += this._stashLine();
      html += `<p>· 마을: <b>대장간</b> 제작 · 시설 &nbsp; <b>무기고</b> 검 · 활 · 지팡이 · 화승총 &nbsp; <b>짚 침대</b> 아침까지 자기 &nbsp; <b>마구간</b> 말 · 마차 · 건초</p>
        <p>· [1][2][3] 무장 칸 · 활은 <b>누르고 당겼다 놓기</b> · 지팡이는 마나를 씀 · 석궁 · 화승총은 [R] 장전 · [4] 망치(방벽)</p>
        <p>· 숲길을 걷거나 말을 타고 <b>오두막 · 야영지 · 부서진 마차 · 무너진 성채 마을(북동) · 오크 요새(남서) · 트롤의 동굴 · 드워프 광산</b>을 뒤지세요 ([M] 지도) · 동굴과 광산 끝에는 보스가 삽니다</p>
        <p>· 마을에서 멀수록 몬스터가 많고 강하지만 보물 상자가 좋습니다 · 가방은 마을 빈터로 돌아오면 창고에 들어갑니다</p>
        <p>· 쓰러지면 가방이 <b>유품 가방</b>으로 그 자리에 남습니다 · 하루 16분, 밤엔 몬스터가 사나워지고 며칠마다 마을이 습격당합니다 (다음 습격까지 <b>${Math.max(0, S.nextRaid - S.day)}일</b>)</p>
        <p class="op-dim">ESC → 메인 메뉴로 나가도 위치 · 가방 · 마을이 모두 저장됩니다.</p>`;
      g.dom.hud.classList.remove('hidden');
      const foot = [{ label: this._resumed ? `이어서 시작 (${zone})` : '시작 (클릭)', act: () => this._closeModal() }];
      if (this._resumed) {
        html = `<p class="op-good">지난번에 나간 자리(<b>${zone}</b>)에서 이어서 시작합니다.</p>` + html;
        foot.push({ label: '마을에서 시작', act: () => this._startAtBase() });
      }
      foot.push({ label: '🗑 저장 지우기', act: () => this._askWipe(() => this._intro()) });
      this._showModal(`🏰 잿빛 전초기지 — ${S.day}일째 ${this.clockText()}${zone ? ' · ' + zone : ''}`, html, foot);
    }

    // 저장 지우기: 확인 → 창고 · 시설 · 무기 · 탈것 · 방벽 · 위치를 모두 지우고 1일째부터
    _askWipe(back) {
      const S = this.S;
      this._showModal('🗑 저장 지우기', `<p class="op-bad"><b>정말 지울까요? 되돌릴 수 없습니다.</b></p>
        <p>${S.day}일째까지의 진행이 모두 사라집니다: 창고 물자 · 시설 단계 · 만든 무기 · 탈것 · 쌓은 방벽 · 가방 · 유품 가방 · 위치</p>
        <p class="op-dim">지우면 1일째 아침, 마을에서 처음부터 다시 시작합니다.</p>`, [
        { label: '지우고 처음부터', act: () => this._wipe() },
        { label: '취소', act: () => back() }
      ]);
    }
    _wipe() {
      const g = this.game;
      if (this.driving) { this.driving = false; this._stopEngine(); }
      this.active = false; // stop() 이 지금 상태를 다시 저장하지 않게
      g.builder.reset();
      this.carry = emptyCarry();
      this.resetSave();
      this._closeModal(true);
      g.startNewGame('outpost');
      g._showBanner('저장을 지웠습니다 — 1일째부터 새로 시작', 2.5);
    }

    // 이어하기 대신 마을 침대에서 깨어남 — 가방은 나갔던 자리에 유품 가방으로 남음
    _startAtBase() {
      const g = this.game, S = this.S;
      const pp = g.playerPos;
      if (this.carried() + this.carry.bp.length > 0) {
        S.deathBag = { x: pp.x, y: g._groundAt(pp.x, pp.z, pp.y - 1), z: pp.z, carry: JSON.parse(JSON.stringify(this.carry)) };
        this.carry = emptyCarry();
        this._makeDeathBag();
        g._showBanner('가방은 나갔던 자리에 유품 가방으로 남았습니다', 2.5);
      }
      const bed = this.stations.find((s) => s.id === 'bed') || this.base;
      const p = this._freeSpot(bed.x + 1.8, bed.z + 1.8, 0.6);
      pp.set(p.x, g.map.getGroundHeightAt(p.x, p.z, 50) + 1.72, p.z);
      this._resumed = false;
      this.save();
      this._closeModal();
    }

    _done(msg) { this.game.audio.playPickupChime(); this.game._showBanner(msg, 1.6); }

    _row(name, desc, cost, disabled, act, btn) {
      const c = cost && Object.keys(cost).length ? `<div class="op-cost">${this._costText(cost)}</div>` : '';
      return `<div class="op-row"><div class="op-info"><div class="op-name">${name}</div><div class="op-desc">${desc}</div>${c}</div>${act ? `<button class="op-btn" data-act="${act}" ${disabled ? 'disabled' : ''}>${btn}</button>` : ''}</div>`;
    }

    // ------------------------------------------------------------ 키 · HUD · 창
    onKey(code) {
      if (this.uiOpen) {
        if ((code === 'Escape' || code === 'Tab') && this._closable) { this._closeModal(); this.game._relockHint(); }
        return true;
      }
      // 운전 중: 무기 · 폭탄 · 장전 · 망치 키는 막음
      if (this.driving && /^(Digit\d|KeyR|KeyG|KeyT|KeyC|KeyZ|KeyQ|KeyE|KeyX|KeyB|KeyV)$/.test(code)) return true;
      const g = this.game;
      const di = ['Digit1', 'Digit2', 'Digit3'].indexOf(code);
      if (di >= 0) { if (this.slots && this.slots[di]) this._selectSlot(di); return true; }
      if (code === 'Digit5') return true; // 근접무기는 무장 칸에서
      if ((code === 'Tab' || code === 'KeyI') && !this.driving) { this._uiBag(); return true; }
      if (code === 'KeyR' && !g.builder.active) { if (g.fantasy && g.fantasy.active) g.fantasy.reload(); return true; }
      return false;
    }

    _buildDom() {
      const css = document.createElement('style');
      css.textContent = `
#op-modal{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(8,8,8,.55);font-family:inherit}
#op-modal.hidden,#op-hud.hidden{display:none}
#op-modal .op-card{width:min(740px,94vw);max-height:86vh;overflow:auto;background:linear-gradient(#262420,#1a1917);border:1px solid #6b5f4a;border-top:3px solid #d98b2b;color:#e8e2d6;padding:18px 22px;box-shadow:0 10px 40px rgba(0,0,0,.6)}
#op-modal h3{margin:0 0 10px;font-size:20px;color:#f2c27a;letter-spacing:.5px}
#op-modal h4{margin:14px 0 6px;color:#d9a35a;font-size:14px;border-bottom:1px solid #4a4236;padding-bottom:3px}
#op-modal p{margin:5px 0;font-size:13.5px;line-height:1.5}
#op-modal .op-dim{color:#a39c8e;font-size:12.5px}
#op-modal .op-bad{color:#ff7a5c}
#op-modal .op-good{color:#9be37a;margin:4px 0 8px}
#op-modal .op-stash{background:#141311;border:1px solid #3e382e;padding:8px 10px;font-size:12.5px;line-height:1.7;margin:6px 0 8px}
#op-modal .op-stash b{color:#f2c27a;font-weight:600}
#op-modal .op-row{display:flex;align-items:center;gap:12px;padding:7px 4px;border-bottom:1px solid #33302a}
#op-modal .op-info{flex:1}
#op-modal .op-name{font-weight:600;font-size:14px}
#op-modal .op-desc{font-size:12px;color:#b8b0a0}
#op-modal .op-cost{font-size:12px;color:#e0c48a;margin-top:2px}
#op-modal .op-btn,#op-modal .op-foot button{background:#d98b2b;color:#1a1208;border:none;padding:7px 14px;font-weight:700;cursor:pointer;font-family:inherit;font-size:13px;min-width:88px}
#op-modal .op-btn:disabled{background:#4a443a;color:#8a8273;cursor:default}
#op-modal .op-foot{display:flex;gap:10px;justify-content:flex-end;margin-top:14px}
#op-modal .op-foot button:not(:first-child){background:#3d3830;color:#e8e2d6}
#op-modal .op-chip{display:inline-block;background:#3a2f1e;border:1px solid #8a6a3a;padding:2px 8px;margin:2px;font-size:12.5px}
#op-modal .op-loadout{margin:6px 0 4px;font-size:13px}
#op-hud{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:20;background:rgba(20,18,15,.8);border:1px solid rgba(217,139,43,.55);color:#efe6d4;padding:6px 14px;font-size:12.5px;letter-spacing:.3px;white-space:nowrap;pointer-events:none;text-align:center;line-height:1.55}
#op-hud .op-t{color:#f2c27a;font-weight:700;margin-right:8px}
#op-hud .op-arrow{display:inline-block;color:#ffd23a;font-weight:900;margin-left:4px}
#op-hud .op-x{color:#ff9b6a;font-weight:700}
#op-hud .d0{color:#9be37a}#op-hud .d1{color:#d9e37a}#op-hud .d2{color:#f2c27a}#op-hud .d3{color:#ff9b6a}#op-hud .d4{color:#ff6a4a}#op-hud .d5{color:#ff3a3a}
#hud[data-mode="outpost"] .hud-top{display:none!important}`;
      document.head.appendChild(css);
      this.modal = document.createElement('div');
      this.modal.id = 'op-modal';
      this.modal.className = 'hidden';
      this.modal.innerHTML = '<div class="op-card"><h3></h3><div class="op-body"></div><div class="op-foot"></div></div>';
      document.body.appendChild(this.modal);
      this.modal.addEventListener('mousedown', (e) => e.stopPropagation());
      this.modal.addEventListener('click', (e) => {
        e.stopPropagation();
        const b = e.target.closest('button');
        if (!b || b.disabled) return;
        if (b.dataset.act && this._onAct) { this._onAct(b.dataset.act); return; }
        const i = b.dataset.foot;
        if (i != null && this._foot[i]) this._foot[i].act();
      });
      this.hud = document.createElement('div');
      this.hud.id = 'op-hud';
      this.hud.className = 'hidden';
      document.body.appendChild(this.hud);
    }

    _showModal(title, html, foot, onAct) {
      const g = this.game;
      this.modal.querySelector('h3').textContent = title;
      this.modal.querySelector('.op-body').innerHTML = html;
      this._foot = foot || [];
      this._closable = this._foot.some((f) => /닫기|시작/.test(f.label));
      this.modal.querySelector('.op-foot').innerHTML = this._foot.map((f, i) => `<button data-foot="${i}">${f.label}</button>`).join('');
      this._onAct = onAct || null;
      this.modal.classList.remove('hidden');
      this.uiOpen = true;
      g.keys = {};
      g.mouseDownLeft = false;
      if (g.weapons) g.weapons.isAds = false;
      if (document.pointerLockElement) document.exitPointerLock();
    }

    _closeModal(silent) {
      if (!this.modal) return;
      const was = this.uiOpen;
      this.modal.classList.add('hidden');
      this.uiOpen = false;
      this._onAct = null;
      if (silent || !was) return;
      const g = this.game;
      try { g.audio.init(); if (g.audio.ctx && g.audio.ctx.state === 'suspended') g.audio.ctx.resume(); } catch (e) { /* 무시 */ }
      if (g.state === 'playing') { try { const p = g.renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* 무시 */ } }
    }

    _hudTick(dt) {
      const g = this.game, S = this.S;
      if ((this._hudT = (this._hudT || 0) - dt) > 0) return;
      this._hudT = 0.2;
      const pp = g.playerPos, map = g.map;
      const d = map.fDanger ? map.fDanger(pp.x, pp.z) : 0;
      const zone = map.fZoneName ? map.fZoneName(pp.x, pp.z) : '';
      const s = S.stash;
      let h = `<span class="op-t">${this._night ? '🌙' : '☀'} ${S.day}일째 ${this.clockText()}</span>${zone} · 위험 <span class="d${d}">${DANGER_TXT[d]}</span>`;
      h += ` &nbsp; · 가방 ${this.carried()}/${this.cap()}${this.carry.bp.length ? ` · 설계도 ${this.carry.bp.length}` : ''}`;
      const arrow = (x, z) => { const a = Math.atan2(-(x - pp.x), -(z - pp.z)); let rel = a - g.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); return `${Math.round(Math.hypot(x - pp.x, z - pp.z))}m <span class="op-arrow" style="transform:rotate(${(-rel * 180 / Math.PI).toFixed(0)}deg)">▲</span>`; };
      if (d > 0) h += ` &nbsp; · 마을 ${arrow(this.base.x, this.base.z)}`;
      h += '<br>';
      if (this.driving && this.car) { const c = this.car, V = VEH[c.t]; h += `🐎 ${V.name} ${Math.round(Math.abs(c.v) * 3.6)}km/h · 건초 ${Math.round(c.fuel)}단 · 체력 ${Math.max(0, Math.round(c.hp))}/${V.hp} &nbsp; `; }
      if (S.deathBag) h += `<span class="op-x">유품 가방 ${arrow(S.deathBag.x, S.deathBag.z)}</span> &nbsp; `;
      if (this.raid) h += `<span class="op-x">습격 ${this.raid.wave}/${this.raid.waves}차 · 남은 몬스터 ${this._raidAlive() + this.raid.left}</span>`;
      else h += `목재 ${s.scrap} · 철 ${s.parts} · 가죽 ${s.cloth} · 마나석 ${s.chem} · 식량 ${s.food} · 건초 ${s.fuel} · 습격까지 ${Math.max(0, S.nextRaid - S.day)}일`;
      this.hud.innerHTML = h;
    }

    // ------------------------------------------------------------ 위치 도우미
    _freeSpot(x, z, clear) {
      const map = this.game.map;
      const ok = (px, pz) => {
        if (!map.isNavFree) return true;
        for (let a = 0; a < 6; a++) { const ang = a / 6 * Math.PI * 2; if (!map.isNavFree(px + Math.cos(ang) * clear, pz + Math.sin(ang) * clear)) return false; }
        return map.isNavFree(px, pz);
      };
      if (ok(x, z)) return { x, z };
      for (let r = 1; r < 14; r += 1) {
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return { x: px, z: pz }; }
      }
      return { x, z };
    }
    _ring(cx, cz, rMin, rMax) {
      const map = this.game.map, B = map.bounds;
      for (let k = 0; k < 24; k++) {
        const a = R() * Math.PI * 2, r = rMin + R() * (rMax - rMin);
        const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) continue;
        if (!map.isNavFree || map.isNavFree(x, z)) return { x, z };
      }
      return null;
    }
    _add(o) { this.game.scene.add(o); this.objs.push(o); }

    // ------------------------------------------------------------ 메시
    _m(color, rough = 0.85, metal = 0) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); }
    _box(g, w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
    _label(text, color) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64;
      const x = c.getContext('2d');
      x.fillStyle = 'rgba(20,16,10,0.75)'; x.fillRect(0, 8, 256, 48);
      x.strokeStyle = color; x.lineWidth = 3; x.strokeRect(2, 10, 252, 44);
      x.fillStyle = color; x.font = 'bold 28px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 33);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false }));
      s.scale.set(1.6, 0.4, 1);
      return s;
    }
    // 대장간: 화덕 + 모루 + 풀무
    _meshBench() {
      const g = new THREE.Group(), stone = this._m(0x6a6560, 0.95), iron = this._m(0x3a3c40, 0.45, 0.7), wood = this._m(0x6b4a2b);
      this._box(g, 1.3, 0.9, 1.0, stone, -0.5, 0.45, -0.1);
      this._box(g, 0.9, 0.08, 0.7, this._m(0x2a1a10), -0.5, 0.92, -0.1);
      const coal = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.5), new THREE.MeshStandardMaterial({ color: 0x401008, emissive: 0xff4a10, emissiveIntensity: 1.2 }));
      coal.position.set(-0.5, 0.98, -0.1); g.add(coal);
      this._box(g, 0.5, 1.5, 0.5, stone, -0.5, 1.6, -0.45); // 굴뚝
      const L1 = new THREE.PointLight(0xff6a20, 1.2, 6, 2); L1.position.set(-0.5, 1.3, 0.2); g.add(L1);
      this._box(g, 0.3, 0.45, 0.3, wood, 0.7, 0.22, 0.1);           // 모루 받침
      this._box(g, 0.5, 0.16, 0.2, iron, 0.7, 0.53, 0.1);            // 모루
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 8), iron); horn.rotation.z = Math.PI / 2; horn.position.set(1.08, 0.55, 0.1); g.add(horn);
      this._box(g, 0.04, 0.04, 0.32, wood, 0.6, 0.64, 0.22);        // 망치
      this._box(g, 0.1, 0.07, 0.07, iron, 0.6, 0.65, 0.38);
      for (let k = 0; k < 3; k++) { const b = this._box(g, 0.05, 0.6, 0.02, iron, -1.3 + k * 0.14, 1.0, 0.35); b.rotation.z = 0.15; }
      const L = this._label('대장간', '#f2c27a'); L.position.set(0, 2.6, 0); g.add(L);
      return g;
    }
    // 무기고: 나무 무기 거치대
    _meshArmory() {
      const g = new THREE.Group(), wood = this._m(0x5a3a20), iron = this._m(0x8a8e94, 0.35, 0.8);
      for (const sx of [-0.7, 0.7]) this._box(g, 0.1, 1.7, 0.1, wood, sx, 0.85, 0);
      this._box(g, 1.6, 0.1, 0.12, wood, 0, 1.6, 0);
      this._box(g, 1.6, 0.1, 0.3, wood, 0, 0.35, 0.1);
      for (let i = 0; i < 4; i++) { const sw = this._box(g, 0.05, 1.05, 0.012, iron, -0.5 + i * 0.33, 0.95, 0.06); sw.rotation.z = (i % 2 ? 0.06 : -0.06); this._box(g, 0.2, 0.03, 0.04, this._m(0xb88a3a, 0.3, 0.8), -0.5 + i * 0.33, 1.4, 0.06); }
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16), this._m(0x7a1a1a, 0.6)); sh.rotation.x = Math.PI / 2; sh.position.set(1.05, 0.7, 0.1); g.add(sh);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), iron); boss.position.set(1.05, 0.7, 0.14); g.add(boss);
      const L = this._label('무기고', '#9be37a'); L.position.set(0, 2.25, 0); g.add(L);
      return g;
    }
    _meshBed() {
      const g = new THREE.Group(), wood = this._m(0x5a3a20);
      this._box(g, 1.0, 0.3, 2.0, wood, 0, 0.15, 0);
      this._box(g, 0.92, 0.2, 1.92, this._m(0xc8a85a, 0.98), 0, 0.4, 0); // 짚 매트
      this._box(g, 0.6, 0.12, 0.35, this._m(0xd8ccb0, 0.95), 0, 0.55, -0.72);
      this._box(g, 0.94, 0.06, 1.1, this._m(0x6a2a20, 0.95), 0, 0.52, 0.35); // 모직 담요
      this._box(g, 1.0, 0.7, 0.08, wood, 0, 0.5, -1.0);
      const L = this._label('짚 침대', '#9ec5ff'); L.position.set(0, 1.4, 0); g.add(L);
      return g;
    }
    // 마구간: 지붕 + 여물통 + 건초
    _meshGarage() {
      const g = new THREE.Group(), wood = this._m(0x5a4128), hay = this._m(0xd0b060, 0.98);
      for (const sx of [-1.8, 1.8]) for (const sz of [-1.1, 1.1]) this._box(g, 0.14, 2.6, 0.14, wood, sx, 1.3, sz);
      const r1 = this._box(g, 4.0, 0.08, 1.4, this._m(0x7a4a2a), 0, 2.75, -0.55); r1.rotation.x = 0.35;
      const r2 = this._box(g, 4.0, 0.08, 1.4, this._m(0x7a4a2a), 0, 2.75, 0.55); r2.rotation.x = -0.35;
      this._box(g, 1.6, 0.35, 0.5, wood, -0.6, 0.45, -0.7); // 여물통
      this._box(g, 1.5, 0.08, 0.4, hay, -0.6, 0.6, -0.7);
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.8, 12), hay); b.rotation.z = Math.PI / 2; b.position.set(1.1, 0.35 + (k === 2 ? 0.62 : 0), -0.6 + (k === 2 ? 0.4 : k * 0.8)); g.add(b); }
      this._box(g, 3.6, 0.1, 0.08, wood, 0, 0.9, 1.1);
      const L = this._label('마구간', '#ff9b6a'); L.position.set(0, 3.5, 0); g.add(L);
      return g;
    }
    _meshFire() {
      const g = new THREE.Group();
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; this._box(g, 0.22, 0.16, 0.18, this._m(0x555049), Math.cos(a) * 0.45, 0.08, Math.sin(a) * 0.45); }
      for (let i = 0; i < 3; i++) { const l = this._box(g, 0.08, 0.08, 0.7, this._m(0x3a2618), 0, 0.12, 0); l.rotation.y = i * 1.05; }
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85 }));
      flame.position.y = 0.42; g.add(flame);
      const light = new THREE.PointLight(0xff9a40, 1.6, 14, 2);
      light.position.y = 0.8; g.add(light);
      g.userData = { flame, light };
      return g;
    }
    // 화살탑: 나무 망루 위 노포(발리스타)
    _meshTurret() {
      const g = new THREE.Group(), wood = this._m(0x5a3a20), dark = this._m(0x3e2614);
      for (const sx of [-0.6, 0.6]) for (const sz of [-0.6, 0.6]) { const p = this._box(g, 0.14, 2.6, 0.14, wood, sx, 1.3, sz); p.rotation.z = -sx * 0.06; p.rotation.x = sz * 0.06; }
      for (const y of [0.8, 1.7]) { const b = this._box(g, 1.3, 0.08, 0.08, dark, 0, y, 0.62); b.rotation.z = 0.5; const c = this._box(g, 1.3, 0.08, 0.08, dark, 0, y, -0.62); c.rotation.z = -0.5; }
      this._box(g, 1.6, 0.1, 1.6, wood, 0, 2.6, 0);
      for (const [x, z, w, d] of [[0, 0.78, 1.6, 0.06], [0, -0.78, 1.6, 0.06], [0.78, 0, 0.06, 1.6], [-0.78, 0, 0.06, 1.6]]) this._box(g, w, 0.45, d, dark, x, 2.88, z);
      const head = new THREE.Group(); head.position.y = 2.95; g.add(head);
      this._box(head, 0.1, 0.1, 0.9, wood, 0, 0.1, 0.1);
      const bow = this._box(head, 1.0, 0.06, 0.08, dark, 0, 0.14, 0.45);
      bow.rotation.y = 0; this._box(head, 0.1, 0.3, 0.1, wood, 0, -0.08, 0);
      const flash = new THREE.Object3D(); head.add(flash);
      const L = this._label('화살탑', '#ffd070'); L.position.set(0, 3.7, 0); L.scale.set(1, 0.25, 1); g.add(L);
      g.userData = { head, flash };
      return g;
    }
    // 보물 상자 (mil = 쇠테를 두른 큰 상자)
    _meshCache(mil) {
      const g = new THREE.Group();
      const body = this._m(mil ? 0x4a2a18 : 0x6b4a2b, 0.9), band = this._m(mil ? 0xb88a3a : 0x3a3a38, 0.4, 0.7);
      this._box(g, 0.8, 0.42, 0.5, body, 0, 0.21, 0);
      for (const x of [-0.3, 0.3]) this._box(g, 0.05, 0.44, 0.52, band, x, 0.22, 0);
      const lidG = new THREE.Group(); lidG.position.set(0, 0.42, -0.25); g.add(lidG);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.8, 12, 1, false, 0, Math.PI), body); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.set(0, 0, 0.25); lid.scale.set(1, 1, 0.5); lidG.add(lid);
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.03), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffb000, emissiveIntensity: 0.9, metalness: 0.6 }));
      tag.position.set(0, 0.36, 0.26); g.add(tag);
      g.userData = { lid: lidG, tag };
      return g;
    }
    // 탈것 = 말 · 마차 (앞 = -z)
    _meshVehicle(t) {
      const kind = t === 'bike' ? 'pony' : t === 'buggy' ? 'warhorse' : 'wagon';
      const g = FA() ? FA().horseMesh(kind) : new THREE.Group();
      g.userData.wheels = [];
      return g;
    }
  }

  window.UrbanFPS.AshenOutpost = AshenOutpost;
})();
