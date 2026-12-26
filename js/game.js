window.UrbanFPS = window.UrbanFPS || {};

(function () {
  const {
    AudioEngine, UrbanMap, WeaponController, ThrowableManager,
    EnemyManager, AllyManager, SupplyManager, RangeManager, PostFX,
    WEAPON_CATALOG, AMMO_LABELS, WEAPON_CATEGORIES, SUPPLY_TYPES
  } = window.UrbanFPS;

  // 인벤토리(가방) 용량
  const BAG_LIMITS = { weapons: 3, medkits: 8, plates: 3, frag: 6, smoke: 6, adrenaline: 3, airstrike: 2, ammoPerType: 360 };
  // 탄약 박스 1개당 탄 수
  const AMMO_BOX_ROUNDS = { '5.56mm': 60, '7.62x51mm': 40, '7.62x39mm': 60, '9mm': 64, '.45ACP': 50, '9x39mm': 40, '.408': 14, '12ga': 21, '.50AE': 21, '.50BMG': 10, '7.62x54R': 50 };

  // 낮/밤 전환 주기 (초) — 웨이브와 무관하게 5분마다 전환
  const DAY_NIGHT_PERIOD = 300;

  const MODES = {
    story: { name: '스토리 작전: 잿빛 새벽', hostiles: 'OBSIDIAN PMC (흑요석)', start: '작전명: 잿빛 새벽', loadout: ['m4a1', 'ar15', 'p320'] },
    ops: { name: '시가전 작전', hostiles: 'HOSTILES (AKM/SVD/RPG)', start: '시가전 작전 개시', loadout: ['m4a1', 'ar15', 'p320'] },
    // 이라크 전쟁: 게임 규칙은 시가전 작전(ops)과 같고 맵만 이라크 사막 도시
    normandy: { name: '노르망디 상륙작전', hostiles: 'WEHRMACHT (독일군)', start: 'D-DAY 1944.6.6 — 해안 상륙 개시! 방어선을 돌파하라', loadout: ['garand', 'thompson', 'm1911'], map: 'normandy', play: 'ops' },
    iraq: { name: '이라크 전쟁', hostiles: 'INSURGENTS (AKM/SVD/RPG)', start: '이라크 전쟁 — 작전 개시', loadout: ['m4a1', 'ar15', 'p320'], map: 'iraq', play: 'ops' },
    zombie: { name: '좀비 웨이브', hostiles: 'INFECTED (좀비)', start: '감염자 무리 접근 중 — 머리를 노려라', loadout: ['m4a1', 'benelli', 'p320'] },
    // 좀비 아포칼립스: 미국 교외 주택가에서 혼자 생존 (주먹 · 손전등으로 시작, 웨이브 없음)
    zapoc: { name: '좀비 아포칼립스', hostiles: 'INFECTED', start: '1일째 오전 8시 — 집 안의 가구를 뒤져 물자를 모으세요 ([F 길게] 뒤지기 · [Tab] 가방 · [L] 손전등)', loadout: ['glock19'], map: 'suburb' },
    // 잿빛 전초기지: 기지 건설 + 로그라이크 원정 (js/outpost.js)
    outpost: { name: '잿빛 전초기지', hostiles: 'MONSTERS (몬스터)', start: '잿빛 전초기지', loadout: ['glock19'], map: 'forest' },
    // 백룸: 끝없는 누런 사무실 미로에서 EXIT 문 찾기 (js/backrooms.js)
    backrooms: { name: '백룸', hostiles: 'ENTITIES (그림자)', start: '백룸', loadout: ['glock19'], map: 'backrooms' },
    alien: { name: '외계인 침공', hostiles: 'INVADERS (외계인)', start: '외계 함대 강하 — 지구를 지켜라', loadout: ['scar', 'ar15', 'p320'] },
    range: { name: '사격장', hostiles: 'TARGETS', start: '사격장 — 모든 총기 시험 사격', loadout: ['m4a1', 'm240', 'p320'] }
  };

  // 난이도: 적 체력 · 적이 주는 피해 · 명중률 · 적 수 · 이동 속도
  const DIFFICULTIES = {
    // 전체적으로 이전보다 쉬운 밸런스 (보통 = 이전 쉬움과 보통의 중간)
    // 적 체력(hp)은 한 번 더 2/3 로 낮춤
    easy: { name: '쉬움', hp: 0.4, dmg: 0.35, acc: 0.55, count: 0.6, speed: 0.8 },
    normal: { name: '보통', hp: 0.57, dmg: 0.65, acc: 0.8, count: 0.85, speed: 0.92 },
    hard: { name: '어려움', hp: 0.73, dmg: 1.0, acc: 1.0, count: 1.05, speed: 1.0 },
    real: { name: '현실', hp: 0.53, dmg: 1.7, acc: 1.05, count: 1.0, speed: 1.05 }
  };

  function createEmptyBag() {
    const ammo = {};
    for (const k of Object.keys(AMMO_LABELS)) ammo[k] = 0;
    return { weapons: [], medkits: 1, plates: 0, adrenaline: 0, airstrike: 0, ammo };
  }

  class UrbanFPSGame {
    constructor() {
      this.container = document.getElementById('game-container');
      this.audio = new AudioEngine();

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      // 그래픽 품질: 저장된 선택(자동 · 낮음 · 보통 · 높음). 자동이면 컴퓨터 성능을 보고 처음 단계를 고름
      this.gfxPref = 'auto';
      try { const v = localStorage.getItem('urbanops-gfx'); if (['auto', 'low', 'mid', 'high'].includes(v)) this.gfxPref = v; } catch (e) { /* 저장소 사용 불가 */ }
      this.gfxLevel = this.gfxPref === 'auto' ? this._detectGfx() : this.gfxPref;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.container.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 650);
      this.camera.rotation.order = 'YXZ';
      this.scene.add(this.camera);

      UrbanMap.prototype.gfxLevel = this.gfxLevel; // 맵이 풀밭을 만들 때 바로 이 품질로
      this.map = new UrbanMap(this.scene);
      window.UrbanFPS.weaponEnvMap = window.UrbanFPS.createWeaponEnvMap(this.renderer);
      this.weapons = new WeaponController(this.camera, this.audio);
      this.weapons.onCasing = (w) => this._ejectCasing(w, true); // 볼트액션: 노리쇠를 당길 때 탄피 배출
      this.throwables = new ThrowableManager(this.scene, this.map, this.audio);
      this.enemyManager = new EnemyManager(this.scene, this.map, this.audio);
      this.allyManager = new AllyManager(this.scene, this.map, this.audio);
      this.allyManager.faceBuilder = this.enemyManager; // 아군 얼굴도 같은 얼굴 생성기 사용
      this.allyManager.onAllyEvent = (type, ally, by) => {
        if (type === 'selfheal') this._addKillfeed(`[${ally.name}] 자가 치료 (HP ${Math.ceil(ally.hp)})`, 'ally');
        else if (type === 'revived') this._addKillfeed(`[분대] ${by.name}이(가) ${ally.name} 소생 완료`, 'ally');
      };
      this.supplyManager = new SupplyManager(this.scene, this.map, this.audio);
      this.range = new RangeManager(this.scene, this.map, this.audio);
      this.campaign = new window.UrbanFPS.Campaign(this);
      this.dday = new window.UrbanFPS.DDay(this);
      this.builder = new window.UrbanFPS.BuildManager(this);
      this.melee = new window.UrbanFPS.MeleeManager(this);
      this.fantasy = window.UrbanFPS.FANTASY ? new window.UrbanFPS.FANTASY.FantasyArms(this) : null; // 잿빛 전초기지: 활 · 석궁 · 지팡이 · 화승총
      this.binoc = window.UrbanFPS.BinocManager ? new window.UrbanFPS.BinocManager(this) : null;
      this.flame = window.UrbanFPS.FlameManager ? new window.UrbanFPS.FlameManager(this) : null;
      this.grenadeView = new window.UrbanFPS.GrenadeThrowView(this.camera);
      this.zs = window.UrbanFPS.ZSurvival ? new window.UrbanFPS.ZSurvival(this) : null; // 좀비 아포칼립스 전용
      this.outpost = window.UrbanFPS.AshenOutpost ? new window.UrbanFPS.AshenOutpost(this) : null; // 잿빛 전초기지 전용
      this.backrooms = window.UrbanFPS.Backrooms ? new window.UrbanFPS.Backrooms(this) : null; // 백룸 전용
      // 온라인 협동: 네트워크 관리자 + 동기화 고리
      this.net = new window.UrbanFPS.NetManager(this);
      this.enemyManager.onPuppetHit = (e, dmg, hit) => this.net.sendHit(e, dmg, hit);
      this.enemyManager.onKilled = (e, hit) => { if (this.net.inGame && this.net.isHost) this.net.sendKill(e, hit); };
      this.enemyManager.onFx = (fx) => { if (this.net.inGame && this.net.isHost) this.net.sendFx(fx); };
      this.builder.onBuilt = (sid, ti, pl) => { if (this.net.inGame) this.net.broadcast({ t: 'build', sid, ti, pl }); };
      this.builder.onRemoved = (sid) => { if (this.net.inGame) this.net.broadcast({ t: 'unbuild', sid }); };
      this.builder.onDamaged = (sid, hp) => { if (this.net.inGame && this.net.isHost) this.net.broadcast({ t: 'sdmg', sid, hp: Math.round(hp) }); };
      // RPG 직격 1발 ≈ 내구도 45 (모래주머니 3발 · 바리케이드 2발 · 콘크리트 5발 · 진지 4발)
      this.enemyManager.onNearMiss = (k, from) => this._onNearMiss(k, from);
      this.enemyManager.onStructureBlast = (pos, radius) => this.builder.applyBlast(pos, radius * 0.75, 45);
      this.playerKills = 0;
      this.playerHeadshots = 0;
      this.postfx = new PostFX(this.renderer, this.scene, this.camera);
      this._applyGfx(this.gfxLevel, true);
      this.mode = 'ops';
      this.selectedMode = 'ops';
      this.difficulty = 'normal';
      try { const d = localStorage.getItem('urbanops-difficulty'); if (d && DIFFICULTIES[d]) this.difficulty = d; } catch (e) { /* 저장소 사용 불가 */ }
      this.diff = DIFFICULTIES[this.difficulty];
      this.thumbs = new window.UrbanFPS.Thumbnailer(this.renderer, this.enemyManager);
      this.exhausted = false;
      this.eyeCur = 1.72;
      this.healTarget = null;
      this.healProgress = 0;
      this.rallyMarker = null;

      // 폭발 시 화면 흔들림
      // 전투 이펙트: 건물 손상 · 불 · 연기 기둥 · 총구 연기
      this.vfx = new window.UrbanFPS.VFX(this.scene, this.map);
      // 백룸에는 전장 장식(길거리 불 · 그을음)이 없음
      if (this.map.theme !== 'backrooms') { try { this.vfx.decorateMap(7); } catch (e) { console.warn('vfx decorate failed', e); } }
      const onBoom = (pos, scale = 1) => {
        const d = pos.distanceTo(this.playerPos);
        this.shake = Math.max(this.shake, Math.min(1.2, (scale * 14) / (d + 4)));
        if (this.vfx) this.vfx.addScorch(pos, 2.5 + Math.min(3, scale * 2.2));
        // 폭발 범위 안의 빨간 드럼통도 유폭
        for (const dr of this.map.explosiveDrums || []) {
          if (!dr.alive || dr.exploding) continue;
          const dd = Math.hypot(dr.x - pos.x, dr.z - pos.z);
          if (dd < 3.5 * Math.max(1, scale) && Math.abs(pos.y - 0.6) < 4) setTimeout(() => this._damageDrum(dr, 100, false), 80 + dd * 40);
        }
      };
      this.throwables.onExplosion = onBoom;
      this.enemyManager.onExplosion = onBoom;

      this.shake = 0;
      this.hitPulse = 0;
      this.casings = [];
      this.casingGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.028, 6);
      this.casingGeoShell = new THREE.CylinderGeometry(0.01, 0.01, 0.06, 8);
      this.casingGeoRifle = new THREE.CylinderGeometry(0.0062, 0.0068, 0.062, 8); // 소총탄 탄피 (볼트액션)
      this.casingMat = new THREE.MeshStandardMaterial({ color: 0xc89b3c, roughness: 0.3, metalness: 0.9 });
      this.shellMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5, metalness: 0.2 });
      this.dustGeo = new THREE.SphereGeometry(0.12, 6, 5);
      this.airstrikes = [];
      this.adrenalineTimer = 0;
      this.sprayCount = 0;
      this.sprayTimer = 0;
      this.playerDead = false;
      this.deathCam = null;
      this.downAnim = 0;
      this.landDip = 0;
      this.headBob = 0;
      this.mothership = null;

      this.particles = [];
      this.playerTracers = [];
      this.decals = [];
      this.raycaster = new THREE.Raycaster();

      // Player state
      const SP = window.UrbanFPS.PLAYER_SPAWN;
      this.playerPos = new THREE.Vector3(SP.x, 1.72 + (SP.y || 0), SP.z);
      this.velocityY = 0;
      this.isGrounded = true;
      this.stance = 'stand'; // 'stand' | 'crouch' | 'prone'
      this.leanValue = 0; // -1 left .. +1 right
      this.yaw = 0;
      this.pitch = 0;
      this.recoilOffsetPitch = 0;
      this.recoilOffsetYaw = 0;
      this.maxHp = 150; // 플레이어 최대 체력
      this.hp = this.maxHp;
      this.armor = 25;
      this.stamina = 100;
      this.fragCount = 2;
      this.smokeCount = 2;
      this.nvgOn = false;
      this.visionMode = 'off';
      this.footstepTimer = 0;
      this.scopeSwayPhase = 0;

      // Inventory bag
      this.bag = createEmptyBag();
      this.weapons.ammoPool = this.bag.ammo;
      this.inventoryOpen = false;
      this.supplyCrate = null;
      this.healCooldown = 0;
      this.dayNightTimer = DAY_NIGHT_PERIOD;
      this._clockSynced = false;
      this.fullMapOpen = false;
      this.fullMapStatic = null;

      // Mounted M2 Browning & Player Downed state
      this.mountedM2 = null;
      this.playerDowned = false;
      this.playerDownedTimer = 0;

      // Match state
      this.state = 'menu';
      this.wave = 1;
      this.score = 0;
      this.kills = 0;
      this.headshots = 0;
      this.wavePauseTimer = 0;
      this.elapsedTime = 0;

      // Input & Settings
      this.keys = {};
      this.mouseDownLeft = false;
      this.mouseDownMiddle = false;
      this.justPressedLeft = false;
      this.justPressedInteract = false;
      this.justPressedAllySwap = false;
      this.mouseSens = 1.0;
      this.adsToggleMode = false;

      this.dom = {
        hud: document.getElementById('hud'),
        startScreen: document.getElementById('start-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        gameoverScreen: document.getElementById('gameover-screen'),
        nvgOverlay: document.getElementById('nvg-overlay'),
        smokeVignette: document.getElementById('smoke-vignette'),
        scopeOverlay: document.getElementById('scope-overlay'),
        scopeZoomBadge: document.getElementById('scope-zoom-badge'),
        scopeHint: document.getElementById('scope-hint'),
        downedOverlay: document.getElementById('downed-overlay'),
        downedSub: document.getElementById('downed-sub'),
        downedReviveFill: document.getElementById('downed-revive-fill'),
        downedTimer: document.getElementById('downed-timer'),
        crosshair: document.getElementById('crosshair'),
        hitmarker: document.getElementById('hitmarker'),
        damageVignette: document.getElementById('damage-vignette'),
        hitTint: document.getElementById('hit-tint'),
        hitDir: document.getElementById('hit-dir'),
        lowhpVignette: document.getElementById('lowhp-vignette'),
        suppressVignette: document.getElementById('suppress-vignette'),
        scopeReticle: document.getElementById('scope-reticle'),
        scopeShadow: document.getElementById('scope-shadow'),
        scopeBreath: document.getElementById('scope-breath'),
        scopeBreathFill: document.getElementById('scope-breath-fill'),
        scopeBreathLabel: document.getElementById('scope-breath-label'),
        damageIndicators: document.getElementById('damage-indicators'),
        centerBanner: document.getElementById('center-banner'),
        interactPrompt: document.getElementById('interact-prompt'),
        interactKey: document.getElementById('interact-key'),
        interactText: document.getElementById('interact-text'),
        reviveWrap: document.getElementById('revive-bar-wrap'),
        reviveText: document.getElementById('revive-text'),
        reviveFill: document.getElementById('revive-fill'),
        reloadWrap: document.getElementById('reload-bar-wrap'),
        reloadFill: document.getElementById('reload-fill'),
        killfeed: document.getElementById('killfeed'),
        minimap: document.getElementById('minimap'),
        squadList: document.getElementById('squad-list'),
        hp: document.getElementById('hud-hp'),
        armor: document.getElementById('hud-armor'),
        hpBar: document.getElementById('hud-hp-bar'),
        armorBar: document.getElementById('hud-armor-bar'),
        staminaBar: document.getElementById('hud-stamina-bar'),
        stance: document.getElementById('hud-stance'),
        nvgTag: document.getElementById('hud-nvg'),
        timeOfDay: document.getElementById('hud-timeofday'),
        wave: document.getElementById('hud-wave'),
        enemies: document.getElementById('hud-enemies'),
        supplyTimer: document.getElementById('hud-supply-timer'),
        score: document.getElementById('hud-score'),
        kills: document.getElementById('hud-kills'),
        frag: document.getElementById('hud-frag'),
        smoke: document.getElementById('hud-smoke'),
        weaponName: document.getElementById('hud-weapon-name'),
        opticName: document.getElementById('hud-optic-name'),
        fireMode: document.getElementById('hud-firemode'),
        ammoMag: document.getElementById('hud-ammo-mag'),
        ammoReserve: document.getElementById('hud-ammo-reserve'),
        slotSupply: document.getElementById('slot-supply'),
        slotSupplyName: document.getElementById('slot-supply-name'),
        slotSupplyOptic: document.getElementById('slot-supply-optic'),
        slots: Array.from(document.querySelectorAll('.weapon-slots .slot')),
        medkit: document.getElementById('hud-medkit'),
        plate: document.getElementById('hud-plate'),
        bagAmmo: document.getElementById('hud-ammo-bag'),
        weaponCat: document.getElementById('hud-weapon-cat'),
        dayCycle: document.getElementById('hud-daycycle'),
        inventory: document.getElementById('inventory-screen'),
        invEquipped: document.getElementById('inv-equipped'),
        invMelee: document.getElementById('inv-melee'),
        invStored: document.getElementById('inv-stored'),
        invConsumables: document.getElementById('inv-consumables'),
        invAmmo: document.getElementById('inv-ammo'),
        invCapacity: document.getElementById('inv-capacity'),
        keyguide: document.getElementById('keyguide'),
        supply: document.getElementById('supply-screen'),
        supplyList: document.getElementById('supply-list'),
        supplyStatus: document.getElementById('supply-status'),
        fullmap: document.getElementById('fullmap-screen'),
        fullmapCanvas: document.getElementById('fullmap-canvas'),
        hostilesLabel: document.getElementById('hud-hostiles-label'),
        adren: document.getElementById('hud-adren'),
        airstrike: document.getElementById('hud-airstrike'),
        adrenTag: document.getElementById('hud-adren-tag'),
        rangePanel: document.getElementById('range-panel'),
        rangeStats: document.getElementById('range-stats'),
        armory: document.getElementById('armory-screen'),
        armoryList: document.getElementById('armory-list'),
        gameoverTitle: document.getElementById('go-title')
      };
      this.armoryOpen = false;

      this.minimapCtx = this.dom.minimap.getContext('2d');
      this.hitmarkerTimer = 0;
      this.damageFlashTimer = 0;
      this.bannerTimer = 0;

      this._bindEvents();
      // 무기 사진을 유휴 시간에 미리 만들어 둠 (인벤토리 첫 오픈 시 끊김 방지)
      const ids = Object.keys(WEAPON_CATALOG);
      let ti = 0;
      const warm = () => {
        if (ti >= ids.length) return;
        this.thumbs.weaponImage(ids[ti++]);
        setTimeout(warm, 60);
      };
      setTimeout(warm, 1500);
      this.lastTime = performance.now();
      this._loop(this.lastTime);
    }

    _bindEvents() {
      window.addEventListener('resize', () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.postfx.setSize(window.innerWidth, window.innerHeight);
      });

      // 모드 선택 카드
      const modeCards = Array.from(document.querySelectorAll('.mode-card'));
      const startBtn = document.getElementById('btn-start');
      const isOnline = (m) => m === 'online';
      const selectMode = (m) => {
        this.selectedMode = m;
        modeCards.forEach((c) => c.classList.toggle('selected', c.dataset.mode === m));
        startBtn.textContent = isOnline(m) ? '온라인 방 만들기 / 참가' : `${MODES[m].name} 시작 (CLICK TO DEPLOY)`;
      };
      // 맵은 모드가 정함: '이라크 전쟁'만 이라크 맵, 나머지 모드는 모두 도시 맵.
      // 맵은 페이지를 열 때 한 번 생성되므로, 다른 맵이 필요한 모드를 고르면 저장 후 새로고침
      // 잿빛 전초기지 원정 중이면 '도시#run' (원정용 시드 도시) — 다른 모드는 기본 도시로 다시 불러옴
      const curMap = (window.UrbanFPS.MAP_THEME || 'city') + (window.UrbanFPS.MAP_SEEDED ? '#run' : '');
      // 온라인은 로비에서 고른 모드가 맵을 정함 (지금 맵 그대로 로비 열기)
      const needMap = (m) => (m === 'online' ? curMap : m === 'outpost' && this.outpost ? this.outpost.neededMap() : (MODES[m] && MODES[m].map) || 'city');
      const switchTo = (m) => {
        if (needMap(m) === curMap) return false;
        try {
          localStorage.setItem('urbanops-map', needMap(m).split('#')[0]);
          localStorage.setItem('urbanops-mode', m);
        } catch (e) { /* 무시 */ }
        document.getElementById('btn-start').textContent = '맵 불러오는 중…';
        location.reload();
        return true;
      };
      modeCards.forEach((c) => {
        c.addEventListener('click', () => { selectMode(c.dataset.mode); switchTo(c.dataset.mode); });
        c.addEventListener('dblclick', () => {
          selectMode(c.dataset.mode);
          if (switchTo(c.dataset.mode)) return;
          this.audio.init();
          if (isOnline(c.dataset.mode)) this.net.openLobby();
          else this.startNewGame();
        });
      });
      let savedMode = 'ops';
      try { const m = localStorage.getItem('urbanops-mode'); if (m && (MODES[m] || m === 'online')) savedMode = m; } catch (e) { /* 무시 */ }
      if (needMap(savedMode) !== curMap) savedMode = curMap === 'city' ? 'ops' : curMap === 'suburb' ? 'zapoc' : curMap === 'forest' || curMap === 'forest#run' ? 'outpost' : curMap;
      selectMode(savedMode);
      // 잿빛 전초기지: 기지 ↔ 원정 이동 뒤 새로고침되면 바로 이어서 시작
      try {
        const auto = localStorage.getItem('urbanops-autostart');
        if (auto === 'outpost' || auto === 'backrooms') {
          localStorage.removeItem('urbanops-autostart');
          if (savedMode === auto) setTimeout(() => this.startNewGame(auto), 0);
        }
      } catch (e) { /* 무시 */ }

      // 난이도 선택
      const diffBtns = Array.from(document.querySelectorAll('.diff-btn'));
      const selectDiff = (d) => {
        this.difficulty = d;
        diffBtns.forEach((b) => b.classList.toggle('selected', b.dataset.diff === d));
        try { localStorage.setItem('urbanops-difficulty', d); } catch (e) { /* 무시 */ }
      };
      diffBtns.forEach((b) => b.addEventListener('click', () => selectDiff(b.dataset.diff)));
      selectDiff(this.difficulty);

      // 전체 지도: 좌클릭 = 분대 이동 지점 지정, 우클릭 = 해제(플레이어 추종)
      this.dom.fullmapCanvas.addEventListener('mousedown', (e) => {
        if (!this.fullMapOpen) return;
        e.preventDefault();
        e.stopPropagation();
        // 노르망디: 분대 집결 · 추종 명령 불가 (분대는 작전 지시에 따라서만 움직임)
        if (this.map.theme === 'normandy') {
          if (e.button === 0 || e.button === 2) this._showBanner('노르망디 — 분대는 중대장 지시에 따라 움직입니다 (분대 명령 불가)', 1.6);
          return;
        }
        if (e.button === 2) { this._setRally(null); return; }
        if (e.button !== 0) return;
        const rect = this.dom.fullmapCanvas.getBoundingClientRect();
        const cx = (e.clientX - rect.left) * (this.dom.fullmapCanvas.width / rect.width);
        const cy = (e.clientY - rect.top) * (this.dom.fullmapCanvas.height / rect.height);
        const T = this._fullMapTransform(this.dom.fullmapCanvas);
        const B = this._mapBounds();
        const wx = T.ix(cx);
        const wz = T.iz(cy);
        if (wx < B.minX || wx > B.maxX || wz < B.minZ || wz > B.maxZ) return;
        this._setRally({ x: wx, z: wz });
      });

      startBtn.addEventListener('click', () => {
        this.audio.init();
        if (switchTo(this.selectedMode)) return;
        if (isOnline(this.selectedMode)) { this.net.openLobby(); return; }
        this.startNewGame();
      });

      // ---------- 온라인 로비 ----------
      const $ = (id) => document.getElementById(id);
      $('btn-lobby-create').addEventListener('click', () => { this.audio.init(); this.net.host(); });
      $('btn-lobby-join').addEventListener('click', () => { this.audio.init(); this.net.join($('lobby-code-input').value); });
      $('lobby-code-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') this.net.join($('lobby-code-input').value); e.stopPropagation(); });
      $('lobby-name').addEventListener('keydown', (e) => e.stopPropagation());
      $('btn-lobby-leave').addEventListener('click', () => this.net.leave());
      $('btn-lobby-close').addEventListener('click', () => this.net.closeLobby());
      $('btn-lobby-start').addEventListener('click', () => this.net.requestStart());
      $('btn-lobby-copy').addEventListener('click', () => {
        const code = this.net.code || '';
        try { navigator.clipboard.writeText(code); } catch (e) { /* 무시 */ }
        $('btn-lobby-copy').textContent = '복사됨!';
        setTimeout(() => { $('btn-lobby-copy').textContent = '코드 복사'; }, 1200);
      });
      const syncLobby = () => this.net.setLobby($('lobby-mode').value, $('lobby-diff').value);
      $('lobby-mode').addEventListener('change', syncLobby);
      // 방장 맵이 달라 새로고침했으면 자동으로 다시 참가
      setTimeout(() => this.net.resumeAutoJoin(), 300);
      $('lobby-diff').addEventListener('change', syncLobby);
      $('lobby-chat-input').addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { this.net.sendChat(e.target.value); e.target.value = ''; }
      });
      // 게임 중 채팅 입력
      $('chat-input').addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { this.net.sendChat(e.target.value); e.target.value = ''; this._closeChat(); }
        else if (e.key === 'Escape') { e.target.value = ''; this._closeChat(); }
      });
      document.getElementById('btn-resume').addEventListener('click', () => this.resumeGame());
      // 온라인에서는 방장만 방 전체를 다시 시작할 수 있음
      const restart = () => {
        if (this.net.inGame) {
          if (this.net.isHost) this.net.requestStart();
          else this._showBanner('방장이 다시 시작할 때까지 기다려 주세요', 1.6);
          return;
        }
        this.startNewGame(this.mode);
      };
      document.getElementById('btn-restart').addEventListener('click', restart);
      document.getElementById('btn-retry').addEventListener('click', restart);
      document.getElementById('btn-menu').addEventListener('click', () => this.returnToMenu());
      // 스토리: 브리핑 → 작전 개시 / 체크포인트 재시작 / 엔딩
      document.getElementById('btn-story-go').addEventListener('click', () => this._beginStory());
      document.getElementById('btn-checkpoint').addEventListener('click', () => this._retryCheckpoint());
      document.getElementById('btn-ending-menu').addEventListener('click', () => this.returnToMenu());
      document.getElementById('btn-ending-again').addEventListener('click', () => {
        document.getElementById('ending-screen').classList.add('hidden');
        this.startNewGame('story');
      });
      document.getElementById('btn-go-menu').addEventListener('click', () => this.returnToMenu());
      document.getElementById('btn-armory-close').addEventListener('click', () => this.toggleArmory(false));
      this.dom.armory.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-arm]');
        if (btn) this._equipFromArmory(btn.dataset.arm);
      });
      const fxBox = document.getElementById('opt-postfx');
      fxBox.checked = this.postfx.enabled;
      fxBox.disabled = !this.postfx.available;
      fxBox.addEventListener('change', (e) => this.postfx.setEnabled(e.target.checked));
      const gfxSel = document.getElementById('opt-gfx');
      gfxSel.value = this.gfxPref;
      gfxSel.addEventListener('change', (e) => {
        this.gfxPref = e.target.value;
        try { localStorage.setItem('urbanops-gfx', this.gfxPref); } catch (er) { /* 저장소 사용 불가 */ }
        this._applyGfx(this.gfxPref === 'auto' ? this._detectGfx() : this.gfxPref);
      });
      const fpsBox = document.getElementById('opt-fps');
      try { fpsBox.checked = localStorage.getItem('urbanops-fps') === '1'; } catch (er) { /* 저장소 사용 불가 */ }
      document.getElementById('fps-meter').classList.toggle('hidden', !fpsBox.checked);
      fpsBox.addEventListener('change', (e) => {
        document.getElementById('fps-meter').classList.toggle('hidden', !e.target.checked);
        try { localStorage.setItem('urbanops-fps', e.target.checked ? '1' : '0'); } catch (er) { /* 저장소 사용 불가 */ }
      });

      const sensSlider = document.getElementById('opt-sens');
      const sensVal = document.getElementById('sens-val');
      sensSlider.addEventListener('input', (e) => {
        this.mouseSens = parseFloat(e.target.value);
        sensVal.textContent = this.mouseSens.toFixed(1);
      });

      const volSlider = document.getElementById('opt-vol');
      const volVal = document.getElementById('vol-val');
      volSlider.addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        this.audio.setVolume(v);
        volVal.textContent = `${Math.round(v * 100)}%`;
      });

      document.getElementById('opt-ads-toggle').addEventListener('change', (e) => {
        this.adsToggleMode = e.target.checked;
      });

      document.addEventListener('pointerlockchange', () => {
        const locked = document.pointerLockElement === this.renderer.domElement;
        if (!locked && this.state === 'playing' && !this._uiOpen()) {
          this.pauseGame();
        }
      });

      document.getElementById('btn-inv-close').addEventListener('click', () => this.toggleInventory(false));
      this.dom.inventory.addEventListener('click', (e) => this._onInventoryClick(e));
      this.dom.supply.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-take]');
        if (btn && !btn.disabled) this._takeSupplyItem(parseInt(btn.dataset.take, 10));
      });
      document.getElementById('btn-supply-close').addEventListener('click', () => this.closeSupply());

      // 해킹 화면 버튼 · 편집기
      document.getElementById('btn-hack-run').addEventListener('click', () => this._runHack());
      document.getElementById('btn-hack-hint').addEventListener('click', () => this._hackHint());
      document.getElementById('btn-hack-close').addEventListener('click', () => this.closeHack(false));
      const hackTa = document.getElementById('hack-code');
      hackTa.addEventListener('input', () => this._hackGutter());
      hackTa.addEventListener('scroll', () => { document.getElementById('hack-gutter').scrollTop = hackTa.scrollTop; });
      hackTa.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          // Tab = 공백 4칸 들여쓰기
          e.preventDefault();
          const s = hackTa.selectionStart;
          hackTa.value = hackTa.value.slice(0, s) + '    ' + hackTa.value.slice(hackTa.selectionEnd);
          hackTa.selectionStart = hackTa.selectionEnd = s + 4;
          this._hackGutter();
        }
      });

      document.addEventListener('keydown', (e) => {
        // 해킹 중에는 게임 조작 대신 코드 입력 (Esc 닫기 · Ctrl+Enter 실행)
        if (this.hackOpen) {
          if (e.code === 'Escape') this.closeHack(false);
          else if (e.code === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this._runHack(); }
          return;
        }
        // 온라인: Enter = 채팅 입력 (입력 중에는 게임 조작 없음)
        if (this.chatOpen) return;
        if (this.net.inGame && e.code === 'Enter' && this.state === 'playing' && !this._uiOpen()) {
          e.preventDefault();
          this._openChat();
          return;
        }
        // 일시정지 화면에서 Esc 한 번 더 = 닫고 게임으로 복귀
        //  (일시정지를 연 Esc 와 겹치지 않도록 잠깐 뒤부터)
        if (e.code === 'Escape' && !e.repeat && (this.state === 'paused' || this.onlinePause)
          && performance.now() - (this._pausedAt || 0) > 350) {
          e.preventDefault();
          this.resumeGame();
          this._relockHint();
          return;
        }
        if (this.onlinePause) return;
        if (e.code === 'Tab') e.preventDefault();
        if (e.code === 'KeyF' && !this.keys['KeyF']) this.justPressedInteract = true;
        if (e.code === 'KeyV' && !this.keys['KeyV']) this.justPressedAllySwap = true;
        const wasDown = this.keys[e.code];
        this.keys[e.code] = true;
        // 지도 · 인벤토리: Esc = 닫기 / 지도 보다가 Tab·I = 인벤토리로 / 인벤토리 보다가 M = 지도로
        if (this.state === 'playing' && !wasDown && (this.fullMapOpen || this.inventoryOpen)) {
          if (e.code === 'Escape') {
            e.preventDefault();
            if (this.fullMapOpen) this.toggleFullMap(false);
            if (this.inventoryOpen) this.toggleInventory(false);
            this._relockHint();
            return;
          }
          if (this.fullMapOpen && (e.code === 'Tab' || e.code === 'KeyI') && this.mode !== 'range' && !this.playerDowned) {
            this.toggleInventory(true);
            this.toggleFullMap(false);
            return;
          }
          if (this.inventoryOpen && e.code === 'KeyM') {
            this.toggleFullMap(true);
            this.toggleInventory(false);
            return;
          }
        }
        if (e.code === 'KeyP' && !wasDown && this.state === 'playing') {
          this.dom.keyguide.classList.toggle('collapsed');
          return;
        }
        if (e.code === 'KeyM' && !wasDown && this.state === 'playing' && !(this.backrooms && this.backrooms.active)) { // 백룸: 지도 없음
          this.toggleFullMap();
          return;
        }
        if (this.state !== 'playing' || this.playerDowned) return;
        // 좀비 아포칼립스: 전용 키 (가방 · 손전등 · 치료 · 먹기 · 총 칸)
        if (this.zs && this.zs.active && this.zs.onKey(e.code, wasDown)) return;
        if (this.outpost && this.outpost.active && this.outpost.onKey(e.code, wasDown)) return;
        if (this.backrooms && this.backrooms.active && this.backrooms.onKey(e.code, wasDown)) return;

        // Supply crate selection screen: F / Esc / Tab closes
        if (this.supplyCrate) {
          if ((e.code === 'KeyF' || e.code === 'Escape' || e.code === 'Tab' || e.code === 'KeyI') && !wasDown) this.closeSupply();
          return;
        }

        // 사격장: Tab = 무기고 패널
        if (this.mode === 'range' && (e.code === 'Tab' || e.code === 'KeyI') && !wasDown) {
          this.toggleArmory();
          return;
        }
        if (this.armoryOpen) {
          if (e.code === 'Escape') this.toggleArmory(false);
          return;
        }

        // Inventory bag toggle (Tab / I)
        if ((e.code === 'Tab' || e.code === 'KeyI') && !wasDown) {
          this.toggleInventory();
          return;
        }
        if (this.inventoryOpen) {
          if (e.code === 'Escape') this.toggleInventory(false);
          return;
        }

        if (e.code === 'KeyH' && !wasDown) {
          this._useMedkit();
          return;
        }
        if (e.code === 'KeyJ' && !wasDown) {
          this._useArmorPlate();
          return;
        }
        if (e.code === 'KeyK' && !wasDown) {
          this._useAdrenaline();
          return;
        }
        // URG-I: Z = 3배 배율기 접기/펴기
        if (e.code === 'KeyZ' && !wasDown && !this.mountedM2 && this._toggleUrgiMag()) return;
        // URG-I: L = 표적 지시기 (꺼짐 → 레이저 → 플래시 → 레이저+플래시)
        if (e.code === 'KeyL' && !wasDown && !this.mountedM2 && this._cycleUrgiTac()) return;
        if (e.code === 'KeyX' && !wasDown && !this.mountedM2) {
          this._callAirstrike();
          return;
        }
        if (e.code === 'KeyY' && !wasDown && this.mode === 'range') {
          this.range.clearHoles();
          this.range.resetStats();
          this._showBanner('표적 탄흔 · 기록 초기화', 1.2);
          return;
        }

        if (e.code === 'KeyN' && !wasDown && this.map.theme === 'normandy') {
          this._showBanner('1944년 — 야간투시경 · 열상 장비가 없습니다', 1.4);
          return;
        }
        if ((e.code === 'KeyQ' || e.code === 'KeyE') && !wasDown) {
          const d = e.code === 'KeyE' ? 1 : -1;
          this.leanHold = this.leanHold === d ? 0 : d;
        }
        if (e.code === 'KeyN' && !wasDown) {
          // 끔 → 야간투시(증폭) → 열감지(백열) → [개발자 모드: 컬러 열화상] → 끔
          const next = this.visionMode === 'off' ? 'nvg' : this.visionMode === 'nvg' ? 'thermal'
            : this.visionMode === 'thermal' && window.UrbanFPS.dev ? 'thermalc' : 'off';
          this._setVision(next);
          this.audio.playNvgToggle(next !== 'off');
          return;
        }

        if (e.code === 'KeyG' && this.fragCount > 0 && !this.mountedM2) {
          this._startGrenadeThrow('frag');
          return;
        }

        if (e.code === 'KeyT' && this.smokeCount > 0 && !this.mountedM2) {
          this._startGrenadeThrow('smoke');
          return;
        }

        if (this.mountedM2) return;

        // 저격수(노르망디): 4번 = 쌍안경, 5번 = 망치
        const binocKit = this._hasBinoc();
        const hammerKey = binocKit ? 'Digit5' : 'Digit4';
        if (binocKit && e.code === 'Digit4' && !wasDown) {
          if (this.binoc.active) this._exitBinoc();
          else {
            if (this.builder.active) this._exitBuild();
            this.melee.exit();
            this.binoc.enter();
            this._updateWeaponUI();
          }
          return;
        }
        // 4번: 망치(건설 도구) — 고정 칸, 다시 누르면 들고 있던 총으로
        if (e.code === hammerKey && !wasDown) {
          if (this.builder.active) this._exitBuild();
          else if (this.builder.enter()) { this.melee.exit(); if (this.binoc) this.binoc.exit(); this._updateWeaponUI(); }
          return;
        }
        if (this.builder.active) {
          // R: +15° · B: -15° (누르고 있으면 계속 회전) · 5~9,0: 구조물 빠른 선택 · 휠: 전체 순환
          if (e.code === 'KeyR') { this.builder.rotate(1); return; }
          if (e.code === 'KeyB') { this.builder.rotate(-1); return; }
          const di = (binocKit ? ['Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'] : ['Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0']).indexOf(e.code);
          if (di >= 0) { this.builder.select(di); return; }
          if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') this._exitBuild();
        }
        // 5번: 근접무기 (다시 누르면 나이프 → 마체테 → 도끼 → 야구방망이 순환)
        if (e.code === 'Digit5' && !wasDown) {
          // 노르망디: 근접무기 없음
          if (window.UrbanFPS.MAP_THEME === 'normandy') { this._showBanner('노르망디 작전에는 근접무기가 없습니다', 1.4); return; }
          this.melee.toggle();
          this._updateWeaponUI();
          return;
        }
        if (this.melee.active && e.code === 'KeyR') return;

        if (e.code === 'Digit1') this._selectWeapon(0);
        else if (e.code === 'Digit2') this._selectWeapon(1);
        else if (e.code === 'Digit3') this._selectWeapon(2);
        else if (e.code === 'KeyR') this.weapons.startReload();
        else if (e.code === 'KeyB') {
          const mode = this.weapons.toggleFireMode();
          this._showBanner(`사격 모드: ${this.weapons.getFireModeLabel(mode)}`, 1.1);
        } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
          // Cycle Stand -> Crouch -> Prone -> Stand
          this.stance = this.stance === 'stand' ? 'crouch' : this.stance === 'crouch' ? 'prone' : 'stand';
        } else if (e.code === 'Space' && this.isGrounded) {
          this.velocityY = 6.8;
          this.isGrounded = false;
          this.stance = 'stand';
        }
      });

      document.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      window.addEventListener('wheel', (e) => {
        if (this.state !== 'playing' || this.playerDowned || this.mountedM2 || this._uiOpen()) return;
        if (this.builder.active) {
          this.builder.cycle(e.deltaY > 0 ? 1 : -1);
          return;
        }
        if (this.zs && this.zs.active && !(this.weapons.isAds && this.weapons.getCurrentWeapon().opticType === 'scope')) { this.zs.onWheel(e.deltaY > 0 ? 1 : -1); return; }
        const curW = this.weapons.getCurrentWeapon();
        if (curW.opticType === 'scope' && this.weapons.isAds) {
          this.weapons.stepScopeZoom(e.deltaY < 0 ? 1 : -1);
          return;
        }
        const dir = e.deltaY > 0 ? 1 : -1;
        const count = this.weapons.weapons.length;
        const next = (this.weapons.currentIndex + dir + count) % count;
        this._selectWeapon(next);
      }, { passive: true });

      window.addEventListener('mousedown', (e) => {
        if (this.state !== 'playing' || this._uiOpen()) return;
        if (document.pointerLockElement !== this.renderer.domElement) {
          this.renderer.domElement.requestPointerLock();
          return;
        }
        if (this.playerDowned) return;
        if (e.button === 0) {
          this.mouseDownLeft = true;
          this.justPressedLeft = true;
        } else if (e.button === 1) {
          this.mouseDownMiddle = true;
          this._toggleUrgiMag();
          e.preventDefault();
        } else if (e.button === 2 && this.builder.active) {
          this.builder.dismantleTarget();
        } else if (e.button === 2 && this.binoc && this.binoc.active) {
          this.binoc.setZoom(this.adsToggleMode ? !this.binoc.zoomed : true);
        } else if (e.button === 2 && this.melee.active) {
          // 근접무기: 우클릭 조준 없음
        } else if (e.button === 2 && !this.mountedM2) {
          if (this.adsToggleMode) this.weapons.isAds = !this.weapons.isAds;
          else this.weapons.isAds = true;
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouseDownLeft = false;
        else if (e.button === 1) this.mouseDownMiddle = false;
        else if (e.button === 2 && !this.adsToggleMode) { this.weapons.isAds = false; if (this.binoc) this.binoc.setZoom(false); }
      });

      window.addEventListener('contextmenu', (e) => e.preventDefault());

      document.addEventListener('mousemove', (e) => {
        if (this.state !== 'playing' || this.playerDowned) return;
        if (document.pointerLockElement !== this.renderer.domElement) return;

        const w = this.weapons.getCurrentWeapon();
        // Drag-adjustable magnification on EVERY scope via Z or Middle-Button drag
        if (!this.mountedM2 && w.opticType === 'scope' && this.weapons.isAds && (this.keys['KeyZ'] || this.mouseDownMiddle)) {
          this.weapons.adjustScopeZoom(-e.movementY * 0.02 * Math.max(1, w.scopeZoom / 4));
          return;
        }

        const zoomScale = (!this.mountedM2 && w.opticType === 'scope')
          ? THREE.MathUtils.lerp(1, 1 / w.scopeZoom, this.weapons.adsProgress)
          : THREE.MathUtils.lerp(1, (w.id === 'urgi' && w.magUp ? w.adsFov * 0.6 : w.adsFov) / 75, this.weapons.adsProgress);
        const sens = 0.0021 * this.mouseSens * Math.max(0.08, zoomScale);
        if (!this.mountedM2) this.weapons.addLookDelta(e.movementX, e.movementY);

        this.yaw -= e.movementX * sens;
        this.pitch -= e.movementY * sens;
        this.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.pitch));
      });
    }

    // 시야 장비 모드 설정: 'off' | 'nvg'(녹색 증폭) | 'thermal'(열감지 백열)
    _setVision(mode) {
      this.visionMode = mode;
      this.nvgOn = mode !== 'off';
      const thermal = mode === 'thermal' || mode === 'thermalc';
      this.map.setNightVision(mode === 'nvg');
      this.map.thermalColor = mode === 'thermalc';
      if (this.enemyManager) this.enemyManager.thermalColor = mode === 'thermalc';
      if (this.allyManager) this.allyManager.thermalColor = mode === 'thermalc';
      this.map.setThermal(thermal);
      if (this.range && this.range.setThermal) this.range.setThermal(thermal, mode === 'thermalc');
      this.enemyManager.setThermal(thermal);
      this.allyManager.setThermal(thermal);
      this.dom.nvgOverlay.classList.toggle('hidden', mode === 'off');
      this.dom.nvgOverlay.classList.toggle('thermal', thermal);
      this.container.classList.toggle('thermal', thermal);
      this.container.classList.toggle('thermal-color', mode === 'thermalc');
      this.container.classList.toggle('nvg', mode === 'nvg');
      this.dom.nvgOverlay.classList.toggle('nvg', mode === 'nvg');
      const badge = document.getElementById('nvg-badge');
      if (badge) badge.textContent = mode === 'thermalc' ? '컬러 열화상 (개발자) // [N: 끄기]'
        : thermal ? (window.UrbanFPS.dev ? '열감지 모드 (백열) // [N: 컬러 열화상]' : '열감지 모드 (백열) // [N: 끄기]') : '야간투시경 // 증폭 모드 [N: 열감지 전환]';
    }

    _exitBuild() {
      this.builder.exit();
      this.weapons.swappingTimer = this.weapons.getCurrentWeapon().drawTime;
      this.dom.interactPrompt.classList.add('hidden');
      this._updateWeaponUI();
    }

    _hasBinoc() {
      return !!(this.binoc && window.UrbanFPS.MAP_THEME === 'normandy' && this.selfBodyCls === 'sniper');
    }

    _exitBinoc() {
      if (!this.binoc || !this.binoc.active) return;
      this.binoc.exit();
      this.weapons.swappingTimer = this.weapons.getCurrentWeapon().drawTime;
      this._updateWeaponUI();
    }

    _selectWeapon(idx) {
      if (this.builder.active) this._exitBuild();
      if (this.binoc && this.binoc.active) {
        this._exitBinoc();
        if (idx === this.weapons.currentIndex) return;
      }
      if (this.melee.active) {
        this.melee.exit();
        this.weapons.swappingTimer = this.weapons.getCurrentWeapon().drawTime;
        if (idx === this.weapons.currentIndex) { this._updateWeaponUI(); return; }
      }
      if (this.weapons.switchWeapon(idx)) {
        this._updateWeaponUI();
      }
    }

    startNewGame(mode) {
      // 백룸: 죽어서 레벨이 바뀌었으면 그 레벨 맵으로 다시 불러옴
      if ((mode || this.selectedMode) === 'backrooms' && this.backrooms && this.backrooms.needsReload()) {
        try { localStorage.setItem('urbanops-autostart', 'backrooms'); } catch (e) { /* 무시 */ }
        location.reload();
        return;
      }
      this.audio.init();
      // 혼자 하는 게임도 방으로 열어 둠 → 개발자 모드 방 목록에 뜨고 다른 사람이 들어올 수 있음
      if (!this.net.inGame) setTimeout(() => { if (this.state === 'playing' && !this.net.inGame) this.net.hostSolo(this.mode); }, 0);
      if (this.zs) this.zs.stop();
      if (this.outpost) this.outpost.stop();
      if (this.backrooms) this.backrooms.stop();
      if (this.melee) this.melee.exit();
      if (this.binoc) this.binoc.exit();
      if (this.flame) this.flame.reset();
      this.mode = mode || this.selectedMode || 'ops';
      // 이라크 맵에서는 '이라크 전쟁' (규칙은 시가전 작전과 같음 — 재시작 시에도 유지)
      // 이라크 전쟁 · 노르망디 상륙작전 = 시가전 작전 규칙 + 전용 맵 (재시작 시에도 맵 이름 유지)
      if (this.mode === 'iraq' || this.mode === 'normandy') this.mode = 'ops';
      const themeMode = { iraq: 'iraq', normandy: 'normandy' }[window.UrbanFPS.MAP_THEME];
      const M = themeMode && this.mode === 'ops' ? MODES[themeMode] : MODES[this.mode];
      const isRange = this.mode === 'range';
      // 좀비 모드는 분대 없이 혼자 생존
      // 좀비 모드는 분대 없이 혼자 생존 · 온라인에서는 친구들이 분대 (AI 분대원 없음)
      const solo = isRange || this.mode === 'zombie' || this.mode === 'zapoc' || this.mode === 'outpost' || this.mode === 'backrooms' || this.net.inGame;
      this.onlinePause = false;
      this.chatOpen = false;
      document.getElementById('chat-box').classList.toggle('hidden', !this.net.inGame);
      this.diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
      // 노르망디: 적 피해 3/4 · 명중률 70% (모든 난이도 공통)
      if (window.UrbanFPS.MAP_THEME === 'normandy' && !isRange) this.diff = { ...this.diff, dmg: this.diff.dmg * 0.75, acc: this.diff.acc * 0.7 };
      this.enemyManager.setDifficulty(this.diff);
      this.enemyManager.setMode(this.mode);
      if (this.rallyMarker) { this.scene.remove(this.rallyMarker); this.rallyMarker = null; }
      this.exhausted = false;
      this.eyeCur = 1.72;
      this.healTarget = null;
      this.healProgress = 0;
      this.map.setModeAtmosphere(this.mode);
      this.postfx.setLook(this.mode);
      this.range.setActive(isRange);
      this.range.resetStats();
      this.supplyManager.enabled = !isRange;
      this._setMothership(this.mode === 'alien');
      this.dom.hud.dataset.mode = this.mode;
      if (this.dom.hostilesLabel) this.dom.hostilesLabel.textContent = M.hostiles;
      this.playerDead = false;
      this.deathCam = null;
      this.downAnim = 0;
      this.shake = 0;
      this.adrenalineTimer = 0;
      this.sprayCount = 0;
      for (const c of this.casings) this.scene.remove(c.mesh);
      this.casings = [];
      for (const a of this.airstrikes) {
        if (a.marker) this.scene.remove(a.marker);
        for (const pl of a.planes || []) this.scene.remove(pl);
        for (const bm of a.bombs || []) this.scene.remove(bm.mesh);
      }
      this.airstrikes = [];
      this.toggleArmory(false);
      this.maxHp = this.mode === 'range' ? 50 : 150; // 사격장(CQB): 체력 50
      this.hp = this.maxHp;
      this.armor = 25;
      this.stamina = 100;
      this.fragCount = 2;
      this.smokeCount = 2;
      this.wave = 1;
      this.score = 0;
      this.kills = 0;
      this.headshots = 0;
      this.wavePauseTimer = 0;
      this.mountedM2 = null;
      this.playerDowned = false;
      this.playerDownedTimer = 0;
      if (this.mode !== 'zapoc' && this.mode !== 'outpost') this.map.setNightMode(this.mode === 'zombie' || this.mode === 'story', true); // 백룸: 낮 = 불 켜짐
      this._setVision('off');
      this.storyFailReason = null;
      this.closeHack(false);
      this.playerKills = 0;
      this.playerHeadshots = 0;
      this.builder.reset(this.mode === 'range');
      document.getElementById('ending-screen').classList.add('hidden');
      document.getElementById('story-screen').classList.add('hidden');
      if (this.mode !== 'story') this.campaign.cleanup();
      this.dday.cleanup();
      this.bag = createEmptyBag();
      if (isRange) {
        this.bag.airstrike = 2;
        this.bag.adrenaline = 3;
        this.bag.medkits = 5;
      } else if (this.mode === 'zombie') {
        // 단독 생존: 소생해 줄 분대원이 없으므로 기본 의료품 지급
        this.bag.medkits = 2;
        this.bag.adrenaline = 1;
      }
      this.weapons.ammoPool = this.bag.ammo;
      this.inventoryOpen = false;
      this.dom.inventory.classList.add('hidden');
      this.supplyCrate = null;
      this.dom.supply.classList.add('hidden');
      this.healCooldown = 0;
      this.dom.nvgOverlay.classList.add('hidden');
      this.dom.downedOverlay.classList.add('hidden');

      if (isRange) {
        const rs = this.range.getSpawn();
        this.playerPos.set(rs.x, 1.72, rs.z);
      } else {
        this.playerPos.set(window.UrbanFPS.PLAYER_SPAWN.x, 1.72 + (window.UrbanFPS.PLAYER_SPAWN.y || 0), window.UrbanFPS.PLAYER_SPAWN.z);
      }
      this.dayNightTimer = DAY_NIGHT_PERIOD;
      this._clockSynced = false;
      this.fullMapOpen = false;
      this.dom.fullmap.classList.add('hidden');
      this.velocityY = 0;
      this.isGrounded = true;
      this.stance = 'stand';
      this._setSelfBody(null); // 노르망디는 병과를 고른 뒤(dday._applyClass) 다시 입힘
      this.leanValue = 0;
      this.leanHold = 0;
      this.yaw = 0;
      this.pitch = 0;
      this.recoilOffsetPitch = 0;
      this.recoilOffsetYaw = 0;

      // 모드별 시작 무장
      const loadoutIds = window.UrbanFPS.MAP_THEME === 'normandy' ? (window.UrbanFPS.nmClass ? window.UrbanFPS.nmClass().loadout : MODES.normandy.loadout) : M.loadout;
      // 개발자 모드: 시작 소총 M4A1 → URG-I 14.5 (개발자 전용 총)
      const devIds = window.UrbanFPS.dev ? loadoutIds.map((id) => (id === 'm4a1' ? 'urgi' : id)) : loadoutIds;
      this.weapons.weapons = devIds.map((id) => this.weapons.instantiateWeapon(id));
      this.weapons.currentIndex = 0;
      this.weapons.isAds = false;
      this.weapons.adsProgress = 0;
      this.weapons.reloading = false;
      this.weapons._attachCurrentMesh();

      this.throwables.clearAll();
      this.enemyManager.clearAll();
      this.supplyManager.reset();
      // 노르망디: 보급 투하 없음 (현장에서 주운 탄약 · 물품으로만 싸움)
      this.supplyManager.enabled = !isRange && this.map.theme !== 'normandy'; // 사격장: 보급 투하 없음
      if (isRange) {
        this.allyManager.clearAll();
        this.fragCount = 6;
        this.smokeCount = 6;
      } else {
        // 스토리 모드는 웨이브 대신 장(章)별 전개로 적이 등장
        // 온라인 참가자는 적을 직접 만들지 않고 방장의 스냅샷을 받음
        // 노르망디: 긴 맵이라 첫 방어 병력은 해안 방어선(스토리) · 해안~숲(온라인 웨이브)에만 배치
        this.enemyManager.spawnFilter = this.map.theme === 'normandy' ? (sp) => sp.z > -45 : null;
        if (this.mode !== 'story' && this.mode !== 'zapoc' && this.mode !== 'outpost' && this.mode !== 'backrooms' && !(this.net.inGame && !this.net.isHost)) this.enemyManager.spawnWave(this.wave, this.playerPos);
        if (solo) this.allyManager.clearAll();
        else this.allyManager.spawnSquad(this.playerPos);
        this.allyManager.setRallyPoint(null);
        if (this.mode !== 'zapoc' && this.mode !== 'outpost' && this.mode !== 'backrooms') this.map.spawnWorldPickups();
        if (this.mode === 'zapoc') this.supplyManager.enabled = false; // 보급 투하 없음 · 물건은 집 안 가구에서만
        if (this.mode !== 'ops') {
          // 특수 모드: 첫 보급은 1분 뒤 (중화기 보급)
          this.supplyManager.timer = 60;
        }
      }

      for (const m2 of this.map.m2Emplacements) {
        m2.ammo = m2.maxAmmo;
        m2.meshData.flash.visible = false;
      }

      if (this.mode === 'zapoc' && this.zs) this.zs.start();
      this.dom.startScreen.classList.add('hidden');
      this.dom.pauseScreen.classList.add('hidden');
      this.dom.gameoverScreen.classList.add('hidden');
      this.dom.hud.classList.remove('hidden');
      this.dom.killfeed.innerHTML = '';

      this.map.updateShadowFocus(this.playerPos);
      this._updateWeaponUI();
      this._renderSquadUI();

      if (this.mode === 'story') {
        // 브리핑 화면 → [작전 개시]를 누르면 제1장 시작
        this.campaign.start();
        this.state = 'briefing';
        const intro = document.getElementById('story-intro');
        intro.innerHTML = window.UrbanFPS.STORY_INTRO.map((p) => `<p>${p}</p>`).join('');
        document.getElementById('story-diff').textContent = `난이도: ${this.diff.name} · 제한 시간 35분 · 예상 플레이 20~30분`;
        document.getElementById('story-screen').classList.remove('hidden');
        this.dom.hud.classList.add('hidden');
        if (document.pointerLockElement) document.exitPointerLock();
        return;
      }

      this.state = 'playing';
      // 노르망디 작전: 브리핑(병과 선택) → 상륙정 대기 → 장(章) 스토리
      // 온라인도 똑같이 진행 (방장이 스토리를 돌리고 참가자는 동기화 · AI 분대원 · 무전 자막 없음)
      if (this.map.theme === 'normandy' && this.mode === 'ops') {
        this.dday.prepare();
        return;
      }
      if (this.map.setLandingRamp) this.map.setLandingRamp(1);
      if (this.map.openBarricade) this.map.openBarricade();
      if (this.mode === 'outpost' && this.outpost) { this.supplyManager.enabled = false; this.outpost.start(); return; }
      if (this.mode === 'backrooms' && this.backrooms) { this.supplyManager.enabled = false; this.backrooms.start(); return; }
      if (this.mode === 'zapoc') { this._showBanner(M.start, 4.5); if (!(this.zs && this.zs.modalOpen)) this.renderer.domElement.requestPointerLock(); return; }
      this._showBanner(isRange ? `${M.start} · [Tab] 무기고 · [F] 진열대 · [Y] 기록 초기화` : `WAVE ${this.wave} // ${M.start} · 난이도 ${this.diff.name}${this.mode === 'zombie' ? ' · 단독 생존' : ''}`, 3.2);
      this.renderer.domElement.requestPointerLock();
    }

    _beginStory() {
      document.getElementById('story-screen').classList.add('hidden');
      this.dom.hud.classList.remove('hidden');
      this.state = 'playing';
      this.lastTime = performance.now();
      this.campaign.beginChapter(0);
      this.renderer.domElement.requestPointerLock();
    }

    // =====================================================================
    // 스토리 해킹 미니게임: 파이썬 코드의 틀린 한 줄 고치기
    // =====================================================================
    openHack(puzzle, label, onSuccess) {
      this.hack = { puzzle, onSuccess, fails: 0, hints: 0 };
      this.hackOpen = true;
      this.keys = {}; // 이동 키가 눌린 채 고정되지 않도록
      this.mouseDownLeft = false;
      this.weapons.isAds = false;
      const el = document.getElementById('hack-screen');
      document.getElementById('hack-label').textContent = `흑요석 방화벽 우회 // ${label}`;
      document.getElementById('hack-title').textContent = puzzle.title;
      document.getElementById('hack-goal').textContent = puzzle.goal;
      const ta = document.getElementById('hack-code');
      ta.value = puzzle.code.join('\n');
      this._hackGutter();
      this._hackConsole('> python firewall.py\n코드의 틀린 줄 하나를 고친 뒤 [실행]을 누르세요.', '');
      document.getElementById('btn-hack-hint').classList.remove('glow');
      document.getElementById('hack-hint').textContent = '';
      el.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
      setTimeout(() => ta.focus(), 30);
    }

    closeHack(success = false) {
      if (!this.hackOpen) return;
      this.hackOpen = false;
      document.getElementById('hack-screen').classList.add('hidden');
      const h = this.hack;
      this.hack = null;
      if (success && h && h.onSuccess) h.onSuccess();
      if (this.state === 'playing' && !this.playerDowned) this.renderer.domElement.requestPointerLock();
    }

    _hackGutter() {
      const n = document.getElementById('hack-code').value.split('\n').length;
      document.getElementById('hack-gutter').textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
    }

    _hackConsole(text, cls) {
      const c = document.getElementById('hack-console');
      c.textContent = text;
      c.className = 'hack-console' + (cls ? ' ' + cls : '');
    }

    _runHack() {
      const h = this.hack;
      if (!h) return;
      const p = h.puzzle;
      // 주석 제거 + 공백 제거 + 따옴표 통일 → 형식 차이는 무시하고 내용만 비교
      const norm = (s) => s.split('#')[0].replace(/\s+/g, '').replace(/'/g, '"');
      const typed = document.getElementById('hack-code').value.replace(/\r/g, '').split('\n').filter((l) => l.trim() !== '');
      const orig = p.code.filter((l) => l.trim() !== '');
      const bugIdx = orig.indexOf(p.code[p.bug]);
      let ok = typed.length === orig.length;
      let msg = '';
      if (!ok) {
        msg = '줄 수가 달라졌습니다 — 틀린 한 줄만 고쳐 주세요.';
      } else {
        for (let i = 0; i < orig.length; i++) {
          if (i === bugIdx) {
            if (!p.accepts.some((a) => norm(a) === norm(typed[i]))) { ok = false; msg = p.error; }
          } else if (norm(typed[i]) !== norm(orig[i])) {
            ok = false;
            msg = `${i + 1}번째 줄은 원래 문제가 없는 줄입니다. 그 줄은 되돌려 주세요.`;
            break;
          }
        }
      }
      if (ok) {
        this._hackConsole('> python firewall.py\n방화벽 우회 성공 — ACCESS GRANTED\n데이터 다운로드 완료.', 'ok');
        this.audio.playPickupChime();
        setTimeout(() => this.closeHack(true), 900);
      } else {
        h.fails += 1;
        this._hackConsole(`> python firewall.py\nTraceback (most recent call last):\n  ${msg}\n\n접근 거부 — 다시 시도하세요. (실패 ${h.fails}회)`, 'err');
        this.audio.playEmptyClick();
        if (h.fails >= 2) document.getElementById('btn-hack-hint').classList.add('glow');
      }
    }

    _hackHint() {
      const h = this.hack;
      if (!h) return;
      h.hints += 1;
      const p = h.puzzle;
      const line = p.bug + 1;
      document.getElementById('hack-hint').textContent = h.hints === 1
        ? `힌트: ${line}번째 줄이 틀렸습니다. ${p.hint}`
        : `정답 예시 (${line}번째 줄): ${p.answer.trim()}`;
    }

    // 스토리: 사망 → 현재 장의 시작 지점에서 재도전
    _retryCheckpoint() {
      this.dom.gameoverScreen.classList.add('hidden');
      this.dom.hud.classList.remove('hidden');
      this.playerDowned = false;
      this.playerDead = false;
      this.deathCam = null;
      this.downAnim = 0;
      this.playerDownedTimer = 0;
      this.mountedM2 = null;
      this.dom.downedOverlay.classList.add('hidden');
      this.campaign.active = true;
      this.campaign.dom.panel.classList.remove('hidden');
      this.campaign.retryChapter();
      this._updateWeaponUI();
      this.state = 'playing';
      this.lastTime = performance.now();
      this.renderer.domElement.requestPointerLock();
    }

    // 엔딩 화면
    showEnding(data) {
      this.state = 'ending';
      this.mouseDownLeft = false;
      this.weapons.isAds = false;
      this.dom.hud.classList.add('hidden');
      this.dom.scopeOverlay.classList.add('hidden');
      this._setVision('off');
      if (document.pointerLockElement) document.exitPointerLock();
      const el = document.getElementById('ending-screen');
      document.getElementById('ending-title').textContent = data.title;
      document.getElementById('ending-title').classList.toggle('perfect', data.perfect);
      document.getElementById('ending-story').innerHTML = data.story.map((p) => `<p>${p}</p>`).join('');
      document.getElementById('ending-stats').innerHTML = data.stats.map((s) => `<div><span>${s[0]}</span><strong>${s[1]}</strong></div>`).join('');
      el.classList.remove('hidden');
      el.scrollTop = 0;
      this.audio.playPickupChime();
    }

    returnToMenu() {
      if (this.outpost && this.outpost.active) this.outpost.stop(); // 진행 상황 저장
      this.closeHack(false);
      if (this.chatOpen) this._closeChat();
      this.onlinePause = false;
      if (this.net.online) this.net.leave(); // 메인 메뉴로 나가면 방에서도 나감
      document.getElementById('chat-box').classList.add('hidden');
      this.state = 'menu';
      this.campaign.cleanup();
      this.dday.cleanup();
      document.getElementById('story-screen').classList.add('hidden');
      document.getElementById('ending-screen').classList.add('hidden');
      this.inventoryOpen = false;
      this.dom.inventory.classList.add('hidden');
      this.closeSupply(true);
      this.toggleArmory(false);
      this.toggleFullMap(false);
      this.mouseDownLeft = false;
      this.weapons.isAds = false;
      this.dom.scopeOverlay.classList.add('hidden');
      this.dom.downedOverlay.classList.add('hidden');
      this.dom.pauseScreen.classList.add('hidden');
      this.dom.gameoverScreen.classList.add('hidden');
      this.dom.hud.classList.add('hidden');
      this.dom.startScreen.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
    }

    // 외계인 모함 (도시 상공)
    _setMothership(on) {
      if (!on) {
        if (this.mothership) { this.scene.remove(this.mothership); this.mothership = null; }
        return;
      }
      if (this.mothership) return;
      const g = new THREE.Group();
      const hullMat = new THREE.MeshStandardMaterial({ color: 0x2a2d3a, roughness: 0.4, metalness: 0.8, fog: false });
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(150, 190, 16, 48, 1), hullMat);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), hullMat);
      dome.position.y = 8;
      const under = new THREE.Mesh(new THREE.CylinderGeometry(190, 60, 24, 48, 1), hullMat);
      under.position.y = -20;
      g.add(hull, dome, under);
      const lightMat = new THREE.MeshBasicMaterial({ color: 0x5dffe0, fog: false });
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const l = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), lightMat);
        l.position.set(Math.cos(a) * 186, -4, Math.sin(a) * 186);
        g.add(l);
      }
      const core = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: 0xff3b8a, fog: false, transparent: true, opacity: 0.85 }));
      core.rotation.x = Math.PI / 2;
      core.position.y = -32.5;
      g.add(core);
      g.position.set(40, 300, -260);
      g.userData.core = core;
      this.scene.add(g);
      this.mothership = g;
    }

    // =====================================================================
    // 사격장 무기고 (모든 총기 즉시 장착)
    // =====================================================================
    _cycleUrgiTac() {
      const w = this.weapons && this.weapons.getCurrentWeapon && this.weapons.getCurrentWeapon();
      if (!w || w.id !== 'urgi') return false;
      w.tac = ((w.tac || 0) + 1) % 4;
      const label = ['표적 지시기 꺼짐', '레이저 켜짐', '플래시 켜짐', '레이저 + 플래시 켜짐'][w.tac];
      this._showBanner(label + ' [L]', 0.9);
      if (this.audio && this.audio.playReloadStage) this.audio.playReloadStage('magIn');
      return true;
    }

    // URG-I 표적 지시기: 녹색 레이저(빔 + 맞은 곳 점) · 플래시(카메라 스포트라이트)
    _updateUrgiTac() {
      const w = this.weapons && this.weapons.getCurrentWeapon && this.weapons.getCurrentWeapon();
      const on = w && w.id === 'urgi' && !this.playerDowned && !this.mountedM2 && this.weapons.swappingTimer <= 0 ? (w.tac || 0) : 0;
      const laser = (on & 1) !== 0, flash = (on & 2) !== 0;
      const T = this._tac || (this._tac = {});
      // 3배 배율기를 펴고 조준: 배율기 접안렌즈 안에만 확대 화면 (_renderUrgiPip)
      this.weapons.urgiMagView = !!(w && w.id === 'urgi' && w.magUp && (w.magT || 0) > 0.9 && !this.mountedM2 && this.weapons.adsProgress > 0.6);
      const root = w && w.meshData && w.meshData.group;
      // 플래시: 레이저처럼 총의 라이트 앞에서 총이 향한 방향으로 (처음 켤 때 한 번만 만듦 — 이후엔 밝기만 바꿔 셰이더 재컴파일 방지)
      if (flash && !T.light) {
        T.light = new THREE.SpotLight(0xf4f7ff, 0, 60, 0.36, 0.5, 1.4);
        T.lightTarget = new THREE.Object3D();
        T.lightTarget.position.set(0, 0, -10);
        T.light.target = T.lightTarget;
      }
      if (T.light) {
        const lp = root && w.id === 'urgi' ? root.getObjectByName('urgiLightPt') : null;
        if (lp && T.light.parent !== lp) { lp.add(T.light); lp.add(T.lightTarget); }
        T.light.intensity = flash && lp ? 3.6 : 0;
      }
      if (root && w.id === 'urgi') {
        const lens = root.getObjectByName('urgiLightLens');
        if (lens) lens.material.color.setHex(flash ? 0xfffbea : 0xbfc6cc);
        const glow = root.getObjectByName('urgiLaserGlow');
        if (glow) glow.material.opacity = laser ? 1 : 0;
      }
      // 레이저 빔 + 점
      if (!T.beam) {
        const bm = new THREE.MeshBasicMaterial({ color: 0x3dff6a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
        bm.side = THREE.DoubleSide;
        T.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 1, 4, 1, true), bm);
        T.beam.geometry.translate(0, -0.5, 0);
        T.beam.geometry.rotateX(Math.PI / 2); // 지시기 앞(-z) 방향으로 길이 1 — 지시기 부품에 붙여 함께 움직임
        T.beam.frustumCulled = false;
        T.dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
        this.scene.add(T.dot);
        T.from = new THREE.Vector3(); T.dir = new THREE.Vector3(); T.hit = new THREE.Vector3();
      }
      T.beam.visible = T.dot.visible = laser && this.state === 'playing';
      if (!laser) return;
      // 레이저: 지시기 앞(발사 위치)에서 총이 향한 방향(-z)으로 — 빔은 지시기 부품에 붙어 함께 움직임
      const cam = this.camera;
      const src = root && root.getObjectByName('urgiLaser');
      if (!src) { T.beam.visible = T.dot.visible = false; return; }
      if (T.beam.parent !== src) src.add(T.beam);
      cam.updateMatrixWorld(true);
      src.updateWorldMatrix(true, false);
      src.getWorldPosition(T.from);
      src.getWorldQuaternion(T.q || (T.q = new THREE.Quaternion()));
      T.dir.set(0, 0, -1).applyQuaternion(T.q).normalize();
      let dist = 150;
      const env = this.map && this.map.raycast ? this.map.raycast(T.from, T.dir, 150) : null;
      if (env) dist = Math.min(dist, env.distance);
      if (this.enemyManager && this.enemyManager.hitMeshes) {
        this.raycaster.set(T.from, T.dir);
        this.raycaster.far = dist;
        const eh = this.raycaster.intersectObjects(this.enemyManager.hitMeshes, false);
        if (eh.length) dist = eh[0].distance;
      }
      T.hit.copy(T.from).addScaledVector(T.dir, Math.max(0.05, dist - 0.03));
      T.dot.position.copy(T.hit);
      T.dot.scale.setScalar(Math.max(0.25, Math.min(2.5, T.hit.distanceTo(cam.position) / 12)));
      // 빔 길이 (부품의 월드 배율로 나눠 로컬 길이로)
      src.getWorldScale(T.ws || (T.ws = new THREE.Vector3()));
      T.beam.scale.set(1, 1, Math.max(0.05, dist - 0.03) / (T.ws.z || 1));
    }

    // 배율기 화면 속 화면: 접안렌즈가 보이는 자리에 3배 확대한 장면 + 작은 URG-I 레티클
    _renderUrgiPip() {
      const w = this.weapons && this.weapons.getCurrentWeapon && this.weapons.getCurrentWeapon();
      const on = this.state === 'playing' && this.weapons.urgiMagView && w && w.meshData;
      if (!on) { if (this._pip) { this._pip.ov.style.display = 'none'; } return; }
      const root = w.meshData.group;
      const eye = root.getObjectByName('urgiEye');
      if (!eye) return;
      let P = this._pip;
      if (!P) {
        P = this._pip = {};
        P.rt = new THREE.WebGLRenderTarget(768, 768);
        P.cam = new THREE.PerspectiveCamera(20, 1, 0.05, 650);
        P.oScene = new THREE.Scene();
        P.oCam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
        P.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ map: P.rt.texture, depthTest: false, depthWrite: false }));
        P.oScene.add(P.disc);
        P.v = new THREE.Vector3(); P.v2 = new THREE.Vector3(); P.q = new THREE.Quaternion(); P.s = new THREE.Vector3();
        const ov = document.createElement('div');
        ov.className = 'urgi-pip';
        ov.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;display:none;transform:translate(-50%,-50%)';
        const arc = (a0, a1, r) => {
          const p = (a) => `${(r * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(-r * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
          return `<path d="M ${p(a0)} A ${r} ${r} 0 0 0 ${p(a1)}" fill="none" stroke="#ff2a2a" stroke-width="5"/>`;
        };
        let lad = '<line x1="0" y1="6" x2="0" y2="52" stroke="#141414" stroke-width="1.5"/><line x1="-5" y1="6" x2="5" y2="6" stroke="#141414" stroke-width="1.6"/>';
        for (const [y, dx] of [[15, 6], [28, 8.5], [42, 11]]) lad += `<line x1="-2.5" y1="${y}" x2="2.5" y2="${y}" stroke="#141414" stroke-width="1.4"/><circle cx="${-dx}" cy="${y}" r="1.4" fill="#141414"/><circle cx="${dx}" cy="${y}" r="1.4" fill="#141414"/>`;
        ov.innerHTML = `<svg viewBox="-100 -100 200 200" style="width:100%;height:100%;overflow:visible"><defs><radialGradient id="pipv"><stop offset="82%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.75"/></radialGradient></defs><circle r="100" fill="url(#pipv)"/><g transform="scale(0.62)">${arc(52, 128, 34)}${arc(158, 215, 34)}${arc(-35, 22, 34)}<circle r="2" fill="#ff2a2a"/>${lad}</g><circle r="99" fill="none" stroke="#050505" stroke-width="2.5"/></svg>`;
        this.container.appendChild(ov); // 게임 화면과 같은 필터(열감지 등)가 걸리게
        P.ov = ov;
      }
      const cv = this.renderer.domElement;
      const W = cv.clientWidth || window.innerWidth, H = cv.clientHeight || window.innerHeight;
      // 접안렌즈 중심 · 가장자리를 화면에 투영 → 원 위치 · 반지름
      root.updateMatrixWorld(true);
      eye.getWorldPosition(P.v);
      P.v2.set(0.0175, 0, 0); eye.localToWorld(P.v2);
      P.v.project(this.camera); P.v2.project(this.camera);
      const cx = (P.v.x * 0.5 + 0.5) * W, cy = (1 - (P.v.y * 0.5 + 0.5)) * H;
      const ex = (P.v2.x * 0.5 + 0.5) * W, ey = (1 - (P.v2.y * 0.5 + 0.5)) * H;
      const R = Math.max(20, Math.hypot(ex - cx, ey - cy));
      // 확대 카메라: 같은 위치 · 방향, 원 안의 시야각을 1/3 로
      this.camera.updateMatrixWorld(true);
      this.camera.matrixWorld.decompose(P.cam.position, P.cam.quaternion, P.s);
      const halfTan = (R / (H / 2)) * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / 3;
      P.cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfTan));
      P.cam.updateProjectionMatrix();
      const wasVis = this.weapons.weaponRoot.visible;
      this.weapons.weaponRoot.visible = false;
      this.renderer.setRenderTarget(P.rt);
      this.renderer.clear();
      this.renderer.render(this.scene, P.cam);
      this.renderer.setRenderTarget(null);
      this.weapons.weaponRoot.visible = wasVis;
      // 원판에 확대 장면을 붙여 화면 위에 덧그림
      P.oCam.right = W; P.oCam.top = H; P.oCam.updateProjectionMatrix();
      P.disc.position.set(cx, H - cy, 0);
      P.disc.scale.set(R, R, 1);
      const ac = this.renderer.autoClear;
      this.renderer.autoClear = false;
      this.renderer.render(P.oScene, P.oCam);
      this.renderer.autoClear = ac;
      // 레티클 (원 크기에 맞춤)
      P.ov.style.display = 'block';
      P.ov.style.left = cx + 'px';
      P.ov.style.top = cy + 'px';
      P.ov.style.width = P.ov.style.height = (2 * R) + 'px';
    }

    _toggleUrgiMag() {
      const w = this.weapons && this.weapons.getCurrentWeapon && this.weapons.getCurrentWeapon();
      if (!w || w.id !== 'urgi') return false;
      w.magUp = !w.magUp;
      this._showBanner(w.magUp ? '3배 배율기 펴짐 (3x)' : '배율기 접힘 (1x 홀로)', 0.9);
      if (this.audio && this.audio.playReloadStage) this.audio.playReloadStage('magIn');
      return true;
    }

    toggleArmory(force) {
      const open = typeof force === 'boolean' ? force : !this.armoryOpen;
      if (open === this.armoryOpen) return;
      this.armoryOpen = open;
      this.dom.armory.classList.toggle('hidden', !open);
      if (open) {
        this.mouseDownLeft = false;
        this.weapons.isAds = false;
        this._renderArmory();
        if (document.pointerLockElement) document.exitPointerLock();
      } else if (this.state === 'playing') {
        this.renderer.domElement.requestPointerLock();
      }
    }

    _renderArmory() {
      const order = ['AR', 'BR', 'DMR', 'SR', 'SMG', 'LMG', 'GPMG', 'MINIGUN', 'SG', 'PISTOL'];
      const byCat = {};
      for (const id of Object.keys(WEAPON_CATALOG)) {
        if (WEAPON_CATALOG[id].devOnly && !window.UrbanFPS.dev) continue; // 개발자 전용 총은 개발자 모드에서만
        const c = WEAPON_CATALOG[id].category;
        (byCat[c] = byCat[c] || []).push(id);
      }
      const cur = this.weapons.weapons.map((w) => w.id);
      this.dom.armoryList.innerHTML = order.filter((c) => byCat[c]).map((c) => {
        const cat = WEAPON_CATEGORIES[c];
        return `<div class="armory-cat"><h3 style="color:${cat.css}">${cat.short} · ${cat.label}</h3><div class="armory-grid">${
          byCat[c].map((id) => {
            const w = WEAPON_CATALOG[id];
            const optic = w.opticType === 'scope' ? window.UrbanFPS.zoomLabel(w) : w.opticType === 'ironsight' ? '기계식' : w.opticType === 'none' ? '조준기 없음' : w.opticType === 'greencircle' ? '그린서클' : '레드닷';
            return `<button class="armory-item${cur.includes(id) ? ' equipped' : ''}" data-arm="${id}" style="--cat:${cat.css}">
              <img class="inv-wimg" src="${this.thumbs.weaponImage(id)}" alt="${w.shortName}">
              <strong>${w.name}</strong>
              <span>${AMMO_LABELS[w.ammoType]} · ${optic}</span>
              <span>피해 ${w.damage}${w.pellets ? '×' + w.pellets : ''} · ${w.rpm}RPM · 탄창 ${w.magSize}</span>
            </button>`;
          }).join('')
        }</div></div>`;
      }).join('');
    }

    _equipFromArmory(id) {
      const slot = this.weapons.slotFor(id);
      this.weapons.equipIntoSlot(slot, id);
      this._updateWeaponUI();
      this._renderArmory();
      this._showBanner(`${WEAPON_CATALOG[id].name} 장착 (${slot === 2 ? '3번' : slot + 1 + '번'} 칸)`, 1.3);
    }

    _openChat() {
      this.chatOpen = true;
      this.keys = {};
      this.mouseDownLeft = false;
      this.weapons.isAds = false;
      const box = document.getElementById('chat-box');
      box.classList.add('open');
      const inp = document.getElementById('chat-input');
      setTimeout(() => inp.focus(), 10);
    }

    _closeChat() {
      this.chatOpen = false;
      const inp = document.getElementById('chat-input');
      inp.blur();
      document.getElementById('chat-box').classList.remove('open');
      if (this.state === 'playing' && !document.pointerLockElement) this.renderer.domElement.requestPointerLock();
    }

    // 온라인: 다른 팀원이 나를 소생시킴
    _reviveSelf(byName) {
      this.playerDowned = false;
      this.downAnim = 0;
      this.playerDownedTimer = 0;
      this.hp = 30;
      this.dom.downedOverlay.classList.add('hidden');
      this.audio.playPickupChime();
      this._addKillfeed(`[소생] ${byName}의 도움으로 소생했습니다! (HP 30)`, 'ally');
      this._showBanner('소생 완료! (체력 30)', 2.2);
    }

    pauseGame() {
      if (this.state !== 'playing') return;
      // 온라인: 게임은 멈추지 않고 메뉴만 표시 (다른 플레이어는 계속 진행)
      if (this.net.inGame) {
        if (this.chatOpen || this.onlinePause) return;
        this.onlinePause = true;
        this._pausedAt = performance.now();
        this.keys = {};
        this.mouseDownLeft = false;
        this.weapons.isAds = false;
        this.dom.pauseScreen.classList.remove('hidden');
        return;
      }
      this.state = 'paused';
      this._pausedAt = performance.now();
      this.mouseDownLeft = false;
      this.mouseDownMiddle = false;
      this.weapons.isAds = false;
      this.dom.scopeOverlay.classList.add('hidden');
      this.dom.pauseScreen.classList.remove('hidden');
    }

    resumeGame() {
      if (this.onlinePause) {
        this.onlinePause = false;
        this.dom.pauseScreen.classList.add('hidden');
        this.renderer.domElement.requestPointerLock();
        return;
      }
      if (this.state !== 'paused') return;
      this.dom.pauseScreen.classList.add('hidden');
      this.state = 'playing';
      this.renderer.domElement.requestPointerLock();
    }

    // Esc 로 창을 닫으면 브라우저가 마우스 재잠금을 막을 수 있음 → 클릭 안내
    _relockHint() {
      setTimeout(() => {
        if (this.state === 'playing' && !this._uiOpen() && document.pointerLockElement !== this.renderer.domElement) {
          this._showBanner('화면을 클릭하면 계속합니다', 1.6);
        }
      }, 250);
    }

    // =====================================================================
    // Full tactical map (M)
    // =====================================================================
    toggleFullMap(force) {
      const open = typeof force === 'boolean' ? force : !this.fullMapOpen;
      const changed = open !== this.fullMapOpen;
      this.fullMapOpen = open;
      this.dom.fullmap.classList.toggle('hidden', !this.fullMapOpen);
      if (this.fullMapOpen) {
        this._drawFullMap();
        // 지도를 클릭할 수 있도록 마우스 포인터 해제
        if (changed && document.pointerLockElement) document.exitPointerLock();
        this.mouseDownLeft = false;
        this.weapons.isAds = false;
      } else if (changed && this.state === 'playing' && !this.inventoryOpen && !this.supplyCrate && !this.armoryOpen) {
        this.renderer.domElement.requestPointerLock();
      }
    }

    // 분대 집결(이동) 지점 지정
    _setRally(p) {
      const allies = this.allyManager.allies.filter((a) => a.alive);
      if (p && allies.length === 0) {
        this._showBanner('지휘할 분대원이 없습니다', 1.4);
        return;
      }
      this.allyManager.setRallyPoint(p);
      if (this.rallyMarker) { this.scene.remove(this.rallyMarker); this.rallyMarker = null; }
      if (p) {
        const g = new THREE.Group();
        const y = this.map.getGroundHeightAt(p.x, p.z, 0);
        g.position.set(p.x, y, p.z);
        const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.0, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.05;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.6, roughness: 0.4 }));
        pole.position.y = 1.3;
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
        flag.position.set(0.46, 2.3, 0);
        g.add(ring, pole, flag);
        g.userData.ring = ring;
        this.scene.add(g);
        this.rallyMarker = g;
        this._addKillfeed(`[지휘] 분대 이동 명령 — 지정 지점으로 이동 (${Math.round(Math.hypot(p.x - this.playerPos.x, p.z - this.playerPos.z))}m)`, 'ally');
        this._showBanner('분대 이동 지점 지정 · 지도에서 우클릭하면 추종 복귀', 1.8);
      } else {
        this._addKillfeed('[지휘] 분대 복귀 — 플레이어 추종', 'ally');
      }
      if (this.fullMapOpen) this._drawFullMap();
    }

    // 맵 경계(직사각형)를 정사각형 캔버스 가운데에 맞춤
    _mapBounds() {
      return this.mode === 'range' && this.range.built ? this.range.mapData().bounds : this.map.bounds;
    }

    _fullMapTransform(canvas) {
      const B = this._mapBounds();
      const size = canvas.width;
      const pad = 18;
      const w = B.maxX - B.minX;
      const h = B.maxZ - B.minZ;
      const scale = (size - pad * 2) / Math.max(w, h);
      const offX = pad + ((size - pad * 2) - w * scale) / 2;
      const offZ = pad + ((size - pad * 2) - h * scale) / 2;
      return {
        scale,
        x: (wx) => offX + (wx - B.minX) * scale,
        z: (wz) => offZ + (wz - B.minZ) * scale,
        ix: (px) => (px - offX) / scale + B.minX,
        iz: (py) => (py - offZ) / scale + B.minZ
      };
    }

    // 노르망디: 위에서 내려다본 항공 사진 (전체 지도 · 레이더 배경). 처음 필요할 때 한 번만 렌더링
    _aerialMap() {
      const m = this.map;
      if (!m || (m.theme !== 'normandy' && m.theme !== 'suburb')) return null;
      if (m._aerial !== undefined) return m._aerial;
      const sb = m.theme === 'suburb'; // 교외(좀비 아포칼립스): 1080m 월드 → 항공 사진 + 지명 (밤이어도 낮 조명으로 찍음)
      const litSave = sb ? [m.hemiLight.intensity, m.hemiLight.color.getHex(), m.sunLight.intensity, m.sunLight.color.getHex()] : null;
      m._aerial = null;
      const R = this.renderer;
      const scene = this.scene;
      const hidden = [];
      const prevFog = scene.fog;
      const prevRT = R.getRenderTarget();
      const prevAuto = R.shadowMap.autoUpdate;
      try {
        const B = m.bounds;
        const ppm = 1.2;
        const W = Math.round((B.maxX - B.minX) * ppm);
        const H = Math.round((B.maxZ - B.minZ) * ppm);
        const cx = (B.minX + B.maxX) / 2;
        const cz = (B.minZ + B.maxZ) / 2;
        const cam = new THREE.OrthographicCamera(-(B.maxX - B.minX) / 2, (B.maxX - B.minX) / 2, (B.maxZ - B.minZ) / 2, -(B.maxZ - B.minZ) / 2, 1, 1200);
        cam.position.set(cx, 600, cz);
        cam.up.set(0, 0, -1);
        cam.lookAt(cx, 0, cz);
        cam.updateMatrixWorld();
        // 구름 · 비 · 폭격기 · 사람은 빼고 지형만
        const skip = new Set(((this.dday && this.dday.atmo && this.dday.atmo.objs) || []));
        for (const e of this.enemyManager.enemies) skip.add(e.group);
        for (const a of this.allyManager.allies) skip.add(a.group);
        if (this.selfBody) skip.add(this.selfBody.group);
        for (const o of scene.children) {
          if (o.visible && (skip.has(o) || o.isPoints || o.isLineSegments || o.position.y > 60)) { o.visible = false; hidden.push(o); }
        }
        scene.fog = null;
        if (sb && m.palette && m.palette.day) { const D = m.palette.day; m.hemiLight.intensity = D.hemi; m.hemiLight.color.setHex(D.hemiCol); m.sunLight.intensity = D.sun; m.sunLight.color.setHex(D.sunCol); }
        const rt = new THREE.WebGLRenderTarget(W, H);
        R.setRenderTarget(rt);
        R.clear();
        R.render(scene, cam);
        const buf = new Uint8Array(W * H * 4);
        R.readRenderTargetPixels(rt, 0, 0, W, H, buf);
        R.setRenderTarget(prevRT);
        rt.dispose();
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const ctx = c.getContext('2d');
        const img = ctx.createImageData(W, H);
        // 렌더 타깃은 아래(남쪽)부터 → 캔버스는 위(북쪽)부터
        for (let j = 0; j < H; j++) img.data.set(buf.subarray((H - 1 - j) * W * 4, (H - j) * W * 4), j * W * 4);
        ctx.putImageData(img, 0, 0);
        // 흐린 날 조명이라 어두움 → 밝기 · 대비 보정한 사본
        const out = document.createElement('canvas');
        out.width = W;
        out.height = H;
        const o2 = out.getContext('2d');
        o2.filter = sb ? 'brightness(1.08) contrast(1.08) saturate(1.05)' : 'brightness(1.6) contrast(1.15) saturate(0.95)';
        o2.drawImage(c, 0, 0);
        o2.filter = 'none';
        m._aerial = { canvas: out, ppm, x0: B.minX, z0: B.minZ };
      } catch (e) {
        m._aerial = null;
      } finally {
        for (const o of hidden) o.visible = true;
        scene.fog = prevFog;
        if (litSave) { m.hemiLight.intensity = litSave[0]; m.hemiLight.color.setHex(litSave[1]); m.sunLight.intensity = litSave[2]; m.sunLight.color.setHex(litSave[3]); }
        R.setRenderTarget(prevRT);
        R.shadowMap.autoUpdate = prevAuto;
      }
      return m._aerial;
    }

    _buildFullMapStatic(size) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      const T = this._fullMapTransform(c);
      const B = this.map.bounds;

      ctx.fillStyle = '#1a1f26';
      ctx.fillRect(0, 0, size, size);
      const af = this.map.theme === 'iraq';
      ctx.fillStyle = af ? '#3b3226' : this.map.theme === 'normandy' ? '#323b2a' : '#262c35';
      ctx.fillRect(T.x(B.minX), T.z(B.minZ), (B.maxX - B.minX) * T.scale, (B.maxZ - B.minZ) * T.scale);

      const aer = this._aerialMap();
      if (aer) return this._buildAerialFullMap(c, ctx, T, aer, size);
      // Static map elements (sidewalks, parks, cover, vehicles, trees)
      for (const b of this.map.buildingBlocks2D) {
        ctx.fillStyle = b.color;
        ctx.fillRect(T.x(b.x), T.z(b.z), Math.max(1, b.w * T.scale), Math.max(1, b.d * T.scale));
      }
      // Buildings shaded by height
      for (const b of this.map.buildings) {
        const t = Math.min(1, b.floors / 25);
        const base = b.mapColor || (b.name ? null : af
          ? `rgb(${Math.round(140 + t * 160)},${Math.round(112 + t * 130)},${Math.round(78 + t * 100)})`
          : `rgb(${Math.round(70 + t * 80)},${Math.round(82 + t * 82)},${Math.round(100 + t * 80)})`);
        ctx.fillStyle = base || ({ school: '#a16207', mart: '#0369a1', mall: '#6d28d9', warehouse: '#78716c', mosque: '#0f766e', fort: '#7c5a35', fob: '#4d5b3a' }[b.kind] || '#475569');
        ctx.fillRect(T.x(b.cx - b.w / 2), T.z(b.cz - b.d / 2), b.w * T.scale, b.d * T.scale);
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.strokeRect(T.x(b.cx - b.w / 2), T.z(b.cz - b.d / 2), b.w * T.scale, b.d * T.scale);
        if (b.floors >= 10 || b.name) {
          ctx.fillStyle = '#f8fafc';
          ctx.font = `bold ${Math.max(9, Math.round(size / 85))}px "Malgun Gothic", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.name || `${b.floors}F`, T.x(b.cx), T.z(b.cz));
        }
      }
      // M2 emplacements
      for (const m2 of this.map.m2Emplacements) {
        ctx.fillStyle = '#facc15';
        ctx.font = `bold ${Math.max(9, Math.round(size / 80))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('M2', T.x(m2.x), T.z(m2.z) - 8);
      }
      // Grid
      ctx.strokeStyle = 'rgba(148,163,184,0.12)';
      ctx.lineWidth = 1;
      const gstep = B.maxZ - B.minZ > 800 ? 100 : 50;
      for (let v = Math.ceil(B.minX / gstep) * gstep; v <= B.maxX; v += gstep) {
        ctx.beginPath(); ctx.moveTo(T.x(v), T.z(B.minZ)); ctx.lineTo(T.x(v), T.z(B.maxZ)); ctx.stroke();
      }
      for (let v = Math.ceil(B.minZ / gstep) * gstep; v <= B.maxZ; v += gstep) {
        ctx.beginPath(); ctx.moveTo(T.x(B.minX), T.z(v)); ctx.lineTo(T.x(B.maxX), T.z(v)); ctx.stroke();
      }
      return c;
    }

    // 사격장 지도: 레인 · 사대 · 둔덕 · 표적(거리 표시) · 무기 거치대
    _buildRangeFullMap(size) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      const T = this._fullMapTransform(c);
      const D = this.range.mapData();
      const B = D.bounds;
      ctx.fillStyle = '#1a1f26';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#3d4a2f';
      ctx.fillRect(T.x(B.minX), T.z(B.minZ), (B.maxX - B.minX) * T.scale, (B.maxZ - B.minZ) * T.scale);
      for (const b of D.blocks.filter((q) => q.under)) { ctx.fillStyle = b.color; ctx.fillRect(T.x(b.x), T.z(b.z), b.w * T.scale, b.d * T.scale); }
      for (const b of D.blocks.filter((q) => !q.under)) { ctx.fillStyle = b.color; ctx.fillRect(T.x(b.x), T.z(b.z), Math.max(1, b.w * T.scale), Math.max(1, b.d * T.scale)); }
      ctx.font = `bold ${Math.max(9, Math.round(size / 90))}px "Malgun Gothic", sans-serif`;
      ctx.textAlign = 'center';
      const seen = new Set();
      for (const t of D.targets) {
        ctx.fillStyle = t.type === 'steel' ? '#93c5fd' : t.type === 'popper' ? '#fca5a5' : '#fde68a';
        ctx.fillRect(T.x(t.x) - 2, T.z(t.z) - 2, 4, 4);
        const k = Math.round(t.dist / 10);
        if (t.dist && !seen.has(k)) { seen.add(k); ctx.fillStyle = '#e2e8f0'; ctx.fillText(`${Math.round(t.dist)}m`, T.x(B.minX) + 18, T.z(t.z) + 4); }
      }
      for (const r of D.racks) { ctx.fillStyle = '#facc15'; ctx.fillRect(T.x(r.x) - 2, T.z(r.z) - 2, 4, 4); }
      ctx.fillStyle = '#f8fafc';
      ctx.font = `bold ${Math.max(11, Math.round(size / 60))}px "Malgun Gothic", sans-serif`;
      ctx.fillText('사격장 · TRAINING RANGE', T.x((B.minX + B.maxX) / 2), T.z(B.maxZ) + 16);
      return c;
    }

    // 항공 사진 지도 + 지명 · 격자 · 축척 · 방위
    _buildAerialFullMap(c, ctx, T, aer, size) {
      const B = this.map.bounds;
      ctx.fillStyle = '#20262a';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(aer.canvas, T.x(B.minX), T.z(B.minZ), (B.maxX - B.minX) * T.scale, (B.maxZ - B.minZ) * T.scale);
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 2;
      ctx.strokeRect(T.x(B.minX), T.z(B.minZ), (B.maxX - B.minX) * T.scale, (B.maxZ - B.minZ) * T.scale);
      // 격자 (100m) · 격자 번호
      ctx.strokeStyle = 'rgba(255,255,255,0.13)';
      ctx.lineWidth = 1;
      ctx.font = `${Math.max(8, Math.round(size / 110))}px monospace`;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      for (let v = Math.ceil(B.minX / 100) * 100; v <= B.maxX; v += 100) { ctx.beginPath(); ctx.moveTo(T.x(v), T.z(B.minZ)); ctx.lineTo(T.x(v), T.z(B.maxZ)); ctx.stroke(); }
      for (let v = Math.ceil(B.minZ / 100) * 100; v <= B.maxZ; v += 100) {
        ctx.beginPath(); ctx.moveTo(T.x(B.minX), T.z(v)); ctx.lineTo(T.x(B.maxX), T.z(v)); ctx.stroke();
        ctx.fillText(String(Math.round((B.maxZ - v) / 100)).padStart(2, '0'), T.x(B.minX) + 2, T.z(v) + 1);
      }
      // 지명
      const label = (x, z, text, sz, color) => {
        ctx.font = `bold ${sz}px "Malgun Gothic", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(text, T.x(x), T.z(z));
        ctx.fillStyle = color;
        ctx.fillText(text, T.x(x), T.z(z));
      };
      const big = Math.max(10, Math.round(size / 62));
      const mid = Math.max(9, Math.round(size / 80));
      for (const L of this.map.nmRegionLabels || []) label(L.x, L.z, L.text, L.big ? big : mid, L.color || '#f1f5f9');
      for (const L of this.map.nmMapLabels || []) label(L.x, L.z, L.text, mid, '#fca5a5');
      // 방위 · 축척
      const ax = T.x(B.maxX) + 14 > size - 20 ? size - 26 : T.x(B.maxX) + 18;
      const ay = 30;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.moveTo(ax, ay - 14); ctx.lineTo(ax - 7, ay + 6); ctx.lineTo(ax, ay + 1); ctx.lineTo(ax + 7, ay + 6); ctx.closePath(); ctx.fill();
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('N', ax, ay + 16);
      const sx = T.x(B.minX);
      const sy = size - 14;
      const L100 = 100 * T.scale;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(sx - 2, sy - 10, L100 * 2 + 30, 16);
      for (let k = 0; k < 2; k++) { ctx.fillStyle = k ? '#f8fafc' : '#1e293b'; ctx.fillRect(sx + k * L100, sy - 4, L100, 4); }
      ctx.strokeStyle = '#f8fafc';
      ctx.strokeRect(sx, sy - 4, L100 * 2, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('0', sx, sy - 9);
      ctx.fillText('200m', sx + L100 * 2 + 2, sy - 3);
      return c;
    }

    // 플레이어가 지은 구조물을 지도에 그림. ox/oz: 화면상의 위치 변환, s: 1m 당 픽셀
    _drawStructuresOnMap(ctx, ox, oz, s, cullX, cullZ, cullR, outline) {
      const list = this.builder && this.builder.structures;
      if (!list || !list.length) return;
      const COL = {
        sandbag: '#c8a86b', sandbagHigh: '#c8a86b', bunker: '#b89a5e',
        wood: '#a0703f', crate: '#a0703f',
        jersey: '#cbd5e1', concrete: '#cbd5e1', corner: '#cbd5e1',
        steel: '#7dd3fc', wire: '#94a3b8', hedgehog: '#94a3b8',
        stairs: '#e2e8f0', stairsHigh: '#e2e8f0',
        floor: '#9ca3af', floorWide: '#9ca3af', floorWood: '#b07d4a'
      };
      const minPx = 1.6;
      for (const st of list) {
        const pl = st.pl;
        if (cullR && (Math.abs(pl.x - cullX) > cullR || Math.abs(pl.z - cullZ) > cullR)) continue;
        const id = st.type.id;
        ctx.save();
        ctx.translate(ox(pl.x), oz(pl.z));
        ctx.rotate(-pl.angle);
        const dmg = st.maxHp ? st.hp / st.maxHp : 1;
        ctx.globalAlpha = 0.55 + 0.45 * Math.max(0, dmg);
        ctx.fillStyle = COL[id] || '#e2e8f0';
        ctx.strokeStyle = outline || 'rgba(15,23,42,0.9)';
        ctx.lineWidth = outline ? 1.4 : 1;
        if (st.type.stairs) {
          // 계단: 전체 외곽 + 오르는 방향 화살표
          let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
          for (const p of st.type.parts) { x0 = Math.min(x0, p.x - p.w / 2); x1 = Math.max(x1, p.x + p.w / 2); z0 = Math.min(z0, p.z - p.d / 2); z1 = Math.max(z1, p.z + p.d / 2); }
          const w = Math.max(minPx, (x1 - x0) * s), h = Math.max(minPx, (z1 - z0) * s);
          ctx.fillRect(x0 * s, z0 * s, w, h);
          ctx.strokeRect(x0 * s, z0 * s, w, h);
          if (h > 6) {
            ctx.strokeStyle = 'rgba(15,23,42,0.6)';
            for (let k = 1; k < 4; k++) { const yy = z0 * s + (h * k) / 4; ctx.beginPath(); ctx.moveTo(x0 * s, yy); ctx.lineTo(x0 * s + w, yy); ctx.stroke(); }
          }
        } else {
          for (const p of st.type.parts) {
            const w = Math.max(minPx, p.w * s), h = Math.max(minPx, p.d * s);
            const x = p.x * s - w / 2, y = p.z * s - h / 2;
            if (id === 'wire') {
              ctx.strokeStyle = COL.wire;
              ctx.setLineDash([2, 2]);
              ctx.strokeRect(x, y, w, h);
              ctx.setLineDash([]);
            } else {
              ctx.fillRect(x, y, w, h);
              if (outline || (w > 4 && h > 3)) ctx.strokeRect(x, y, w, h);
            }
          }
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    _drawFullMap() {
      const canvas = this.dom.fullmapCanvas;
      const size = Math.floor(Math.min(window.innerWidth * 0.9, window.innerHeight * 0.82));
      if (canvas.width !== size) {
        canvas.width = size;
        canvas.height = size;
        this.fullMapStatic = null;
      }
      const fmKey = this.mode === 'range' ? 'range' : 'map';
      if (this._fullMapKey !== fmKey) { this._fullMapKey = fmKey; this.fullMapStatic = null; }
      if (!this.fullMapStatic) this.fullMapStatic = fmKey === 'range' ? this._buildRangeFullMap(size) : this._buildFullMapStatic(size);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(this.fullMapStatic, 0, 0);
      const T = this._fullMapTransform(canvas);
      const dot = (x, z, r, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(T.x(x), T.z(z), r, 0, Math.PI * 2);
        ctx.fill();
      };

      // 지은 구조물 (전체 지도는 축척이 작아서 최소 크기를 보장해 점처럼 보이게)
      this._drawStructuresOnMap(ctx, T.x, T.z, Math.max(T.scale * 1.8, 2.2), 0, 0, 0, '#fde047');
      for (const c of this.supplyManager.crates) {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(T.x(c.group.position.x) - 5, T.z(c.group.position.z) - 5, 10, 10);
      }
      for (const e of this.enemyManager.enemies) {
        if (!e.alive) continue;
        const recentlyFired = (this.elapsedTime - e.lastFiredTime) < 2.2;
        dot(e.group.position.x, e.group.position.z, recentlyFired ? 3.6 : 2.6, (recentlyFired && e.role === 'akm') ? '#ff3b3b' : (e.mapColor || '#f59e0b'));
      }
      for (const a of this.allyManager.allies) {
        dot(a.group.position.x, a.group.position.z, 4, a.downed ? '#ef4444' : '#38bdf8');
        ctx.fillStyle = '#e0f2fe';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(a.name, T.x(a.group.position.x), T.z(a.group.position.z) - 7);
      }
      // 분대 집결 지점
      const rp = this.allyManager.rallyPoint;
      if (rp) {
        const rx = T.x(rp.x);
        const rz = T.z(rp.z);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(T.x(this.playerPos.x), T.z(this.playerPos.z));
        ctx.lineTo(rx, rz);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(rx, rz, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('분대 집결', rx, rz - 13);
      }
      // 온라인 팀원: 색 점 + 아래에 이름
      if (this.net.inGame) {
        for (const p of this.net.players.values()) {
          if (!p.avatar || p.id === this.net.myId) continue;
          const pp = p.avatar.group.position;
          dot(pp.x, pp.z, 5, p.state && p.state.dn ? '#ef4444' : p.color);
          ctx.font = 'bold 11px "Malgun Gothic", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(0,0,0,0.85)';
          const label = (p.name || '대원') + (p.state && p.state.dn ? ' (쓰러짐)' : '');
          ctx.strokeText(label, T.x(pp.x), T.z(pp.z) + 7);
          ctx.fillStyle = p.color || '#e0f2fe';
          ctx.fillText(label, T.x(pp.x), T.z(pp.z) + 7);
          ctx.textBaseline = 'alphabetic';
        }
      }
      // Player arrow (facing)
      const px = T.x(this.playerPos.x);
      const pz = T.z(this.playerPos.z);
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-this.yaw);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-7, 7);
      ctx.lineTo(0, 3);
      ctx.lineTo(7, 7);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }

    // =====================================================================
    // Inventory bag (가방)
    // =====================================================================
    toggleInventory(force) {
      const open = typeof force === 'boolean' ? force : !this.inventoryOpen;
      if (open === this.inventoryOpen) return;
      this.inventoryOpen = open;
      if (open) {
        this.mouseDownLeft = false;
        this.mouseDownMiddle = false;
        this.weapons.isAds = false;
        this.dom.inventory.classList.remove('hidden');
        this._renderInventory();
        this._renderPortrait();
        if (document.pointerLockElement) document.exitPointerLock();
      } else {
        this.dom.inventory.classList.add('hidden');
        if (this.state === 'playing' && !this.fullMapOpen) this.renderer.domElement.requestPointerLock();
      }
    }

    // 인벤토리 왼쪽 위: 현재 장비를 갖춘 내 모습 (천천히 회전)
    _renderPortrait() {
      const c = document.getElementById('inv-portrait');
      if (!c || !this.thumbs) return;
      try {
        this.thumbs.renderPortrait(c, this.weapons.getCurrentWeapon().id, this.elapsedTime, this.nvgOn, this.selfBodyCls || (window.UrbanFPS.MAP_THEME === 'normandy' ? 'rifle' : null));
      } catch (err) {
        console.warn('초상 렌더 실패', err);
      }
    }

    _bagTotalAmmo() {
      return Object.values(this.bag.ammo).reduce((s, v) => s + v, 0);
    }

    _useMedkit() {
      if (this.bag.medkits <= 0) { this._showBanner('구급상자가 없습니다', 1.0); return false; }
      if (this.hp >= this.maxHp) { this._showBanner('체력이 가득 찼습니다', 1.0); return false; }
      if (this.healCooldown > 0) return false;
      this.bag.medkits -= 1;
      this.hp = Math.min(this.maxHp, this.hp + 50);
      this.healCooldown = 1.0;
      this.audio.playPickupChime();
      this._showBanner(`구급상자 사용! (체력 +50) · 남은 ${this.bag.medkits}개`, 1.4);
      if (this.inventoryOpen) this._renderInventory();
      return true;
    }

    _useArmorPlate() {
      if (this.bag.plates <= 0) { this._showBanner('방탄판이 없습니다', 1.0); return false; }
      if (this.armor >= 100) { this._showBanner('방탄조끼가 최대입니다', 1.0); return false; }
      this.bag.plates -= 1;
      this.armor = Math.min(100, this.armor + 50);
      this.audio.playReloadStage('magIn');
      this._showBanner(`방탄판 장착! (아머 +50) · 남은 ${this.bag.plates}개`, 1.4);
      if (this.inventoryOpen) this._renderInventory();
      return true;
    }

    // 아드레날린: 20초간 스태미나 무한 · 이동속도 +15% · 체력 서서히 +30
    _useAdrenaline() {
      if (this.bag.adrenaline <= 0) { this._showBanner('아드레날린 주사기가 없습니다', 1.0); return false; }
      if (this.adrenalineTimer > 15) return false;
      this.bag.adrenaline -= 1;
      this.adrenalineTimer = 20;
      this.adrenalineHeal = 30;
      this.stamina = 100;
      this.audio.playPickupChime();
      this._showBanner(`아드레날린 투여! (20초 · 스태미나 무한 · 회복) · 남은 ${this.bag.adrenaline}개`, 1.6);
      if (this.inventoryOpen) this._renderInventory();
      return true;
    }

    // 공습 요청: 조준한 지점에 3.5초 후 포격 6발
    _callAirstrike() {
      if (this.bag.airstrike <= 0) { this._showBanner('공습 요청기가 없습니다 (전장에 떨어진 무전기 · 보급에서 획득)', 1.4); return false; }
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation).normalize();
      const hit = this.mode === 'range' ? this.range.raycast(this.camera.position, dir, 400) : this.map.raycast(this.camera.position, dir, 400);
      if (!hit) { this._showBanner('공습 목표 지점을 조준하십시오 (지면/건물)', 1.2); return false; }
      const p = hit.point.clone();
      if (p.distanceTo(this.playerPos) < 14) { this._showBanner('위험! 너무 가까운 지점입니다 (14m 이상)', 1.4); return false; }
      this.bag.airstrike -= 1;
      // 적색 연막 표지
      const marker = new THREE.Group();
      marker.position.copy(p);
      const smokeMat = new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.55, depthWrite: false });
      for (let i = 0; i < 8; i++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.6 + Math.random() * 0.6, 8, 6), smokeMat);
        puff.position.set((Math.random() - 0.5) * 1.5, 0.6 + i * 0.7, (Math.random() - 0.5) * 1.5);
        marker.add(puff);
      }
      this.scene.add(marker);
      // 공격기 3대 편대: 플레이어 뒤쪽에서 목표 상공을 지나 (3.5초 뒤 목표 위) 폭탄을 떨어뜨림
      const ww2 = window.UrbanFPS.MAP_THEME === 'normandy';
      const fwd = new THREE.Vector3(p.x - this.playerPos.x, 0, p.z - this.playerPos.z);
      if (fwd.lengthSq() < 1) fwd.set(0, 0, -1);
      fwd.normalize();
      const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
      const alt = (this.mode === 'range' ? 0 : p.y) + (ww2 ? 48 : 62);
      const planes = [[0, 0], [-1, 1], [1, 1]].map(([sx, back], k) => {
        const mesh = this._buildStrikePlane(ww2);
        mesh.userData.off = side.clone().multiplyScalar(sx * 16).addScaledVector(fwd, -back * 14);
        mesh.userData.dy = back * 3 + k;
        mesh.lookAt(mesh.position.clone().add(fwd)); // 기수 = +Z → 진행 방향
        this.scene.add(mesh);
        return mesh;
      });
      const strike = { pos: p, timer: 3.5, shells: 6, shellTimer: 0, marker, life: 9, t: 0, fwd, side, alt, planes, bombs: [], speed: ww2 ? 72 : 110 };
      this._placeStrikePlanes(strike);
      this.airstrikes.push(strike);
      if (this.audio.playStrikeFlyover) this.audio.playStrikeFlyover(ww2, 3.5, 7.5);
      this.audio.playNvgToggle(true);
      this._addKillfeed('[공습] 포병 사격 요청 — 3.5초 후 탄착! 엄폐하십시오', 'supply');
      this._showBanner('공습 요청 확인 — 3.5초 후 탄착', 1.8);
      return true;
    }

    _placeStrikePlanes(a) {
      for (const pl of a.planes) {
        const d = (a.t - 3.5) * a.speed;
        pl.position.set(a.pos.x, a.alt + pl.userData.dy, a.pos.z).addScaledVector(a.fwd, d).add(pl.userData.off);
        const prop = pl.userData.prop;
        if (prop) prop.rotation.z += 1.7;
      }
    }

    // 공격기 모델. ww2: 왕복엔진 전투폭격기 (올리브 도장 · 상륙작전 흑백 식별띠) / 현대: 쌍발 제트 공격기
    _buildStrikePlane(ww2) {
      const g = new THREE.Group();
      const M = (c, r = 0.6, m = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
      const cylZ = (r1, r2, len, seg = 14) => new THREE.CylinderGeometry(r1, r2, len, seg).rotateX(Math.PI / 2); // +Y → +Z 축
      if (ww2) {
        const od = M(0x4d5434, 0.8, 0.1), dark = M(0x1d1f1a, 0.6, 0.3), white = M(0xe8e6dc, 0.8, 0), black = M(0x141414, 0.8, 0);
        add(cylZ(0.62, 0.35, 7.5), od, 0, 0, -0.6);                 // 동체 (뒤로 가늘어짐)
        add(cylZ(0.72, 0.66, 1.6, 18), dark, 0, 0, 3.6);            // 엔진 카울
        add(cylZ(0.2, 0.05, 0.5, 10), dark, 0, 0, 4.6);            // 스피너
        const prop = new THREE.Group();
        prop.position.set(0, 0, 4.45);
        for (let k = 0; k < 4; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.05), dark); bl.rotation.z = k * Math.PI / 2; bl.position.set(Math.sin(k * Math.PI / 2) * -0.95, Math.cos(k * Math.PI / 2) * 0.95, 0); prop.add(bl); }
        g.add(prop);
        g.userData.prop = prop;
        add(new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x2a3440, 0.2, 0.6), 0, 0.45, 0.8).scale.set(0.8, 0.9, 2.2); // 조종석 캐노피
        add(new THREE.BoxGeometry(12.4, 0.22, 2.3), od, 0, -0.25, 1.2);   // 주익
        // 상륙작전 식별띠: 날개 · 동체 뒤쪽 흑백 5줄
        for (let k = 0; k < 5; k++) {
          const mat = k % 2 === 0 ? white : black;
          for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.42, 0.235, 2.32), mat, sx * (2.2 + k * 0.42), -0.25, 1.2);
          add(cylZ(0.5, 0.48, 0.32), mat, 0, 0, -2.6 - k * 0.32);
        }
        add(new THREE.BoxGeometry(4.4, 0.14, 1.2), od, 0, 0.05, -4.2);  // 수평 꼬리날개
        add(new THREE.BoxGeometry(0.14, 1.5, 1.3), od, 0, 0.8, -4.2);   // 수직 꼬리날개
        // 날개 밑 폭탄 2발
        for (const sx of [-1, 1]) add(cylZ(0.16, 0.16, 1.2, 10), dark, sx * 1.6, -0.55, 1.3);
      } else {
        const grey = M(0x6b737c, 0.55, 0.4), dark = M(0x2c3036, 0.5, 0.5);
        add(cylZ(0.55, 0.35, 10), grey, 0, 0, 0);
        add(new THREE.ConeGeometry(0.55, 2.2, 14).rotateX(Math.PI / 2), grey, 0, 0, 6.1);
        add(new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x2a3440, 0.15, 0.7), 0, 0.35, 3.3).scale.set(0.8, 0.8, 2.4);
        add(new THREE.BoxGeometry(11, 0.2, 2.6), grey, 0, -0.1, 0.4);
        for (const sx of [-1, 1]) {
          add(cylZ(0.5, 0.45, 2.6, 14), dark, sx * 1.3, 0.6, -2.6);     // 엔진 나셀
          add(new THREE.BoxGeometry(0.14, 1.6, 1.4), grey, sx * 1.9, 0.9, -4.6); // 쌍수직꼬리
          add(cylZ(0.38, 0.38, 0.1, 12), new THREE.MeshBasicMaterial({ color: 0xff9a3c }), sx * 1.3, 0.6, -3.95);
          for (const wx of [2.4, 3.6]) add(cylZ(0.13, 0.13, 1.7, 8), dark, sx * wx, -0.4, 0.6);
        }
        add(new THREE.BoxGeometry(5, 0.14, 1.3), grey, 0, 0.2, -4.6);
      }
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      g.scale.setScalar(1.1);
      return g;
    }

    _updateAirstrikes(dt) {
      const boom = (pos) => {
        this.throwables.detonateAt(pos, this.enemyManager, this.playerPos,
          (dmg, p) => this._onPlayerHit(dmg, p),
          (enemy) => {
            this.kills += 1;
            this.score += 120;
            this._creditPlayerKill(false);
            this._addKillfeed(`[공습] ${enemy.tag} 폭사`, 'headshot');
          },
          { scale: 1.7 });
      };
      for (let i = this.airstrikes.length - 1; i >= 0; i--) {
        const a = this.airstrikes[i];
        a.life -= dt;
        a.marker.rotation.y += dt * 0.3;
        a.marker.children.forEach((c, k) => { c.position.y += dt * (0.3 + k * 0.05); });
        if (a.planes) { a.t += dt; this._placeStrikePlanes(a); }
        if (a.timer > 0) {
          a.timer -= dt;
        } else if (a.shells > 0) {
          a.shellTimer -= dt;
          if (a.shellTimer <= 0) {
            a.shellTimer = 0.28 + Math.random() * 0.2;
            a.shells -= 1;
            const ang = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * 11;
            const pos = new THREE.Vector3(a.pos.x + Math.cos(ang) * r, a.pos.y + 0.3, a.pos.z + Math.sin(ang) * r);
            pos.y = this.mode === 'range' ? 0.3 : this.map.getGroundHeightAt(pos.x, pos.z, a.pos.y + 1) + 0.3;
            if (a.planes) {
              // 폭탄이 비행기 쪽(뒤 · 위)에서 비스듬히 떨어져 내려와 터짐
              const from = pos.clone().addScaledVector(a.fwd, -26).add(new THREE.Vector3(0, a.alt - pos.y - 4, 0));
              const bomb = new THREE.Group();
              const dark = new THREE.MeshStandardMaterial({ color: 0x2a2d24, roughness: 0.6, metalness: 0.4 });
              const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 1.1, 10).rotateX(Math.PI / 2), dark);
              const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.08), dark);
              fin.position.z = -0.6;
              bomb.add(body, fin);
              bomb.position.copy(from);
              bomb.lookAt(pos);
              this.scene.add(bomb);
              a.bombs.push({ mesh: bomb, from, to: pos, t: 0, dur: 0.95 });
              if (this.audio.playBombWhistle && a.bombs.length % 2 === 1) this.audio.playBombWhistle(0.95);
            } else boom(pos);
          }
        }
        if (a.bombs) {
          for (let k = a.bombs.length - 1; k >= 0; k--) {
            const bm = a.bombs[k];
            bm.t += dt;
            const u = Math.min(1, bm.t / bm.dur);
            bm.mesh.position.lerpVectors(bm.from, bm.to, u * u * 0.4 + u * 0.6);
            if (u >= 1) {
              this.scene.remove(bm.mesh);
              a.bombs.splice(k, 1);
              boom(bm.to);
            }
          }
        }
        if (a.life <= 0 && (!a.bombs || a.bombs.length === 0)) {
          this.scene.remove(a.marker);
          if (a.planes) for (const pl of a.planes) this.scene.remove(pl);
          this.airstrikes.splice(i, 1);
        }
      }
    }

    _weaponCard(info, actionsHtml, isCurrent = false) {
      const cfg = WEAPON_CATALOG[info.id];
      const cat = WEAPON_CATEGORIES[cfg.category];
      const optic = cfg.opticType === 'scope' ? (cfg.zoomAdjustable === false ? `${cfg.maxZoom}x 고정` : `${cfg.minZoom}-${cfg.maxZoom}x 가변`) : cfg.opticType === 'greencircle' ? '그린서클' : cfg.opticType === 'ironsight' ? '기계식' : cfg.opticType === 'none' ? '조준기 없음' : '레드닷';
      return `
        <div class="inv-card${isCurrent ? ' current' : ''}" style="--cat:${cat.css}">
          <div class="inv-card-top">
            <span class="inv-cat">${cat.short} · ${cat.label}</span>
            ${isCurrent ? '<span class="inv-cur">손에 든 무기</span>' : ''}
          </div>
          <div class="inv-wimg-wrap"><img class="inv-wimg" src="${this.thumbs.weaponImage(info.id)}" alt="${cfg.shortName}" title="${cfg.name}"><span class="inv-wcap">${cfg.shortName}</span></div>
          <div class="inv-sub">${optic} · ${AMMO_LABELS[cfg.ammoType]} · 탄창 ${info.mag}/${cfg.magSize} · 예비 ${info.reserve}</div>
          <div class="inv-actions">${actionsHtml}</div>
        </div>`;
    }

    _renderInventory() {
      const ws = this.weapons.weapons;
      this.dom.invEquipped.innerHTML = ws.map((w, i) => this._weaponCard(
        w,
        `<span class="inv-key">${i === 2 ? "3번 · 권총 전용" : (i + 1) + "번 · 주무기"}</span>`,
        i === this.weapons.currentIndex
      )).join('');

      // 근접무기 4종: 클릭하면 5번 칸에 장착
      if (this.dom.invMelee) this.dom.invMelee.style.display = window.UrbanFPS.MAP_THEME === 'normandy' ? 'none' : '';
      const imt = document.querySelector('.inv-melee-title');
      if (imt) imt.style.display = window.UrbanFPS.MAP_THEME === 'normandy' ? 'none' : '';
      if (this.dom.invMelee && this.melee && window.UrbanFPS.MAP_THEME !== 'normandy') {
        this.dom.invMelee.innerHTML = window.UrbanFPS.MELEE_WEAPONS.map((m, i) => m.id === 'fists' ? '' : `
          <div class="inv-melee-card${i === this.melee.idx ? ' equipped' : ''}" data-act="melee" data-idx="${i}">
            <img src="${this.thumbs.meleeImage(m.id, this.melee.models[i])}" alt="${m.name}">
            <span class="mname">${m.name}</span>
            <span class="mstat">피해 ${m.dmg} · 사거리 ${m.range}m · ${m.desc}</span>
            <span class="mtag">${i === this.melee.idx ? (this.melee.active ? '5번 칸 · 손에 듦' : '5번 칸 장착됨') : '클릭: 5번 칸에 장착'}</span>
          </div>`).join('');
      }
      const stored = this.bag.weapons;
      let storedHtml = stored.map((info, i) => this._weaponCard(
        info,
        `<button class="inv-btn" data-act="equip" data-idx="${i}">들고 있는 무기와 교체</button>
         <button class="inv-btn danger" data-act="drop" data-idx="${i}">버리기</button>`
      )).join('');
      for (let i = stored.length; i < BAG_LIMITS.weapons; i++) {
        storedHtml += '<div class="inv-card empty">빈 무기 칸<br><small>무기를 주우면 들고 있던 무기가 이곳에 보관됩니다</small></div>';
      }
      this.dom.invStored.innerHTML = storedHtml;

      const b = this.bag;
      this.dom.invConsumables.innerHTML = `
        <div class="inv-item"><span class="inv-ico med">✚</span><span>구급상자</span><strong>${b.medkits}/${BAG_LIMITS.medkits}</strong>
          <button class="inv-btn" data-act="medkit" ${b.medkits <= 0 ? 'disabled' : ''}>사용 [H]</button></div>
        <div class="inv-item"><span class="inv-ico plate">▣</span><span>방탄판</span><strong>${b.plates}/${BAG_LIMITS.plates}</strong>
          <button class="inv-btn" data-act="plate" ${b.plates <= 0 ? 'disabled' : ''}>장착 [J]</button></div>
        <div class="inv-item"><span class="inv-ico med">⚡</span><span>아드레날린</span><strong>${b.adrenaline}/${BAG_LIMITS.adrenaline}</strong>
          <button class="inv-btn" data-act="adren" ${b.adrenaline <= 0 ? 'disabled' : ''}>사용 [K]</button></div>
        <div class="inv-item"><span class="inv-ico frag">✈</span><span>공습 요청기 [X]</span><strong>${b.airstrike}/${BAG_LIMITS.airstrike}</strong></div>
        <div class="inv-item"><span class="inv-ico frag">●</span><span>수류탄 [G]</span><strong>${this.fragCount}/${BAG_LIMITS.frag}</strong></div>
        <div class="inv-item"><span class="inv-ico smoke">●</span><span>연막탄 [T]</span><strong>${this.smokeCount}/${BAG_LIMITS.smoke}</strong></div>
        <div class="inv-item"><span class="inv-ico hp">♥</span><span>체력 / 아머</span><strong>${Math.ceil(this.hp)} / ${Math.ceil(this.armor)}</strong></div>`;

      const usedTypes = new Set([...ws.map((w) => w.ammoType), ...stored.map((s) => WEAPON_CATALOG[s.id].ammoType)]);
      // 내 모습 패널 상태 정보
      const opStats = document.getElementById('inv-op-stats');
      if (opStats) {
        const cw = this.weapons.getCurrentWeapon();
        opStats.innerHTML = `<div><span>체력</span><b style="color:${this.hp > this.maxHp * 0.4 ? '#4ade80' : '#f87171'}">${Math.ceil(this.hp)}</b></div>
          <div><span>방탄</span><b style="color:#60a5fa">${Math.ceil(this.armor)}</b></div>
          <div><span>스태미나</span><b>${Math.ceil(this.stamina)}${this.exhausted ? ' (탈진)' : ''}</b></div>
          <div><span>손에 든 총</span><b>${cw.shortName}</b></div>
          <div><span>자세</span><b>${this.stance === 'prone' ? '엎드림' : this.stance === 'crouch' ? '앉음' : '서 있음'}</b></div>
          <div><span>난이도</span><b>${this.diff.name}</b></div>`;
      }
      const STY = window.UrbanFPS.AMMO_STYLES;
      this.dom.invAmmo.innerHTML = Object.keys(AMMO_LABELS).map((k) => {
        const n = b.ammo[k] || 0;
        const pct = Math.min(100, (n / BAG_LIMITS.ammoPerType) * 100);
        const st = STY[k] || {};
        return `<div class="inv-ammo-row${usedTypes.has(k) ? ' used' : ''}">
            <span><i class="ammo-chip ammo-${st.kind || 'can'}" style="--ac:${st.css || '#facc15'};--ab:#${(st.body || 0x444444).toString(16).padStart(6, '0')}"></i>${AMMO_LABELS[k]}</span>
            <div class="inv-ammo-track"><div style="width:${pct}%"></div></div>
            <strong>${n}</strong>
          </div>`;
      }).join('');

      const slotsUsed = stored.length + b.medkits + b.plates + this.fragCount + this.smokeCount;
      const slotsMax = BAG_LIMITS.weapons + BAG_LIMITS.medkits + BAG_LIMITS.plates + BAG_LIMITS.frag + BAG_LIMITS.smoke;
      this.dom.invCapacity.innerHTML = `가방 적재 <strong>${slotsUsed}/${slotsMax}</strong> · 탄약 ${this._bagTotalAmmo()}발 (재장전 시 자동 사용)`;
    }

    _onInventoryClick(e) {
      const btn = e.target.closest('[data-act]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.act;
      const idx = parseInt(btn.dataset.idx, 10);
      if (act === 'melee') {
        this.melee.select(idx);
        this._updateWeaponUI();
        this._renderInventory();
        return;
      }
      if (act === 'equip') {
        const info = this.bag.weapons[idx];
        if (!info) return;
        const slot = this.weapons.slotFor(info.id);
        const { oldInfo } = this.weapons.equipIntoSlot(slot, info.id, info.mag, info.reserve);
        this.bag.weapons[idx] = oldInfo;
        this._updateWeaponUI();
        this._addKillfeed(`[가방] ${WEAPON_CATALOG[info.id].shortName} 장착 ↔ ${WEAPON_CATALOG[oldInfo.id].shortName} 보관`, 'supply');
      } else if (act === 'drop') {
        const info = this.bag.weapons[idx];
        if (!info) return;
        this.bag.weapons.splice(idx, 1);
        this.map.createDroppedWeaponAt(info.id, info.mag, info.reserve, this.playerPos.x + 0.8, this.playerPos.y - 1.72, this.playerPos.z + 0.8);
      } else if (act === 'medkit') {
        this._useMedkit();
      } else if (act === 'plate') {
        this._useArmorPlate();
      } else if (act === 'adren') {
        this._useAdrenaline();
      }
      this._renderInventory();
    }

    // 플레이어 사망: 카메라가 무릎 꺾이듯 주저앉으며 옆으로 쓰러짐 → 암전 → 결과 화면
    _beginDeath(attackerPos) {
      if (this.playerDead) return;
      if (this.inventoryOpen) this.toggleInventory(false);
      if (this.supplyCrate) this.closeSupply(true);
      this.toggleArmory(false);
      this.playerDead = true;
      this.playerDowned = true;
      this.mountedM2 = null;
      this.weapons.isAds = false;
      this.mouseDownLeft = false;
      this.dom.scopeOverlay.classList.add('hidden');
      this.dom.downedOverlay.classList.add('hidden');
      const away = attackerPos ? Math.atan2(this.playerPos.x - attackerPos.x, this.playerPos.z - attackerPos.z) : this.yaw;
      const side = Math.sin(away - this.yaw) >= 0 ? 1 : -1;
      this.deathCam = {
        t: 0,
        startY: this.playerPos.y,
        groundY: this._groundAt(this.playerPos.x, this.playerPos.z, this.playerPos.y - this.eyeCur),
        vy: 0,
        y: this.playerPos.y,
        roll: this.camera.rotation.z,
        rollTarget: side * (1.25 + Math.random() * 0.25),
        pitch: this.pitch,
        pitchTarget: Math.random() < 0.5 ? -0.25 : 0.45,
        landed: false,
        dur: 3.4
      };
      this.audio.playPlayerHit();
    }

    _updateDeathCam(dt) {
      const d = this.deathCam;
      d.t += dt;
      // 무릎이 먼저 꺾이고(0.25s) → 중력으로 낙하 → 바닥 충돌 시 반동
      if (d.t > 0.12 && !d.landed) {
        d.vy -= 9.81 * dt * (d.t < 0.35 ? 0.6 : 1.0);
        d.y += d.vy * dt;
        const floor = d.groundY + 0.28;
        if (d.y <= floor) {
          d.y = floor;
          if (Math.abs(d.vy) > 2) {
            d.vy = Math.abs(d.vy) * 0.18;
            this.shake = Math.max(this.shake, 0.5);
            this.audio.playBodyFall(0);
          } else {
            d.landed = true;
          }
        }
      }
      const k = 1 - Math.pow(0.02, dt);
      const fallT = Math.min(1, d.t / 0.9);
      d.roll += (d.rollTarget * fallT - d.roll) * k * 2.2;
      d.pitch += (d.pitchTarget - d.pitch) * k * 1.2;
      this.camera.position.set(this.playerPos.x, d.y, this.playerPos.z);
      const sh = this.shake * 0.03;
      this.camera.rotation.set(d.pitch + (Math.random() - 0.5) * sh, this.yaw + (Math.random() - 0.5) * sh, d.roll);
      // 총이 손에서 떨어져 화면 밖으로
      this.weapons.weaponRoot.position.y -= dt * 1.4;
      this.weapons.weaponRoot.rotation.z += dt * 2.0 * Math.sign(d.rollTarget);
      if (d.t >= d.dur) this.triggerGameOver();
    }

    triggerGameOver(win = false) {
      // 잿빛 전초기지: 쓰러지면 물건을 잃고 기지로 (게임 오버 화면 없음)
      if (this.mode === 'outpost' && this.outpost && this.outpost.active && !win) { this.outpost.onDeath(); return; }
      if (this.backrooms && this.backrooms.active && !win) this.backrooms.onDeath(); // 백룸: 죽으면 레벨 0부터
      this.state = 'gameover';
      this.dday.cleanup();
      this.playerDead = false;
      this.deathCam = null;
      this.inventoryOpen = false;
      this.dom.inventory.classList.add('hidden');
      this.toggleFullMap(false);
      this.closeSupply(true);
      this.mouseDownLeft = false;
      this.weapons.isAds = false;
      this.mountedM2 = null;
      this.dom.scopeOverlay.classList.add('hidden');
      this.dom.downedOverlay.classList.add('hidden');
      this.dom.hud.classList.add('hidden');
      document.exitPointerLock();

      if (this.dom.gameoverTitle) {
        this.dom.gameoverTitle.textContent = this.mode === 'story'
          ? (this.storyFailReason ? '작전 실패 — 프로메테우스 기폭' : '리퍼 0 전사')
          : this.mode === 'zombie' ? '감염자에게 전멸' : this.mode === 'alien' ? '외계 침공 저지 실패' : '전 분대 전사';
      }
      // 스토리: 시간 초과가 아니면 현재 장 체크포인트에서 재도전 가능
      this.onlinePause = false;
      if (this.chatOpen) this._closeChat();
      document.getElementById('btn-retry').textContent = this.net.inGame
        ? (this.net.isHost ? '방 전체 다시 출격' : '방장이 다시 시작하길 기다리는 중…')
        : '다시 출격하기';
      if (this.net.inGame && this.dom.gameoverTitle) this.dom.gameoverTitle.textContent = '팀 전멸 — 작전 실패';
      // 10웨이브 보스 처치 = 작전 성공 화면
      const badge = this.dom.gameoverScreen.querySelector('.badge');
      badge.textContent = win ? 'MISSION COMPLETE // 작전 성공' : 'SQUAD WIPED // 작전 실패';
      badge.classList.toggle('danger', !win);
      if (win && this.dom.gameoverTitle) {
        this.dom.gameoverTitle.textContent = this.mode === 'alien' ? '외계 침공 저지 성공 — 지휘관 격파'
          : this.map.theme === 'iraq' ? '이라크 전쟁 승리 — 반군 사령관 제거'
            : this.map.theme === 'normandy' ? '노르망디 상륙 성공 — 해안 방어선 돌파 · 독일군 지휘관 제거' : '시가전 승리 — 적 사령관 제거';
      }
      const cpBtn = document.getElementById('btn-checkpoint');
      const reason = document.getElementById('go-reason');
      const canRetry = this.mode === 'story' && !this.storyFailReason;
      cpBtn.classList.toggle('hidden', !canRetry);
      reason.classList.toggle('hidden', this.mode !== 'story');
      if (this.mode === 'story') {
        reason.textContent = this.storyFailReason || `${this.campaign.chapter + 1}장에서 쓰러졌습니다. 체크포인트(장 시작 지점)에서 다시 도전할 수 있습니다.`;
        if (!this.storyFailReason) this.campaign.active = false;
      }
      document.getElementById('go-wave').textContent = this.wave;
      document.getElementById('go-kills').textContent = this.kills;
      document.getElementById('go-headshots').textContent = this.headshots;
      document.getElementById('go-score').textContent = this.score;
      if (this.zs && this.zs.active) this.zs.onGameOver(badge, reason);
      this.dom.gameoverScreen.classList.remove('hidden');
    }

    _showBanner(text, duration = 2.2) {
      this.dom.centerBanner.textContent = text;
      this.dom.centerBanner.classList.remove('hidden');
      this.bannerTimer = duration;
    }

    _addKillfeed(text, cls = '') {
      const item = document.createElement('div');
      item.className = 'kf-item' + (cls ? ' ' + cls : '');
      item.textContent = text;
      this.dom.killfeed.prepend(item);
      while (this.dom.killfeed.children.length > 5) {
        this.dom.killfeed.lastChild.remove();
      }
      setTimeout(() => {
        if (item.parentNode) item.remove();
      }, 4800);
    }

    _showHitmarker(isCrit) {
      this.dom.hitmarker.classList.remove('hidden', 'crit');
      if (isCrit) this.dom.hitmarker.classList.add('crit');
      this.hitmarkerTimer = 0.14;
    }

    // ---------------------------------------------------------------
    // 피격 혈흔 (절차적 텍스처)
    //  · spray : 화면 가장자리(텍스처 위쪽)에서 안쪽으로 뿌려진 비말
    //            - 바깥쪽은 뭉친 핏덩이, 안쪽으로 갈수록 작고 길쭉한 방울
    //            - 방울 테두리가 더 진한 실제 혈액의 마른 테 + 젖은 하이라이트
    //  · edge  : 공격 방향 화면 테두리를 따라 번지는 불규칙한 붉은 띠
    // ---------------------------------------------------------------
    _bloodRng(seed) {
      let s = seed;
      return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    }

    _drawDrop(ctx, x, y, r, ang, stretch, rnd, alpha = 1) {
      // 진행 방향으로 늘어난 물방울 + 꼬리
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      const ry = r * stretch;
      const g = ctx.createRadialGradient(-r * 0.25, -ry * 0.2, r * 0.1, 0, 0, Math.max(r, ry));
      g.addColorStop(0, `rgba(${175 + rnd() * 30 | 0},10,10,${0.8 * alpha})`);
      g.addColorStop(0.7, `rgba(128,2,4,${0.9 * alpha})`);
      g.addColorStop(1, `rgba(62,0,0,${0.96 * alpha})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      if (stretch > 1.6 && r > 1.4) {
        // 뒤쪽(원점 방향)으로 가늘어지는 꼬리
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, -ry * 0.6);
        ctx.quadraticCurveTo(0, -ry * (1.6 + rnd() * 1.4), r * 0.55, -ry * 0.6);
        ctx.fill();
      }
      // 마른 테두리
      if (r > 2.5) {
        ctx.strokeStyle = `rgba(30,0,0,${0.55 * alpha})`;
        ctx.lineWidth = Math.min(2.2, r * 0.18);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 젖은 하이라이트
      if (r > 3.5) {
        ctx.fillStyle = `rgba(255,190,180,${0.28 * alpha})`;
        ctx.beginPath();
        ctx.ellipse(-r * 0.35, -ry * 0.3, r * 0.22, ry * 0.16, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _bloodTexture(i) {
      if (!this._bloodTex) this._bloodTex = [];
      if (this._bloodTex[i]) return this._bloodTex[i];
      const S = 512;
      const cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      const ctx = cv.getContext('2d');
      const rnd = this._bloodRng(97 + i * 7919);
      const ox = S * (0.4 + rnd() * 0.2);
      const oy = -S * 0.06;
      const spread = 0.65 + rnd() * 0.45; // 부채꼴 반각
      // 1) 가장자리에 뭉친 핏덩이 (불규칙 윤곽, 겹겹이)
      const blobAt = (x, y, r, a) => {
        ctx.beginPath();
        const n = 14;
        const pts = [];
        for (let k = 0; k < n; k++) {
          const t = (k / n) * Math.PI * 2;
          pts.push([x + Math.cos(t) * r * (0.7 + rnd() * 0.55), y + Math.sin(t) * r * (0.7 + rnd() * 0.55)]);
        }
        ctx.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
        for (let k = 0; k < n; k++) {
          const p = pts[k], q = pts[(k + 1) % n];
          ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
        }
        ctx.closePath();
        const g = ctx.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r * 1.25);
        g.addColorStop(0, `rgba(165,8,8,${a})`);
        g.addColorStop(0.65, `rgba(118,2,4,${a})`);
        g.addColorStop(1, `rgba(36,0,0,${a})`);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = `rgba(28,0,0,${a * 0.5})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      };
      const clumps = 4 + (rnd() * 4 | 0);
      for (let k = 0; k < clumps; k++) {
        const a = (rnd() - 0.5) * spread * 1.4;
        const d = 20 + rnd() * 70;
        blobAt(ox + Math.sin(a) * d, oy + Math.cos(a) * d, 22 + rnd() * 34, 0.82 + rnd() * 0.15);
      }
      // 2) 핏덩이에서 안쪽으로 뻗는 가는 줄기
      const streaks = 4 + (rnd() * 5 | 0);
      for (let k = 0; k < streaks; k++) {
        const a = (rnd() - 0.5) * spread * 2;
        const d0 = 50 + rnd() * 40;
        const d1 = d0 + 25 + rnd() * 85;
        const w0 = 3 + rnd() * 5;
        const x0 = ox + Math.sin(a) * d0, y0 = oy + Math.cos(a) * d0;
        const x1 = ox + Math.sin(a) * d1, y1 = oy + Math.cos(a) * d1;
        const nx = Math.cos(a), ny = -Math.sin(a);
        ctx.fillStyle = 'rgba(120,2,4,0.85)';
        ctx.beginPath();
        ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
        ctx.quadraticCurveTo((x0 + x1) / 2 + nx * w0 * 0.3, (y0 + y1) / 2 + ny * w0 * 0.3, x1, y1);
        ctx.quadraticCurveTo((x0 + x1) / 2 - nx * w0 * 0.3, (y0 + y1) / 2 - ny * w0 * 0.3, x0 - nx * w0, y0 - ny * w0);
        ctx.closePath();
        ctx.fill();
        this._drawDrop(ctx, x1, y1, w0 * (0.6 + rnd() * 0.5), -a, 1.3 + rnd() * 0.6, rnd);
      }
      // 3) 비말: 멀수록 작고, 진행 방향으로 길쭉
      const drops = 160 + (rnd() * 80 | 0);
      for (let k = 0; k < drops; k++) {
        const a = (rnd() - 0.5) * spread * 2.2;
        const tt = Math.pow(rnd(), 1.35);
        const d = 60 + tt * (S * 0.95);
        const x = ox + Math.sin(a) * d;
        const y = oy + Math.cos(a) * d;
        if (x < -10 || x > S + 10 || y > S + 10) continue;
        const r = Math.max(0.9, (1 - tt * 0.8) * (2 + rnd() * rnd() * 11));
        const stretch = 1 + tt * (0.6 + rnd() * 2.2);
        this._drawDrop(ctx, x, y, r, -a, stretch, rnd, 0.75 + rnd() * 0.25);
      }
      // 4) 가장자리로 갈수록 투명해지도록 마스크 (사각형 경계가 보이지 않게)
      ctx.globalCompositeOperation = 'destination-in';
      const m = ctx.createRadialGradient(ox, oy + S * 0.05, S * 0.15, ox, oy, S * 1.0);
      m.addColorStop(0, 'rgba(0,0,0,1)');
      m.addColorStop(0.75, 'rgba(0,0,0,0.85)');
      m.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = m;
      ctx.fillRect(0, 0, S, S);
      ctx.globalCompositeOperation = 'source-over';
      const url = `url(${cv.toDataURL('image/png')})`;
      this._bloodTex[i] = url;
      return url;
    }

    _bloodEdgeTexture(i) {
      if (!this._bloodEdgeTex) this._bloodEdgeTex = [];
      if (this._bloodEdgeTex[i]) return this._bloodEdgeTex[i];
      const W = 1024, H = 320;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      const rnd = this._bloodRng(4441 + i * 1301);
      // 불규칙하게 번진 피 얼룩 띠 (위쪽 = 화면 가장자리)
      for (let k = 0; k < 260; k++) {
        const x = rnd() * W;
        const y = Math.pow(rnd(), 2.2) * H * 0.75;
        const r = (1 - y / H) * (18 + rnd() * 46);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const a = 0.18 + rnd() * 0.3;
        g.addColorStop(0, `rgba(${80 + rnd() * 40 | 0},0,2,${a})`);
        g.addColorStop(1, 'rgba(60,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let k = 0; k < 90; k++) {
        const x = rnd() * W;
        const tt = Math.pow(rnd(), 1.4);
        const y = 30 + tt * H * 0.85;
        this._drawDrop(ctx, x, y, Math.max(0.7, (1 - tt) * (1 + rnd() * 5)), 0, 1 + tt * 1.8, rnd, 0.8);
      }
      // 좌우 끝과 아래쪽이 자연스럽게 사라지도록
      ctx.globalCompositeOperation = 'destination-in';
      const gx = ctx.createLinearGradient(0, 0, W, 0);
      gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.2, 'rgba(0,0,0,1)'); gx.addColorStop(0.8, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gx; ctx.fillRect(0, 0, W, H);
      const gy = ctx.createLinearGradient(0, 0, 0, H);
      gy.addColorStop(0, 'rgba(0,0,0,1)'); gy.addColorStop(0.55, 'rgba(0,0,0,0.7)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gy; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      const url = `url(${cv.toDataURL('image/png')})`;
      this._bloodEdgeTex[i] = url;
      return url;
    }

    _spawnBloodSplat(relAngle, sev) {
      const box = document.getElementById('blood-splats');
      if (!box) return;
      const W = window.innerWidth, H = window.innerHeight;
      // 공격자 방향 (화면 좌표: 위 = 정면)
      const baseA = -relAngle;
      const edgePoint = (a) => {
        const dx = Math.sin(a), dy = -Math.cos(a);
        const t = Math.min((W / 2) / Math.max(1e-3, Math.abs(dx)), (H / 2) / Math.max(1e-3, Math.abs(dy)));
        return { x: W / 2 + dx * t, y: H / 2 + dy * t, dx, dy };
      };
      const add = (cls, tex, a, w, h, inset, op, life, drip) => {
        const p = edgePoint(a);
        const el = document.createElement('div');
        el.className = cls;
        el.style.backgroundImage = tex;
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.left = `${p.x - p.dx * inset}px`;
        el.style.top = `${p.y - p.dy * inset}px`;
        // 텍스처 위쪽(가장자리 쪽)이 화면 바깥을 향하도록 회전
        el.style.setProperty('--rot', `${Math.atan2(p.dx, -p.dy)}rad`);
        el.style.setProperty('--op', op.toFixed(2));
        el.style.setProperty('--drip', `${drip.toFixed(0)}px`);
        el.style.setProperty('--life', `${life.toFixed(2)}s`);
        box.appendChild(el);
        setTimeout(() => el.remove(), life * 1000 + 60);
      };
      const m = Math.min(W, H);
      // 테두리 번짐 1장
      add('blood-edge', this._bloodEdgeTexture(Math.random() * 4 | 0), baseA, Math.max(W, H) * 0.95, m * (0.32 + sev * 0.18), m * (0.16 + sev * 0.09), 0.6 + sev * 0.35, 1.6 + sev * 0.8, 0);
      // 비말 1~3장 (공격 방향 주변으로 약간씩 흩어짐)
      const count = sev > 0.55 ? 3 : sev > 0.2 ? 2 : 1;
      for (let n = 0; n < count; n++) {
        const a = baseA + (Math.random() - 0.5) * (0.5 + n * 0.35);
        const size = m * (0.55 + sev * 0.35 + Math.random() * 0.12);
        add('blood-splat', this._bloodTexture(Math.random() * 10 | 0), a, size, size, size * (0.44 + Math.random() * 0.06), 0.78 + sev * 0.2, 2.8 + sev * 1.8 + Math.random() * 0.6, 8 + Math.random() * 22);
      }
      while (box.children.length > 12) box.firstChild.remove();
    }

    _rangeRespawn() {
      const rs = this.range.getSpawn();
      this.playerPos.set(rs.x, 1.72, rs.z);
      this.velocityY = 0;
      this.isGrounded = true;
      this.stance = 'stand';
      this.leanHold = 0;
      this.yaw = rs.yaw || 0;
      this.pitch = 0;
      this.hp = this.maxHp;
      this.armor = 25;
      this.stamina = this.staminaMax || 100;
      this.exhausted = false;
      this.hitTint = 0;
      this.hitPulse = 0;
      this.damageFlashTimer = 0;
      for (const wpn of this.weapons.weapons) { wpn.mag = wpn.magSize; wpn.reserve = wpn.reserveMax; }
      this._showBanner('사망 — 사격장에서 다시 시작', 2.2);
      this._updateWeaponUI();
    }

    _onPlayerHit(damage, attackerPos) {
      if (this.state !== 'playing' || this.playerDowned) return;

      let hpDmg = damage;
      if (this.outpost && this.outpost.driving) hpDmg = this.outpost.absorb(hpDmg); // 탈것 장갑이 피해를 막음
      if (this.zs && this.zs.active) hpDmg = this.zs.absorbHit(hpDmg); // 좀비 아포칼립스: 두꺼운 옷이 먼저 막음
      if (this.armor > 0 && hpDmg > 0) {
        const absorbed = Math.min(this.armor, Math.ceil(damage * 0.6));
        this.armor -= absorbed;
        hpDmg = Math.max(1, damage - absorbed);
      }

      this.hp = Math.max(0, this.hp - hpDmg);
      if (this.zs && this.zs.active && hpDmg > 0) this.zs.onPlayerHit(hpDmg);
      this.damageFlashTimer = 0.28;
      this.hitPulse = Math.min(1, this.hitPulse + damage / 40);
      this.shake = Math.max(this.shake, Math.min(0.6, damage / 60));
      // 에임 펀치: 맞는 순간 시점이 툭 튀었다가 제자리로 돌아옴 (조준 중엔 더 크게 느껴짐)
      {
        const s = Math.min(1, damage / 45);
        const ads = this.weapons.adsProgress > 0.5 ? 1.35 : 1;
        this.recoilOffsetPitch += (0.014 + s * 0.035) * ads;
        this.recoilOffsetYaw += (Math.random() - 0.5) * (0.02 + s * 0.04) * ads;      }
      this.audio.playPlayerHit(Math.min(1, damage / 45), hpDmg < damage);

      const dx = attackerPos.x - this.playerPos.x;
      const dz = attackerPos.z - this.playerPos.z;
      const angleToEnemy = Math.atan2(-dx, -dz);
      const relAngle = angleToEnemy - this.yaw;

      const arc = document.createElement('div');
      arc.className = 'dmg-arc';
      arc.style.transform = `rotate(${-relAngle}rad)`;
      this.dom.damageIndicators.appendChild(arc);
      setTimeout(() => arc.remove(), 420);

      // 화면이 피해량만큼 살짝 붉게 물들고, 공격받은 방향 가장자리에 붉은 빛이 번짐
      const sev = Math.min(1, hpDmg / 45);
      this.hitTint = Math.min(0.85, (this.hitTint || 0) + 0.22 + sev * 0.45);
      if (this.dom.hitDir) {
        const sx = Math.sin(-relAngle);
        const sy = -Math.cos(-relAngle);
        const px = 50 + sx * 62;
        const py = 50 + sy * 62;
        const glow = document.createElement('div');
        glow.className = 'hit-glow';
        const a = (0.35 + sev * 0.4).toFixed(2);
        glow.style.background = `radial-gradient(ellipse 70% 70% at ${px.toFixed(1)}% ${py.toFixed(1)}%, rgba(170,8,8,${a}) 0%, rgba(120,0,0,${(a * 0.45).toFixed(2)}) 35%, transparent 62%)`;
        this.dom.hitDir.appendChild(glow);
        while (this.dom.hitDir.children.length > 6) this.dom.hitDir.firstChild.remove();
        setTimeout(() => glow.remove(), 950);
      }
      this._spawnBloodSplat(relAngle, sev);

      // 사격장(CQB 더미에게 맞음): 죽으면 사격장 시작 위치에서 다시
      if (this.hp <= 0 && this.mode === 'range') { this._rangeRespawn(); return; }

      if (this.hp <= 0) {
        this.closeHack(false);
        if (this.chatOpen) this._closeChat();
        // 온라인: 항상 쓰러짐 상태 → 팀원이 소생 (전원 쓰러지면 방장이 작전 실패 처리)
        if (this.allyManager.hasAliveAlly() || this.net.inGame) {
          // Player enters Downed state -> Teammate comes to revive for 8 seconds -> HP 30!
          if (this.inventoryOpen) this.toggleInventory(false);
          if (this.supplyCrate) this.closeSupply(true);
          this.playerDowned = true;
          this.playerDownedTimer = 0;
          this.mountedM2 = null;
          this.weapons.isAds = false;
          this.mouseDownLeft = false;
          this.dom.scopeOverlay.classList.add('hidden');
          this.dom.downedOverlay.classList.remove('hidden');
          this.downAnim = 0;
          this.downSide = Math.random() < 0.5 ? -1 : 1;
          this._addKillfeed('[경고] 치명상! 아군 분대원이 소생하러 이동 중...', 'headshot');
        } else {
          this._beginDeath(attackerPos);
        }
      }
    }

    _firePlayerOrM2(dt) {
      if (this.playerDowned) return;

      // M2 Browning .50cal Turret Firing
      if (this.mountedM2) {
        const m2 = this.mountedM2;
        if (m2.cooldown > 0) m2.cooldown = Math.max(0, m2.cooldown - dt);
        m2.meshData.flash.visible = m2.cooldown > 0.08;
        m2.meshData.head.rotation.y = this.yaw;
        m2.meshData.head.rotation.x = this.pitch;

        if (this.mouseDownLeft && m2.cooldown <= 0 && m2.ammo > 0) {
          m2.ammo -= 1;
          m2.cooldown = 0.115; // ~520 RPM .50 BMG
          m2.meshData.flash.visible = true;
          m2.meshData.flash.rotation.z = Math.random() * Math.PI;
          this.audio.playShot('m2browning', 0);

          // 반동 억제 없음: 총구가 들린 만큼 그대로 유지 (직접 끌어내려야 함)
          this.pitch += 0.011;
          this.yaw += (Math.random() - 0.5) * 0.012;
          this.recoilOffsetPitch += 0.01;
          this.shake = Math.max(this.shake, 0.12);

          const dir = new THREE.Vector3(
            (Math.random() - 0.5) * 0.008,
            (Math.random() - 0.5) * 0.008,
            -1
          ).normalize().applyEuler(this.camera.rotation);

          const muzzleWorld = new THREE.Vector3(0, 0.02, -1.25).applyMatrix4(m2.meshData.head.matrixWorld);
          this._performShotRaycast(dir, muzzleWorld, { shortName: 'M2 .50cal', damage: 64, headMultiplier: 2.2 });
        }
        this.justPressedLeft = false;
        return;
      }

      // 망치를 들고 있으면 좌클릭 = 구조물 설치 (사격 없음)
      if (this.builder.active) {
        if (this.justPressedLeft) this.builder.tryPlace();
        this.justPressedLeft = false;
        return;
      }
      // 수류탄 투척 동작 중에는 사격 불가
      if (this.grenadeView.active) {
        this.justPressedLeft = false;
        return;
      }
      // 쌍안경: 좌클릭 = 확대 중 적 표시
      if (this.binoc && this.binoc.active) {
        if (this.justPressedLeft) this.binoc.spot();
        this.justPressedLeft = false;
        return;
      }
      // 판타지 원거리 무기 (활은 누르는 동안 당기고 놓으면 발사)
      if (this.fantasy && this.fantasy.active) {
        if (this.builder.active || this.melee.active) this.fantasy.exit();
        else { this.fantasy.fire(this.mouseDownLeft, this.justPressedLeft); this.justPressedLeft = false; return; }
      }
      // 근접무기: 누르고 있으면 계속 휘두름
      if (this.melee.active) {
        if (this.mouseDownLeft) this.melee.attack();
        this.justPressedLeft = false;
        return;
      }
      // 고RPM 총기는 한 프레임에 여러 발 발사 (프레임레이트와 무관하게 정확한 연사속도)
      const justPressed = this.justPressedLeft;
      this.justPressedLeft = false;
      for (let k = 0; k < 6; k++) {
        const shot = this.weapons.tryShoot(this.mouseDownLeft, justPressed && k === 0);
        if (!shot) break;
        if (this.zs && this.zs.active) this.zs.onShot(this.weapons.getCurrentWeapon());
        if (this.outpost && this.outpost.active) this.outpost.onShot(this.weapons.getCurrentWeapon());
        if (this.backrooms && this.backrooms.active) this.backrooms.onShot();
        this._handlePlayerShot(shot);
      }
      if (!this.mouseDownLeft) {
        this.sprayTimer -= dt;
        if (this.sprayTimer <= 0) this.sprayCount = Math.max(0, this.sprayCount - dt * 12);
      }
    }

    // ---------------- 폭발하는 빨간 드럼통 ----------------
    // 피해 누적: 내구도 0 → 즉시 폭발, 약한 피해는 구멍에서 불이 붙어 잠시 후 폭발
    // 저체력 정도: 0 (체력 35% 이상) ~ 1 (빈사)
    _lowHpK() {
      if (this.state !== 'playing' || this.playerDead) return 0;
      const th = this.maxHp * 0.35;
      return Math.max(0, Math.min(1, (th - this.hp) / th));
    }

    // 총알이 옆을 스치고 지나감 → 화면 바깥쪽이 순간 어두워지고 귀 옆에서 '딱/쉬익'
    _onNearMiss(k, from) {
      if (this.state !== 'playing' || this.playerDead || this.playerDowned || this.mode === 'range') return;
      k = Math.max(0.15, Math.min(1.5, k));
      this.suppress = Math.min(1, (this.suppress || 0) + 0.28 + k * 0.32);
      this.shake = Math.max(this.shake || 0, 0.05 * k);
      const now = this.elapsedTime || 0;
      if (!this._lastWhiz || now - this._lastWhiz > 0.05) {
        this._lastWhiz = now;
        const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw); // 카메라 오른쪽
        const dx = from.x - this.playerPos.x, dz = from.z - this.playerPos.z;
        const dl = Math.hypot(dx, dz) || 1;
        this.audio.playBulletWhiz && this.audio.playBulletWhiz(k, -(dx * rx + dz * rz) / dl * 0.8);
      }
    }

    // ---------------- 노르망디 플레이어 몸 (내려다보면 보이는 병과별 복장) ----------------
    _setSelfBody(cls) {
      if (this.selfBody) { this.scene.remove(this.selfBody.group); this.selfBody = null; }
      this.selfBodyCls = cls || null;
      if (!cls) window.UrbanFPS.sniperCamo = false;
      if (this.grenadeView) this.grenadeView.setOutfit(cls);
      if (!cls || !this.allyManager.buildSoldier) return;
      const b = this.allyManager.buildSoldier(1, cls);
      // 카메라 안쪽에 걸리는 머리 · 철모 · 두건 · 표식과 팔(총은 따로 그려짐)은 숨김
      for (const c of b.group.children) if (c.position.y > 1.43 || c.userData.headGear) c.visible = false;
      b.leftArm.visible = false;
      b.rightArm.visible = false;
      b.group.traverse((o) => { o.userData.selfBody = true; });
      this.scene.add(b.group);
      this.selfBody = b;
      this._bodyPhase = 0;
      this._bodyLast = this.playerPos.clone();
    }

    _updateSelfBody(dt) {
      const b = this.selfBody;
      if (!b) return;
      const show = this.stance === 'stand' && this.eyeCur > 1.5 && !this.mountedM2 && !this.playerDowned;
      b.group.visible = show;
      if (!show) { this._bodyLast.copy(this.playerPos); return; }
      // 카메라보다 조금 뒤에 세워 내려다볼 때 가슴 · 탄띠 · 다리가 보이게
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      b.group.position.set(this.playerPos.x + sy * 0.17, this.playerPos.y - this.eyeCur, this.playerPos.z + cy * 0.17);
      b.group.rotation.y = this.yaw;
      const moved = Math.hypot(this.playerPos.x - this._bodyLast.x, this.playerPos.z - this._bodyLast.z);
      this._bodyLast.copy(this.playerPos);
      const spd = dt > 0 ? moved / dt : 0;
      if (spd > 0.4) this._bodyPhase += dt * Math.min(12, 3 + spd * 1.6);
      const amp = spd > 0.4 ? Math.min(0.55, 0.2 + spd * 0.06) : 0;
      const sw = Math.sin(this._bodyPhase) * amp;
      b.leftLeg.rotation.x += (sw - b.leftLeg.rotation.x) * Math.min(1, dt * 12);
      b.rightLeg.rotation.x += (-sw - b.rightLeg.rotation.x) * Math.min(1, dt * 12);
    }

    // ---------------- 수류탄/연막탄 투척 ----------------
    // 꺼내기 → 왼손으로 안전핀 뽑기(핀 소리) → 뒤로 젖혔다가 던짐(스푼 튕기는 소리)
    _startGrenadeThrow(type) {
      if (this.grenadeView.active || this.builder.active || this.playerDowned) return;
      if (this.weapons.reloading) return;
      if (type === 'frag') this.fragCount -= 1; else this.smokeCount -= 1;
      this.weapons.isAds = false;
      this._grenadeMeleeHidden = this.melee.active && this.melee.root.visible;
      if (this._grenadeMeleeHidden) this.melee.root.visible = false;
      this.grenadeView.start(type, () => {
        const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation).normalize();
        const right = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
        const origin = this.camera.position.clone().addScaledVector(right, 0.12);
        this.throwables.throwGrenade(type, origin, dir);
        const stick = window.UrbanFPS.isStickGrenade(type);
        if (!stick) {
          this.throwables.spawnSpoon(type, this.camera.position, dir);
          this.audio.playSpoonRelease && this.audio.playSpoonRelease();
        }
      }, () => {
        if (window.UrbanFPS.isStickGrenade(type)) this.audio.playCordPull && this.audio.playCordPull();
        else this.audio.playPinPull && this.audio.playPinPull();
      });
    }

    _updateGrenadeThrow(dt) {
      if (!this.grenadeView.active) return;
      if (this.playerDowned || this.mountedM2 || this.playerDead) {
        // 핀을 뽑기 전이면 수류탄을 다시 넣음 (뽑았으면 발밑에 떨어뜨림)
        const t = this.grenadeView.type;
        const pinned = this.grenadeView.cancel();
        if (pinned) this.throwables.throwGrenade(t, this.camera.position, new THREE.Vector3(0, -1, 0), { fuse: t === 'frag' ? 2.0 : 1.0 });
        else if (t === 'frag') this.fragCount += 1; else this.smokeCount += 1;
      } else {
        this.grenadeView.update(dt);
        this.weapons.weaponRoot.visible = false;
      }
      if (!this.grenadeView.active && this._grenadeMeleeHidden) {
        if (this.melee.active) this.melee.root.visible = true;
        this._grenadeMeleeHidden = false;
      }
    }

    _damageDrum(d, dmg, byPlayer) {
      if (!d.alive || d.exploding) return;
      d.hp -= dmg;
      if (byPlayer) d.byPlayer = true;
      if (d.hp <= 0) { this._explodeDrum(d, d.byPlayer); return; }
      if (!d.fuse) {
        d.fuse = 1.6 + Math.random() * 0.8;
        if (this.vfx) d.leakFire = this.vfx.addTempFire(new THREE.Vector3(d.x, 1.0, d.z), 0.35, d.fuse + 0.2, false);
        this.audio.playSmokeHiss && this.audio.playSmokeHiss(Math.hypot(d.x - this.playerPos.x, d.z - this.playerPos.z));
        if (!this.burningDrums) this.burningDrums = [];
        this.burningDrums.push(d);
      }
    }

    _explodeDrum(d, byPlayer, remote = false) {
      if (!d.alive || d.exploding) return;
      d.exploding = true;
      const idx = this.map.explosiveDrums.indexOf(d);
      this.map.removeExplosiveDrum(d);
      if (!remote && this.net.inGame) this.net.broadcast({ t: 'drum', i: idx });
      const pos = new THREE.Vector3(d.x, 0.6, d.z);
      // 온라인 참가자 화면에서는 적 피해를 방장이 판정하므로 연출만
      const fakeEnemies = { enemies: [], damageEnemy: () => false };
      const em = remote || (this.net.inGame && !this.net.isHost) ? fakeEnemies : this.enemyManager;
      this.throwables.detonateAt(pos, em, this.playerPos,
        (dmg, p) => this._onPlayerHit(dmg, p),
        (enemy) => {
          if (!byPlayer) return;
          this.kills += 1;
          this.score += 120;
          this._creditPlayerKill(false);
          this._addKillfeed(`[드럼통 폭발] ${enemy.tag} 폭사`, 'headshot');
        },
        { scale: 1.6 });
      // 아군·구조물 피해
      for (const a of this.allyManager.allies) {
        if (!a.alive || a.downed) continue;
        const dd = a.group.position.distanceTo(pos);
        if (dd < 6) this.allyManager.damageAlly(a, Math.round(60 * (1 - dd / 6.5)));
      }
      if (!remote) this.builder.applyBlast(pos, 5.5, 50);
      // 쏟아진 연료가 한동안 불탐 + 불기둥
      if (this.vfx) this.vfx.addTempFire(new THREE.Vector3(d.x, 0, d.z), 1.1, 18 + Math.random() * 8, true);
      // 주변 드럼통 연쇄 폭발
      for (const o of this.map.explosiveDrums) {
        if (!o.alive || o.exploding || o === d) continue;
        if (Math.hypot(o.x - d.x, o.z - d.z) < 4.5) {
          setTimeout(() => this._explodeDrum(o, byPlayer), 150 + Math.random() * 250);
        }
      }
    }

    _updateDrums(dt) {
      if (!this.burningDrums || !this.burningDrums.length) return;
      for (let i = this.burningDrums.length - 1; i >= 0; i--) {
        const d = this.burningDrums[i];
        if (!d.alive) { this.burningDrums.splice(i, 1); continue; }
        d.fuse -= dt;
        if (d.fuse <= 0) {
          this.burningDrums.splice(i, 1);
          this._explodeDrum(d, d.byPlayer);
        }
      }
    }

    // 현재 총기 총구의 월드 좌표 (총이 화면에 보일 때만)
    _muzzleWorld() {
      const w = this.weapons.getCurrentWeapon();
      const mf = w && w.meshData && w.meshData.muzzleFlash;
      if (!mf || this.builder.active || !this.weapons.weaponRoot.visible) return null;
      this.camera.updateMatrixWorld();
      return mf.getWorldPosition(this._mwTmp || (this._mwTmp = new THREE.Vector3())).clone();
    }

    _handlePlayerShot(shot) {
      const { weapon, spread } = shot;
      if (weapon.flame) { if (this.flame) this.flame.fireTick(weapon); return; }
      // 총구 연기
      if (this.vfx) {
        const mp = this._muzzleWorld();
        if (mp) {
          const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
          const f = this.weapons.lastShotFlash || { strength: 1 };
          this.vfx.muzzleSmoke(mp, dir, f.strength, f.suppressed);
        }
      }
      // 자세에 따른 안정성 (엎드림/앉음은 신체로 지지되는 실제 효과)
      const stanceFactor = this.stance === 'prone' ? 0.6 : this.stance === 'crouch' ? 0.82 : 1.0;
      this.sprayCount = Math.min(30, this.sprayCount + 1);
      this.sprayTimer = 0.18;
      // 연사할수록 탄 퍼짐 증가
      const heat = Math.min(1, this.sprayCount / 12) * (weapon.heatMul || 1);
      // 숨 참기 중이면 탄 퍼짐 절반, 헐떡이는 중이면 증가
      const breathFactor = this.holdingBreath ? 0.45 : this.breathState === 'gasp' ? 1.5 : 1;
      // 저격총이 아닌 총은 먼 곳을 쏠수록 탄이 퍼짐 (조준점이 가리키는 거리 기준)
      let longSpread = 0;
      if (weapon.longSpread > 0) {
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
        const env = this.map.raycast(this.camera.position, fwd, 300);
        let aimD = env ? env.distance : 300;
        this.raycaster.set(this.camera.position, fwd);
        this.raycaster.far = aimD;
        const eh = this.raycaster.intersectObjects(this.enemyManager.hitMeshes, false);
        if (eh.length) aimD = eh[0].distance;
        const over = Math.max(0, aimD - (weapon.range || 60) * 0.5);
        longSpread = weapon.longSpread * (over / 100) * (weapon.opticType === 'scope' ? 0.6 : 1);
      }
      const finalSpread = spread * stanceFactor * breathFactor * (1 + heat * (weapon.opticType === 'scope' ? 0.6 : 1.4)) + longSpread * stanceFactor;

      // 반동 억제 없음: 총구 상승량이 시점에 그대로 누적되고 자동으로 돌아오지 않음
      //  · 연사할수록 상승폭이 커지고(최대 1.45배), 수평 반동은 좌우 대칭
      const climb = 1 + Math.min(0.45, this.sprayCount * 0.03);
      const firstShot = this.sprayCount <= 1 ? 1.25 : 1;
      const vKick = weapon.recoilPitch * stanceFactor * climb * firstShot * (0.85 + Math.random() * 0.3);
      // 수평 반동: 한쪽으로 쏠리지 않고 좌우로 번갈아 흔들리며 대칭 (연사할수록 흔들림 폭이 조금 커짐)
      const sway = Math.sin(this.sprayCount * 0.85 + (this._recoilPhase || 0)) * 0.3 * Math.min(1, this.sprayCount / 5);
      if (this.sprayCount <= 1) this._recoilPhase = Math.random() < 0.5 ? 0 : Math.PI;
      const hKick = (Math.random() - 0.5 + sway) * 2 * weapon.recoilYaw * stanceFactor;
      this.pitch = Math.min(Math.PI / 2 - 0.05, this.pitch + vKick);
      this.yaw += hKick;
      this.recoilOffsetPitch += vKick * 0.35; // 순간적인 화면 펀치 (영구 상승분과 별개)
      this.recoilOffsetYaw += hKick * 0.3;
      if (weapon.damage >= 80) this.shake = Math.max(this.shake, 0.18);

      if (this.mode === 'range') this.range.stats.shots += 1;
      if (!weapon.boltAction) this._ejectCasing(weapon);

      const muzzleWorld = new THREE.Vector3(
        this.weapons.adsProgress > 0.6 ? 0 : 0.18,
        -0.08,
        weapon.muzzleZ
      ).applyMatrix4(this.camera.matrixWorld);

      // 산탄총은 펠릿 여러 발 (원형 분산)
      const pellets = weapon.pellets || 1;
      for (let p = 0; p < pellets; p++) {
        let ox = (Math.random() - 0.5) * finalSpread * 2;
        let oy = (Math.random() - 0.5) * finalSpread * 2;
        if (pellets > 1) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * finalSpread;
          ox = Math.cos(a) * r;
          oy = Math.sin(a) * r;
        }
        const dir = new THREE.Vector3(ox, oy, -1).normalize().applyEuler(this.camera.rotation);
        this._performShotRaycast(dir, muzzleWorld, weapon);
      }
    }

    // 플레이어 본인의 처치 (분대원 처치와 구분) + 건설 자재 보상
    _creditPlayerKill(headshot = false) {
      this.playerKills += 1;
      if (headshot) this.playerHeadshots += 1;
      this.builder.addMaterials(4);
      const el = document.getElementById('my-kills');
      if (el) {
        el.classList.remove('bump');
        void el.offsetWidth;
        el.classList.add('bump');
      }
    }

    _enemyTag(enemy) {
      return enemy.tag || 'AKM 적군';
    }

    _uiOpen() {
      return this.inventoryOpen || !!(this.zs && this.zs.uiOpen) || !!(this.outpost && this.outpost.uiOpen) || !!this.supplyCrate || this.armoryOpen || this.fullMapOpen || !!this.hackOpen || !!this.chatOpen || !!this.onlinePause;
    }

    // 탄피 배출 (물리: 중력 · 바닥 튕김 · 회전)
    _ejectCasing(weapon, bolt = false) {
      if (weapon.rpm > 1500 && (this.weapons.shotCounter % 2)) return;
      const isShell = weapon.ammoType === '12ga';
      const geo = isShell ? this.casingGeoShell : bolt ? this.casingGeoRifle : this.casingGeo;
      const m = new THREE.Mesh(geo, isShell ? this.shellMat : this.casingMat);
      const ads = this.weapons.adsProgress;
      const local = new THREE.Vector3(0.1 - ads * 0.05, -0.08 + ads * 0.02, -0.32);
      m.position.copy(local.applyMatrix4(this.camera.matrixWorld));
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
      const vel = right.multiplyScalar(2.2 + Math.random() * 1.2).add(up.multiplyScalar(1.4 + Math.random() * 0.8));
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.scene.add(m);
      this.casings.push({ mesh: m, vel, spin: new THREE.Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30), life: 3.5, bounces: 0 });
      if (this.casings.length > 90) {
        const old = this.casings.shift();
        this.scene.remove(old.mesh);
      }
    }

    _updateCasings(dt) {
      for (let i = this.casings.length - 1; i >= 0; i--) {
        const c = this.casings[i];
        c.life -= dt;
        if (c.bounces < 4) {
          c.vel.y -= 9.81 * dt;
          c.mesh.position.addScaledVector(c.vel, dt);
          c.mesh.rotation.x += c.spin.x * dt;
          c.mesh.rotation.y += c.spin.y * dt;
          c.mesh.rotation.z += c.spin.z * dt;
          const gy = this.mode === 'range' ? 0 : this.map.getGroundHeightAt(c.mesh.position.x, c.mesh.position.z, c.mesh.position.y + 0.2);
          if (c.mesh.position.y <= gy + 0.006 && c.vel.y < 0) {
            c.mesh.position.y = gy + 0.006;
            c.vel.y = -c.vel.y * 0.35;
            c.vel.x *= 0.55;
            c.vel.z *= 0.55;
            c.spin.multiplyScalar(0.5);
            c.bounces += 1;
            if (c.bounces >= 4) c.mesh.rotation.set(Math.PI / 2, 0, Math.random() * 6);
          }
        }
        if (c.life <= 0) {
          this.scene.remove(c.mesh);
          this.casings.splice(i, 1);
        }
      }
    }

    // 피격 시 혈흔 분무 + 비산 방울
    _spawnBloodSpray(point, dir, color) {
      const mistMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false });
      const mist = new THREE.Mesh(this.dustGeo, mistMat);
      mist.position.copy(point);
      this.scene.add(mist);
      this.particles.push({ mesh: mist, vel: dir.clone().multiplyScalar(1.2), life: 0.35, maxLife: 0.35, mist: true, grow: 5, noGravity: true });
      const dropGeo = this._dropGeo || (this._dropGeo = new THREE.SphereGeometry(0.018, 4, 3));
      this._dropMats = this._dropMats || {};
      const dropMat = this._dropMats[color] || (this._dropMats[color] = new THREE.MeshBasicMaterial({ color }));
      for (let i = 0; i < 7; i++) {
        const m = new THREE.Mesh(dropGeo, dropMat);
        m.position.copy(point);
        this.scene.add(m);
        const v = dir.clone().multiplyScalar(2 + Math.random() * 3).add(new THREE.Vector3((Math.random() - 0.5) * 2.5, Math.random() * 2, (Math.random() - 0.5) * 2.5));
        this.particles.push({ mesh: m, vel: v, life: 0.5 + Math.random() * 0.3 });
      }
    }

    // 탄착 흙먼지 / 콘크리트 가루
    _spawnDust(point, normal, color = 0x9a9387) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false });
      for (let i = 0; i < 2; i++) {
        const m = new THREE.Mesh(this.dustGeo, mat.clone());
        m.position.copy(point);
        this.scene.add(m);
        const v = (normal ? normal.clone() : new THREE.Vector3(0, 1, 0)).multiplyScalar(0.8 + Math.random()).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.4, (Math.random() - 0.5) * 0.6));
        this.particles.push({ mesh: m, vel: v, life: 0.7, maxLife: 0.7, mist: true, grow: 3.5, noGravity: true });
      }
    }

    // =====================================================================
    // Supply crate: pick only what you want (보급품 선택)
    // =====================================================================
    openSupply(crate) {
      if (this.inventoryOpen) this.toggleInventory(false);
      this.supplyCrate = crate;
      this.mouseDownLeft = false;
      this.weapons.isAds = false;
      this.justPressedInteract = false;
      this.dom.supply.classList.remove('hidden');
      this._renderSupply();
      if (document.pointerLockElement) document.exitPointerLock();
    }

    closeSupply(silent = false) {
      const crate = this.supplyCrate;
      if (!crate) return;
      this.supplyCrate = null;
      this.justPressedInteract = false;
      this.dom.supply.classList.add('hidden');
      if (crate.loot.length === 0) this.supplyManager.removeCrate(crate);
      if (!silent && this.state === 'playing' && !this.playerDowned) this.renderer.domElement.requestPointerLock();
    }

    _supplyItemInfo(item) {
      const b = this.bag;
      switch (item.kind) {
        case 'weapon': {
          const cfg = WEAPON_CATALOG[item.id];
          const cat = WEAPON_CATEGORIES[cfg.category];
          const slot = this.weapons.slotFor(item.id);
          const cur = this.weapons.weapons[slot];
          const optic = cfg.opticType === 'scope' ? (cfg.acog ? cfg.opticName : `${cfg.minZoom}-${cfg.maxZoom}x 가변 스코프`) : cfg.opticName;
          return {
            img: this.thumbs.weaponImage(item.id),
            color: cat.css, tag: `${cat.short} · ${cat.label}`, name: cfg.name,
            sub: `${optic} · ${AMMO_LABELS[cfg.ammoType]} · 피해 ${cfg.damage}${cfg.pellets ? '×' + cfg.pellets : ''} · ${cfg.rpm}RPM`,
            note: `${slot === 2 ? '3번 권총 칸' : (slot + 1) + '번 주무기 칸'}에 장착 · ${cur.shortName}은(는) ${b.weapons.length < BAG_LIMITS.weapons ? '가방으로' : '바닥으로'}`,
            ok: true
          };
        }
        case 'medkit': {
          const room = BAG_LIMITS.medkits - b.medkits;
          return { color: '#f87171', tag: '의료', name: `구급상자 ×${item.n}`, sub: '[H] 사용 시 체력 +50', note: room > 0 ? `가방 여유 ${room}칸` : '가방 가득', ok: room > 0 };
        }
        case 'plate': {
          const room = BAG_LIMITS.plates - b.plates;
          return { color: '#60a5fa', tag: '방호', name: `방탄판 ×${item.n}`, sub: '[J] 장착 시 아머 +50', note: room > 0 ? `가방 여유 ${room}칸` : '가방 가득', ok: room > 0 };
        }
        case 'vest':
          return { color: '#38bdf8', tag: '방호', name: '방탄조끼 교체', sub: '즉시 아머 100으로 회복', note: this.armor >= 100 ? '아머 최대' : `현재 아머 ${Math.ceil(this.armor)}`, ok: this.armor < 100 };
        case 'heal':
          return { color: '#4ade80', tag: '의료', name: '야전 응급처치 키트', sub: `즉시 체력 ${this.maxHp}으로 회복`, note: this.hp >= this.maxHp ? '체력 최대' : `현재 체력 ${Math.ceil(this.hp)}`, ok: this.hp < this.maxHp };
        case 'ammo': {
          const room = BAG_LIMITS.ammoPerType - (b.ammo[item.type] || 0);
          const usable = this.weapons.weapons.some((w) => w.ammoType === item.type);
          return { color: '#facc15', tag: usable ? '탄약 · 사용 중인 탄종' : '탄약', name: `${AMMO_LABELS[item.type]} ${item.rounds}발`, sub: '가방 보관 · 재장전 시 자동 사용', note: room > 0 ? `여유 ${room}발` : '가방 가득', ok: room > 0 };
        }
        case 'frag': {
          const room = BAG_LIMITS.frag - this.fragCount;
          return { color: '#84cc16', tag: '투척', name: `수류탄 ×${item.n}`, sub: '[G] 투척', note: room > 0 ? `여유 ${room}개` : '가득', ok: room > 0 };
        }
        case 'smoke': {
          const room = BAG_LIMITS.smoke - this.smokeCount;
          return { color: '#94a3b8', tag: '투척', name: `연막탄 ×${item.n}`, sub: '[T] 투척', note: room > 0 ? `여유 ${room}개` : '가득', ok: room > 0 };
        }
        case 'adrenaline': {
          const room = BAG_LIMITS.adrenaline - b.adrenaline;
          return { color: '#f472b6', tag: '의료 · 신규', name: `아드레날린 주사기 ×${item.n}`, sub: '[K] 20초간 스태미나 무한 · 이동 +15% · 체력 +30', note: room > 0 ? `여유 ${room}개` : '가득', ok: room > 0 };
        }
        case 'airstrike': {
          const room = BAG_LIMITS.airstrike - b.airstrike;
          return { color: '#ef4444', tag: '지원 · 신규', name: `공습 요청기 ×${item.n}`, sub: '[X] 조준 지점에 3.5초 후 포격 6발 (반경 11m)', note: room > 0 ? `여유 ${room}개` : '가득', ok: room > 0 };
        }
        case 'materials': {
          const room = 400 - this.builder.materials;
          return { color: '#fbbf24', tag: '건설 · 신규', name: `건설 자재 ×${item.n}`, sub: '[4] 망치로 모래주머니·벽·진지 건설', note: room > 0 ? `현재 ${this.builder.materials} / 400` : '가득', ok: room > 0 && !this.builder.unlimited };
        }
        case 'ammocrate': {
          const need = this.weapons.weapons.some((w) => w.reserve < w.reserveMax);
          return { color: '#facc15', tag: '탄약 · 신규', name: '탄약 보급 상자', sub: '장착한 모든 총기의 예비탄을 최대로 보충', note: need ? '보충 가능' : '모두 가득', ok: need };
        }
        default:
          return { color: '#94a3b8', tag: '', name: item.kind, sub: '', note: '', ok: false };
      }
    }

    _renderSupply() {
      const crate = this.supplyCrate;
      if (!crate) return;
      const html = crate.loot.map((item, i) => {
        const info = this._supplyItemInfo(item);
        return `
          <div class="inv-card supply-card" style="--cat:${info.color}">
            <div class="inv-card-top"><span class="inv-cat">${info.tag}</span></div>
            ${info.img ? `<div class="inv-wimg-wrap"><img class="inv-wimg" src="${info.img}" alt="${info.name}"><span class="inv-wcap">${info.name}</span></div>` : `<div class="inv-name">${info.name}</div>`}
            <div class="inv-sub">${info.sub}</div>
            <div class="inv-sub">${info.note}</div>
            <div class="inv-actions"><button class="inv-btn" data-take="${i}" ${info.ok ? '' : 'disabled'}>가져가기</button></div>
          </div>`;
      }).join('');
      this.dom.supplyList.innerHTML = html || '<div class="inv-card empty">보급 상자가 비었습니다</div>';
      const T = SUPPLY_TYPES[crate.type || 'standard'];
      const badge = this.dom.supply.querySelector('.badge');
      if (badge) badge.textContent = `SUPPLY DROP // ${T.label}`;
      this.dom.supplyStatus.textContent = `HP ${Math.ceil(this.hp)} · 아머 ${Math.ceil(this.armor)} · 가방 무기 ${this.bag.weapons.length}/${BAG_LIMITS.weapons} · 구급 ${this.bag.medkits}/${BAG_LIMITS.medkits} · 방탄판 ${this.bag.plates}/${BAG_LIMITS.plates} · 아드레날린 ${this.bag.adrenaline}/${BAG_LIMITS.adrenaline} · 공습 ${this.bag.airstrike}/${BAG_LIMITS.airstrike}`;
    }

    _takeSupplyItem(index) {
      const crate = this.supplyCrate;
      if (!crate) return;
      const item = crate.loot[index];
      if (!item || !this._supplyItemInfo(item).ok) return;
      let consumed = true;
      switch (item.kind) {
        case 'weapon': {
          const res = this._takeWeapon(item.id, null, null, crate.x + 1.2, 0.1, crate.z + 1.2);
          this._addKillfeed(`[보급] ${WEAPON_CATALOG[item.id].name} 장착${res.oldInfo ? ` · ${WEAPON_CATALOG[res.oldInfo.id].shortName} ${res.where}` : ''}`, 'supply');
          break;
        }
        case 'medkit': {
          const take = Math.min(item.n, BAG_LIMITS.medkits - this.bag.medkits);
          this.bag.medkits += take;
          item.n -= take;
          consumed = item.n <= 0;
          break;
        }
        case 'plate': {
          const take = Math.min(item.n, BAG_LIMITS.plates - this.bag.plates);
          this.bag.plates += take;
          item.n -= take;
          consumed = item.n <= 0;
          break;
        }
        case 'vest': this.armor = 100; break;
        case 'heal': this.hp = this.maxHp; break;
        case 'ammo': {
          const take = Math.min(item.rounds, BAG_LIMITS.ammoPerType - (this.bag.ammo[item.type] || 0));
          this.bag.ammo[item.type] = (this.bag.ammo[item.type] || 0) + take;
          item.rounds -= take;
          consumed = item.rounds <= 0;
          break;
        }
        case 'frag': {
          const take = Math.min(item.n, BAG_LIMITS.frag - this.fragCount);
          this.fragCount += take;
          item.n -= take;
          consumed = item.n <= 0;
          break;
        }
        case 'smoke': {
          const take = Math.min(item.n, BAG_LIMITS.smoke - this.smokeCount);
          this.smokeCount += take;
          item.n -= take;
          consumed = item.n <= 0;
          break;
        }
        case 'adrenaline': {
          const take = Math.min(item.n, BAG_LIMITS.adrenaline - this.bag.adrenaline);
          this.bag.adrenaline += take;
          item.n -= take;
          consumed = item.n <= 0;
          break;
        }
        case 'airstrike': {
          const take = Math.min(item.n, BAG_LIMITS.airstrike - this.bag.airstrike);
          this.bag.airstrike += take;
          item.n -= take;
          consumed = item.n <= 0;
          break;
        }
        case 'ammocrate':
          for (const w of this.weapons.weapons) w.reserve = w.reserveMax;
          break;
        case 'materials':
          this.builder.addMaterials(item.n);
          this._updateWeaponUI();
          break;
        default: break;
      }
      if (consumed) crate.loot.splice(index, 1);
      this.audio.playPickupChime();
      this._renderSupply();
    }

    // 무기 획득 공통 처리: 권총은 3번 칸, 주무기는 1·2번 칸 (들고 있던 무기는 가방 또는 바닥으로)
    _takeWeapon(id, mag, reserve, dropX, dropY, dropZ) {
      const slot = this.weapons.slotFor(id);
      const { oldInfo } = this.weapons.equipIntoSlot(slot, id, mag, reserve);
      let where = '';
      if (oldInfo) {
        if (this.bag.weapons.length < BAG_LIMITS.weapons) {
          this.bag.weapons.push(oldInfo);
          where = '가방 보관';
        } else {
          this.map.createDroppedWeaponAt(oldInfo.id, oldInfo.mag, oldInfo.reserve, dropX, dropY, dropZ);
          where = '바닥에 버림';
        }
      }
      this._updateWeaponUI();
      return { slot, oldInfo, where };
    }

    _performShotRaycast(dir, muzzleWorld, weapon) {
      if (this.mode === 'range') {
        const hit = this.range.raycast(this.camera.position, dir, 420);
        if (hit && hit.target) {
          const res = this.range.registerHit(hit, weapon, dir);
          this.audio.playHitmarker(hit.zone === 'head');
          this._showHitmarker(hit.zone === 'head' || hit.zone === 'A');
          this._spawnImpactSparks(hit.point, hit.zone === 'steel' ? 0xfff1c2 : 0xd9c8a0, 4);
          this._spawnPlayerTracer(muzzleWorld, hit.point);
          this.rangeHitText = `${res.dist}m · ${res.zoneLabel}`;
          this.rangeHitTimer = 1.6;
        } else if (hit) {
          this._spawnImpactSparks(hit.point, 0x8a7a62, 3);
          this._spawnDust(hit.point, hit.normal, 0x8a7a62);
          this._spawnPlayerTracer(muzzleWorld, hit.point);
        } else {
          this._spawnPlayerTracer(muzzleWorld, this.camera.position.clone().addScaledVector(dir, 300));
        }
        return;
      }
      this.raycaster.set(this.camera.position, dir);
      this.raycaster.far = 360;

      const envHit = this.map.raycast(this.camera.position, dir, 360);
      const enemyHits = this.raycaster.intersectObjects(this.enemyManager.hitMeshes, false);

      const envDist = envHit ? envHit.distance : Infinity;
      const enemyDist = enemyHits.length > 0 ? enemyHits[0].distance : Infinity;

      if (enemyDist < envDist && enemyHits.length > 0) {
        const hit = enemyHits[0];
        const { enemy, hitZone } = hit.object.userData;
        const mult = hitZone === 'head' ? weapon.headMultiplier : hitZone === 'limb' ? 0.75 : 1.0;
        // 유효 사거리 밖에서는 피해 감소 (총기별 사거리)
        const fall = window.UrbanFPS.damageFalloff(weapon, hit.distance);
        const dmg = Math.max(1, Math.round(weapon.damage * mult * fall));
        const killed = this.enemyManager.damageEnemy(enemy, dmg, { dir, zone: hitZone, point: hit.point });

        const isHeadshot = hitZone === 'head';
        this.audio.playHitmarker(isHeadshot || killed);
        this._showHitmarker(isHeadshot || killed);
        const blood = enemy.kind === 'alien' ? 0x19c79a : enemy.kind === 'zombie' ? 0x5a1208 : 0x8a0b0b;
        if (enemy.flying) this._spawnImpactSparks(hit.point, 0xffd27a, 7);
        else this._spawnBloodSpray(hit.point, dir, blood);
        this._spawnPlayerTracer(muzzleWorld, hit.point);
        this.net.sendShot(muzzleWorld, hit.point, weapon.id || 'm2browning');

        if (killed) {
          this.kills += 1;
          if (isHeadshot) this.headshots += 1;
          this._creditPlayerKill(isHeadshot);
          this.score += isHeadshot ? 160 : 100;
          const enemyTag = this._enemyTag(enemy);
          const label = isHeadshot ? `[${weapon.shortName}] HEADSHOT! ${enemyTag} 사살` : `[${weapon.shortName}] ${enemyTag} 사살`;
          this._addKillfeed(label, isHeadshot ? 'headshot' : '');
        }
      } else if (envHit) {
        const drum = this.map.explosiveDrumAt(envHit.point);
        if (drum) this._damageDrum(drum, weapon.damage || 30, true);
        this._spawnImpactSparks(envHit.point, 0xd4d4d8, 5);
        this._spawnDust(envHit.point, envHit.normal);
        this._spawnBulletDecal(envHit.point, envHit.normal);
        this._spawnPlayerTracer(muzzleWorld, envHit.point);
        this.net.sendShot(muzzleWorld, envHit.point, weapon.id || 'm2browning');
      } else {
        const farPoint = this.camera.position.clone().addScaledVector(dir, 200);
        this._spawnPlayerTracer(muzzleWorld, farPoint);
        this.net.sendShot(muzzleWorld, farPoint, weapon.id || 'm2browning');
      }
    }

    _spawnPlayerTracer(start, end) {
      const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
      const mat = new THREE.LineBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.65 });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      this.playerTracers.push({ line, life: 0.045 });
    }

    _spawnImpactSparks(point, colorHex, count) {
      const geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(point);
        this.scene.add(m);
        this.particles.push({
          mesh: m,
          vel: new THREE.Vector3((Math.random() - 0.5) * 4.5, Math.random() * 3.5, (Math.random() - 0.5) * 4.5),
          life: 0.25 + Math.random() * 0.15
        });
      }
    }

    _spawnBulletDecal(point, normal) {
      const worldNormal = normal.clone().normalize();
      const decal = new THREE.Mesh(
        new THREE.CircleGeometry(0.045, 6),
        new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.DoubleSide })
      );
      decal.position.copy(point).addScaledVector(worldNormal, 0.012);
      decal.lookAt(point.clone().add(worldNormal));
      this.scene.add(decal);
      this.decals.push(decal);
      if (this.decals.length > 70) {
        const old = this.decals.shift();
        this.scene.remove(old);
        old.geometry.dispose();
      }
    }

    _groundAt(x, z, feetY) {
      return this.mode === 'range' ? this.range.groundAt(x, z, feetY) : this.map.getGroundHeightAt(x, z, feetY);
    }

    _collide(pos, radius, height, feetY) {
      if (this.mode === 'range') this.range.resolveCollision(pos, radius, feetY || 0);
      else this.map.resolveCircleCollision(pos, radius, height, feetY);
    }

    _updatePlayer(dt) {
      if (this.playerDead && this.deathCam) {
        this._updateDeathCam(dt);
        return { weaponVis: { usingScopeOverlay: false }, isMoving: false, isSprinting: false };
      }
      if (this.playerDowned) {
        // 치명상: 무릎이 꺾이며 바닥으로 쓰러지는 동작 (스냅 없이 부드럽게)
        this.downAnim = Math.min(1, this.downAnim + dt * 1.8);
        const e = this.downAnim * this.downAnim * (3 - 2 * this.downAnim);
        const groundY = this._groundAt(this.playerPos.x, this.playerPos.z, this.playerPos.y - this.eyeCur);
        const y = THREE.MathUtils.lerp(this.playerPos.y, groundY + 0.45, e);
        if (this.downAnim >= 1) {
          this.playerPos.y = groundY + 0.45;
          this.eyeCur = 0.45;
        }
        this.camera.position.set(this.playerPos.x, y, this.playerPos.z);
        const breathe = Math.sin(this.elapsedTime * 1.4) * 0.01;
        this.camera.rotation.set(this.pitch * (1 - e * 0.5) - e * 0.1 + breathe, this.yaw, (this.downSide || 1) * 0.32 * e);
        this.weapons.update(dt, false, false, 'prone', 0, false);
        this.weapons.weaponRoot.position.y -= 0.12 * e;
        return { weaponVis: { usingScopeOverlay: false }, isMoving: false, isSprinting: false };
      }
      this.downAnim = 0;
      if (this.outpost && this.outpost.driving) return this.outpost.updateDrive(dt); // 잿빛 전초기지: 탈것 운전

      if (this.mountedM2) {
        const m2 = this.mountedM2;
        this.camera.position.set(m2.x, m2.y + 1.48, m2.z);
        this.recoilOffsetPitch += (0 - this.recoilOffsetPitch) * Math.min(1, dt * 10);
        this.recoilOffsetYaw += (0 - this.recoilOffsetYaw) * Math.min(1, dt * 10);
        this.camera.rotation.y = this.yaw + this.recoilOffsetYaw;
        this.camera.rotation.x = Math.max(-0.85, Math.min(0.85, this.pitch + this.recoilOffsetPitch));
        this.camera.rotation.z = 0;
        const weaponVis = this.weapons.update(dt, false, false, 'stand', 0, true);
        return { weaponVis, isMoving: false, isSprinting: false };
      }

      // Q/E 기울이기 — 한 번 누르면 유지, 같은 키를 다시 누르면 해제, 반대 키는 반대쪽으로
      const targetLean = this.leanHold || 0;
      this.leanValue += (targetLean - this.leanValue) * Math.min(1, dt * 12);

      let moveF = 0;
      let moveR = 0;
      if (this.keys['KeyW']) moveF += 1;
      if (this.keys['KeyS']) moveF -= 1;
      if (this.keys['KeyD']) moveR += 1;
      if (this.keys['KeyA']) moveR -= 1;

      const isMoving = moveF !== 0 || moveR !== 0;
      const wantsSprint = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && moveF > 0 && this.stance === 'stand' && !this.weapons.isAds;
      let isSprinting = false;

      // 스태미나: 바닥나면 탈진 → 35%까지 회복될 때까지 달리기 불가
      const adren = this.adrenalineTimer > 0;
      if (adren) this.exhausted = false;
      const stMax = this.staminaMax || 100; // 좀비 아포칼립스: 스태미나 2배 (200)
      const zSprintOk = !(this.zs && this.zs.active) || this.zs.canSprint();
      if (wantsSprint && zSprintOk && !this.exhausted && (this.stamina > 0 || adren)) {
        isSprinting = true;
        if (!adren) {
          this.stamina = Math.max(0, this.stamina - 22 * dt);
          if (this.stamina <= 0) this.exhausted = true; // 문구 없이 조용히 탈진 처리
        }
      } else {
        this.stamina = Math.min(stMax, this.stamina + (this.exhausted ? 11 : 16) * (stMax / 100) * (this.staminaRegenMul || 1) * dt);
        if (this.exhausted && this.stamina >= stMax * 0.35) this.exhausted = false;
      }

      const curWeapon = this.weapons.getCurrentWeapon();
      let speed = (curWeapon.id === 'p320' || curWeapon.id === 'glock19' || curWeapon.id === 'uzi' || curWeapon.id === 'mp7') ? 6.6 : 6.1;
      speed *= curWeapon.moveMul || 1; // 기관총·미니건은 무거워 느림
      if (adren) speed *= 1.15;
      if (isSprinting) speed *= curWeapon.moveMul && curWeapon.moveMul < 0.7 ? 1.15 : 1.42;
      if (this.stance === 'crouch') speed *= 0.6;
      else if (this.stance === 'prone') speed *= 0.34;
      if (this.weapons.adsProgress > 0.2) speed *= 0.65;
      if (this.zs && this.zs.active) speed *= this.zs.speedMul();

      // 발 높이는 "현재 실제 눈높이(eyeCur)" 기준으로 계산.
      // (자세를 바꾼 순간 목표 눈높이로 계산하면 발 위치가 바닥 아래로 잡혀 옥상에서 건물 외벽 충돌로
      //  옆으로 밀려나던 순간이동 버그 수정)
      const eyeOffset = this.stance === 'prone' ? 0.42 : this.stance === 'crouch' ? 1.08 : 1.72;
      const currentFeetY = this.playerPos.y - this.eyeCur;
      this.eyeCur += (eyeOffset - this.eyeCur) * Math.min(1, dt * 10);
      const bodyHeight = Math.min(this.stance === 'prone' ? 0.55 : this.stance === 'crouch' ? 1.15 : 1.75, this.eyeCur + 0.05);

      if (isMoving) {
        const len = Math.hypot(moveF, moveR);
        moveF /= len;
        moveR /= len;

        const forwardX = -Math.sin(this.yaw);
        const forwardZ = -Math.cos(this.yaw);
        const rightX = Math.cos(this.yaw);
        const rightZ = -Math.sin(this.yaw);

        this.playerPos.x += (forwardX * moveF + rightX * moveR) * speed * dt;
        this.playerPos.z += (forwardZ * moveF + rightZ * moveR) * speed * dt;
        this._collide(this.playerPos, 0.46, bodyHeight, Math.max(0, currentFeetY));

        if (this.isGrounded) {
          this.footstepTimer -= dt;
          if (this.footstepTimer <= 0) {
            this.audio.playFootstep(isSprinting);
            this.footstepTimer = isSprinting ? 0.31 : this.stance === 'prone' ? 0.72 : this.stance === 'crouch' ? 0.54 : 0.42;
          }
        }
      }

      const groundY = this._groundAt(this.playerPos.x, this.playerPos.z, Math.max(0, currentFeetY));
      let feet = currentFeetY;

      if (!this.isGrounded || feet > groundY + 0.35) {
        this.isGrounded = false;
        this.velocityY -= 19.0 * dt;
        feet += this.velocityY * dt;
        if (feet <= groundY) {
          // 착지: 낙하 속도에 비례해 카메라가 살짝 내려앉음
          this.landDip = Math.min(0.22, Math.abs(this.velocityY) * 0.018);
          if (Math.abs(this.velocityY) > 8) this.audio.playLand(Math.abs(this.velocityY) > 13);
          feet = groundY;
          this.velocityY = 0;
          this.isGrounded = true;
        }
      } else {
        feet += (groundY - feet) * Math.min(1, dt * 15);
      }
      this.playerPos.y = feet + this.eyeCur;

      this.recoilOffsetPitch += (0 - this.recoilOffsetPitch) * Math.min(1, dt * 10);
      this.recoilOffsetYaw += (0 - this.recoilOffsetYaw) * Math.min(1, dt * 10);

      let swayX = 0;
      let swayY = 0;
      // ---- 숨 참기 (SHIFT): 스코프 조준 중 흔들림 제거 + 정확도 향상, 최대 약 5초 ----
      if (this.breath === undefined) { this.breath = 1; this.breathState = 'normal'; this.breathRecover = 0; this.holdBlend = 0; }
      const scopedNow = curWeapon.opticType === 'scope' && this.weapons.adsProgress > 0.5 && !this.mountedM2;
      const shiftDown = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
      if (scopedNow && shiftDown && this.breathState === 'normal' && this.breath > 0.05) {
        if (!this.holdingBreath) { this.holdingBreath = true; this.audio.playBreath?.('in'); }
      } else if (this.holdingBreath && (!scopedNow || !shiftDown || this.breath <= 0)) {
        this.holdingBreath = false;
        if (this.breath <= 0) {
          // 한계까지 참으면 헐떡임: 잠시 숨 참기 불가 + 흔들림 증가
          this.breathState = 'gasp';
          this.breathRecover = 2.2;
          this.audio.playBreath?.('gasp');
        } else {
          this.audio.playBreath?.('out');
        }
      }
      if (this.holdingBreath) {
        this.breath = Math.max(0, this.breath - dt / 5);
      } else {
        if (this.breathState === 'gasp') {
          this.breathRecover -= dt;
          if (this.breathRecover <= 0) this.breathState = 'normal';
          this.breath = Math.min(1, this.breath + dt / 7);
        } else {
          this.breath = Math.min(1, this.breath + dt / 3.2);
        }
      }
      this.holdBlend += ((this.holdingBreath ? 1 : 0) - this.holdBlend) * Math.min(1, dt * 7);
      if (scopedNow) {
        const gasp = this.breathState === 'gasp' ? 1 + this.breathRecover * 0.55 : 1;
        // 숨이 바닥날수록 마지막 1초 동안 손이 다시 떨리기 시작
        const strain = this.holdingBreath && this.breath < 0.2 ? (0.2 - this.breath) * 2.5 : 0;
        this.scopeSwayPhase += dt * (1.6 + (gasp - 1) * 1.4) * (1 - this.holdBlend * 0.85);
        const base = this.stance === 'prone' ? 0.0011 : this.stance === 'crouch' ? 0.0026 : 0.0052;
        const swayAmt = base * gasp * Math.max(strain, 1 - this.holdBlend);
        const ph = this.scopeSwayPhase;
        // 리사주 곡선 (8자) + 호흡 상하 + 미세 떨림 → 실제 사람 손 같은 흔들림
        swayX = (Math.sin(ph) * 0.8 + Math.sin(ph * 2.3 + 1.1) * 0.2) * swayAmt + Math.sin(ph * 0.5) * swayAmt * 0.4;
        swayY = (Math.cos(ph * 0.7) * 0.85 + Math.sin(ph * 1.9) * 0.15) * swayAmt;
        if (strain > 0) {
          swayX += (Math.random() - 0.5) * strain * 0.0016;
          swayY += (Math.random() - 0.5) * strain * 0.0016;
        }
        this.scopeSwayX = swayX;
        this.scopeSwayY = swayY;
      } else {
        this.scopeSwayX = 0;
        this.scopeSwayY = 0;
      }

      // 걸음에 따른 머리 흔들림 (조준 시 감소) + 착지 충격 + 폭발 흔들림
      if (isMoving && this.isGrounded) {
        this.headBob += dt * (isSprinting ? 13 : this.stance === 'crouch' ? 6.5 : 9.2);
      }
      const bobAmt = (isMoving && this.isGrounded ? (isSprinting ? 0.045 : 0.022) : 0) * (1 - this.weapons.adsProgress * 0.8) * (this.stance === 'prone' ? 0.4 : 1);
      this.bobBlend = THREE.MathUtils.lerp(this.bobBlend || 0, bobAmt, Math.min(1, dt * 8));
      const bobY = Math.abs(Math.sin(this.headBob)) * this.bobBlend - this.bobBlend * 0.5;
      const bobRoll = Math.cos(this.headBob) * this.bobBlend * 0.12;
      this.landDip = Math.max(0, this.landDip - dt * 0.9);
      const dip = Math.sin(Math.min(1, this.landDip / 0.22) * Math.PI) * this.landDip;
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const sh = this.shake * this.shake * 0.035;
      const shX = (Math.random() - 0.5) * sh;
      const shY = (Math.random() - 0.5) * sh;

      // Apply camera position + Q/E lean offset
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      this.camera.position.set(
        this.playerPos.x + rightX * this.leanValue * 0.42,
        this.playerPos.y - Math.abs(this.leanValue) * 0.06 + bobY - dip,
        this.playerPos.z + rightZ * this.leanValue * 0.42
      );
      this.camera.rotation.y = this.yaw + this.recoilOffsetYaw + swayY + shY;
      this.camera.rotation.x = Math.max(-1.48, Math.min(1.48, this.pitch + this.recoilOffsetPitch + swayX + shX));
      this.camera.rotation.z = -this.leanValue * 0.16 + bobRoll;

      const weaponVis = this.weapons.update(dt, isMoving && this.isGrounded, isSprinting, this.stance, this.leanValue, false);
      return { weaponVis, isMoving, isSprinting };
    }

    _handleInteractions(dt, rescuer) {
      if (this.playerDead) {
        this.dom.interactPrompt.classList.add('hidden');
        this.justPressedInteract = false;
        return;
      }
      if (this.zs && this.zs.active) { this.zs.interact(dt); return; } // 좀비 아포칼립스: 가구 뒤지기만
      if (this.outpost && this.outpost.active && this.outpost.interact(dt)) return; // 잿빛 전초기지: 시설 · 보급 상자 · 신호기
      // 사격장: 무기 진열대
      if (this.mode === 'range') {
        const rack = this.range.findNearbyRack(this.playerPos, 1.4);
        const cqbCon = !rack && this.range.findCqbConsole && this.range.findCqbConsole(this.playerPos);
        const feetNow = this.playerPos.y - this.eyeCur;
        const cqbBtn = !rack && !cqbCon && this.range.findCqbButton && this.range.findCqbButton(this.playerPos, feetNow);
        const cqbDoor = !rack && !cqbCon && !cqbBtn && feetNow < 1.2 && this.range.findCqbDoor && this.range.findCqbDoor(this.playerPos);
        if (cqbBtn) {
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';
          this.dom.interactText.textContent = '더미 일으키기';
          if (this.justPressedInteract) {
            const n = this.range.resetCqbDummies(cqbBtn, this.playerPos);
            this._showBanner(`더미 ${n}개 새 위치에서 다시 세움 · 문 모두 닫힘`, 1.6);
          }
        } else if (cqbDoor) {
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';
          this.dom.interactText.textContent = cqbDoor.target !== 0 ? '문 닫기' : '문 열기';
          if (this.justPressedInteract) this.range.toggleCqbDoor(cqbDoor, this.playerPos);
        } else if (cqbCon) {
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';
          this.dom.interactText.textContent = `CQB 맵 교체 (지금: ${this.range.cqbLayoutName()})`;
          if (this.justPressedInteract) {
            const nm = this.range.nextCqbLayout();
            this._showBanner(`CQB 훈련장 · ${nm}`, 1.6);
            this.fullMapStatic = null;
          }
        } else if (rack) {
          const cfg = WEAPON_CATALOG[rack.id];
          const slot = this.weapons.slotFor(rack.id);
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';
          this.dom.interactText.textContent = `${cfg.name} 장착 → ${slot === 2 ? '3번 권총 칸' : slot + 1 + '번 주무기 칸'}`;
          if (this.justPressedInteract) this._equipFromArmory(rack.id);
        } else {
          this.dom.interactPrompt.classList.add('hidden');
        }
        this.justPressedInteract = false;
        this.justPressedAllySwap = false;
        return;
      }
      // Handle Player Downed 8-second Allied Rescue!
      if (this.playerDowned) {
        this.dom.interactPrompt.classList.add('hidden');
        this.dom.reviveWrap.classList.add('hidden');

        if (this.net.inGame) {
          this.dom.downedSub.textContent = this.net.anyOtherAlive()
            ? '팀원이 다가와 [F]를 7초간 길게 눌러야 소생합니다… ([Enter] 채팅으로 도움 요청)'
            : '모든 팀원이 쓰러졌습니다…';
          this.justPressedInteract = false;
          this.justPressedAllySwap = false;
          return;
        }
        if (!this.allyManager.hasAliveAlly()) {
          this.dom.downedOverlay.classList.add('hidden');
          this.playerDowned = false;
          this._beginDeath(null);
          return;
        }
        if (rescuer) {
          const d = rescuer.group.position.distanceTo(this.playerPos);
          if (d <= 3.6) {
            this.playerDownedTimer += dt;
            this.dom.downedSub.textContent = `${rescuer.name}이(가) 소생 처치 중입니다...`;
            this.dom.downedReviveFill.style.width = `${Math.min(100, (this.playerDownedTimer / 7.0) * 100)}%`;
            this.dom.downedTimer.textContent = `${Math.min(7.0, this.playerDownedTimer).toFixed(1)} / 7.0s`;

            if (this.playerDownedTimer >= 7.0) {
              this.playerDowned = false;
              this.downAnim = 0;
              this.playerDownedTimer = 0;
              this.hp = 30;
              this.dom.downedOverlay.classList.add('hidden');
              this.audio.playPickupChime();
              this._addKillfeed(`[소생] ${rescuer.name}의 도움으로 소생했습니다! (HP 30)`, 'ally');
              this._showBanner('소생 완료! (체력 30)', 2.2);
            }
          } else {
            this.dom.downedSub.textContent = `${rescuer.name}이(가) 당신에게 달려오는 중 (${Math.round(d)}m)...`;
          }
        }
        this.justPressedInteract = false;
        this.justPressedAllySwap = false;
        return;
      }

      // 온라인: 쓰러진 팀원 소생 ([F] 7초)
      if (this.net.inGame && !this.mountedM2) {
        const dp = this.net.nearestDowned(this.playerPos, 2.6);
        if (dp) {
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';
          this.dom.interactText.textContent = `${dp.name} 소생 ([F] 7초간 길게 누르기)`;
          if (this.keys['KeyF']) {
            if (this.netReviveTarget !== dp.id) { this.netReviveTarget = dp.id; this.netReviveT = 0; }
            this.netReviveT += dt;
            this.dom.reviveWrap.classList.remove('hidden');
            this.dom.reviveText.textContent = `${dp.name} 소생 중... ${Math.min(7, this.netReviveT).toFixed(1)} / 7.0s`;
            this.dom.reviveFill.style.width = `${Math.min(100, (this.netReviveT / 7) * 100)}%`;
            if (this.netReviveT >= 7) {
              this.net.sendRevive(dp.id);
              dp.state.dn = 0; // 다음 상태 수신 전까지 중복 소생 방지
              this.netReviveT = 0;
              this.dom.reviveWrap.classList.add('hidden');
              this.audio.playPickupChime();
              this._addKillfeed(`[소생] ${dp.name} 소생 완료!`, 'ally');
            }
          } else {
            this.dom.reviveWrap.classList.add('hidden');
          }
          this.justPressedInteract = false;
          return;
        }
        this.netReviveTarget = null;
      }
      // 스토리 목표 상호작용 (단말기 해킹 · 인질 해제 · C4 설치 · 폭탄 해제 · 헬기 탑승)
      if (this.mode === 'story' && !this.mountedM2 && this.campaign.handleInteraction(dt)) {
        this.justPressedAllySwap = false;
        return;
      }
      // 노르망디 스토리 (방갈로르 폭약 · 해안포대 폭약)
      if (this.dday.active && !this.mountedM2 && this.dday.handleInteraction(dt)) {
        this.justPressedAllySwap = false;
        return;
      }
      // Check M2 dismount first
      if (this.mountedM2) {
        this.dom.interactPrompt.classList.remove('hidden');
        this.dom.interactKey.textContent = 'F';
        this.dom.interactText.textContent = `M2 브라우닝 하차 (잔탄 ${this.mountedM2.ammo}/${this.mountedM2.maxAmmo})`;
        if (this.justPressedInteract) {
          this.mountedM2.meshData.flash.visible = false;
          this.mountedM2 = null;
          this.justPressedInteract = false;
        }
        this.justPressedAllySwap = false;
        return;
      }

      // 팀원과 무기 교환(V) 기능은 제거됨
      this.justPressedAllySwap = false;

      // Priority F interactions:
      const downedAlly = this.allyManager.findNearestDownedAlly(this.playerPos, 3.5);
      const nearCrate = this.supplyManager.findNearbyCrate(this.playerPos, 3.4);
      const nearM2 = this.map.m2Emplacements.find((m) =>
        Math.hypot(m.x - this.playerPos.x, m.z - this.playerPos.z) < 2.6 && Math.abs((m.y + 1.5) - this.playerPos.y) < 2.2
      );
      const nearElev = this.map.elevatorPanels.find((el) =>
        Math.hypot(el.x - this.playerPos.x, el.z - this.playerPos.z) < 2.6 && Math.abs((el.y + 1.5) - this.playerPos.y) < 2.5
      );
      // 부상 팀원이 가까이 있고 구급상자가 있으면 치료가 아이템 줍기보다 우선
      const injuredAlly = this.allyManager.findNearestInjuredAlly(this.playerPos, 3.2);
      const nearPickup = (injuredAlly && this.bag.medkits > 0) ? null : this.map.worldPickups.find((p) =>
        Math.hypot(p.x - this.playerPos.x, p.z - this.playerPos.z) < 2.6 && Math.abs((p.y + 1.5) - this.playerPos.y) < 2.4
      );
      if (!injuredAlly) this.healTarget = null;

      if (downedAlly) {
        this.dom.interactPrompt.classList.remove('hidden');
        this.dom.interactKey.textContent = 'F';
        this.dom.interactText.textContent = `${downedAlly.name} 부활 ([F] 7초간 길게 누르기)`;

        if (this.keys['KeyF']) {
          downedAlly.reviveProgress += dt;
          this.dom.reviveWrap.classList.remove('hidden');
          const sec = Math.min(7.0, downedAlly.reviveProgress);
          this.dom.reviveText.textContent = `${downedAlly.name} 부활 중... ${sec.toFixed(1)} / 7.0s`;
          this.dom.reviveFill.style.width = `${(sec / 7.0) * 100}%`;

          if (downedAlly.reviveProgress >= 7.0) {
            this.allyManager.reviveAlly(downedAlly);
            this.audio.playPickupChime();
            this._addKillfeed(`[분대] ${downedAlly.name} 부활 완료!`, 'ally');
            this.dom.reviveWrap.classList.add('hidden');
          }
        } else {
          // 진행도는 유지 (옆에서 아군이 소생 중이면 그 진행도가 계속 쌓임)
          this.dom.reviveWrap.classList.add('hidden');
        }
      } else {
        this.dom.reviveWrap.classList.add('hidden');

        if (nearCrate) {
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';
          this.dom.interactText.textContent = `보급 상자 열기 — 원하는 물품만 골라 가져가기 (${nearCrate.loot.length}종)`;
          if (this.justPressedInteract) this.openSupply(nearCrate);
        } else if (nearM2) {
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';
          this.dom.interactText.textContent = `M2 브라우닝 .50cal 거치기관총 탑승 (${nearM2.ammo}/${nearM2.maxAmmo})`;
          if (this.justPressedInteract) {
            this.mountedM2 = nearM2;
            this.weapons.isAds = false;
            this.yaw = nearM2.baseYaw;
            this.pitch = 0;
          }
        } else if (nearElev) {
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';
          this.dom.interactText.textContent = nearElev.label || '고속 엘리베이터 이동';
          if (this.justPressedInteract) {
            const curFloorIdx = nearElev.floors.findIndex((f) => Math.abs(f.y - (this.playerPos.y - this.eyeCur)) < 3.0);
            const nextFloor = nearElev.floors[(curFloorIdx + 1) % nearElev.floors.length];
            this.playerPos.y = nextFloor.y + this.eyeCur;
            this.velocityY = 0;
            this.isGrounded = true;
            this._showBanner(`엘리베이터 이동: ${nextFloor.name}`, 1.6);
          }
        } else if (nearPickup) {
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';

          if (nearPickup.kind === 'weapon') {
            const cfg = WEAPON_CATALOG[nearPickup.subtype];
            const cat = WEAPON_CATEGORIES[cfg.category];
            const slot = this.weapons.slotFor(nearPickup.subtype);
            const curW = this.weapons.weapons[slot];
            const bagHasRoom = this.bag.weapons.length < BAG_LIMITS.weapons;
            const slotName = slot === 2 ? '3번 권총 칸' : `${slot + 1}번 주무기 칸`;
            this.dom.interactText.textContent = `[${cat.short}] ${cfg.name} → ${slotName} — ${curW.shortName}은(는) ${bagHasRoom ? '가방에 보관' : '바닥에 버림 (가방 가득)'}`;
            if (this.justPressedInteract) {
              const px = nearPickup.x;
              const py = nearPickup.y;
              const pz = nearPickup.z;
              this.map.removePickup(nearPickup);
              const res = this._takeWeapon(nearPickup.subtype, nearPickup.savedMag, nearPickup.savedReserve, px, py, pz);
              this._addKillfeed(`[무기] ${cfg.name} 장착${res.oldInfo ? ` · ${WEAPON_CATALOG[res.oldInfo.id].shortName} ${res.where}` : ''}`, 'supply');
            }
          } else if (nearPickup.kind === 'ammo') {
            const type = nearPickup.subtype;
            const rounds = AMMO_BOX_ROUNDS[type] || 40;
            const room = BAG_LIMITS.ammoPerType - (this.bag.ammo[type] || 0);
            this.dom.interactText.textContent = room > 0 ? `${AMMO_LABELS[type]} 탄약 ${rounds}발 → 가방` : `${AMMO_LABELS[type]} 탄약 가방 가득 참`;
            if (this.justPressedInteract && room > 0) {
              const add = Math.min(room, rounds);
              this.bag.ammo[type] = (this.bag.ammo[type] || 0) + add;
              this.audio.playPickupChime();
              this.map.removePickup(nearPickup);
              const usable = this.weapons.weapons.some((w) => w.ammoType === type);
              this._showBanner(`${AMMO_LABELS[type]} +${add}발 가방 보관${usable ? ' (재장전 시 자동 사용)' : ''}`, 1.5);
            }
          } else if (nearPickup.kind === 'medkit') {
            const full = this.bag.medkits >= BAG_LIMITS.medkits;
            this.dom.interactText.textContent = full ? '구급상자 즉시 사용 (가방 가득 · HP +50)' : `구급상자 → 가방 (${this.bag.medkits}/${BAG_LIMITS.medkits}) · [H] 사용`;
            if (this.justPressedInteract) {
              if (full) {
                this.hp = Math.min(this.maxHp, this.hp + 50);
                this._showBanner('구급상자 사용! (체력 +50)', 1.5);
              } else {
                this.bag.medkits += 1;
                this._showBanner(`구급상자 획득 (${this.bag.medkits}/${BAG_LIMITS.medkits}) · [H] 사용`, 1.5);
              }
              this.audio.playPickupChime();
              this.map.removePickup(nearPickup);
            }
          } else if (nearPickup.kind === 'armor') {
            const full = this.bag.plates >= BAG_LIMITS.plates;
            this.dom.interactText.textContent = full ? '방탄판 즉시 장착 (가방 가득 · 아머 +50)' : `방탄판 → 가방 (${this.bag.plates}/${BAG_LIMITS.plates}) · [J] 장착`;
            if (this.justPressedInteract) {
              if (full) this.armor = Math.min(100, this.armor + 50);
              else this.bag.plates += 1;
              this.audio.playPickupChime();
              this.map.removePickup(nearPickup);
            }
          } else if (nearPickup.kind === 'airstrike') {
            const full = this.bag.airstrike >= BAG_LIMITS.airstrike;
            this.dom.interactText.textContent = full ? `공습 요청기 가방 가득 참 (${this.bag.airstrike}/${BAG_LIMITS.airstrike})` : `공습 요청기 → 가방 (${this.bag.airstrike}/${BAG_LIMITS.airstrike}) · [X] 사용`;
            if (this.justPressedInteract && !full) {
              this.bag.airstrike += 1;
              this._showBanner(`공습 요청기 획득 (${this.bag.airstrike}/${BAG_LIMITS.airstrike}) · [X] 조준한 곳에 폭격`, 1.6);
              this.audio.playPickupChime();
              this.map.removePickup(nearPickup);
            }
          } else if (nearPickup.kind === 'grenade') {
            const isFrag = nearPickup.subtype === 'frag';
            const count = isFrag ? this.fragCount : this.smokeCount;
            const max = isFrag ? BAG_LIMITS.frag : BAG_LIMITS.smoke;
            const label = isFrag ? '수류탄' : '연막탄';
            this.dom.interactText.textContent = count >= max ? `${label} 가방 가득 참 (${count}/${max})` : `${label} +1 → 가방 (${count}/${max})`;
            if (this.justPressedInteract && count < max) {
              if (isFrag) this.fragCount += 1;
              else this.smokeCount += 1;
              this.audio.playPickupChime();
              this.map.removePickup(nearPickup);
            }
          }
        } else if (injuredAlly) {
          // 부상 팀원 치료: [F] 2.5초 길게 → 구급상자 1개 소모, 체력 +50
          this.dom.interactPrompt.classList.remove('hidden');
          this.dom.interactKey.textContent = 'F';
          if (this.bag.medkits <= 0) {
            this.dom.interactText.textContent = `${injuredAlly.name} 부상 (HP ${Math.ceil(injuredAlly.hp)}) — 구급상자가 없어 치료 불가`;
          } else {
            this.dom.interactText.textContent = `${injuredAlly.name} 치료 ([F] 길게 · 구급상자 1개 · HP ${Math.ceil(injuredAlly.hp)} → ${Math.min(injuredAlly.maxHp, Math.ceil(injuredAlly.hp + 50))})`;
            if (this.keys['KeyF']) {
              if (this.healTarget !== injuredAlly) { this.healTarget = injuredAlly; this.healProgress = 0; }
              this.healProgress += dt;
              this.dom.reviveWrap.classList.remove('hidden');
              this.dom.reviveText.textContent = `${injuredAlly.name} 치료 중... ${Math.min(2.5, this.healProgress).toFixed(1)} / 2.5s`;
              this.dom.reviveFill.style.width = `${Math.min(100, (this.healProgress / 2.5) * 100)}%`;
              if (this.healProgress >= 2.5) {
                this.bag.medkits -= 1;
                this.allyManager.healAlly(injuredAlly, 50);
                this.audio.playPickupChime();
                this._addKillfeed(`[치료] ${injuredAlly.name} 응급처치 완료 (HP ${Math.ceil(injuredAlly.hp)}) · 구급상자 남은 ${this.bag.medkits}개`, 'ally');
                this.healTarget = null;
                this.healProgress = 0;
                this.dom.reviveWrap.classList.add('hidden');
              }
            } else {
              this.healProgress = Math.max(0, this.healProgress - dt * 2);
            }
          }
        } else {
          this.dom.interactPrompt.classList.add('hidden');
        }
      }

      this.justPressedInteract = false;
    }

    _updateEffects(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (!p.noGravity) p.vel.y -= 12 * dt;
        else p.vel.multiplyScalar(Math.max(0, 1 - dt * 3));
        p.mesh.position.addScaledVector(p.vel, dt);
        if (p.mist) {
          const t = 1 - p.life / p.maxLife;
          p.mesh.scale.setScalar(1 + t * p.grow);
          p.mesh.material.opacity = 0.5 * (1 - t);
        }
        if (p.life <= 0) {
          this.scene.remove(p.mesh);
          if (p.mist) p.mesh.material.dispose();
          this.particles.splice(i, 1);
        }
      }
      for (let i = this.playerTracers.length - 1; i >= 0; i--) {
        this.playerTracers[i].life -= dt;
        if (this.playerTracers[i].life <= 0) {
          this.scene.remove(this.playerTracers[i].line);
          this.playerTracers[i].line.geometry.dispose();
          this.playerTracers.splice(i, 1);
        }
      }
      // Pickups: draw only nearby ones (perf), show name labels up close, spin gently
      for (const p of this.map.worldPickups) {
        const dx = p.x - this.playerPos.x;
        const dz = p.z - this.playerPos.z;
        const d2 = dx * dx + dz * dz;
        const near = d2 < 60 * 60 && Math.abs(p.y - this.playerPos.y) < 30;
        p.group.visible = near;
        if (!near) continue;
        p.spinner.rotation.y += dt * 0.9;
        p.label.visible = d2 < 24 * 24;
      }
      if (this.healCooldown > 0) this.healCooldown -= dt;
    }

    _updateWeaponUI() {
      const w = this.weapons.getCurrentWeapon();
      const cat = WEAPON_CATEGORIES[w.category];
      this.dom.weaponName.textContent = w.name;
      this.dom.weaponName.style.color = cat.css;
      this.dom.weaponCat.textContent = `${cat.short} · ${cat.label}`;
      this.dom.weaponCat.style.borderColor = cat.css;
      this.dom.weaponCat.style.color = cat.css;
      this.dom.opticName.textContent = `${w.opticName} · ${AMMO_LABELS[w.ammoType] || w.ammoType}`;
      this.dom.fireMode.textContent = this.weapons.getFireModeLabel(w.fireMode);

      const opticTag = (wi) => (wi.opticType === 'scope' ? `${wi.scopeZoom.toFixed(1)}x` : wi.opticType === 'greencircle' ? 'GREEN' : wi.opticType === 'ironsight' ? 'IRON' : wi.opticType === 'none' ? 'HIP' : 'DOT');
      for (let i = 0; i < 3; i++) {
        const wi = this.weapons.weapons[i];
        if (!wi || wi.zDummy) { this.dom.slots[i].style.borderLeftColor = '#444'; continue; } // 좀비 아포칼립스: 빈 총 칸
        const c = WEAPON_CATEGORIES[wi.category];
        const nameEl = document.getElementById(`slot-${i}-name`);
        nameEl.textContent = wi.shortName;
        nameEl.style.color = c.css;
        document.getElementById(`slot-${i}-optic`).textContent = `${c.short} · ${opticTag(wi)}`;
        this.dom.slots[i].style.borderLeftColor = c.css;
      }
      // 4번 칸: 망치 (고정 · 교체 불가) — 노르망디 저격수는 4번 쌍안경 · 5번 망치
      const binocKit = this._hasBinoc();
      if (!binocKit && this.binoc && this.binoc.active) this.binoc.exit();
      this.dom.slotSupply.classList.remove('hidden');
      const hammerName = binocKit ? document.getElementById('slot-melee-name') : this.dom.slotSupplyName;
      const hammerOptic = binocKit ? document.getElementById('slot-melee-optic') : this.dom.slotSupplyOptic;
      const hammerSlot = binocKit ? this.dom.slots[4] : this.dom.slotSupply;
      if (binocKit) {
        this.dom.slotSupplyName.textContent = '쌍안경';
        this.dom.slotSupplyName.style.color = '#93c5fd';
        this.dom.slotSupplyOptic.textContent = '7×50 · 적 표시';
        this.dom.slotSupply.style.borderLeftColor = '#93c5fd';
      }
      if (hammerName) { hammerName.textContent = '망치'; hammerName.style.color = '#fbbf24'; }
      if (hammerOptic) hammerOptic.textContent = this.builder.unlimited ? '건설 · 무한' : `건설 · 자재 ${this.builder.materials}`;
      if (hammerSlot) hammerSlot.style.borderLeftColor = '#fbbf24';
      // 5번 칸: 근접무기
      const noMelee = window.UrbanFPS.MAP_THEME === 'normandy';
      if (this.dom.slots[4]) this.dom.slots[4].style.display = noMelee && !binocKit ? 'none' : '';
      if (this.melee && noMelee && this.melee.active) this.melee.exit();
      if (this.melee && !binocKit) {
        const mn = document.getElementById('slot-melee-name');
        const mo = document.getElementById('slot-melee-optic');
        if (mn) mn.textContent = this.melee.cur.name;
        if (mo) mo.textContent = `근접 · 피해 ${this.melee.cur.dmg}`;
      }

      const meleeOn = this.melee && this.melee.active;
      const binocOn = this.binoc && this.binoc.active;
      this.dom.slots.forEach((el, i) => {
        el.classList.toggle('active', binocOn ? i === 3 : meleeOn ? i === 4 : this.builder.active ? i === (binocKit ? 4 : 3) : i === this.weapons.currentIndex);
      });
    }

    _renderSquadUI() {
      // 온라인: AI 분대원 대신 접속한 친구들 표시
      if (this.net.inGame) {
        const rows = [...this.net.players.values()].map((p) => {
          const me = p.id === this.net.myId;
          const st = me ? { hp: Math.ceil(this.hp), dn: this.playerDowned } : (p.state || { hp: this.maxHp, dn: 0 });
          const hp = Math.max(0, Math.min(this.maxHp, st.hp || 0));
          return `<div class="squad-row">
            <div class="squad-row-top"><span class="squad-name" style="color:${p.color}">${p.name.replace(/[<>&]/g, '')}${me ? '<span class="squad-wpn">나</span>' : ''}${p.id === 'H' ? '<span class="squad-wpn">방장</span>' : ''}</span>
            <span class="${st.dn ? 'squad-status downed' : 'squad-status'}">${st.dn ? 'DOWN [F]' : hp}</span></div>
            <div class="squad-hp-track"><div class="squad-hp-fill" style="width:${st.dn ? 0 : (hp / this.maxHp) * 100}%;background:${p.color}"></div></div></div>`;
        }).join('');
        this.dom.squadList.innerHTML = rows;
        const title = document.querySelector('.squad-title');
        if (title) title.textContent = `ONLINE 방 ${this.net.code} (${this.net.players.size}명) // [Enter] 채팅`;
        return;
      }
      const t0 = document.querySelector('.squad-title');
      const sqTitle = (window.UrbanFPS.MAP_THEME === 'normandy' ? 'US ARMY 1944 SQUAD' : 'US SF SQUAD') + ` (${this.allyManager.allies.length})`;
      if (t0 && t0.textContent !== sqTitle) t0.textContent = sqTitle;
      this.dom.squadList.innerHTML = this.allyManager.allies.map((a) => {
        const wCfg = WEAPON_CATALOG[a.weaponId] || WEAPON_CATALOG.m4a1;
        const statusCls = a.downed ? 'squad-status downed' : 'squad-status';
        const statusTxt = a.downed ? 'DOWN [F]' : `${Math.ceil(a.hp)}`;
        const hpPct = a.downed ? 0 : Math.max(0, (a.hp / a.maxHp) * 100);
        return `
          <div class="squad-row">
            <div class="squad-row-top">
              <span class="squad-name">${a.name}<span class="squad-wpn">${wCfg.shortName}</span></span>
              <span class="${statusCls}">${statusTxt}</span>
            </div>
            <div class="squad-hp-track"><div class="squad-hp-fill" style="width:${hpPct}%"></div></div>
          </div>
        `;
      }).join('');
    }

    _updateHUD(dt, weaponVis, isMoving, isSprinting) {
      const w = this.weapons.getCurrentWeapon();
      if (this.mountedM2) {
        this.dom.weaponName.textContent = 'M2 BROWNING .50 CAL';
        this.dom.opticName.textContent = '.50 BMG 거치 중기관총 (F: 하차)';
        this.dom.fireMode.textContent = '연발 AUTO';
        this.dom.ammoMag.textContent = this.mountedM2.ammo;
        this.dom.ammoReserve.textContent = this.mountedM2.maxAmmo;
      } else {
        this.dom.weaponName.textContent = w.name;
        const zoomTxt = w.opticType === 'scope' ? ` [${w.scopeZoom.toFixed(1)}x / ${window.UrbanFPS.zoomLabel(w)}]` : '';
        this.dom.opticName.textContent = `${w.opticName}${zoomTxt} · ${AMMO_LABELS[w.ammoType] || w.ammoType}`;
        this.dom.fireMode.textContent = this.weapons.getFireModeLabel(w.fireMode);
        this.dom.ammoMag.textContent = w.mag;
        this.dom.ammoReserve.textContent = w.reserve;
        const bagN = this.bag.ammo[w.ammoType] || 0;
        this.dom.bagAmmo.textContent = bagN > 0 ? `+${bagN} 가방` : '';
      }
      this.dom.medkit.textContent = this.bag.medkits;
      this.dom.plate.textContent = this.bag.plates;
      if (this.dom.adren) this.dom.adren.textContent = this.bag.adrenaline;
      if (this.dom.airstrike) this.dom.airstrike.textContent = this.bag.airstrike;
      if (this.dom.adrenTag) {
        this.dom.adrenTag.classList.toggle('hidden', this.adrenalineTimer <= 0);
        this.dom.adrenTag.textContent = `⚡ ADRENALINE ${Math.ceil(this.adrenalineTimer)}s`;
      }
      if (this.mode === 'range' && this.dom.rangeStats) {
        const s = this.range.stats;
        const acc = s.shots > 0 ? Math.round((s.hits / s.shots) * 100) : 0;
        const spin = w.spinUp ? ` · 총열 회전 ${Math.round(this.weapons.spin * 100)}%` : '';
        this.dom.rangeStats.innerHTML = `발사 <b>${s.shots}</b> · 명중 <b>${s.hits}</b> · 명중률 <b>${acc}%</b> · 헤드 <b>${s.heads}</b>${spin}<br><span class="range-last">${this.rangeHitTimer > 0 ? '▶ ' + this.rangeHitText : (s.last ? '최근: ' + s.last : '표적을 사격하세요 (7m ~ 300m)')}</span>`;
        if (this.rangeHitTimer > 0) this.rangeHitTimer -= dt;
      }
      if (this.inventoryOpen && Math.random() < 0.08) this._renderInventory();
      if (this.inventoryOpen) {
        this._portraitFrame = (this._portraitFrame || 0) + 1;
        if (this._portraitFrame % 2 === 0) this._renderPortrait();
      }

      this.dom.hp.textContent = Math.ceil(this.hp);
      this.dom.armor.textContent = `+${Math.ceil(this.armor)}`;
      this.dom.hpBar.style.width = `${(this.hp / this.maxHp) * 100}%`;
      this.dom.armorBar.style.width = `${this.armor}%`;
      this.dom.hpBar.style.background = this.hp > this.maxHp * 0.4 ? 'linear-gradient(90deg, #16a34a, #4ade80)' : 'linear-gradient(90deg, #dc2626, #f87171)';
      this.dom.staminaBar.style.width = `${Math.max(0, Math.min(100, this.stamina / (this.staminaMax || 100) * 100))}%`;
      { const hp = this.dom.staminaBar.closest('.hp-panel'); if (hp) hp.classList.toggle('exhausted', !!this.exhausted); }

      const leanLabel = this.leanValue < -0.25 ? ' · LEAN L' : this.leanValue > 0.25 ? ' · LEAN R' : '';
      const stanceLabel = this.stance === 'prone' ? 'PRONE (포복)' : this.stance === 'crouch' ? 'CROUCH (앉기)' : isSprinting ? 'SPRINT' : 'STAND';
      this.dom.stance.textContent = stanceLabel + leanLabel;

      this.dom.nvgTag.textContent = this.visionMode === 'thermalc' ? 'THERMAL COLOR [N]' : this.visionMode === 'thermal' ? 'THERMAL [N]' : this.nvgOn ? 'NVG ON [N]' : 'NVG OFF [N]';
      this.dom.nvgTag.classList.toggle('active', this.nvgOn);

      this.dom.frag.textContent = this.fragCount;
      this.dom.smoke.textContent = this.smokeCount;

      const aliveEnemies = this.enemyManager.aliveCount();
      this.dom.timeOfDay.textContent = this.map.getTimeLabel();
      const dnSec = Math.max(0, Math.ceil(this.dayNightTimer));
      const ddStory = this.dday && this.dday.active && this.dday.story;
      this.dom.dayCycle.textContent = ddStory ? '1944. 6. 6. 노르망디' : `${this.map.isNight ? '주간' : '야간'} 전환까지 ${String(Math.floor(dnSec / 60)).padStart(2, '0')}:${String(dnSec % 60).padStart(2, '0')}`;
      this.dom.wave.textContent = ddStory ? 'D-DAY' : (this.mode === 'ops' || this.mode === 'alien') ? `WAVE ${this.wave} / ${window.UrbanFPS.FINAL_WAVE || 10}` : `WAVE ${this.wave}`;
      this.dom.enemies.textContent = aliveEnemies;
      this.dom.score.textContent = this.score;
      // 오른쪽 위: 내 처치 수 (분대원 처치 제외)
      const mk = document.getElementById('my-kills-num');
      if (mk) {
        mk.textContent = this.playerKills;
        document.getElementById('my-kills-hs').textContent = `헤드샷 ${this.playerHeadshots}`;
      }
      // 쌍안경을 든 동안
      if (this.binoc && this.binoc.active) {
        this.dom.weaponName.textContent = '쌍안경 M3 (7×50)';
        this.dom.weaponName.style.color = '#93c5fd';
        this.dom.weaponCat.textContent = 'OPTICS · 4번';
        this.dom.weaponCat.style.color = '#93c5fd';
        this.dom.weaponCat.style.borderColor = '#93c5fd';
        this.dom.opticName.textContent = '[우클릭] 눈에 대기 · [좌클릭] 적 표시 · 거리 측정';
        this.dom.fireMode.textContent = '관측';
        if (this.dom.ammoMag) this.dom.ammoMag.textContent = '—';
        if (this.dom.ammoReserve) this.dom.ammoReserve.textContent = '관측';
      } else if (this.melee && this.melee.active) {
        const mw = this.melee.cur;
        this.dom.weaponName.textContent = mw.name;
        this.dom.weaponName.style.color = '#f87171';
        this.dom.weaponCat.textContent = 'MELEE · 5번';
        this.dom.weaponCat.style.color = '#f87171';
        this.dom.weaponCat.style.borderColor = '#f87171';
        this.dom.opticName.textContent = `${mw.desc} · 피해 ${mw.dmg} · 사거리 ${mw.range}m`;
        this.dom.fireMode.textContent = '근접';
        if (this.dom.ammoMag) this.dom.ammoMag.textContent = '∞';
        if (this.dom.ammoReserve) this.dom.ammoReserve.textContent = '근접';
      } else if (this.builder.active) {
        // 망치를 든 동안 무기 정보 대신 건설 정보
        const bt = window.UrbanFPS.BUILD_TYPES[this.builder.typeIdx];
        this.dom.weaponName.textContent = '망치';
        this.dom.weaponName.style.color = '#fbbf24';
        this.dom.weaponCat.textContent = `TOOL · ${this._hasBinoc() ? 5 : 4}번 고정`;
        this.dom.weaponCat.style.color = '#fbbf24';
        this.dom.weaponCat.style.borderColor = '#fbbf24';
        this.dom.opticName.textContent = `${bt.name} — ${bt.desc} (자재 ${bt.cost})`;
        this.dom.fireMode.textContent = '설치 모드';
        this.dom.ammoMag.textContent = this.builder.unlimited ? '∞' : this.builder.materials;
        this.dom.ammoReserve.textContent = '자재';
        this.dom.bagAmmo.textContent = '';
        this.dom.slotSupplyOptic.textContent = this.builder.unlimited ? '건설 · 무한' : `건설 · 자재 ${this.builder.materials}`;
      }
      this.dom.kills.textContent = this.kills;

      const supSec = Math.max(0, Math.ceil(this.supplyManager.timer));
      const mm = String(Math.floor(supSec / 60)).padStart(2, '0');
      const ss = String(supSec % 60).padStart(2, '0');
      this.dom.supplyTimer.textContent = this.supplyManager.enabled ? `${mm}:${ss}` : '없음';

      // Smoke vignette when inside smoke cloud
      this.dom.smokeVignette.style.opacity = this.throwables.isPointInSmoke(this.playerPos) ? '1' : '0';

      // 야간투시/열감지 착용 중 조준: 화면 중앙(레티클)이 가려지지 않도록 시야 형태 전환
      if (this.nvgOn) {
        const scoped = !!weaponVis.usingScopeOverlay;
        const aiming = !scoped && !this.mountedM2 && this.weapons.adsProgress > 0.3;
        this.dom.nvgOverlay.classList.toggle('scoped', scoped);
        this.dom.nvgOverlay.classList.toggle('aiming', aiming);
      }
      if (weaponVis.usingScopeOverlay) {
        this.dom.scopeOverlay.classList.remove('hidden');
        this.dom.scopeZoomBadge.textContent = w.acog ? `ACOG 4×32 // ${w.shortName}` : `${w.scopeZoom.toFixed(1)}x OPTIC (${w.minZoom}-${w.maxZoom}x) // ${w.shortName}`;
        // 총기별 실제 레티클
        const SR = window.UrbanFPS.ScopeReticle;
        if (SR && this.dom.scopeReticle) {
          const rt = SR.typeFor(w.id);
          if (this._reticleType !== rt) {
            this.dom.scopeReticle.innerHTML = SR.svg(rt);
            this._reticleType = rt;
          }
        }
        // 아이박스 그림자: 흔들림·이동·반동에 따라 눈이 접안렌즈 중심에서 벗어나는 느낌
        if (this.dom.scopeShadow) {
          const mv = isMoving ? Math.sin(this.headBob * 1.0) : 0;
          const tx = (this.scopeSwayY || 0) * -900 + mv * 1.6 + this.recoilOffsetYaw * -700;
          const ty = (this.scopeSwayX || 0) * 900 + Math.abs(mv) * 1.8 + this.recoilOffsetPitch * 900 + this.shake * 4;
          const k = this.holdingBreath ? 0.35 : 1;
          const ad = Math.max(0, 1 - (this.weapons.adsProgress - 0.5) * 2) * 9; // 조준 직후 그림자가 모였다 풀림
          const cx = Math.max(-14, Math.min(14, tx * k));
          const cy = Math.max(-14, Math.min(14, ty * k + ad));
          this.dom.scopeShadow.style.transform = `translate(${cx.toFixed(2)}%, ${cy.toFixed(2)}%) scale(${(1 - ad * 0.012).toFixed(3)})`;
        }
        // 숨 참기 게이지
        if (this.dom.scopeBreath) {
          const b = this.breath === undefined ? 1 : this.breath;
          this.dom.scopeBreathFill.style.width = `${(b * 100).toFixed(1)}%`;
          const st = this.breathState === 'gasp' ? 'gasp' : this.holdingBreath ? (b < 0.25 ? 'holding low' : 'holding') : b >= 0.999 ? 'full' : '';
          if (this._breathCls !== st) {
            this.dom.scopeBreath.className = 'scope-breath ' + st;
            this.dom.scopeOverlay.classList.toggle('holding', !!this.holdingBreath);
            this.dom.scopeBreathLabel.textContent = this.breathState === 'gasp' ? '숨 고르는 중...' : this.holdingBreath ? '숨 참는 중' : 'SHIFT · 숨 참기';
            this._breathCls = st;
          }
        }
        this.dom.scopeHint.style.display = 'block';
        this.dom.crosshair.style.opacity = '0';
      } else {
        this.dom.scopeOverlay.classList.add('hidden');
        this.dom.crosshair.style.opacity = (!this.mountedM2 && this.weapons.adsProgress > 0.25 && w.opticType !== 'none') || this.playerDowned ? '0' : '1';
        const spreadPx = Math.round(
          6 + (isMoving ? (isSprinting ? 14 : 7) : 0) + this.recoilOffsetPitch * 220 + Math.min(14, this.sprayCount * 0.9) + (this.stance === 'prone' ? -3 : this.stance === 'crouch' ? -2 : 0)
        );
        this.dom.crosshair.querySelector('.ch-top').style.top = `${12 - spreadPx}px`;
        this.dom.crosshair.querySelector('.ch-bottom').style.bottom = `${12 - spreadPx}px`;
        this.dom.crosshair.querySelector('.ch-left').style.left = `${12 - spreadPx}px`;
        this.dom.crosshair.querySelector('.ch-right').style.right = `${12 - spreadPx}px`;
      }

      if (this.weapons.reloading) {
        this.dom.reloadWrap.classList.remove('hidden');
        const pct = Math.min(100, Math.max(0, (1 - this.weapons.reloadTimer / w.reloadTime) * 100));
        this.dom.reloadFill.style.width = `${pct}%`;
      } else {
        this.dom.reloadWrap.classList.add('hidden');
      }

      if (this.hitmarkerTimer > 0) {
        this.hitmarkerTimer -= dt;
        if (this.hitmarkerTimer <= 0) this.dom.hitmarker.classList.add('hidden');
      }
      if (this.damageFlashTimer > 0) {
        this.damageFlashTimer -= dt;
        this.dom.damageVignette.style.opacity = String(Math.max(0, this.damageFlashTimer / 0.28));
      } else {
        this.dom.damageVignette.style.opacity = '0';
      }
      // 붉은 틴트: 빠르게 올라오고 천천히 빠짐
      if (this.hitTint > 0) {
        this.hitTint = Math.max(0, this.hitTint - dt * (0.9 + this.hitTint * 0.8));
      }
      if (this.dom.hitTint) {
        const t = this.hitTint || 0;
        const v = t < 0.004 ? '0' : (t * t * (3 - 2 * Math.min(1, t))).toFixed(3);
        if (this._lastTint !== v) { this.dom.hitTint.style.opacity = v; this._lastTint = v; }
      }
      // 저체력: 심장 박동 리듬으로 맥동 (체력이 낮을수록 빠르고 진하게)
      if (this.dom.lowhpVignette) {
        const alive = this.state === 'playing' && !this.playerDowned && this.hp > 0;
        const low = alive ? this._lowHpK() : 0;
        let op = 0;
        if (low > 0) {
          // 체력이 낮을수록 심장이 빨라지고(75→160bpm) 크게 울림
          const bpm = 75 + low * 85;
          this.heartPhase = (this.heartPhase || 0) + dt * bpm / 60;
          if (this.heartPhase >= 1) {
            this.heartPhase -= 1;
            this.audio.playHeartbeat?.(0.6 + low * 0.9);
          }
          const p = this.heartPhase;
          const beat = Math.exp(-Math.pow((p - 0.05) / 0.06, 2)) + 0.7 * Math.exp(-Math.pow((p - 0.24) / 0.06, 2));
          op = Math.min(1, (0.25 + low * 0.75) * (0.5 + 0.5 * beat));
          // 거친 숨소리
          if (low > 0.2 && !this.holdingBreath) {
            this.lowBreathT = (this.lowBreathT || 0) + dt;
            const per = 2.4 - low * 1.1;
            if (this.lowBreathT >= per) {
              this.lowBreathT = 0;
              this.lowBreathIn = !this.lowBreathIn;
              this.audio.playBreath?.(this.lowBreathIn ? 'in' : 'out');
            }
          }
        } else {
          this.heartPhase = 0;
        }
        const ov = op.toFixed(3);
        if (this._lastLowHp !== ov) { this.dom.lowhpVignette.style.opacity = ov; this._lastLowHp = ov; }
        // 체력 숫자 · 바 깜빡임
        const crit = low > 0.45;
        if (this._hpCrit !== crit) {
          this._hpCrit = crit;
          this.dom.hp.classList.toggle('critical', crit);
          this.dom.hpBar.classList.toggle('critical', crit);
        }
        // 스침(제압): 화면 가장자리가 어두워졌다 서서히 풀림
        if (this.suppress > 0) this.suppress = Math.max(0, this.suppress - dt * (0.45 + this.suppress * 0.5));
        if (this.dom.suppressVignette) {
          const sv = this.suppress > 0.005 ? Math.min(1, Math.pow(this.suppress, 0.8)).toFixed(3) : '0';
          if (this._lastSup !== sv) { this.dom.suppressVignette.style.opacity = sv; this._lastSup = sv; }
        }
        this.audio.setMuffle && this.audio.setMuffle(Math.max(low * 0.55, (this.suppress || 0) * 0.3));
      }
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.dom.centerBanner.classList.add('hidden');
      }

      this._renderSquadUI();
      this._drawMinimap();
    }

    _drawMinimap() {
      const ctx = this.minimapCtx;
      // 레이더 창을 기존(176px)의 2/3 크기로 — 보이는 범위는 그대로 340m
      const size = 118;
      const half = size / 2;
      const scale = 0.52 * (118 / 176);

      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#0f1620';
      ctx.fillRect(0, 0, size, size);

      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(this.yaw);

      const aer = this.mode === 'range' ? null : this._aerialMap();
      if (aer) {
        const r = 175;
        const sx = (this.playerPos.x - r - aer.x0) * aer.ppm;
        const sy = (this.playerPos.z - r - aer.z0) * aer.ppm;
        ctx.drawImage(aer.canvas, sx, sy, r * 2 * aer.ppm, r * 2 * aer.ppm, -r * scale, -r * scale, r * 2 * scale, r * 2 * scale);
      }
      const blocks2D = this.mode === 'range' && this.range.built ? this.range.mapData().blocks : this.map.buildingBlocks2D;
      if (!aer) for (const b of blocks2D) {
        if (Math.abs(b.x - this.playerPos.x) > 190 || Math.abs(b.z - this.playerPos.z) > 190) continue;
        const bx = (b.x - this.playerPos.x) * scale;
        const bz = (b.z - this.playerPos.z) * scale;
        ctx.fillStyle = b.color;
        ctx.fillRect(bx, bz, b.w * scale, b.d * scale);
      }

      // 지은 구조물 (레이더는 축척이 작아 크게 + 노란 테두리)
      this._drawStructuresOnMap(ctx, (x) => (x - this.playerPos.x) * scale, (z) => (z - this.playerPos.z) * scale, scale * 2.2, this.playerPos.x, this.playerPos.z, 190, '#fde047');

      for (const c of this.supplyManager.crates) {
        const cx = (c.group.position.x - this.playerPos.x) * scale;
        const cz = (c.group.position.z - this.playerPos.z) * scale;
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(cx - 4, cz - 4, 8, 8);
      }
      const rp = this.allyManager.rallyPoint;
      if (rp) {
        let rx = (rp.x - this.playerPos.x) * scale;
        let rz = (rp.z - this.playerPos.z) * scale;
        const rl = Math.hypot(rx, rz);
        if (rl > half - 8) { rx *= (half - 8) / rl; rz *= (half - 8) / rl; }
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, rz, 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 온라인 친구들 (각자 색)
      if (this.net.inGame) {
        for (const p of this.net.players.values()) {
          if (!p.avatar || p.id === this.net.myId) continue;
          let ax = (p.avatar.group.position.x - this.playerPos.x) * scale;
          let az = (p.avatar.group.position.z - this.playerPos.z) * scale;
          const l = Math.hypot(ax, az);
          if (l > half - 6) { ax *= (half - 6) / l; az *= (half - 6) / l; }
          ctx.fillStyle = p.state && p.state.dn ? '#ef4444' : p.color;
          ctx.beginPath();
          ctx.arc(ax, az, 3.2, 0, Math.PI * 2);
          ctx.fill();
          // 이름은 회전 없이 점 아래에 (회전 좌표를 화면 좌표로 변환해 나중에 그림)
          const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
          (this._mmLabels || (this._mmLabels = [])).push({ x: half + ax * cy - az * sy, y: half + ax * sy + az * cy, name: p.name || '대원', color: p.color });
        }
      }
      for (const a of this.allyManager.allies) {
        const ax = (a.group.position.x - this.playerPos.x) * scale;
        const az = (a.group.position.z - this.playerPos.z) * scale;
        if (Math.hypot(ax, az) > half - 4) continue;
        ctx.fillStyle = a.downed ? '#ef4444' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(ax, az, a.downed ? 3.8 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const e of this.enemyManager.enemies) {
        if (!e.alive) continue;
        const ex = (e.group.position.x - this.playerPos.x) * scale;
        const ez = (e.group.position.z - this.playerPos.z) * scale;
        if (Math.hypot(ex, ez) > half - 4) continue;
        const recentlyFired = (this.elapsedTime - e.lastFiredTime) < 2.2;
        ctx.fillStyle = (recentlyFired && e.role === 'akm') ? '#ff3b3b' : (e.mapColor || '#f59e0b');
        ctx.beginPath();
        ctx.arc(ex, ez, recentlyFired ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (this._mmLabels && this._mmLabels.length) {
        ctx.font = 'bold 9px "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (const L of this._mmLabels) {
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(0,0,0,0.85)';
          ctx.strokeText(L.name, L.x, L.y + 4);
          ctx.fillStyle = L.color || '#e0f2fe';
          ctx.fillText(L.name, L.x, L.y + 4);
        }
        this._mmLabels.length = 0;
      }

      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.lineTo(half - 16, half - 28);
      ctx.lineTo(half + 16, half - 28);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(half, half - 5);
      ctx.lineTo(half - 4, half + 4);
      ctx.lineTo(half + 4, half + 4);
      ctx.closePath();
      ctx.fill();
    }

    // 온라인 참가자: 방장의 시간에 맞춤 (처음 맞출 때는 낮/밤을 즉시 전환, 이후엔 자연스럽게 페이드)
    applyRoomClock(m) {
      const first = !this._clockSynced;
      this._clockSynced = true;
      this.dayNightTimer = m.dn;
      const night = !!m.nt;
      if (this.map.isNight !== night && this.mode !== 'story' && this.mode !== 'range') {
        this.map.setNightMode(night, first);
        if (!first) {
          this._addKillfeed(night ? '[기상] 해가 집니다 — 야간전 돌입!' : '[기상] 동이 틉니다 — 주간전으로 전환', 'supply');
        }
      }
      this.supplyManager.timer = m.sp;
      if (typeof m.w === 'number') this.wave = m.w;
      this.wavePauseTimer = m.wp || 0;
      if (typeof m.el === 'number') this.elapsedTime = m.el;
    }

    // 낮/밤: 웨이브와 무관하게 5분(300초)마다 전환 (노을/여명 ~7초 페이드)
    _updateDayNightCycle(dt) {
      // 온라인 참가자는 방장 시간으로 낮/밤이 바뀜 (타이머는 표시용으로만 흐름)
      if (this.net.inGame && !this.net.isHost) { this.dayNightTimer = Math.max(0, this.dayNightTimer - dt); return; }
      if (this.mode === 'outpost' || this.mode === 'backrooms') return; // 잿빛 전초기지: 낮/밤은 원정 · 습격이 정함 · 백룸: 정전
      this.dayNightTimer -= dt;
      if (this.dayNightTimer > 0) return;
      this.dayNightTimer = DAY_NIGHT_PERIOD;
      const toNight = !this.map.isNight;
      this.map.setNightMode(toNight);
      this._addKillfeed(
        toNight ? '[기상] 해가 집니다 — 야간전 돌입! 가로등 점등 ([N] 야간투시경)' : '[기상] 동이 틉니다 — 주간전으로 전환',
        'supply'
      );
      this._showBanner(toNight ? '🌙 야간 전환 — 다음 주간까지 5분' : '☀ 주간 전환 — 다음 야간까지 5분', 3.0);
    }

    _checkWaveProgression(dt) {
      if (this.mode === 'range' || this.mode === 'story' || this.mode === 'zapoc' || this.mode === 'outpost' || this.mode === 'backrooms' || this.playerDead) return;
      if (this.dday.active && this.dday.story) return; // 노르망디 스토리: 장(章) 전개로 진행
      if (this.net.inGame && !this.net.isHost) return; // 웨이브는 방장이 관리
      // NO automatic HP heal or ammo refill between waves!
      const aliveCount = this.enemyManager.aliveCount();
      const FINAL = window.UrbanFPS.FINAL_WAVE || 10;
      if (aliveCount === 0 && this.wavePauseTimer <= 0 && this.mode !== 'zombie' && this.wave >= FINAL) {
        // 마지막 웨이브(보스 포함) 전멸 → 작전 성공
        this.score += 5000;
        if (this.net.inGame) this.net.broadcast({ t: 'over', win: true });
        this.triggerGameOver(true);
        return;
      }
      if (aliveCount === 0 && this.wavePauseTimer <= 0) {
        // 웨이브 사이 10초 휴식 (보급·치료·재장전·건설 정비)
        // 좀비 모드는 쉬는 시간이 짧음 (6초)
        this.wavePauseTimer = this.mode === 'zombie' ? 6 : 10;
        this._breakSec = -1;
        this.score += 250 * this.wave;
        this._showBanner(`WAVE ${this.wave} CLEAR! — ${Math.round(this.wavePauseTimer)}초 휴식 (구급상자·탄약 확보, 재정비)`, 2.6);
        this.net.sendWave(this.wave, `WAVE ${this.wave} CLEAR! — 10초 휴식`);
      } else if (this.wavePauseTimer > 0) {
        this.wavePauseTimer -= dt;
        const sec = Math.ceil(this.wavePauseTimer);
        if (this.wavePauseTimer <= 7.4 && sec !== this._breakSec && sec > 0) {
          this._breakSec = sec;
          this._showBanner(`휴식 시간 — 다음 WAVE ${this.wave + 1}까지 ${sec}초`, 1.2);
          if (sec <= 3) this.audio.playCountdownBeep();
          if (this.net.inGame) this.net.sendWave(this.wave, `휴식 시간 — 다음 WAVE ${this.wave + 1}까지 ${sec}초`);
        }
        if (this.wavePauseTimer <= 0) {
          this.wave += 1;

          this.enemyManager.spawnWave(this.wave, this.playerPos);
          const count = this.enemyManager.aliveCount();
          const desc = this.mode === 'zombie'
            ? `감염자 ${count}명 접근${this.wave >= 2 ? ' · 거대 좀비 포함' : ''}`
            : this.mode === 'alien'
              ? `외계인 ${count}명 강하${this.wave === FINAL ? ' · ⚠ 최종 웨이브 — 외계 지휘관(보스) 출현!' : ''}`
              : this.wave === FINAL
                ? `⚠ 최종 웨이브 — ${({ iraq: '반군 사령관', normandy: '독일군 지휘관' })[this.map.theme] || '적 사령관'}(보스) 출현! 적 ${count}명`
                : this.map.theme === 'normandy' ? `독일군 ${count}명 반격 (소총수 · 저격수 · 대전차병)` : `적 ${count}명 출현 (AKM & SVD 저격수)`;
          this._showBanner(`WAVE ${this.wave} // ${desc}`, 2.8);
          this.net.sendWave(this.wave, `WAVE ${this.wave} // ${desc}`);
        }
      }
    }

    // ---------- 그래픽 품질 ----------
    // 컴퓨터 성능 추정: 그래픽카드 없이 CPU 로 그리는 중이면 낮음, 코어·메모리가 넉넉하면 높음
    _detectGfx() {
      try {
        const gl = this.renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
        if (/swiftshader|llvmpipe|software|basic render|microsoft basic/i.test(name)) return 'low';
        if (/intel/i.test(name) && !/arc/i.test(name)) return 'mid'; // 내장 그래픽
      } catch (e) { /* 정보 없음 */ }
      const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
      if (cores >= 8 && mem >= 8) return 'high';
      return cores >= 4 ? 'mid' : 'low';
    }

    _applyGfx(level, first = false) {
      this.gfxLevel = level;
      const dpr = window.devicePixelRatio || 1;
      // 좀비 아포칼립스(교외 맵): 낮음에서도 해상도를 깎지 않음 → 픽셀처럼 뭉개진 느낌 없이 선명하게
      const crisp = window.UrbanFPS.MAP_THEME === 'suburb';
      const pr = level === 'low' ? Math.min(dpr, 1) * (crisp ? 1 : 0.7) : level === 'mid' ? Math.min(dpr, 1) : Math.min(dpr, 2);
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      if (this.postfx) this.postfx.setSize(window.innerWidth, window.innerHeight);
      this.camera.far = level === 'low' ? 420 : level === 'mid' ? 540 : 650;
      this.camera.updateProjectionMatrix();
      if (this.map && this.map.setGfx) this.map.setGfx(level);
      // 낮음: 후처리(블룸 · 필름 효과)도 끔 — 체크박스로 다시 켤 수 있음
      if (level === 'low' && this.postfx && this.postfx.enabled) {
        this.postfx.setEnabled(false);
        const fx = document.getElementById('opt-postfx'); if (fx) fx.checked = false;
      }
      const names = { low: '낮음', mid: '보통', high: '높음' };
      const now = document.getElementById('gfx-now');
      if (now) now.textContent = this.gfxPref === 'auto' ? `(지금: ${names[level]})` : '';
      this._fpsAcc = { t: 0, n: 0, wait: first ? 6 : 3 };
    }

    // 초당 프레임 재기: FPS 표시 + 자동 모드에서 계속 끊기면 한 단계씩 낮춤 (다시 올리지는 않아 오락가락하지 않음)
    _trackFps(rawDt) {
      const a = this._fpsAcc || (this._fpsAcc = { t: 0, n: 0, wait: 6 });
      if (rawDt <= 0 || rawDt > 1) return; // 탭 전환 등
      a.t += rawDt; a.n++;
      if (a.t < 1) return;
      const fps = a.n / a.t;
      a.t = 0; a.n = 0;
      const meter = document.getElementById('fps-meter');
      if (meter && !meter.classList.contains('hidden')) meter.textContent = `${Math.round(fps)} FPS · ${{ low: '낮음', mid: '보통', high: '높음' }[this.gfxLevel]}`;
      if (this.state !== 'playing' || this.gfxPref !== 'auto') { a.slow = 0; return; }
      if (a.wait > 0) { a.wait--; return; } // 시작 직후 로딩 끊김은 무시
      a.slow = fps < 40 ? (a.slow || 0) + 1 : 0;
      if (a.slow >= 4 && this.gfxLevel !== 'low') {
        const next = this.gfxLevel === 'high' ? 'mid' : 'low';
        this._applyGfx(next);
        this._addKillfeed(`[그래픽] 끊김이 감지되어 품질을 '${next === 'mid' ? '보통' : '낮음'}'(으)로 낮췄습니다 (ESC → 그래픽 품질)`, 'supply');
      }
    }

    _loop(now) {
      requestAnimationFrame((t) => this._loop(t));
      this._trackFps((now - this.lastTime) / 1000);
      const dt = Math.max(0, Math.min(0.05, (now - this.lastTime) / 1000));
      this.lastTime = Math.max(this.lastTime, now);
      if (this.state !== 'playing' && this._pip) this._pip.ov.style.display = 'none'; // 메뉴 · 일시정지에선 배율 시야 숨김

      if (this.state === 'playing') {
        this.elapsedTime += dt;
        if (this.adrenalineTimer > 0) {
          this.adrenalineTimer -= dt;
          if (this.adrenalineHeal > 0 && !this.playerDowned) {
            const h = Math.min(this.adrenalineHeal, dt * 6);
            this.adrenalineHeal -= h;
            this.hp = Math.min(this.maxHp, this.hp + h);
          }
        }
        if (this.mode === 'range') {
          // 사격장: 예비탄 무한 (재장전은 직접)
          for (const wpn of this.weapons.weapons) wpn.reserve = wpn.reserveMax;
        }
        if (window.UrbanFPS.devTick) window.UrbanFPS.devTick(this); // 개발자 모드 (js/devmode.js)
        this.hitPulse = Math.max(0, this.hitPulse - dt * 2.5);
        const { weaponVis, isMoving, isSprinting } = this._updatePlayer(dt);
        if (this.zs && this.zs.active) this.zs.update(dt, isMoving, isSprinting);
        if (this.outpost && this.outpost.active) this.outpost.update(dt);
        if (this.backrooms && this.backrooms.active) this.backrooms.update(dt);
        this._firePlayerOrM2(dt);
        this._updateCasings(dt);
        this._updateAirstrikes(dt);
        this._updateDrums(dt);
        this.audio.updateListener(this.camera);
        if (this.vfx) {
          this.vfx.update(dt, this.camera.position);
          this.vfx.barrelWisps(dt, this._muzzleWorld());
        }
        this.range.update(dt, this.elapsedTime);
        if (this.range.updateCqbDummies && this.state === 'playing') this.range.updateCqbDummies(dt, this.camera.position, (dmg, pos) => this._onPlayerHit(dmg, pos));
        this.map.updateShadowFocus(this.playerPos);
        if (this.mothership) {
          this.mothership.rotation.y += dt * 0.02;
          this.mothership.userData.core.material.opacity = 0.6 + Math.sin(this.elapsedTime * 2) * 0.25;
        }

        this.throwables.update(
          dt,
          this.enemyManager,
          this.playerPos,
          (dmg, pos) => this._onPlayerHit(dmg, pos),
          (enemy) => {
            this.kills += 1;
            this.score += 120;
            this._creditPlayerKill(false);
            this._addKillfeed(`[수류탄] ${this._enemyTag(enemy)} 폭살`, 'headshot');
          }
        );

        this.allyManager.setNightGear(this.map.nightBlend > 0.55);
        const rescuer = this.allyManager.update(
          dt,
          this.playerPos,
          this.playerDowned,
          this.yaw,
          this.enemyManager,
          this.throwables,
          (ally, enemy) => {
            this.kills += 1;
            this.score += 75;
            this._addKillfeed(`[${ally.name}] ${this._enemyTag(enemy)} 제압`, 'ally');
          }
        );

        if (this.net.inGame && !this.net.isHost) {
          // 온라인 참가자: 방장 스냅샷으로 적을 표시만 (AI 계산 없음)
          this.enemyManager.updatePuppets(dt, this.playerPos);
        } else {
          // 방장/싱글: 적 AI가 원격 플레이어(대리 객체)도 함께 겨냥
          const targets = this.net.inGame ? this.allyManager.allies.concat(this.net.proxies()) : this.allyManager.allies;
          this.enemyManager.update(
            dt,
            this.playerPos,
            this.playerDowned,
            targets,
            this.throwables,
            (dmg, pos) => this._onPlayerHit(Math.max(1, Math.round(dmg * this.diff.dmg)), pos),
            (ally, dmg) => {
              const d = Math.max(1, Math.round(dmg * this.diff.dmg));
              if (ally.isRemote) { this.net.damageRemote(ally, d); return; }
              const newlyDowned = this.allyManager.damageAlly(ally, d);
              if (newlyDowned) {
                this._addKillfeed(`[경고] ${ally.name} 쓰러짐! [F] 7초 부활 필요`, 'headshot');
              }
            },
            this.elapsedTime,
            this.wave
          );
        }
        this.net.update(dt);

        this.supplyManager.update(dt, (info) => {
          const T = SUPPLY_TYPES[info.type];
          this._addKillfeed(`[보급품] 수송기 접근 — ${T.label} 투하 예정 (미니맵 녹색 표시)`, 'supply');
          this._showBanner(info.type === 'heavy' ? '중화기 보급 투하! (기관총 · 대량 탄약 · 공습 요청기)' : info.type === 'medical' ? '의무 보급 투하! (구급상자 · 방탄판 · 아드레날린)' : '일반 보급 투하! (총기 · 탄약 · 소모품)', 3.0);
        }, () => {
          this._addKillfeed('[보급품] 보급 상자 낙하산 전개!', 'supply');
        });

        this._handleInteractions(dt, rescuer);
        // 망치: 쓰러지거나 탑승 중이면 자동 해제, 아니면 설치 미리보기 갱신
        if (this.builder.active && (this.playerDowned || this.mountedM2)) this._exitBuild();
        if (this.builder.active) {
          if (this._uiOpen()) this.builder.ghost.visible = false;
          else this.builder.update(dt);
        }
        this.builder.animate(dt);
        if (this.melee.active && (this.playerDowned || this.mountedM2 || this.builder.active)) { this.melee.exit(); this._updateWeaponUI(); }
        this.melee.update(dt);
        if (this.fantasy) { if (this.fantasy.active && (this.mountedM2 || this.builder.active)) this.fantasy.exit(); this.fantasy.update(dt); }
        if (this.flame) this.flame.update(dt);
        if (this.binoc) {
          if (this.binoc.active && (this.playerDowned || this.mountedM2 || this.builder.active || this.grenadeView.active)) this._exitBinoc();
          this.binoc.update(dt);
        }
        this._updateGrenadeThrow(dt);
        this._updateSelfBody(dt);
        if (this.mode !== 'range' && this.mode !== 'story' && this.mode !== 'zapoc' && !(this.dday.active && this.dday.story)) this._updateDayNightCycle(dt);
        if (this.mode === 'story') this.campaign.update(dt);
        else if (this.dday.active) this.dday.update(dt);
        if (this.supplyCrate && (this.supplyCrate.collected || Math.hypot(this.supplyCrate.x - this.playerPos.x, this.supplyCrate.z - this.playerPos.z) > 5)) this.closeSupply(true);
        this.map.updateAtmosphere(dt);
        if (this.map.updateGrass) this.map.updateGrass(dt, this.playerPos);
        if (this.fullMapOpen) this._drawFullMap();
        this.map.updateNightStreetlights(this.playerPos);
        this._updateEffects(dt);
        this._checkWaveProgression(dt);
        this._updateHUD(dt, weaponVis, isMoving, isSprinting);
        if (this.zs && this.zs.active) this.zs.hud(dt);
      }

      const deathT = this.deathCam ? Math.min(1, this.deathCam.t / this.deathCam.dur) : (this.state === 'gameover' ? 1 : 0);
      // URG-I 레이저 · 플래시: 이 프레임의 카메라 · 총 위치가 다 정해진 뒤 계산 (빔이 지시기에서 떨어지지 않게)
      if (this.state === 'playing') this._updateUrgiTac();
      this.postfx.render(dt, {
        lowHp: this._lowHpK(),
        suppress: this.suppress || 0,
        death: this.playerDowned && !this.playerDead ? 0.25 : deathT,
        hitPulse: this.hitPulse
      });
      this._renderUrgiPip();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    if (typeof THREE === 'undefined') {
      alert('Three.js 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해주세요.');
      return;
    }
    window.UrbanFPS.game = new UrbanFPSGame();
  });
})();
