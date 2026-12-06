window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 노르망디 상륙작전 스토리 「오마하의 새벽」 (오리지널 시나리오)
//  브리핑 → 제1장 피의 해변 (상륙 · MG42 벙커) → 제2장 길을 열어라 (방갈로르 폭약 · 참호)
//  → 제3장 포대의 침묵 (해안포대 2곳 폭파) → 제4장 숲 속으로 (기관총 진지 2곳)
//  → 제5장 생트 마리 (마을 소탕 · 광장 사수) → 제6장 다리 (폭약 해체 · 제한 시간)
//  → 제7장 연료 보급창 (탱크 3기 폭파) → 제8장 레이더 기지 (발전기 폭파 · 문서 확보)
//  → 제9장 포병 진지 (곡사포 4문 폭파) → 제10장 샤토 점령 (정문 폭파 · 사령관 제거 · 깃발 게양) → 엔딩
//  분대원은 플레이어를 따라오지 않고 각 단계의 작전 지점으로 먼저 이동한다
//  온라인 협동은 연출 없이 기존 웨이브 규칙 (분위기 연출만 공통)
// =====================================================================
(function () {
  const V3 = THREE.Vector3;

  const SPEAKERS = {
    '정장': '#93c5fd',
    '중대장': '#38bdf8',
    'ALPHA-1': '#4ade80',
    'BRAVO-2': '#4ade80',
    'CHARLIE-3': '#4ade80',
    'DELTA-4': '#4ade80',
    'ECHO-5': '#4ade80',
    'FOXTROT-6': '#4ade80',
    'GOLF-7': '#4ade80',
    'HOTEL-8': '#4ade80',
    '함포 관측반': '#fbbf24',
    '마르셀 (레지스탕스)': '#c4b5fd',
    '독일군 무전': '#f87171'
  };

  const CHAPTERS = [
    { no: '제1장', title: '피의 해변', en: 'D-DAY · 1944. 6. 6. 06:30' },
    { no: '제2장', title: '길을 열어라', en: 'BREACH THE SEAWALL' },
    { no: '제3장', title: '포대의 침묵', en: 'SILENCE THE GUNS' },
    { no: '제4장', title: '숲 속으로', en: 'INTO THE WOODS' },
    { no: '제5장', title: '생트 마리', en: 'SAINTE-MARIE' },
    { no: '제6장', title: '다리', en: 'THE BRIDGE · H+4' },
    { no: '제7장', title: '연료 보급창', en: 'FUEL DEPOT' },
    { no: '제8장', title: '레이더 기지', en: 'RADAR STATION' },
    { no: '제9장', title: '포병 진지', en: 'THE GUNS' },
    { no: '제10장', title: '샤토 점령', en: 'TAKE THE CHATEAU' }
  ];

  const BRIEF = [
    '1944년 6월 6일 새벽, 연합군은 프랑스 노르망디 해안에 사상 최대의 상륙작전을 개시한다.',
    '당신의 분대가 맡은 곳은 오마하 해변의 한 구역. 밤새 몰아친 폭풍으로 바다는 거칠고, 사전 폭격은 해안 방어선을 거의 부수지 못했다.',
    '방파제를 따라 늘어선 MG42 벙커들, 출구를 막은 철조망, 절벽 위 해안포대가 상륙 부대를 기다리고 있다. 분대원 12명은 3명씩 네 척의 상륙정에 나눠 타고 넓게 흩어져 상륙한다.',
    '해변을 건너 출구를 열고 포대를 침묵시켜라. 그 뒤엔 해안 뒤 숲을 뚫고 내륙 마을 생트 마리를 확보한다.',
    '마을 북쪽 강 위의 돌다리는 독일군 기갑부대가 해안으로 내려오는 유일한 길이자, 우리가 내륙으로 들어갈 유일한 길이다. 적이 다리를 날리기 전에 확보하라.',
    '강 건너 보카주 지대에는 독일군 기지들이 흩어져 있다. 전차에 기름을 대는 연료 보급창, 해안을 감시하는 레이더 기지, 그리고 해변을 계속 포격하는 포병 진지. 현지 레지스탕스가 길을 안내할 것이다.',
    '최종 목표는 가장 깊숙한 곳의 샤토에 자리 잡은 독일군 지역 사령부. 사령관을 제거하고 샤토를 점령하면 이 구역의 방어 지휘 체계가 무너진다.',
    '보급은 없다. 야간투시경도 없다. 가진 탄약과 분대만 믿고 끝까지 침투하라.'
  ];
  // 상륙 전 병과 선택 (주무기 · 보조무기 · 권총 + 추가 장비)
  const NM_CLASSES = [
    { id: 'rifle', gear: 'M1941 야전 상의 · 클립 탄띠', name: '소총수', en: 'RIFLEMAN', loadout: ['garand', 'thompson', 'm1911'], desc: 'M1 개런드 + 톰슨 기관단총. 어느 거리에서나 무난한 기본 병과.', frag: 2, smoke: 2 },
    { id: 'assault', gear: '톰슨 탄창 주머니 · 수류탄 4개 멜빵', name: '돌격병', en: 'ASSAULT', loadout: ['thompson', 'm1carbine', 'm1911'], desc: '톰슨 + M1 카빈. 참호 · 마을 근접전용.', frag: 2, smoke: 2 },
    { id: 'auto', gear: 'StG44 탄창 주머니 (30발 6칸)', name: '자동소총수', en: 'AUTOMATIC RIFLE', loadout: ['stg44', 'm1carbine', 'm1911'], desc: '노획한 StG44 돌격소총. 연사 · 중거리 모두 무난한 화력 병과.', frag: 2, smoke: 2 },
    { id: 'mg', gear: '탄띠를 X자로 두름 · 탄약통', name: '기관총 사수', en: 'MACHINE GUNNER', loadout: ['bar', 'm1carbine', 'm1911'], desc: 'BAR 자동소총(양각대)으로 분대 화력 지원. MG42는 전장에서 주워 쓸 수 있다.', frag: 2, smoke: 3 },
    { id: 'sniper', gear: '삼베 길리슈트 · 두건 · 쌍안경', name: '저격수', en: 'SNIPER', loadout: ['m1903', 'm1carbine', 'm1911'], desc: 'M1903A4 저격소총(2.5배 조준경) + 카빈. [4] 쌍안경으로 적을 찾아 표시, [5] 망치. 벙커 사수 · 기관총좌 원거리 제거.', frag: 2, smoke: 3 },
    { id: 'flame', gear: 'M2-2 연료통 2개 + 질소통 · 방독면 · 방염 장갑', name: '화염방사병', en: 'FLAMETHROWER', loadout: ['m2flame', 'm1carbine', 'm1911'], desc: 'M2-2 화염방사기(약 20m). 벙커 · 참호 · 건물 안의 적을 불태우고, 불붙은 적은 계속 피해를 입는다. 연료는 보급되지 않으니 아껴 쓸 것.', frag: 2, smoke: 2 }
  ];
  window.UrbanFPS.NM_CLASSES = NM_CLASSES;
  window.UrbanFPS.nmClassId = (() => { try { return localStorage.getItem('urbanops-nmclass') || 'rifle'; } catch (e) { return 'rifle'; } })();
  window.UrbanFPS.nmClass = () => NM_CLASSES.find((c) => c.id === window.UrbanFPS.nmClassId) || NM_CLASSES[0];

  const STEPS = ['상륙 — MG42 벙커 제압', '방갈로르 폭약으로 해변 출구 개방 · 참호 소탕', '해안포대 2곳 폭파',
    '숲 속 기관총 진지 3곳 제압 · 참호선 돌파', '생트 마리 소탕 · 광장 사수', '다리 폭약 해체 (제한 시간)',
    '연료 보급창 — 연료 탱크 3기 폭파', '레이더 기지 — 발전기 폭파 · 암호 문서 확보', '포병 진지 — 곡사포 4문 폭파',
    '샤토 정문 폭파 · 독일군 사령관 제거 · 샤토 점령'];

  const RAMP_AT = 9.5;      // 시작 후 램프가 내려가기 시작하는 시각 (초)
  const RAMP_DUR = 1.15;
  const HOLD_TIME = 90;     // 제5장 마을 광장 방어 시간 (초)
  const BRIDGE_TIME = 240;  // 제6장 다리 폭파까지 남은 시간 (초)
  const ENEMY_MUL = 1.5;    // 스토리 적 병력 배율

  window.UrbanFPS.DDay = class DDay {
    constructor(game) {
      this.game = game;
      this.active = false;
      this.story = false;
      this.radioQueue = [];
      this.radioTimer = 0;
      this.objects = [];
      this.atmo = null;
      const $ = (id) => document.getElementById(id);
      this.dom = {
        panel: $('obj-panel'), chapter: $('obj-chapter'), text: $('obj-text'), sub: $('obj-sub'), clock: $('obj-clock'),
        pointer: $('obj-pointer'), pointerDist: $('obj-pointer-dist'),
        radio: $('radio-box'), radioWho: $('radio-who'), radioText: $('radio-text'),
        card: $('chapter-card'), cardNo: $('chapter-no'), cardTitle: $('chapter-title'), cardEn: $('chapter-en'),
        bossBar: $('boss-bar'), bossFill: $('boss-fill'), bossName: $('boss-name'),
        brief: $('dday-screen')
      };
      const go = $('btn-dday-go');
      if (go) go.addEventListener('click', () => this.begin());
    }

    // ---------------------------------------------------------------
    // 시작 / 정리
    // ---------------------------------------------------------------
    // 솔로: 브리핑 화면 → [상륙 개시] → begin()
    prepare() {
      const g = this.game;
      this.cleanup();
      this.ensureAtmosphere();
      g.map.setLandingRamp(0);
      if (g.map.resetBarricade) g.map.resetBarricade();
      g.enemyManager.mgHold = true;
      const intro = document.getElementById('dday-intro');
      if (intro) intro.innerHTML = BRIEF.map((p) => `<p>${p}</p>`).join('');
      const steps = document.getElementById('dday-steps');
      if (steps) steps.innerHTML = STEPS.map((s) => `<li>${s}</li>`).join('');
      const diff = document.getElementById('dday-diff');
      if (g.map.resetGate) g.map.resetGate();
      if (diff) diff.textContent = `난이도: ${g.diff.name} · ${STEPS.length}단계 작전 · 예상 플레이 60~90분 · 보급 없음`;
      this._renderClassPicker();
      if (this.dom.brief) this.dom.brief.classList.remove('hidden');
      g.dom.hud.classList.add('hidden');
      g.state = 'briefing';
      if (document.pointerLockElement) document.exitPointerLock();
    }

    // 병과 선택 카드
    _renderClassPicker() {
      const box = document.getElementById('dday-class');
      if (!box) return;
      const cur = window.UrbanFPS.nmClassId;
      const W = window.UrbanFPS.WEAPON_CATALOG;
      box.innerHTML = NM_CLASSES.map((c) => `
        <button class="nm-class${c.id === cur ? ' selected' : ''}" data-cls="${c.id}">
          <span class="nm-class-en">${c.en}</span>
          <strong>${c.name}</strong>
          <span class="nm-class-guns">${[...new Set(c.loadout)].map((id) => (W[id] && W[id].shortName) || id).join(' · ')}</span>
          <span class="nm-class-desc">${c.desc}</span>
          <span class="nm-class-gear">복장: ${c.gear}</span>
        </button>`).join('');
      this._classPreview(box, cur);
      box.querySelectorAll('.nm-class').forEach((b) => b.addEventListener('click', () => {
        window.UrbanFPS.nmClassId = b.dataset.cls;
        try { localStorage.setItem('urbanops-nmclass', b.dataset.cls); } catch (e) { /* 무시 */ }
        this._renderClassPicker();
      }));
    }

    // 브리핑 화면: 고른 병과 복장을 입은 병사 3D 미리보기 (천천히 회전)
    _classPreview(box, cls) {
      const g = this.game;
      if (!g.allyManager || !g.allyManager.buildSoldier) return;
      let wrap = document.getElementById('dday-class-pv');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'dday-class-pv';
        wrap.className = 'nm-class-pv';
        wrap.innerHTML = '<canvas width="300" height="330"></canvas><div class="nm-class-pv-cap"></div>';
        box.parentNode.insertBefore(wrap, box.nextSibling);
      }
      const c = NM_CLASSES.find((k) => k.id === cls) || NM_CLASSES[0];
      wrap.querySelector('.nm-class-pv-cap').innerHTML = `<b>${c.name}</b> · ${c.gear}`;
      if (!this._pv) {
        const cv = wrap.querySelector('canvas');
        let renderer;
        try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return; }
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        renderer.setSize(300, 330, false);
        const scene = new THREE.Scene();
        scene.add(new THREE.HemisphereLight(0xdfe6ee, 0x3a3326, 0.9));
        const sun = new THREE.DirectionalLight(0xfff0d8, 1.1);
        sun.position.set(2, 4, -3);
        scene.add(sun);
        const ground = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshStandardMaterial({ color: 0x3b3a2c, roughness: 1 }));
        ground.rotation.x = -Math.PI / 2;
        scene.add(ground);
        const cam = new THREE.PerspectiveCamera(30, 300 / 330, 0.1, 50);
        cam.position.set(0, 1.25, -4.3);
        cam.lookAt(0, 1.0, 0);
        const holder = new THREE.Group();
        holder.rotation.y = 0.5;
        scene.add(holder);
        this._pv = { renderer, scene, cam, holder, cls: null };
        const loop = () => {
          const pv = this._pv;
          if (!pv) return;
          const brief = this.dom.brief;
          if (!brief || brief.classList.contains('hidden')) { this._disposePreview(); return; }
          pv.holder.rotation.y += 0.008;
          pv.renderer.render(pv.scene, pv.cam);
          pv.raf = requestAnimationFrame(loop);
        };
        this._pv.raf = requestAnimationFrame(loop);
      }
      const pv = this._pv;
      if (pv.cls === cls) return;
      pv.cls = cls;
      while (pv.holder.children.length) pv.holder.remove(pv.holder.children[0]);
      const b = g.allyManager.buildSoldier(2, cls);
      b.iffTag.visible = false;
      b.healCross.visible = false;
      const prevCamo = window.UrbanFPS.sniperCamo;
      window.UrbanFPS.sniperCamo = cls === 'sniper';
      try {
        const w = window.UrbanFPS.buildWeaponMesh(c.loadout[0]);
        w.group.traverse((o) => { if (o.userData.fpOnly) o.visible = false; });
        g.allyManager.holdWeapon(b, w, c.loadout[0]);
      } catch (e) { /* 무시 */ }
      window.UrbanFPS.sniperCamo = prevCamo;
      pv.holder.add(b.group);
    }

    _disposePreview() {
      const pv = this._pv;
      if (!pv) return;
      this._pv = null;
      cancelAnimationFrame(pv.raf);
      try { pv.renderer.dispose(); pv.renderer.forceContextLoss(); } catch (e) { /* 무시 */ }
      const wrap = document.getElementById('dday-class-pv');
      if (wrap) wrap.remove();
    }

    // 고른 병과의 무장 지급
    _applyClass() {
      const g = this.game;
      const c = window.UrbanFPS.nmClass();
      const W = g.weapons;
      // 저격수: 저격총(기본 · 주운 것 모두)에 위장 도색 + 천 감기
      window.UrbanFPS.sniperCamo = c.id === 'sniper';
      W.weapons = c.loadout.map((id) => W.instantiateWeapon(id));
      W.currentIndex = 0;
      W.isAds = false;
      W.adsProgress = 0;
      W.reloading = false;
      W._attachCurrentMesh();
      // 시작 물품: 모든 병과 수류탄 2 · 구급상자 2
      g.fragCount = 2;
      g.smokeCount = c.smoke;
      if (g.bag) g.bag.medkits = 2;
      // 병과별 복장 (내려다보면 보이는 몸 · 수류탄 던질 때 소매)
      if (g._setSelfBody) g._setSelfBody(c.id);
      g._updateWeaponUI();
    }

    begin() {
      const g = this.game;
      this._applyClass();
      if (this.dom.brief) this.dom.brief.classList.add('hidden');
      g.dom.hud.classList.remove('hidden');
      g.state = 'playing';
      g.lastTime = performance.now();
      // 온라인: 방장이 스토리를 진행하고, 참가자는 방장의 진행을 그대로 따라감
      const n = g.net;
      this.start(false, !!(n && n.inGame && !n.isHost));
      g.renderer.domElement.requestPointerLock();
    }

    // 온라인 협동: 연출 없이 램프 · 출구가 열린 채 시작 (웨이브 규칙)
    start(online = false, mirror = false) {
      const g = this.game;
      this.cleanup();
      this.ensureAtmosphere();
      this.active = true;
      this.story = !online;
      this.mirror = !!mirror;
      this.t = 0;
      this.flags = {};
      this.objText = '';
      this.objTarget = null;
      this.shellTimer = 3;
      this.charges = [];
      g.enemyManager.onMG = (type, e, p) => this._onMG(type, e, p);
      const mb = g.map.nmMG42;
      this.mg = g.enemyManager.enemies.find((e) => e.role === 'mg42' && e.alive && (!mb || Math.hypot(e.group.position.x - mb.x, e.group.position.z - mb.z) < 2.5)) || null;
      this.mgSpotT = -99;
      this.mgSpotted = false;
      this.mgReloadSaid = 0;
      this.mgReadySaid = 0;
      this.dom.panel.classList.remove('hidden');
      this.dom.clock.classList.remove('urgent');
      if (online) {
        g.map.setLandingRamp(1);
        g.map.openBarricade && g.map.openBarricade();
        g.enemyManager.mgHold = false;
        this.chapter = 0;
        this.stage = 'beach';
        this._showCard(0);
        this._setObjective('해변을 건너 독일군 해안 방어선을 소탕하라', null);
        return;
      }
      g.map.setLandingRamp(0);
      if (g.map.resetBarricade) g.map.resetBarricade();
      if (g.map.resetGate) g.map.resetGate();
      g.enemyManager.mgHold = true;
      this.chapter = 0;
      this.stage = 'boat';
      this.mgSaid = new Set();
      // 분대원은 각자 다른 상륙정에서 대기
      const am = g.allyManager;
      if (am && am.teamHomes && am.setTeamRally) { am.setTeamRally(am.teamHomes); this._rallyKey = 'home'; }
      this._showCard(0);
      this._setObjective('상륙 대기 — 램프가 내려가면 해변으로 돌격하라', null);
      this.radio([
        ['정장', '해안까지 30초! 머리 숙여! 램프에서 떨어지지 마라!', 3.6],
        ['중대장', '램프 내려가면 곧장 뛴다! 해변에 멈추면 죽는다, 장애물에서 장애물로 이동해!', 4.6],
        ['DELTA-4', '…밤새 폭격했다더니, 저 벙커들 멀쩡하잖아.', 3.0],
        ['ALPHA-1', '입 다물고 총이나 젖지 않게 들어, 델타.', 2.6]
      ]);
    }

    cleanup() {
      const g = this.game;
      this.active = false;
      this.story = false;
      this.radioQueue = [];
      this.radioTimer = 0;
      for (const o of this.objects) g.scene.remove(o);
      this.objects = [];
      for (const f of this.fires || []) { try { g.vfx._removeFire(f); } catch (e) { /* */ } }
      this.fires = [];
      this.charges = [];
      this.boss = null;
      this.batteries = null;
      this.bridgeCharges = [];
      this.forestMGs = [];
      this.bridgeMG = null;
      this.baseMG = null;
      this.targets = [];
      this.onTargetsDone = null;
      this.flagAnim = null;
      this.chatter = null;
      this._rallyKey = null;
      this._forestAlive = null;
      this.mirror = false;
      this._netCharges = {};
      this.netIt = [];
      this._barOpen = false;
      this._gateOpen = false;
      this._rampV = null;
      this._rampSent = 0;
      this._mirrorGuns = true;
      this._stT = 0;
      if (g.allyManager && g.allyManager.rallyPoint) g.allyManager.setRallyPoint(null);
      if (g.enemyManager) { g.enemyManager.mgHold = false; g.enemyManager.onMG = null; }
      const campaignOn = g.campaign && g.campaign.active;
      if (!campaignOn) {
        for (const k of ['panel', 'pointer', 'radio', 'bossBar']) if (this.dom[k]) this.dom[k].classList.add('hidden');
      }
      if (this.dom.brief) this.dom.brief.classList.add('hidden');
    }

    // 스토리 진행으로 생긴 불 (재시작하면 꺼짐)
    // 지형 높이 (노르망디: 해변은 낮고 방파제 뒤는 높음)
    _ty(x, z) {
      const m = this.game.map;
      return m.terrainY ? m.terrainY(x, z) : 0;
    }

    // 포탄 · 폭약 폭발 (y 는 지면 기준 높이)
    _burst(p, water, listener) {
      this._emit({ e: 'burst', p: [p.x, p.y, p.z], w: !!water });
      p.y += this._ty(p.x, p.z);
      this.game.enemyManager.shellBurst(p, water, listener);
    }

    _fire(opts) {
      const g = this.game;
      this._emit({ e: 'fire', o: opts });
      if (!g.vfx) return;
      opts = { ...opts, y: (opts.y || 0) + this._ty(opts.x, opts.z) };
      try { this.fires.push(g.vfx._addFire(opts)); } catch (e) { /* vfx 미지원 */ }
    }

    _add(o) {
      this.game.scene.add(o);
      this.objects.push(o);
      return o;
    }

    radio(lines) {
      if (this.game.net && this.game.net.inGame) return; // 온라인: 팀원 · 무전 자막 없음
      for (const l of lines) this.radioQueue.push({ who: l[0], text: l[1], dur: l[2] || Math.max(3.0, l[1].length * 0.08) });
    }

    // 급한 무전: 대기열을 비우고 바로 끼어듦
    _urgent(who, text, dur) {
      this.radioQueue = [];
      this.radioTimer = 0;
      this.radio([[who, text, dur]]);
    }

    _setObjective(text, target) {
      this.objText = text;
      this.objTarget = target || null;
    }

    // ---------------------------------------------------------------
    // 온라인 협동: 방장이 스토리를 진행하고 참가자는 같은 장면을 재현 (mirror)
    // ---------------------------------------------------------------
    _isHostOnline() {
      const n = this.game.net;
      return !!(n && n.inGame && n.isHost && this.active && this.story && !this.mirror);
    }

    _emit(ev) {
      if (this._replaying || !this._isHostOnline()) return;
      this.game.net.broadcast({ t: 'dd', ...ev });
    }

    _anyPlayers() {
      const out = [this.game.playerPos];
      const n = this.game.net;
      if (n && n.inGame) for (const pr of n.proxies()) if (pr.group && !pr.downed) out.push(pr.group.position);
      return out;
    }

    // 지금 [F] 로 할 수 있는 일 목록 (id 는 방장 · 참가자 공통)
    _interactables() {
      const g = this.game;
      const list = [];
      const w = g.map.nmBarricade;
      if (this.stage === 'toWire' && w) {
        list.push({ id: 'wire', x: w.x, z: w.z + 1.4, r: 3.2, text: '방갈로르 폭약 밀어 넣기', hold: 3, done: () => {
          this.stage = 'fuse';
          const pipe = this._add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 8).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4b4f3a, roughness: 0.7 })));
          pipe.position.set(w.x, 0.25 + this._ty(w.x, w.z), w.z + 0.2);
          this.charges.push({ mesh: this._chargeMesh(w.x + 3.1, 0.3, w.z + 0.6), t: 5, onBoom: () => this._bangaloreBlow() });
          this._urgent('CHARLIE-3', '점화했다! 물러서! 5초!', 2.4);
          this._setObjective('방갈로르 폭약 점화 — 물러서라!', null);
        } });
      } else if (this.stage === 'guns') {
        (this.batteries || []).forEach((b, i) => { if (!b.planted) list.push({ id: 'bat' + i, x: b.plant.x, z: b.plant.z, r: 3.0, text: '해안포 포미에 폭약 설치', hold: 4, done: () => this._plantBattery(b) }); });
      } else if (this.stage === 'bridge') {
        (this.bridgeCharges || []).forEach((c, i) => { if (!c.defused) list.push({ id: 'brg' + i, x: c.x, z: c.z, r: 2.6, text: '다리 폭약 해체', hold: 3, done: () => this._defuse(c) }); });
      } else if (this.stage === 'toGate') {
        const C = g.map.nmChateau;
        if (C) list.push({ id: 'gate', x: C.gate.x, z: C.gate.z + 1.6, r: 3.2, text: '정문에 폭약 설치', hold: 3, done: () => {
          this.stage = 'gateFuse';
          this.charges.push({ mesh: this._chargeMesh(C.gate.x + 0.8, 1.0, C.gate.z + 0.45), t: 5, onBoom: () => { this._clearCharges(); this._gateBlow(); } });
          this._urgent('CHARLIE-3', '정문 폭약 설치! 5초! 벽 뒤로!', 2.4);
          this._setObjective('정문 폭약 점화 — 물러서라!', null);
        } });
      } else if (this.stage === 'fuel' || this.stage === 'radar' || this.stage === 'arty') {
        (this.targets || []).forEach((t, i) => { if (!t.planted) list.push({ id: 'tgt' + i, x: t.plant.x, z: t.plant.z, r: 3.0, text: t.verb, hold: 3, done: () => this._plantTarget(t, t.kind === 'tank' ? 10 : 8) }); });
      } else if (this.stage === 'docs') {
        const R = g.map.nmBases.radar;
        list.push({ id: 'docs', x: R.docs.x, z: R.docs.z, r: 2.8, text: '암호 문서 · 작전 지도 챙기기', hold: 2.5, done: () => this._docsTaken() });
      } else if (this.stage === 'capture') {
        const C = g.map.nmChateau;
        list.push({ id: 'flag', x: C.flag.x, z: C.flag.z, r: 3.2, text: '성조기 게양', hold: 5, done: () => this._raiseFlag() });
      }
      return list;
    }

    // 방장: 참가자에게 현재 상태 전체를 주기적으로 보냄 (늦게 들어온 사람 · 놓친 이벤트 보정)
    _netState() {
      const g = this.game;
      const gunsAlive = !this.batteries || this.batteries.some((b) => !b.destroyed);
      g.net.broadcast({
        t: 'dd', e: 'st', ch: this.chapter, sg: this.stage, ot: this.objText, tg: this.objTarget, tt: this.t,
        rp: this._rampV == null ? (this.stage === 'boat' ? 0 : 1) : this._rampV, bar: !!this._barOpen, gate: !!this._gateOpen, gun: gunsAlive,
        it: this._interactables().map((q) => ({ id: q.id, x: q.x, z: q.z, r: q.r, text: q.text, hold: q.hold })),
        ch2: Object.entries(this._netCharges || {}).map(([id, c]) => [id, c.p[0], c.p[1], c.p[2], c.abs ? 1 : 0]),
        flag: !!this.flagAnim, boss: this.boss && this.boss.alive ? [this.boss.hp, this.boss.maxHp] : null
      });
    }

    // 수신 (방장 · 참가자 공통 진입점)
    onNet(m) {
      const g = this.game;
      if (g.net.isHost) {
        // 참가자가 [F] 로 끝낸 상호작용
        if (m.e === 'act' && this.active && this.story && !this.mirror) {
          const q = this._interactables().find((k) => k.id === m.id);
          if (q) q.done();
        }
        return;
      }
      if (!this.active || !this.mirror) return;
      this._replaying = true;
      try {
        switch (m.e) {
          case 'st': {
            this.chapter = m.ch; this.stage = m.sg; this.t = m.tt;
            this._setObjective(m.ot, m.tg);
            this.netIt = m.it || [];
            this._mirrorGuns = m.gun;
            if (m.rp != null && m.rp !== this._rampV) { this._rampV = m.rp; g.map.setLandingRamp(m.rp); }
            if (m.bar && !this._barOpen) { this._barOpen = true; g.map.openBarricade(true); }
            if (m.gate && !this._gateOpen) { this._gateOpen = true; if (g.map.openGate) g.map.openGate(); }
            // 폭약: 없는 것은 만들고, 사라진 것은 지움
            const want = new Set();
            for (const [id, x, y, z, abs] of m.ch2 || []) { want.add(String(id)); if (!this._netCharges[id]) this._mirrorCharge(id, x, y, z, !!abs); }
            for (const id of Object.keys(this._netCharges)) if (!want.has(id)) this._mirrorUncharge(id);
            if (m.flag && !this.flagAnim) this._flagVisual();
            if (this.dom.bossBar) {
              this.dom.bossBar.classList.toggle('hidden', !m.boss);
              if (m.boss && this.dom.bossFill) this.dom.bossFill.style.width = `${Math.max(0, (m.boss[0] / m.boss[1]) * 100)}%`;
            }
            break;
          }
          case 'burst': {
            const p = new V3(m.p[0], m.p[1], m.p[2]);
            this._burst(p, m.w, g.playerPos);
            const d = Math.hypot(p.x - g.playerPos.x, p.z - g.playerPos.z);
            if (d < 40) g.shake = Math.max(g.shake || 0, 1.1 * (1 - d / 40));
            break;
          }
          case 'fire': this._fire(m.o); break;
          case 'card': this._showCard(m.i); break;
          case 'flash': this._flash(new V3(m.p[0], m.p[1], m.p[2])); break;
          case 'chg': this._mirrorCharge(m.id, m.p[0], m.p[1], m.p[2], m.abs); break;
          case 'unchg': this._mirrorUncharge(m.id); break;
          case 'ramp': this._rampV = m.v; g.map.setLandingRamp(m.v); break;
          case 'bar': if (!this._barOpen) { this._barOpen = true; g.map.openBarricade(true); } break;
          case 'gate': if (!this._gateOpen) { this._gateOpen = true; if (g.map.openGate) g.map.openGate(); } break;
          case 'tilt': {
            const B = g.map.nmBases && g.map.nmBases[m.base];
            const arr = B && (m.base === 'fuel' ? B.tanks : m.base === 'arty' ? B.guns : [B.gen]);
            const t = arr && arr[m.i];
            if (t && t.group) { t.group.rotation.z = 0.25; t.group.rotation.x = -0.12; t.group.position.y -= 0.25; }
            break;
          }
          case 'blast': {
            const p = g.playerPos;
            const d = Math.hypot(p.x - m.p[0], p.z - m.p[2]);
            if (d < m.r && !g.playerDowned) g._onPlayerHit(Math.round(m.b * (1 - d / (m.r + 0.5))) + 5, new V3(m.p[0], m.p[1], m.p[2]));
            break;
          }
          case 'banner': g._showBanner(m.s, m.d || 2.4); if (m.pts) g.score += m.pts; break;
          case 'flag': if (!this.flagAnim) this._flagVisual(); break;
          case 'over': {
            g.triggerGameOver(!!m.win);
            if (g.dom.gameoverTitle && m.title) g.dom.gameoverTitle.textContent = m.title;
            const reason = document.getElementById('go-reason');
            if (reason && m.reason) { reason.classList.remove('hidden'); reason.textContent = m.reason; }
            break;
          }
          default: break;
        }
      } finally { this._replaying = false; }
    }

    _mirrorCharge(id, x, y, z, abs) {
      if (this._netCharges[id]) return;
      const mesh = this._chargeMesh(x, y, z, abs);
      this._netCharges[id] = { mesh, p: [x, y, z], abs };
    }

    _mirrorUncharge(id) {
      const c = this._netCharges[id];
      if (!c) return;
      this.game.scene.remove(c.mesh);
      this.objects = this.objects.filter((o) => o !== c.mesh);
      delete this._netCharges[id];
    }

    // 폭약 메시 제거 (방장: 참가자에게도 알림)
    _removeCharge(mesh) {
      this.game.scene.remove(mesh);
      this.objects = this.objects.filter((o) => o !== mesh);
      const id = mesh.userData.netId;
      if (id != null && this._netCharges) { delete this._netCharges[id]; this._emit({ e: 'unchg', id }); }
    }

    // 장 제목 카드는 표시하지 않음 (요청: 화면 위 「제N장」 문구 제거)
    _showCard(i) {
      this._emit({ e: 'card', i });
      if (!this.showCards) return;
      const d = this.dom;
      const c = CHAPTERS[i];
      if (!d.card || !c) return;
      d.cardNo.textContent = c.no;
      d.cardTitle.textContent = c.title;
      d.cardEn.textContent = c.en;
      d.card.classList.remove('hidden', 'show');
      void d.card.offsetWidth;
      d.card.classList.add('show');
      clearTimeout(this._cardT);
      this._cardT = setTimeout(() => d.card.classList.add('hidden'), 4400);
    }

    _spawn(x, z, n, opts = {}) {
      const g = this.game;
      if (!opts.exact) n = Math.max(1, Math.round(n * ENEMY_MUL));
      return g.enemyManager.spawnGroupNear(x, z, n, { wave: 1 + Math.floor(this.chapter / 2), avoid: g.playerPos, avoidDist: opts.avoidDist || 26, ...opts });
    }

    // ---------------------------------------------------------------
    // 분위기: 비 · 먹구름 · 폭격기 편대 · 밀려오는 파도 · 불타는 잔해
    // ---------------------------------------------------------------
    ensureAtmosphere() {
      const g = this.game;
      if (this.atmo && this.atmo.map === g.map) return;
      const scene = g.scene;
      const A = { map: g.map, objs: [] };
      const keep = (o) => { scene.add(o); A.objs.push(o); return o; };

      // 비: 카메라를 따라다니는 빗줄기
      const RN = 1600;
      const rp = new Float32Array(RN * 6);
      const rs = [];
      for (let i = 0; i < RN; i++) rs.push({ x: (Math.random() - 0.5) * 70, y: Math.random() * 36, z: (Math.random() - 0.5) * 70, v: 22 + Math.random() * 8 });
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
      A.rain = keep(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xb8c2c8, transparent: true, opacity: 0.32, depthWrite: false })));
      A.rain.frustumCulled = false;
      A.rainState = rs;

      // 먹구름 층 (천천히 흘러감)
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'rgba(0,0,0,0)';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 160; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const r = 30 + Math.random() * 90;
        const v = 28 + Math.random() * 34;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(${v},${v + 3},${v + 6},0.7)`);
        gr.addColorStop(1, `rgba(${v},${v + 4},${v + 8},0)`);
        ctx.fillStyle = gr;
        for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill(); }
      }
      const ct = new THREE.CanvasTexture(c);
      ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
      ct.repeat.set(3, 3);
      // 가장자리로 갈수록 투명 (구름판 끝이 수평선에 선으로 보이지 않게): 정점 알파
      const cg = new THREE.PlaneGeometry(1400, 1400, 24, 24);
      const cp = cg.attributes.position;
      const cc = new Float32Array(cp.count * 4);
      for (let i = 0; i < cp.count; i++) {
        const r = Math.hypot(cp.getX(i), cp.getY(i)) / 700;
        cc[i * 4] = cc[i * 4 + 1] = cc[i * 4 + 2] = 1;
        cc[i * 4 + 3] = Math.max(0, Math.min(1, (1 - r) / 0.55));
      }
      cg.setAttribute('color', new THREE.BufferAttribute(cc, 4));
      const cloud = keep(new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: ct, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.85, fog: false })));
      cloud.rotation.x = Math.PI / 2;
      cloud.position.y = 105;
      A.cloud = cloud;

      // 폭격기 편대 (바다에서 내륙으로)
      const planeMat = new THREE.MeshStandardMaterial({ color: 0x3c4246, roughness: 0.8, metalness: 0.2 });
      const mkPlane = () => {
        const p = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.6, 17, 8).rotateX(Math.PI / 2), planeMat);
        p.add(body);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(31, 0.35, 3.2), planeMat);
        wing.position.set(0, 0.2, -1.5);
        p.add(wing);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 2), planeMat);
        tail.position.set(0, 0.5, 7.4);
        p.add(tail);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 2.4), planeMat);
        fin.position.set(0, 1.9, 7.6);
        p.add(fin);
        for (const ex of [-9, -4.6, 4.6, 9]) {
          const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 3, 8).rotateX(Math.PI / 2), planeMat);
          eng.position.set(ex, 0.05, -2.4);
          p.add(eng);
        }
        return p;
      };
      A.flights = [];
      for (let f = 0; f < 3; f++) {
        const grp = keep(new THREE.Group());
        const slots = [[0, 0], [-26, 22], [26, 22], [-52, 44], [52, 44]];
        for (const [sx, sz] of slots) {
          const p = mkPlane();
          p.position.set(sx, (Math.random() - 0.5) * 4, sz);
          grp.add(p);
        }
        A.flights.push({ grp, reset: (first) => {
          grp.position.set((Math.random() - 0.5) * 300, 125 + Math.random() * 30, first ? 200 - f * 350 : 760 + Math.random() * 200);
          grp.userData.v = 48 + Math.random() * 10;
        } });
      }
      A.flights.forEach((fl) => fl.reset(true));

      // 밀려오는 파도 거품 (물가 쪽으로 다가오며 사라짐)
      A.waves = [];
      for (let i = 0; i < 5; i++) {
        const m = keep(new THREE.Mesh(new THREE.PlaneGeometry(1600, 1.6), new THREE.MeshBasicMaterial({ color: 0xe4e8e6, transparent: true, opacity: 0, depthWrite: false })));
        m.rotation.x = -Math.PI / 2;
        A.waves.push({ m, ph: i / 5 });
      }

      // 불타는 잔해 · 벙커 (맵이 바뀔 때만 한 번)
      if (!g.map.nmFires && g.vfx) {
        g.map.nmFires = true;
        const fires = [[-58, 1.2, 82, 1.4], [96, 1.2, 78, 1.3], [-24, 1.2, 128, 1.4], [62, 1.0, 110, 1.1], [-64, 1.2, 118, 1.0], [104, 1.2, 122, 1.0],
          [-120, 3.9, 26, 1.2], [70, 3.9, 32, 1.1], [-90, 0.4, 50, 1.0], [40, 0.4, 48, 0.9], [118, 0.3, 140, 0.9], [-130, 0.3, 96, 0.9]];
        for (const [x, y, z, s] of fires) {
          try { g.vfx._addFire({ x, y: y + this._ty(x, z), z, size: s, smoke: true, dark: true, ground: y < 0.5 }); } catch (e) { /* vfx 미지원 */ }
        }
      }
      this.atmo = A;
    }

    _updateAtmosphere(dt) {
      const A = this.atmo;
      if (!A) return;
      const cam = this.game.camera.position;
      // 비
      const arr = A.rain.geometry.attributes.position.array;
      const wx = 3.2;
      for (let i = 0; i < A.rainState.length; i++) {
        const r = A.rainState[i];
        r.y -= r.v * dt;
        r.x += wx * dt;
        if (r.y < -2 || r.x > 35) { r.y = 30 + Math.random() * 6; r.x = (Math.random() - 0.5) * 70; r.z = (Math.random() - 0.5) * 70; }
        const k = i * 6;
        const x = cam.x + r.x;
        const y = cam.y + r.y - 12;
        const z = cam.z + r.z;
        arr[k] = x; arr[k + 1] = y; arr[k + 2] = z;
        arr[k + 3] = x - wx * 0.035; arr[k + 4] = y + r.v * 0.035; arr[k + 5] = z;
      }
      A.rain.geometry.attributes.position.needsUpdate = true;
      // 구름
      A.cloud.position.x = cam.x;
      A.cloud.position.z = cam.z;
      A.cloud.material.map.offset.x += dt * 0.0025;
      A.cloud.material.map.offset.y -= dt * 0.0012;
      // 편대
      for (const fl of A.flights) {
        fl.grp.position.z -= fl.grp.userData.v * dt;
        if (fl.grp.position.z < -1700) fl.reset(false);
      }
      // 파도: z 205 → 164 로 다가오며 밝아졌다가 부서짐
      for (const w of A.waves) {
        w.ph = (w.ph + dt / 9) % 1;
        w.m.position.set(cam.x, 0.37, 205 - w.ph * 41);
        w.m.scale.y = 1 + w.ph * 1.5;
        w.m.material.opacity = Math.sin(w.ph * Math.PI) * 0.55;
      }
    }

    // ---------------------------------------------------------------
    // MG42 사수 이벤트 (enemy.js 에서 호출)
    // ---------------------------------------------------------------
    _onMG(type, e, p) {
      if (!this.active) return;
      const g = this.game;
      if (type === 'impact' && p) {
        if (g._spawnDust) g._spawnDust(p, null, p.z > 163 ? 0xcfd8da : 0xb3a78a);
        return;
      }
      if (!this.story) return;
      // 전투 중 분대원 외침(MG42다 · 지금 뛰어 · 엎드려 등)은 하지 않음 — 목표 · 배너만
      if (type === 'spot') {
        if (e === this.mg && this.chapter === 0 && !this.mgSpotted) {
          this.mgSpotted = true;
          this._mgObjective();
        }
      }
    }

    _mgObjective() {
      const b = this.game.map.nmMG42;
      this._setObjective('MG42 벙커를 제압하라 — 사수 사살 또는 총안구에 수류탄', b ? { x: b.x, y: 1.2, z: b.z + 1 } : null);
    }

    // 분대 작전 지점 (플레이어를 따라오지 않고 먼저 이동). 같은 key 면 다시 계산하지 않음
    //  spread: 조(2명씩)별 목표를 좌우로 벌리는 간격 (m) → 분대가 한곳으로 몰리지 않고 넓게 전개
    _rally(x, z, key, spread = 0) {
      const am = this.game.allyManager;
      if (!am || !this.story) return;
      const k = key || `${Math.round(x)},${Math.round(z)}`;
      if (this._rallyKey === k) return;
      this._rallyKey = k;
      const m = this.game.map;
      const free = (px, pz) => {
        const B = m.bounds;
        if (B) px = Math.max(B.minX + 8, Math.min(B.maxX - 8, px));
        if (!m.isNavFree || m.isNavFree(px, pz)) return { x: px, z: pz };
        for (let r = 2; r <= 16; r += 2) {
          for (let a = 0; a < 8; a++) {
            const nx = px + Math.cos(a * Math.PI / 4) * r;
            const nz = pz + Math.sin(a * Math.PI / 4) * r;
            if (m.isNavFree(nx, nz)) return { x: nx, z: nz };
          }
        }
        return { x: px, z: pz };
      };
      const n = am.teamCount ? am.teamCount() : 1;
      if (n <= 1 || !am.setTeamRally) { am.setRallyPoint(free(x, z)); return; }
      const pts = [];
      for (let i = 0; i < n; i++) pts.push(free(x + (i - (n - 1) / 2) * spread, z + (spread > 10 ? (i % 2 ? 4 : -4) : 0)));
      am.setTeamRally(pts);
    }

    _scoreBanner(text, pts, dur = 2.4) {
      this._emit({ e: 'banner', s: `${text} +${pts}`, pts, d: dur });
      const g = this.game;
      g.score += pts;
      g._showBanner(`${text} +${pts}`, dur);
    }

    _timeStr(s) {
      s = Math.max(0, Math.ceil(s));
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }

    // ---------------------------------------------------------------
    // 제1장 피의 해변 · 제2장 길을 열어라
    // ---------------------------------------------------------------
    _toBeach() {
      this.stage = 'beach';
      this.beachT = this.t;
      this._rally(0, 67, 'beach', 34);
      if (this.mg && this.mg.alive) this._setObjective('해변을 건너라 — 방파제까지 전진', { x: 0, y: 0, z: 62 });
      else this._startChapter2(true);
    }

    _startChapter2(silent = false) {
      const g = this.game;
      this.chapter = 1;
      this.stage = 'toWire';
      if (!silent) {
        this._urgent('중대장', 'MG42 침묵! 잘했다! 이제 해변에서 빠져나간다!', 3.6);
        this._scoreBanner('MG42 벙커 제압!', 1500);
        const b = g.map.nmMG42;
        if (b) this._fire({ x: b.x, y: 3.3, z: b.z - 1.5, size: 1.1, smoke: true, dark: true });
      }
      setTimeout(() => { if (this.active && this.chapter === 1) this._showCard(1); }, silent ? 0 : 3800);
      this.radio([
        ['중대장', '가운데 출구가 철조망으로 막혀 있다. 방갈로르 폭약을 밀어 넣고 날려버려!', 4.4],
        ['CHARLIE-3', '폭약통은 내가 끌고 왔습니다. 설치는 분대장님이 하십쇼, 방파제에서 엄호하겠습니다!', 4.0]
      ]);
      const w = g.map.nmBarricade;
      this._rally(0, 67, 'wire', 22);
      this._setObjective('가운데 출구의 철조망에 방갈로르 폭약 설치', w ? { x: w.x, y: 0, z: w.z + 1.6 } : null);
    }

    _bangaloreBlow() {
      const g = this.game;
      const w = g.map.nmBarricade;
      if (!w) return;
      const at = new V3(w.x, 0.6, w.z);
      this._burst(at, false, g.playerPos);
      for (let k = 0; k < 4; k++) setTimeout(() => this.active && this._burst(new V3(w.x - 4 + k * 2.6, 0.4, w.z + (Math.random() - 0.5)), false, g.playerPos), 60 + k * 70);
      g.shake = Math.max(g.shake || 0, 1.0);
      this._blastDamage(at, 7, 85);
      g.map.openBarricade(true); // 가운데 출구만 개방 (옆 출구는 계속 봉쇄)
      this._barOpen = true;
      this._emit({ e: 'bar' });
      this._clearCharges();
      this.stage = 'trench';
      this._urgent('중대장', '출구 개방! 전원 돌파! 참호선이 몇 겹이다, 하나씩 정리해!', 3.6);
      this.trenchGroup = this._spawn(0, 24, 10, { minD: 2, maxD: 24, hold: true, avoidDist: 16, roles: ['akm', 'akm', 'akm', 'rpg', 'akm', 'svd', 'akm', 'akm', 'rpg', 'akm'] });
      this._rally(0, 46, 'trench', 24);
      this._setObjective('참호의 독일군 소탕', { x: 0, y: 0, z: 30 });
    }

    // ---------------------------------------------------------------
    // 제3장 포대의 침묵
    // ---------------------------------------------------------------
    _startChapter3() {
      const g = this.game;
      this.chapter = 2;
      this.stage = 'guns';
      this._showCard(2);
      this.batteries = (g.map.nmBatteries || []).map((b) => ({ ...b, planted: false, destroyed: false }));
      this.radio([
        ['함포 관측반', '양쪽 절벽의 해안포대가 상륙정을 계속 두들기고 있다. 함포로는 각도가 안 나온다!', 4.6],
        ['중대장', '우리가 직접 들어가 폭파한다. 분대가 먼저 가서 입구를 잡는다. 포미(砲尾)에 폭약 설치하고 바로 빠져나와!', 4.6],
        ['DELTA-4', '양쪽 다요? …알겠습니다, 알겠어요.', 2.6]
      ]);
      for (const b of this.batteries) this._spawn(b.x, b.z - 9, 5, { minD: 3, maxD: 16, hold: true, avoidDist: 30, roles: ['akm', 'akm', 'svd', 'akm', 'rpg'] });
      this._gunsObjective();
    }

    _gunsObjective() {
      const left = this.batteries.filter((b) => !b.destroyed);
      const done = this.batteries.length - left.length;
      const p = this.game.playerPos;
      const next = left.filter((b) => !b.planted).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      this._setObjective(`해안포대 폭파 (${done}/${this.batteries.length}) — 포대 안 포미에 폭약 설치`, next ? { x: next.plant.x, y: 0.5, z: next.plant.z } : null);
      if (next) this._rally(next.x + (next.x < 0 ? 13 : -13), next.z + 4, `gun${next.x}`, 8);
    }

    _plantBattery(b) {
      const g = this.game;
      b.planted = true;
      const charge = this._chargeMesh(b.plant.x, 1.1, b.plant.z + 0.4);
      this.charges.push({ mesh: charge, t: 8, onBoom: () => this._batteryBoom(b) });
      this._urgent('중대장', '폭약 설치 확인! 8초! 벙커에서 나가!', 3.0);
      g.audio.playPickupChime && g.audio.playPickupChime();
      this._gunsObjective();
    }

    _batteryBoom(b) {
      const g = this.game;
      b.destroyed = true;
      const at = new V3(b.x, 1.6, b.z + 2.5);
      this._burst(at, false, g.playerPos);
      for (let k = 0; k < 3; k++) setTimeout(() => this.active && this._burst(new V3(b.x + (Math.random() - 0.5) * 8, 2 + Math.random() * 2, b.z + (Math.random() - 0.5) * 6), false, g.playerPos), 120 + k * 160);
      g.shake = Math.max(g.shake || 0, 1.1);
      this._blastDamage(at, 10, 95);
      this._fire({ x: b.x, y: 3.9, z: b.z, size: 1.8, smoke: true, dark: true });
      this._fire({ x: b.x + 3, y: 0.2, z: b.z + 7, size: 1.2, smoke: true, dark: true, ground: true });
      const left = this.batteries.filter((q) => !q.destroyed).length;
      if (left > 0) {
        this._scoreBanner(`해안포대 파괴! (${this.batteries.length - left}/${this.batteries.length})`, 1000);
        this._urgent('함포 관측반', '포대 하나 침묵 확인! 나머지 하나도 부탁한다!', 3.4);
        this._gunsObjective();
      } else {
        this._scoreBanner('해안포대 모두 파괴!', 1000, 2.6);
        this._urgent('함포 관측반', '해안포 전부 침묵! 상륙정들이 해변에 닿기 시작했다. 고맙다, 보병!', 4.0);
        this._rally(0, -40, 'forestEdge', 30);
        setTimeout(() => { if (this.active && this.chapter === 2) this._startForest(); }, 4200);
      }
    }

    // ---------------------------------------------------------------
    // 제4장 숲 속으로
    // ---------------------------------------------------------------
    _startForest() {
      const g = this.game;
      const m = g.map;
      this.chapter = 3;
      this.stage = 'forest';
      this._showCard(3);
      this.forestMGs = [];
      for (const s of m.nmForestMGs || []) {
        const e = g.enemyManager.spawnMG42(s);
        if (e) this.forestMGs.push(e);
      }
      this.forestTotal = this.forestMGs.length;
      // 숲 가장자리 참호 · 빈터 · 여우굴에 흩어진 독일군
      this._spawn(0, -46, 6, { minD: 2, maxD: 34, hold: true, avoidDist: 30, roles: ['akm', 'akm', 'rpg', 'akm', 'svd', 'akm'] });
      const spots = (m.nmForestSpots || []).filter((s) => s.z < -60 && s.z > -225).sort(() => Math.random() - 0.5).slice(0, 9);
      for (const s of spots) this._spawn(s.x, s.z, 3, { minD: 0, maxD: 10, hold: true, avoidDist: 40, roles: ['akm', 'akm', 'svd'] });
      this._spawn(0, -228, 5, { minD: 2, maxD: 30, hold: true, avoidDist: 40, roles: ['akm', 'rpg', 'akm', 'akm', 'svd'] });
      // 땅을 판 참호 속 독일군
      const tr = (m.nmForestTrenchSpots || []).filter((p) => p.z < -60 && p.z > -200 && Math.abs(p.x) < 200).sort(() => Math.random() - 0.5).slice(0, 9);
      for (const p of tr) this._spawn(p.x, p.z, 2, { minD: 0, maxD: 4, hold: true, avoidDist: 40, roles: ['akm', 'svd'] });
      this.radio([
        ['중대장', '해안 뒤는 숲이다. 공수부대가 밤새 떨어졌다는데, 무전이 전부 끊겼다.', 4.2],
        ['ALPHA-1', '숲길 양쪽에 기관총 진지가 있다는 정찰 보고입니다. 길로 가면 다 죽습니다.', 4.0],
        ['중대장', '나무 사이로 간다. 기관총 둥지를 부수고 숲 북쪽 끝에서 집결한다.', 4.0],
        ['BRAVO-2', '숲 속에 참호를 몇 겹이나 파 놨습니다. 사격 발판에서 머리만 내밀고 쏩니다, 조심하십쇼.', 4.2]
      ]);
      this._forestObjective();
    }

    _forestObjective() {
      const alive = (this.forestMGs || []).filter((e) => e.alive).sort((a, b) => b.group.position.z - a.group.position.z);
      if (alive.length) {
        const n = alive[0].group.position;
        this._setObjective(`숲 속 기관총 진지 제압 (${this.forestTotal - alive.length}/${this.forestTotal})`, { x: n.x, y: 1, z: n.z });
        this._rally(n.x + (n.x < 0 ? 16 : -16), n.z + 30, `fmg${Math.round(n.z)}`, 14);
      } else {
        this._setObjective('숲을 돌파하라 — 북쪽 끝에서 분대 집결', { x: 0, y: 0, z: -242 });
        this._rally(0, -238, 'forestEnd', 30);
      }
    }

    // ---------------------------------------------------------------
    // 제5장 생트 마리
    // ---------------------------------------------------------------
    _startVillage() {
      const g = this.game;
      this.chapter = 4;
      this.stage = 'village';
      this._showCard(4);
      const V = g.map.nmVillage || { x: 0, z: -370 };
      this.garrison = [];
      const posts = [[-120, 65], [120, 65], [-40, 80], [45, 25], [-75, -55], [80, -75], [-160, -65], [160, -15], [0, -105]].map(([x, dz]) => [x, V.z + dz]);
      for (const [x, z] of posts) this.garrison.push(...this._spawn(x, z, 3, { minD: 0, maxD: 14, hold: true, avoidDist: 40, roles: ['akm', 'akm', Math.random() < 0.4 ? 'svd' : 'rpg'] }));
      for (const s of g.map.nmVillageMGs || []) { const e = g.enemyManager.spawnMG42(s); if (e) this.garrison.push(e); }
      const ch = g.map.nmChurchTower;
      if (ch) this.garrison.push(...this._spawn(ch.x, ch.z, 1, { minD: 0, maxD: 6, hold: true, avoidDist: 40, roles: ['svd'], exact: true }));
      this.radio([
        ['중대장', '저기가 생트 마리다. 해안으로 내려가는 길이 전부 이 마을을 지난다.', 4.0],
        ['CHARLIE-3', '창문마다 총구네요. 교회 종탑도 조심하십쇼, 저격수 자리로 딱입니다.', 4.0],
        ['중대장', '집 하나하나 정리하면서 광장까지 간다. 분대는 남쪽 입구부터 잡아!', 3.8]
      ]);
      this._rally(V.x, V.z + 105, 'villageSouth', 36);
      this._villageObjective();
    }

    _villageObjective() {
      const g = this.game;
      const left = this.garrison.filter((e) => e.alive);
      let tg = null;
      let best = Infinity;
      for (const e of left) {
        const d = Math.hypot(e.group.position.x - g.playerPos.x, e.group.position.z - g.playerPos.z);
        if (d < best) { best = d; tg = e.group.position; }
      }
      this._setObjective(`생트 마리 소탕 (${left.length}명 남음)`, tg ? { x: tg.x, y: 1, z: tg.z } : null);
      // 절반 이상 정리되면 분대가 광장 쪽으로 밀고 들어감
      if (left.length <= this.garrison.length / 2) {
        const V = g.map.nmVillage || { x: 0, z: -370 };
        this._rally(V.x + 6, V.z + 30, 'villageMid', 24);
      }
    }

    _toSquare() {
      const V = this.game.map.nmVillage || { x: 0, z: -370 };
      this.stage = 'toSquare';
      this._scoreBanner('생트 마리 소탕!', 1500);
      this._urgent('중대장', '마을 정리 끝! 광장으로 모여! 놈들이 가만있을 리 없다.', 3.6);
      this._rally(V.x, V.z, 'square', 14);
      this._setObjective('마을 광장(교차로) 확보', { x: V.x, y: 0, z: V.z });
    }

    _startHold() {
      this.stage = 'hold';
      this.holdLeft = HOLD_TIME;
      this.waveT = 2;
      this._urgent('독일군 무전', 'Gegenangriff! 반격 개시! (독일군 증원 부대 접근 중)', 3.0);
      this.radio([['중대장', '반격이다! 건물 안으로! 광장을 끝까지 지킨다!', 3.4]]);
    }

    _holdWave() {
      const g = this.game;
      const V = g.map.nmVillage || { x: 0, z: -370 };
      const dirs = [[0, -140], [-210, 0], [210, 0], [-140, -110], [140, -110]];
      const picks = dirs.sort(() => Math.random() - 0.5).slice(0, 2);
      for (const [dx, dz] of picks) {
        const grp = this._spawn(V.x + dx, V.z + dz, 4, { minD: 0, maxD: 14, avoidDist: 50, roles: ['akm', 'akm', 'rpg', 'akm'] });
        for (const e of grp) { e.hunting = true; e.leash = Infinity; }
      }
      g._showBanner('독일군 반격 부대 접근!', 1.6);
    }

    // ---------------------------------------------------------------
    // 제6장 다리
    // ---------------------------------------------------------------
    _startBridge() {
      const g = this.game;
      const m = g.map;
      const B = m.nmBridge || { x: 0, z: -672, charges: [] };
      this.chapter = 5;
      this.stage = 'bridge';
      this.bridgeLeft = BRIDGE_TIME;
      this._showCard(5);
      this._scoreBanner('광장 사수!', 1500);
      this.bridgeMG = m.nmBridgeMG ? g.enemyManager.spawnMG42(m.nmBridgeMG) : null;
      this._spawn(B.x, B.z - 30, 10, { minD: 4, maxD: 28, hold: true, avoidDist: 40, roles: ['akm', 'akm', 'svd', 'akm', 'rpg', 'akm', 'akm', 'svd', 'akm', 'rpg'] });
      this._spawn(B.x, B.z + 70, 6, { minD: 2, maxD: 26, hold: true, avoidDist: 40, roles: ['akm', 'akm', 'rpg', 'akm', 'akm', 'svd'] });
      this.bridgeCharges = (B.charges || []).map((c) => {
        const y = m.getGroundHeightAt ? m.getGroundHeightAt(c.x, c.z, 4) : 0;
        return { x: c.x, z: c.z, y, defused: false, mesh: this._chargeMesh(c.x, y + 0.2, c.z, true) };
      });
      this._urgent('독일군 무전', 'Brücke vorbereiten… Zündung in vier Minuten! (4분 뒤 다리 폭파 준비)', 3.6);
      this.radio([
        ['중대장', '들었나? 놈들이 다리를 날리려 한다! 저 다리가 없으면 우리 전차가 강을 못 건넌다!', 4.4],
        ['ALPHA-1', '다리 위에 폭약 세 개! 분대가 남쪽 끝을 잡겠습니다. 해체는 분대장님이 하십쇼!', 4.0]
      ]);
      this._rally(B.x - 4, B.z + 26, 'bridgeSouth', 10);
      this._bridgeObjective();
    }

    _bridgeObjective() {
      const p = this.game.playerPos;
      const left = (this.bridgeCharges || []).filter((c) => !c.defused);
      const done = this.bridgeCharges.length - left.length;
      const next = left.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      this._setObjective(`다리 폭약 해체 (${done}/${this.bridgeCharges.length}) — ${this._timeStr(this.bridgeLeft)} 남음`, next ? { x: next.x, y: next.y - this._ty(next.x, next.z), z: next.z } : null);
    }

    _defuse(c) {
      const g = this.game;
      c.defused = true;
      this._removeCharge(c.mesh);
      this.objects = this.objects.filter((o) => o !== c.mesh);
      g.audio.playPickupChime && g.audio.playPickupChime();
      const left = this.bridgeCharges.filter((q) => !q.defused).length;
      if (left > 0) {
        this._scoreBanner(`폭약 해체 (${this.bridgeCharges.length - left}/${this.bridgeCharges.length})`, 500, 2.0);
        this.radio([['CHARLIE-3', left === 1 ? '하나 남았습니다! 서둘러요!' : '선 잘랐다! 다음 거!', 2.2]]);
        this._bridgeObjective();
        return;
      }
      this.stage = 'bridgeDone';
      this.dom.clock.classList.remove('urgent');
      this._scoreBanner('다리 확보!', 2000, 2.8);
      this._urgent('중대장', '폭약 전부 해체! 다리는 우리 거다! 전차 부대에 알려!', 3.6);
      this.radio([['함포 관측반', '다리 확보 확인. 기갑 선두가 30분 내로 도착한다. 잘했다.', 3.8]]);
      const B = g.map.nmBridge;
      this._rally(B.x + 4, B.z - 40, 'bridgeNorth', 14);
      this._setObjective('다리를 건너 북쪽 강둑 확보', { x: B.x, y: 0, z: B.z - 40 });
      setTimeout(() => { if (this.active && this.chapter === 5) this._startFuel(); }, 7000);
    }

    _bridgeFail() {
      const g = this.game;
      this.stage = 'failed';
      for (const c of this.bridgeCharges || []) {
        if (c.defused) continue;
        g.enemyManager.shellBurst(new V3(c.x, c.y + 0.5, c.z), true, g.playerPos); // c.y 는 이미 다리 상판 높이
        this._removeCharge(c.mesh);
      }
      const B = g.map.nmBridge;
      for (let k = 0; k < 5; k++) setTimeout(() => this.active && this._burst(new V3(B.x + (Math.random() - 0.5) * 8, 1.5, B.z + (Math.random() - 0.5) * 20), true, g.playerPos), 150 + k * 180);
      g.shake = Math.max(g.shake || 0, 1.3);
      this._fire({ x: B.x, y: 1.2, z: B.z, size: 2.0, smoke: true, dark: true });
      this._urgent('중대장', '안 돼…! 다리가 날아갔다!', 3.0);
      this._setObjective('작전 실패', null);
      setTimeout(() => {
        if (!this.active) return;
        this._emit({ e: 'over', win: false, title: '오마하의 새벽 — 작전 실패', reason: '다리가 폭파되었습니다. 기갑부대가 강을 건널 길이 사라졌고, 내륙 진격은 며칠 동안 멈춰 섰다.' });
        g.triggerGameOver(false);
        if (g.dom.gameoverTitle) g.dom.gameoverTitle.textContent = '오마하의 새벽 — 작전 실패';
        const reason = document.getElementById('go-reason');
        if (reason) {
          reason.classList.remove('hidden');
          reason.textContent = '다리가 폭파되었습니다. 기갑부대가 강을 건널 길이 사라졌고, 내륙 진격은 며칠 동안 멈춰 섰다.';
        }
      }, 3800);
    }

    // ---------------------------------------------------------------
    // 기지 공통: 수비대 · 폭파 목표 (F 길게 → 폭약 설치 → 몇 초 뒤 폭발)
    // ---------------------------------------------------------------
    _baseGarrison(B, n, roles) {
      const g = this.game;
      const list = [];
      // 지나온 지역(250m 이상 뒤)에 남은 적은 정리 — 동시에 살아 있는 적 수를 적당히 유지
      const pz = g.playerPos.z;
      if (g.enemyManager.pruneWhere) g.enemyManager.pruneWhere((e) => e.group.position.z > pz + 250 && e !== this.boss);
      list.push(...this._spawn(B.x, B.z, n, { minD: 3, maxD: Math.min(B.hw, B.hd) - 5, hold: true, avoidDist: 40, roles }));
      list.push(...this._spawn(B.gate.x, B.gate.z + 22, 3, { minD: 2, maxD: 14, hold: true, avoidDist: 40, roles: ['akm', 'akm', 'rpg'] }));
      for (const [tx, tz] of B.towers || []) list.push(...this._spawn(tx, tz, 1, { minD: 2, maxD: 5, hold: true, avoidDist: 30, roles: ['svd'], exact: true }));
      this.baseMG = null;
      if (B.mg) { const e = g.enemyManager.spawnMG42(B.mg); if (e) { list.push(e); this.baseMG = e; } }
      return list;
    }

    _targetsObjective() {
      const p = this.game.playerPos;
      const T = this.targets || [];
      const left = T.filter((t) => !t.destroyed);
      const next = left.filter((t) => !t.planted).sort((a, b) => Math.hypot(a.plant.x - p.x, a.plant.z - p.z) - Math.hypot(b.plant.x - p.x, b.plant.z - p.z))[0];
      this._setObjective(`${this.targetLabel} (${T.length - left.length}/${T.length})`, next ? { x: next.plant.x, y: 0.6, z: next.plant.z } : null);
    }

    _plantTarget(t, fuse = 8) {
      const g = this.game;
      t.planted = true;
      const charge = this._chargeMesh(t.plant.x, 0.7, t.plant.z);
      this.charges.push({ mesh: charge, t: fuse, onBoom: () => this._targetBoom(t) });
      this._urgent('CHARLIE-3', `폭약 설치! ${fuse}초! 떨어져!`, 2.6);
      g.audio.playPickupChime && g.audio.playPickupChime();
      this._targetsObjective();
    }

    _targetBoom(t) {
      const g = this.game;
      t.destroyed = true;
      const big = t.kind === 'tank';
      const at = new V3(t.x, 1.4, t.z);
      this._burst(at, false, g.playerPos);
      for (let k = 0; k < (big ? 6 : 3); k++) {
        setTimeout(() => this.active && this._burst(new V3(t.x + (Math.random() - 0.5) * (big ? 10 : 5), 1.5 + Math.random() * (big ? 5 : 2), t.z + (Math.random() - 0.5) * (big ? 10 : 5)), false, g.playerPos), 120 + k * 170);
      }
      g.shake = Math.max(g.shake || 0, big ? 1.4 : 1.0);
      this._blastDamage(at, big ? 12 : 8, 95);
      this._fire({ x: t.x, y: big ? 6.7 : 1.9, z: t.z, size: big ? 3.0 : 1.5, smoke: true, dark: true });
      if (big) this._fire({ x: t.x + 3, y: 0.2, z: t.z + 5, size: 1.6, smoke: true, dark: true, ground: true });
      if (t.group) { t.group.rotation.z = 0.25; t.group.rotation.x = -0.12; t.group.position.y -= 0.25; }
      if (t.netRef) this._emit({ e: 'tilt', base: t.netRef[0], i: t.netRef[1] });
      const left = this.targets.filter((q) => !q.destroyed).length;
      if (left > 0) this._scoreBanner(`${t.name} 파괴! (${this.targets.length - left}/${this.targets.length})`, 800);
      this._targetsObjective();
      if (this.onTargetsDone && left === 0) { const f = this.onTargetsDone; this.onTargetsDone = null; f(); }
    }

    // 기지 공략 중: 수비대가 절반 이하로 줄면 분대가 울타리 안으로 진입
    _baseTick(B, key) {
      const alive = (this.garrison || []).filter((e) => e.alive).length;
      if (alive <= (this.garrison || []).length / 2) this._rally(B.x, B.z + B.hd * 0.35, key + 'In', 14);
      this._targetsObjective();
    }

    // ---------------------------------------------------------------
    // 제7장 연료 보급창
    // ---------------------------------------------------------------
    _startFuel() {
      const g = this.game;
      const B = g.map.nmBases && g.map.nmBases.fuel;
      this.chapter = 6;
      this.stage = 'fuel';
      this._showCard(6);
      if (!B) { this._startRadar(); return; }
      this.garrison = this._baseGarrison(B, 12, ['akm', 'akm', 'rpg', 'akm', 'svd', 'akm']);
      this.targets = B.tanks.map((t, i) => ({ ...t, netRef: ['fuel', i], kind: 'tank', name: '연료 탱크', verb: '연료 탱크 밸브에 폭약 설치', planted: false, destroyed: false }));
      this.targetLabel = '연료 보급창 — 연료 탱크 폭파';
      this.onTargetsDone = () => {
        this.stage = 'fuelDone';
        this._scoreBanner('연료 보급창 파괴!', 1500, 2.8);
        this._urgent('중대장', '전부 탔다! 저 연기면 50킬로 밖 전차 부대도 보겠군. 놈들 전차는 이제 고철이다.', 4.2);
        this.radio([
          ['마르셀 (레지스탕스)', '훌륭합니다! 다음은 동쪽 언덕의 레이더 기지입니다. 저 접시가 당신들 비행기와 배를 전부 지켜보고 있어요.', 4.6],
          ['중대장', '눈부터 뽑는다. 분대, 동쪽으로!', 2.8]
        ]);
        setTimeout(() => { if (this.active && this.chapter === 6) this._startRadar(); }, 7000);
      };
      this.radio([
        ['마르셀 (레지스탕스)', '미군! 쏘지 마세요, 레지스탕스입니다! 마르셀이라고 합니다.', 3.6],
        ['마르셀 (레지스탕스)', '서쪽 숲 뒤에 독일군 연료 보급창이 있습니다. 해안으로 내려올 전차들이 전부 거기서 기름을 넣어요.', 4.6],
        ['중대장', '탱크 세 개를 날리면 놈들 기갑부대는 발이 묶인다. 정문엔 기관총이 있다더군.', 4.0],
        ['마르셀 (레지스탕스)', '서쪽 울타리에 포탄 맞아 뚫린 구멍이 있습니다. 그쪽으로 들어가세요.', 3.8]
      ]);
      this._rally(B.gate.x, B.gate.z + 28, 'fuelGate', 16);
      this._targetsObjective();
    }

    // ---------------------------------------------------------------
    // 제8장 레이더 기지
    // ---------------------------------------------------------------
    _startRadar() {
      const g = this.game;
      const B = g.map.nmBases && g.map.nmBases.radar;
      this.chapter = 7;
      this.stage = 'radar';
      this._showCard(7);
      if (!B) { this._startArty(); return; }
      this.garrison = this._baseGarrison(B, 12, ['akm', 'akm', 'svd', 'akm', 'rpg', 'akm']);
      this.garrison.push(...this._spawn(B.docs.x, B.docs.z, 3, { minD: 0, maxD: 3, hold: true, avoidDist: 20, roles: ['akm', 'akm', 'svd'], exact: true }));
      this.targets = [{ ...B.gen, netRef: ['radar', 0], kind: 'gen', name: '레이더 발전기', verb: '발전기에 폭약 설치', planted: false, destroyed: false }];
      this.targetLabel = '레이더 기지 — 발전기 폭파';
      this.onTargetsDone = () => {
        this.stage = 'docs';
        this._scoreBanner('레이더 무력화!', 1200, 2.6);
        this._urgent('중대장', '접시가 멈췄다! 지휘 벙커에 들어가서 서류를 전부 챙겨! 놈들이 태우기 전에!', 4.0);
        this._setObjective('레이더 지휘 벙커에서 암호 문서 확보', { x: B.docs.x, y: 0.6, z: B.docs.z });
        this._rally(B.docs.x - 10, B.docs.z + 10, 'radarDocs', 12);
      };
      this.radio([
        ['중대장', '저 접시가 해안 전체를 보고 있다. 발전기를 날리면 장님이 된다.', 3.8],
        ['GOLF-7', '감시탑에 저격수 둘 보입니다. 제가 맡겠습니다.', 3.0],
        ['마르셀 (레지스탕스)', '지휘 벙커에 암호책과 지도가 있을 겁니다. 그걸 손에 넣으면 사령부 위치가 정확히 나와요.', 4.4]
      ]);
      this._rally(B.gate.x, B.gate.z + 28, 'radarGate', 16);
      this._targetsObjective();
    }

    _docsTaken() {
      const g = this.game;
      this.stage = 'docsDone';
      this._scoreBanner('암호 문서 확보!', 1500, 2.6);
      g.audio.playPickupChime && g.audio.playPickupChime();
      this._setObjective('문서 확보 — 무전 대기', null);
      this.radio([
        ['ALPHA-1', '포병 사격 계획표입니다! 북쪽 포병 진지가 해변 좌표를 하나하나 두들기고 있어요.', 4.4],
        ['중대장', '해변엔 아직 우리 병력 수천 명이 내리고 있다. 저 포부터 막는다.', 3.8],
        ['마르셀 (레지스탕스)', '그리고 이 서명… 샤토의 사령관입니다. 오늘 밤 서류를 태우고 후퇴할 계획이에요.', 4.4],
        ['중대장', '그 전에 끝낸다. 포병 진지, 그다음 샤토다.', 3.0]
      ]);
      setTimeout(() => { if (this.active && this.chapter === 7) this._startArty(); }, 9000);
    }

    // ---------------------------------------------------------------
    // 제9장 포병 진지
    // ---------------------------------------------------------------
    _startArty() {
      const g = this.game;
      const B = g.map.nmBases && g.map.nmBases.arty;
      this.chapter = 8;
      this.stage = 'arty';
      this._showCard(8);
      if (!B) { this._startChateau(); return; }
      this.garrison = this._baseGarrison(B, 14, ['akm', 'akm', 'rpg', 'akm', 'svd', 'akm', 'akm']);
      for (const t of B.guns) {
        const gr = t.group;
        if (!gr) continue;
        if (gr.userData.y0 == null) gr.userData.y0 = gr.position.y;
        gr.position.y = gr.userData.y0;
        gr.rotation.x = 0;
        gr.rotation.z = 0;
      }
      this.targets = B.guns.map((t, i) => ({ ...t, netRef: ['arty', i], kind: 'gun', name: '곡사포', verb: '곡사포 포미에 폭약 설치', planted: false, destroyed: false }));
      this.targetLabel = '포병 진지 — 곡사포 폭파';
      this.artyT = 4;
      this.artyCounter = false;
      this.onTargetsDone = () => {
        this.stage = 'artyDone';
        this._scoreBanner('포병 진지 침묵!', 1500, 2.8);
        this._urgent('함포 관측반', '해변 포격이 멈췄다! …보병, 너희가 몇 명을 살렸는지 모를 거다.', 4.2);
        this.radio([
          ['중대장', '이제 남은 건 샤토 하나다. 사령관이 도망치기 전에 간다.', 3.6],
          ['HOTEL-8', '해가 지고 있습니다. 오늘 아침에 해변에 있었다는 게 믿기지 않네요.', 3.8]
        ]);
        setTimeout(() => { if (this.active && this.chapter === 8) this._startChateau(); }, 7000);
      };
      this.radio([
        ['중대장', '들리나? 저 포 소리. 해변을 쏘고 있다.', 3.0],
        ['마르셀 (레지스탕스)', '곡사포 네 문이 원형 포좌 안에 있습니다. 위장망 밑이라 비행기로는 못 찾았죠.', 4.2],
        ['ALPHA-1', '분대가 정문을 잡겠습니다. 포 하나하나에 폭약을 다십쇼!', 3.4]
      ]);
      this._rally(B.gate.x, B.gate.z + 28, 'artyGate', 18);
      this._targetsObjective();
    }

    _artyTick(dt) {
      const g = this.game;
      const alive = (this.targets || []).filter((t) => !t.destroyed);
      // 살아 있는 포가 주기적으로 발사 (포구 섬광 · 굉음 · 화면 흔들림)
      this.artyT -= dt;
      if (alive.length && this.artyT <= 0) {
        this.artyT = 5 + Math.random() * 4;
        const t = alive[Math.floor(Math.random() * alive.length)];
        const muzzle = new V3(t.x, 3.2 + this._ty(t.x, t.z), t.z + 4.2);
        this._flash(muzzle);
        const d = Math.hypot(t.x - g.playerPos.x, t.z - g.playerPos.z);
        g.shake = Math.max(g.shake || 0, Math.max(0.1, 0.6 - d / 300));
        if (g.audio.playExplosion) g.audio.playExplosion(Math.max(60, d), muzzle);
        if (!this.flags.artyFire) this.flags.artyFire = true;
      }
      if (!this.artyCounter && alive.length <= 2) {
        this.artyCounter = true;
        const B = g.map.nmBases.arty;
        const grp = this._spawn(B.x, B.z - B.hd - 30, 6, { minD: 0, maxD: 16, avoidDist: 40, roles: ['akm', 'akm', 'rpg', 'akm', 'svd', 'akm'] });
        for (const e of grp) { e.hunting = true; e.leash = Infinity; }
        this._urgent('독일군 무전', 'Verstärkung zur Batterie! (포대에 증원 보내!)', 3.0);
      }
    }

    // 짧은 섬광 (포구 화염)
    _flash(p) {
      this._emit({ e: 'flash', p: [p.x, p.y, p.z] });
      const g = this.game;
      const l = new THREE.PointLight(0xffb060, 6, 40);
      l.position.copy(p);
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.9 }));
      m.position.copy(p);
      g.scene.add(l);
      g.scene.add(m);
      setTimeout(() => { g.scene.remove(l); g.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }, 110);
    }

    // ---------------------------------------------------------------
    // 제10장 마지막: 샤토 점령 (깃발 게양)
    // ---------------------------------------------------------------
    _startCapture() {
      const g = this.game;
      const C = g.map.nmChateau;
      this.stage = 'capture';
      this.dom.bossBar && this.dom.bossBar.classList.add('hidden');
      this._scoreBanner('독일군 사령관 사살!', 2500, 2.8);
      this._urgent('중대장', '사령관 사살! 아직 끝난 게 아니다 — 안뜰 깃대에 우리 깃발을 올려라! 샤토를 점령한다!', 4.4);
      this.radio([['독일군 무전', 'Der Kommandant ist tot! Rückzug! (사령관 전사! 후퇴하라!)', 3.2]]);
      const grp = this._spawn(C.hq.x, C.hq.z - 6, 5, { minD: 0, maxD: 12, avoidDist: 20, roles: ['akm', 'akm', 'rpg', 'akm', 'svd'] });
      for (const e of grp) { e.hunting = true; e.leash = Infinity; }
      this._rally(C.flag.x + 8, C.flag.z + 6, 'flag', 12);
      this._setObjective('샤토 점령 — 안뜰 깃대에 성조기 게양', { x: C.flag.x, y: 0.5, z: C.flag.z });
    }

    _raiseFlag() {
      this.stage = 'flag';
      this._flagVisual();
      this._emit({ e: 'flag' });
      this._setObjective('성조기 게양 중…', null);
      this._urgent('ALPHA-1', '올라간다!', 2.0);
      setTimeout(() => { if (this.active && this.stage === 'flag') this._victory(); }, 4200);
    }

    _flagVisual() {
      const g = this.game;
      const C = g.map.nmChateau;
      const c = document.createElement('canvas');
      c.width = 190; c.height = 100;
      const x = c.getContext('2d');
      for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#f4f1ea' : '#b22234'; x.fillRect(0, i * 100 / 13, 190, 100 / 13 + 0.5); }
      x.fillStyle = '#3c3b6e';
      x.fillRect(0, 0, 76, 54);
      x.fillStyle = '#f4f1ea';
      for (let r = 0; r < 6; r++) for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(5 + k * 9.4, 5 + r * 8.8, 1.7, 0, 7); x.fill(); }
      const geo = new THREE.PlaneGeometry(2.6, 1.37, 12, 4).translate(1.3, 0, 0);
      const flag = this._add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide, roughness: 0.9 })));
      const base = this._ty(C.flag.x, C.flag.z);
      flag.position.set(C.flag.x + 0.1, base + 1.6, C.flag.z);
      flag.castShadow = true;
      this.flagAnim = { mesh: flag, t: 0, y0: base + 1.6, y1: base + C.flag.top - 0.75, base: geo.attributes.position.array.slice() };
    }

    _flagTick(dt) {
      const F = this.flagAnim;
      if (!F) return;
      F.t += dt;
      F.mesh.position.y = F.y0 + (F.y1 - F.y0) * Math.min(1, F.t / 3.6);
      const pa = F.mesh.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const px = F.base[i * 3];
        pa.setZ(i, Math.sin(px * 2.4 - F.t * 6) * 0.14 * (px / 2.6));
      }
      pa.needsUpdate = true;
    }

    // 이동 중 분대 대화 (지점을 지날 때 한 번씩)
    _chatterTick() {
      const pp = this.game.playerPos;
      if (!this.chatter) {
        this.chatter = [
          { z: -30, ch: 3, lines: [['DELTA-4', '저기 나무에… 낙하산이 걸려 있습니다. 공수부대원이에요.', 3.4], ['ALPHA-1', '보지 마, 델타. 앞만 봐.', 2.4]] },
          { z: -150, ch: 3, lines: [['ECHO-5', '참호 안에 독일군 편지가 널려 있네요. 이놈들도 집에 가고 싶었겠죠.', 3.8], ['FOXTROT-6', '그럼 집에 갔어야지.', 2.2]] },
          { z: -255, ch: 4, lines: [['CHARLIE-3', '마을 사람들이 아직 지하실에 있을지도 모릅니다.', 3.2], ['중대장', '그러니 수류탄은 확인하고 던져라.', 2.6]] },
          { z: -560, ch: 5, lines: [['GOLF-7', '강 냄새가 납니다. 다리가 가까워요.', 2.6]] },
          { z: -720, ch: 6, lines: [['마르셀 (레지스탕스)', '이 생울타리 길은 우리가 잘 압니다. 독일군은 큰길만 지키죠. 울타리를 따라 가세요.', 4.2]] },
          { z: -880, ch: 7, lines: [['HOTEL-8', '탄약이 반도 안 남았습니다. 아껴 쏴야겠어요.', 3.0], ['중대장', '독일군 총을 주워. 탄은 그놈들이 넉넉히 갖고 있다.', 3.2]] },
          { z: -1040, ch: 8, lines: [['BRAVO-2', '포 소리가 가까워집니다. 땅이 울려요.', 2.8]] },
          { z: -1150, ch: 9, lines: [['마르셀 (레지스탕스)', '저 샤토는 원래 우리 마을 영주의 집이었습니다. 4년 동안 독일군 사령부였죠.', 4.2], ['중대장', '오늘 밤엔 돌려주지.', 2.4]] }
        ];
      }
      for (const c of this.chatter) {
        if (c.done || pp.z > c.z || this.chapter < c.ch) continue;
        c.done = true;
        if (this.radioQueue.length < 2) this.radio(c.lines);
      }
    }

    // ---------------------------------------------------------------
    // 제10장 샤토 점령: 정문 폭파 · 안뜰 · 사령관
    // ---------------------------------------------------------------
    _startChateau() {
      const g = this.game;
      const C = g.map.nmChateau;
      this.chapter = 9;
      this.stage = 'toGate';
      this._showCard(9);
      if (!C) { this._victory(); return; }
      this._spawn(C.gate.x, C.gate.z + 24, 8, { minD: 3, maxD: 26, hold: true, avoidDist: 40, roles: ['akm', 'akm', 'rpg', 'akm', 'svd', 'akm', 'akm', 'rpg'] });
      this.courtyard = this._spawn(C.courtyard.x, C.courtyard.z, 8, { minD: 2, maxD: 20, hold: true, avoidDist: 30, roles: ['akm', 'akm', 'akm', 'svd', 'rpg', 'akm', 'akm', 'akm'] });
      for (const s of g.map.nmChateauMGs || []) { const e = g.enemyManager.spawnMG42(s); if (e) this.courtyard.push(e); }
      const bossGrp = this._spawn(C.hq.x, C.hq.z + 16, 1, { minD: 0, maxD: 4, hold: true, avoidDist: 30, roles: ['commander'], exact: true });
      this.boss = bossGrp[0] || null;
      if (this.boss) this.boss.tag = '독일군 사령관 (보스)';
      this.escort = this._spawn(C.hq.x, C.hq.z + 18, 4, { minD: 2, maxD: 10, hold: true, avoidDist: 30, roles: ['akm', 'svd', 'akm', 'rpg'] });
      this.radio([
        ['중대장', '저기가 샤토다. 문서에 나온 대로 사령관은 본관에 있다.', 3.6],
        ['중대장', '정문을 폭파하고 들어간다. 사령관을 잡고, 안뜰 깃대에 우리 깃발을 올린다.', 4.2],
        ['DELTA-4', '…해변에서 여기까지 왔는데, 이제 성까지 쳐들어간다고요.', 3.2],
        ['ALPHA-1', '마지막이다, 델타. 끝까지 가자.', 2.6]
      ]);
      this._rally(C.gate.x, C.gate.z + 40, 'gateApproach', 20);
      this._setObjective('샤토 정문에 폭약 설치', { x: C.gate.x, y: 0, z: C.gate.z + 2 });
    }

    _gateBlow() {
      const g = this.game;
      const C = g.map.nmChateau;
      const at = new V3(C.gate.x, 1.2, C.gate.z);
      this._burst(at, false, g.playerPos);
      for (let k = 0; k < 3; k++) setTimeout(() => this.active && this._burst(new V3(C.gate.x + (Math.random() - 0.5) * 6, 1 + Math.random() * 2, C.gate.z + (Math.random() - 0.5) * 3), false, g.playerPos), 80 + k * 120);
      g.shake = Math.max(g.shake || 0, 1.1);
      this._blastDamage(at, 8, 90);
      if (g.map.openGate) g.map.openGate();
      this._gateOpen = true;
      this._emit({ e: 'gate' });
      this._fire({ x: C.gate.x + 3, y: 0.2, z: C.gate.z + 1, size: 1.0, smoke: true, dark: true, ground: true });
      this.stage = 'courtyard';
      this._urgent('중대장', '정문 개방! 들어가! 안뜰부터 쓸어버려!', 3.2);
      this.radio([['독일군 무전', 'Alarm! Der Feind ist im Hof! (적이 안뜰에 침입했다!)', 3.2]]);
      this._rally(C.courtyard.x, C.courtyard.z + 6, 'courtyard', 12);
    }

    _startBoss() {
      const g = this.game;
      const C = g.map.nmChateau;
      this.stage = 'boss';
      const b = this.boss;
      if (b && b.alive) { b.hunting = true; b.leash = Infinity; }
      for (const e of this.escort || []) if (e.alive) { e.hunting = true; e.leash = Infinity; }
      this._urgent('중대장', '안뜰 확보! 사령관이 본관에서 나온다! 놈을 잡아!', 3.6);
      this.radio([['독일군 무전', 'Haltet die Stellung! Kein Schritt zurück! (한 발짝도 물러서지 마라!)', 3.2]]);
      this._setObjective('독일군 사령관 제거', null);
      this._rally(C.hq.x, C.hq.z + 30, 'hq', 14);
      if (this.dom.bossBar) {
        this.dom.bossName.textContent = '독일군 사령관';
        this.dom.bossBar.classList.remove('hidden');
      }
    }

    _victory() {
      const g = this.game;
      this.stage = 'end';
      this.dom.bossBar && this.dom.bossBar.classList.add('hidden');
      this._urgent('중대장', '샤토 점령! …다들 잘 싸웠다.', 3.2);
      this.radio([
        ['마르셀 (레지스탕스)', '4년 만입니다… 저 깃발을 보려고 4년을 기다렸어요. 메르시, 미군.', 4.0],
        ['중대장', '해변에서 여기까지 1.4킬로미터. 오늘 우리가 연 길로 수천 명이 들어온다.', 4.0]
      ]);
      this._setObjective('작전 완료', null);
      setTimeout(() => {
        if (!this.active) return;
        g.score += 5000;
        const squad = g.allyManager.allies.filter((a) => a.alive && !a.downed).length;
        const sec = Math.floor(this.t);
        this._emit({ e: 'over', win: true, title: '오마하의 새벽 — 샤토 점령', reason: `해변 → 숲 → 생트 마리 → 다리 → 연료 보급창 → 레이더 기지 → 포병 진지 → 샤토 · 작전 시간 ${Math.floor(sec / 60)}분 ${sec % 60}초. 함께 싸운 전우들 덕분에 내륙으로 가는 길이 열렸다.` });
        g.triggerGameOver(true);
        if (g.dom.gameoverTitle) g.dom.gameoverTitle.textContent = '오마하의 새벽 — 샤토 점령';
        const reason = document.getElementById('go-reason');
        if (reason && g.net && g.net.inGame) {
          reason.classList.remove('hidden');
          reason.textContent = `해변 → 숲 → 생트 마리 → 다리 → 연료 보급창 → 레이더 기지 → 포병 진지 → 샤토 · 작전 시간 ${Math.floor(sec / 60)}분 ${sec % 60}초. 함께 싸운 전우들 덕분에 내륙으로 가는 길이 열렸다.`;
        } else if (reason) {
          reason.classList.remove('hidden');
          reason.textContent = `해변 → 숲 → 생트 마리 → 다리 → 연료 보급창 → 레이더 기지 → 포병 진지 → 샤토 · 분대 생존 ${squad}/${g.allyManager.allies.length} · 작전 시간 ${Math.floor(sec / 60)}분 ${sec % 60}초. ` +
            (squad === g.allyManager.allies.length ? '분대원 전원이 살아서 해가 지는 것을 보았다.' : '모두가 돌아오지는 못했지만, 내륙으로 가는 길은 열렸다.');
        }
      }, 7000);
    }

    // 폭약 (깜빡이는 빨간 불이 달린 통)
    _chargeMesh(x, y, z, absolute = false) {
      if (!absolute) y += this._ty(x, z);
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.28), new THREE.MeshStandardMaterial({ color: 0x5a5236, roughness: 0.9 }));
      g.add(box);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
      led.position.set(0, 0.18, 0);
      g.add(led);
      g.userData.led = led;
      g.position.set(x, y, z);
      if (!this._replaying) {
        const id = String(this._chgSeq = (this._chgSeq || 0) + 1);
        g.userData.netId = id;
        this._netCharges = this._netCharges || {};
        this._netCharges[id] = { mesh: g, p: [x, y, z], abs: true };
        this._emit({ e: 'chg', id, p: [x, y, z], abs: true });
      }
      return this._add(g);
    }

    _clearCharges() {
      for (const c of this.charges) this._removeCharge(c.mesh);
      this.charges = [];
    }

    _blastDamage(at, radius, base) {
      const g = this.game;
      this._emit({ e: 'blast', p: [at.x, at.y, at.z], r: radius, b: base });
      const p = g.playerPos;
      const d = Math.hypot(p.x - at.x, p.z - at.z);
      if (d < radius && !g.playerDowned) g._onPlayerHit(Math.round(base * (1 - d / (radius + 0.5))) + 5, at);
    }

    // ---------------------------------------------------------------
    // 상호작용 ([F] 길게): 방갈로르 폭약 · 포대 폭약 · 다리 폭약 해체 · 정문 폭약
    // ---------------------------------------------------------------
    handleInteraction(dt) {
      if (!this.active || !this.story) return false;
      const g = this.game;
      const p = g.playerPos;
      // 참가자(mirror)는 방장이 보내준 목록을 쓰고, 완료하면 방장에게 알림
      const list = this.mirror
        ? (this.netIt || []).map((q) => ({ ...q, done: () => g.net.broadcast({ t: 'dd', e: 'act', id: q.id }) }))
        : this._interactables();
      let target = null;
      let best = Infinity;
      for (const q of list) {
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < q.r && d < best) { best = d; target = { ...q, key: q.id }; }
      }
      if (target && this.mirror && this._actSent === target.id && performance.now() - this._actSentAt < 1500) target = null;
      if (!target) { this.holdKey = null; this.holdT = 0; return false; }
      g.dom.interactPrompt.classList.remove('hidden');
      g.dom.interactKey.textContent = 'F';
      g.dom.interactText.textContent = `${target.text} ([F] 길게 ${target.hold}초)`;
      if (g.keys['KeyF']) {
        if (this.holdKey !== target.key) { this.holdKey = target.key; this.holdT = 0; }
        this.holdT += dt;
        g.dom.reviveWrap.classList.remove('hidden');
        g.dom.reviveText.textContent = `${target.text}... ${Math.min(target.hold, this.holdT).toFixed(1)} / ${target.hold}s`;
        g.dom.reviveFill.style.width = `${Math.min(100, (this.holdT / target.hold) * 100)}%`;
        if (this.holdT >= target.hold) {
          this.holdKey = null;
          this.holdT = 0;
          g.dom.reviveWrap.classList.add('hidden');
          if (this.mirror) { this._actSent = target.id; this._actSentAt = performance.now(); }
          target.done();
        }
      } else {
        this.holdT = Math.max(0, (this.holdT || 0) - dt * 2);
        g.dom.reviveWrap.classList.add('hidden');
      }
      g.justPressedInteract = false;
      return true;
    }

    // ---------------------------------------------------------------
    // 매 프레임
    // ---------------------------------------------------------------
    update(dt) {
      if (!this.active) return;
      const g = this.game;
      this.t += dt;
      this._updateRadio(dt);
      this._updateAtmosphere(dt);

      // 방장: 참가자에게 0.5초마다 진행 상태 전송
      if (this._isHostOnline()) {
        this._stT = (this._stT || 0) - dt;
        if (this._stT <= 0) { this._stT = 0.5; this._netState(); }
      }

      // 참가자(mirror): 스토리 판단은 방장이 하고, 여기서는 폭약 깜빡임 · 깃발 · 연출만
      if (this.mirror) {
        for (const c of Object.values(this._netCharges || {})) {
          const led = c.mesh.userData.led;
          if (led) led.visible = Math.floor(this.t * 4) % 2 === 0;
        }
        this._flagTick(dt);
        this._ambientShells(dt, this._mirrorGuns !== false);
        this._updateHud();
        return;
      }

      // 상륙정 램프
      if (this.stage === 'boat') {
        if (this.t >= RAMP_AT - 1.6 && !this.flags.ready) {
          this.flags.ready = true;
          this._urgent('정장', '램프 내린다! 준비!', 1.8);
        }
        if (this.t >= RAMP_AT) {
          const rv = Math.min(1, (this.t - RAMP_AT) / RAMP_DUR);
          const done = g.map.setLandingRamp(rv);
          this._rampV = rv;
          if (this._isHostOnline() && (rv >= 1 || Math.abs(rv - (this._rampSent || 0)) > 0.04)) { this._rampSent = rv; this._emit({ e: 'ramp', v: rv }); }
          if (done) {
            const r = g.map.nmRamp;
            if (r) this._burst(new V3(r.x, 0.2, r.bowZ - 2.6), true, g.playerPos);
            g.shake = Math.max(g.shake || 0, 0.35);
            g.enemyManager.mgHold = false;
            this._urgent('정장', '램프 다운! 가, 가, 가!', 2.2);
            this.radio([['중대장', '전원 하차! 해변을 건너 방파제까지 뛰어!', 3.4]]);
            this._toBeach();
          }
        }
      }

      if (this.story) {
        const tick = Math.floor(this.t * 2) !== this._tick;
        if (tick) this._tick = Math.floor(this.t * 2);
        const pp = g.playerPos;
        if (this.stage === 'beach') {
          if (this.mg && !this.mg.alive) { this.mg = null; this._startChapter2(); }
          else if (!this.mgSpotted && this.t - this.beachT > 6 && this.mg) {
            this.mgSpotted = true;
            this._urgent('중대장', '왼쪽 벙커에 MG42! 놈이 해변 전체를 노리고 있다!', 3.6);
            this._mgObjective();
          }
        } else if (this.stage === 'trench') {
          const left = (this.trenchGroup || []).filter((e) => e.alive).length;
          this._setObjective(`참호의 독일군 소탕 (${left}명 남음)`, left ? { x: 0, y: 0, z: 30 } : null);
          if (left === 0) {
            this.stage = 'trenchDone';
            this._scoreBanner('참호 확보!', 800);
            this._urgent('중대장', '참호 확보! 잘했다. 숨 돌릴 틈 없다, 다음은 포대다.', 3.2);
            setTimeout(() => { if (this.active && this.chapter === 1) this._startChapter3(); }, 3600);
          }
        } else if (this.stage === 'guns') {
          if (tick) this._gunsObjective();
        } else if (this.stage === 'forest') {
          if (tick) {
            const alive = this.forestMGs.filter((e) => e.alive).length;
            if (alive < (this._forestAlive == null ? this.forestTotal : this._forestAlive)) {
              this._scoreBanner(`기관총 진지 제압! (${this.forestTotal - alive}/${this.forestTotal})`, 1000);
              if (alive > 0) this._urgent('중대장', '둥지 하나 정리! 다음 진지는 더 안쪽이다. 분대, 측면으로 이동!', 3.6);
              else this._urgent('중대장', '기관총 전부 침묵! 숲 북쪽 끝까지 밀고 나간다!', 3.4);
            }
            this._forestAlive = alive;
            this._forestObjective();
            if (alive === 0 && this._anyPlayers().some((q) => q.z < -236)) this._startVillage();
          }
        } else if (this.stage === 'village') {
          if (tick) {
            this._villageObjective();
            if (this.garrison.filter((e) => e.alive).length <= 3) this._toSquare();
          }
        } else if (this.stage === 'toSquare') {
          const V = g.map.nmVillage || { x: 0, z: -370 };
          if (this._anyPlayers().some((q) => Math.hypot(q.x - V.x, q.z - V.z) < 18)) this._startHold();
        } else if (this.stage === 'hold') {
          const V = g.map.nmVillage || { x: 0, z: -370 };
          this.holdLeft -= dt;
          this.waveT -= dt;
          if (this.waveT <= 0 && this.holdLeft > 12) { this.waveT = 18; this._holdWave(); }
          this._setObjective(`마을 광장 사수 — ${this._timeStr(this.holdLeft)} 남음`, { x: V.x, y: 0, z: V.z });
          if (this.holdLeft <= 0) {
            this.stage = 'holdDone';
            this._urgent('중대장', '반격 격퇴! …잠깐, 북쪽에서 폭음이다. 다리 쪽이다!', 3.6);
            setTimeout(() => { if (this.active && this.chapter === 4) this._startBridge(); }, 3800);
          }
        } else if (this.stage === 'bridge') {
          this.bridgeLeft -= dt;
          this.dom.clock.classList.toggle('urgent', this.bridgeLeft < 40);
          for (const c of this.bridgeCharges) {
            const led = c.mesh.userData.led;
            if (led && !c.defused) led.visible = Math.floor(this.t * (this.bridgeLeft < 40 ? 6 : 2)) % 2 === 0;
          }
          if (this.bridgeLeft <= 0) this._bridgeFail();
          else if (tick) {
            this._bridgeObjective();
            if (!this.flags.bridge60 && this.bridgeLeft < 60) { this.flags.bridge60 = true; this._urgent('중대장', '1분 남았다! 서둘러!', 2.4); }
          }
        } else if (this.stage === 'fuel') {
          if (tick) this._baseTick(g.map.nmBases.fuel, 'fuel');
        } else if (this.stage === 'radar') {
          if (tick) this._baseTick(g.map.nmBases.radar, 'radar');
        } else if (this.stage === 'arty') {
          this._artyTick(dt);
          if (tick) this._baseTick(g.map.nmBases.arty, 'arty');
        } else if (this.stage === 'courtyard') {
          if (tick) {
            const left = (this.courtyard || []).filter((e) => e.alive).length;
            const C = g.map.nmChateau;
            this._setObjective(`샤토 안뜰 소탕 (${left}명 남음)`, { x: C.courtyard.x, y: 0, z: C.courtyard.z });
            if (left <= 2) this._startBoss();
          }
        } else if (this.stage === 'boss') {
          const b = this.boss;
          if (b && this.dom.bossFill) this.dom.bossFill.style.width = `${Math.max(0, (b.hp / b.maxHp) * 100)}%`;
          if (!b || !b.alive) this._startCapture();
          else this.objTarget = { x: b.group.position.x, y: 1, z: b.group.position.z };
        }

        if (this.stage === 'flag') this._flagTick(dt);
        if (tick) this._chatterTick();

        // 폭약 타이머
        for (let i = this.charges.length - 1; i >= 0; i--) {
          const c = this.charges[i];
          c.t -= dt;
          const led = c.mesh.userData.led;
          if (led) led.visible = (c.t > 2 ? Math.floor(c.t * 2) : Math.floor(c.t * 7)) % 2 === 0;
          if (c.t <= 0) {
            this._removeCharge(c.mesh);
            this.charges.splice(i, 1);
            c.onBoom();
          }
        }
      }

      // 바다 · 해변에 떨어지는 포탄 (연출, 피해 없음) — 해안포대가 살아 있는 동안
      this._ambientShells(dt, !this.batteries || this.batteries.some((b) => !b.destroyed));
      this._updateHud();
    }

    // 각자 화면에서만 보이는 연출 포탄 (네트워크로 보내지 않음)
    _ambientShells(dt, gunsAlive) {
      const g = this.game;
      if (gunsAlive && this.stage !== 'boat' && g.playerPos.z > 20) {
        this.shellTimer -= dt;
        if (this.shellTimer <= 0) {
          this.shellTimer = 2.2 + Math.random() * 4;
          for (let tries = 0; tries < 8; tries++) {
            const x = g.playerPos.x + (Math.random() - 0.5) * 160;
            const z = 70 + Math.random() * 150;
            if (Math.hypot(x - g.playerPos.x, z - g.playerPos.z) < 24) continue;
            const was = this._replaying;
            this._replaying = true;
            try { this._burst(new V3(x, 0.3, z), z > 164, g.playerPos); } finally { this._replaying = was; }
            break;
          }
        }
      }
    }

    _updateRadio(dt) {
      const g = this.game;
      if (g.campaign && g.campaign.active) return;
      if (this.radioTimer > 0) {
        this.radioTimer -= dt;
        if (this.radioTimer <= 0) this.dom.radio.classList.add('hidden');
      }
      if (this.radioTimer <= 0.15 && this.radioQueue.length) {
        const r = this.radioQueue.shift();
        this.dom.radioWho.textContent = r.who;
        this.dom.radioWho.style.color = SPEAKERS[r.who] || '#e2e8f0';
        this.dom.radioText.textContent = r.text;
        this.dom.radio.classList.remove('hidden');
        this.radioTimer = r.dur;
        if (g.audio.playRadio) g.audio.playRadio();
      }
    }

    _updateHud() {
      const g = this.game;
      const d = this.dom;
      // 목표 패널에는 장 이름을 띄우지 않음 (요청)
      d.chapter.textContent = '';
      d.chapter.style.display = 'none';
      d.text.textContent = this.objText;
      const sec = Math.floor(this.t);
      d.clock.textContent = `H+${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
      const squad = g.allyManager.allies.filter((a) => a.alive && !a.downed).length;
      const mgE = this.chapter === 0 ? this.mg : this.stage === 'bridge' ? this.bridgeMG : this.chapter === 3 ? (this.forestMGs || []).find((e) => e.alive) : (this.chapter >= 6 && this.chapter <= 8) ? this.baseMG : null;
      const mgTxt = mgE && mgE.alive ? ` · MG42 탄띠 ${mgE.reloadTimer > 0 ? '교체 중' : mgE.mag + '발'}` : '';
      const team = g.net && g.net.inGame ? `전우 ${1 + g.net.proxies().length}명` : `분대 ${squad}/${g.allyManager.allies.length}`;
      d.sub.textContent = `${team} · 남은 독일군 ${g.enemyManager.aliveCount()}${mgTxt}`;

      const tg = this.objTarget;
      if (!tg) { d.pointer.classList.add('hidden'); return; }
      const v = new V3(tg.x, (tg.y || 0) + 2.2 + this._ty(tg.x, tg.z), tg.z).project(g.camera);
      const behind = v.z > 1;
      let sx = (v.x * 0.5 + 0.5) * window.innerWidth;
      let sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
      if (behind) { sx = window.innerWidth - sx; sy = window.innerHeight - 60; }
      const m = 40;
      const clamped = behind || sx < m || sx > window.innerWidth - m || sy < m || sy > window.innerHeight - m;
      sx = Math.max(m, Math.min(window.innerWidth - m, sx));
      sy = Math.max(m + 70, Math.min(window.innerHeight - m - 120, sy));
      d.pointer.style.transform = `translate(${sx}px, ${sy}px)`;
      d.pointer.classList.toggle('edge', clamped);
      d.pointerDist.textContent = `${Math.round(Math.hypot(tg.x - g.playerPos.x, tg.z - g.playerPos.z))}m`;
      d.pointer.classList.remove('hidden');
    }
  };
})();
