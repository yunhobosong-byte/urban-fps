window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 스토리 모드 「작전명: 잿빛 새벽 (OPERATION ASHEN DAWN)」
//  예상 플레이 시간 20~30분 · 6개 장 · 결과에 따른 엔딩 분기
//  1 강하 → 2 정보 확보 → 3 학교 인질 → 4 대공포 → 5 프로메테우스(보스) → 에필로그 탈출
// =====================================================================
(function () {
  const V3 = THREE.Vector3;
  const DEADLINE = 35 * 60; // 기폭까지 (초)

  const SPEAKERS = {
    '오버로드': '#38bdf8',
    '알파-1': '#4ade80',
    '브라보-2': '#4ade80',
    '찰리-3': '#4ade80',
    '델타-4': '#4ade80',
    '카르프 대령': '#f87171',
    '인질': '#fbbf24',
    '조종사 스카이호크': '#a5b4fc',
    '리퍼 0': '#e2e8f0'
  };

  const CHAPTERS = [
    { no: '제1장', title: '강하', en: 'INSERTION' },
    { no: '제2장', title: '그림자 속의 정보', en: 'INTEL' },
    { no: '제3장', title: '학교', en: 'HOSTAGES' },
    { no: '제4장', title: '하늘을 열어라', en: 'AIR DEFENSE' },
    { no: '제5장', title: '프로메테우스', en: 'PROMETHEUS' },
    { no: '에필로그', title: '새벽', en: 'EXFIL' }
  ];

  // ---------------------------------------------------------------
  // 해킹 퍼즐: 흑요석 방화벽 스크립트(파이썬)에서 "틀린 한 줄"을 찾아 고치기
  //  bug: 틀린 줄 번호(0부터) · accepts: 정답으로 인정할 수정 줄들 (공백·따옴표 종류 무시)
  // ---------------------------------------------------------------
  window.UrbanFPS.HACK_PUZZLES = [
    {
      title: '보안 토큰 합산', goal: '리스트의 숫자를 모두 더한 값 12가 출력되어야 합니다.',
      code: ['def total(nums):', '    s = 0', '    for n in nums:', '        s = n', '    return s', '', 'print(total([3, 4, 5]))   # 기대 출력: 12'],
      bug: 3, accepts: ['s += n', 's = s + n', 's = n + s'], error: '출력: 5   (기대값 12)',
      hint: '반복할 때마다 값을 "누적"해야 합니다. 지금은 매번 덮어쓰고 있어요.', answer: '        s += n'
    },
    {
      title: '짝수 채널 필터', goal: '짝수만 골라 [2, 4]가 출력되어야 합니다.',
      code: ['def evens(codes):', '    result = []', '    for c in codes:', '        if c % 2 == 1:', '            result.append(c)', '    return result', '', 'print(evens([1, 2, 3, 4]))   # 기대 출력: [2, 4]'],
      bug: 3, accepts: ['if c % 2 == 0:', 'if not c % 2:', 'if c % 2 != 1:'], error: '출력: [1, 3]   (기대값 [2, 4])',
      hint: '2로 나눈 나머지가 0이어야 짝수입니다.', answer: '        if c % 2 == 0:'
    },
    {
      title: '키 생성기', goal: '01234 가 출력되어야 합니다.',
      code: ['key = ""', 'for i in range(5)', '    key = key + str(i)', 'print(key)   # 기대 출력: 01234'],
      bug: 1, accepts: ['for i in range(5):'], error: "SyntaxError: expected ':'  (2번째 줄)",
      hint: '파이썬의 for 문은 줄 끝에 무언가가 꼭 필요합니다.', answer: 'for i in range(5):'
    },
    {
      title: '포트 스캐너', goal: '1부터 10까지 출력되어야 합니다.',
      code: ['# 1부터 10까지의 포트 번호를 출력', 'for port in range(1, 10):', '    print(port)'],
      bug: 1, accepts: ['for port in range(1, 11):'], error: '출력이 9에서 멈췄습니다   (기대값: 1 ~ 10)',
      hint: 'range(a, b)는 b를 포함하지 않습니다.', answer: 'for port in range(1, 11):'
    },
    {
      title: '방화벽 암호 검사', goal: '암호가 "OBSIDIAN"이면 방화벽이 열려야 합니다.',
      code: ['password = read_password()', 'if password = "OBSIDIAN":', '    open_firewall()'],
      bug: 1, accepts: ['if password == "OBSIDIAN":', 'if "OBSIDIAN" == password:'], error: "SyntaxError: invalid syntax. Maybe you meant '==' ?  (2번째 줄)",
      hint: '"같은지 비교"하는 연산자와 "대입" 연산자는 다릅니다.', answer: 'if password == "OBSIDIAN":'
    },
    {
      title: '최강 신호 탐색', goal: '가장 큰 값 9가 출력되어야 합니다.',
      code: ['def strongest(signals):', '    best = signals[0]', '    for s in signals:', '        if s < best:', '            best = s', '    return best', '', 'print(strongest([3, 9, 4]))   # 기대 출력: 9'],
      bug: 3, accepts: ['if s > best:', 'if s >= best:', 'if best < s:'], error: '출력: 3   (기대값 9)',
      hint: '지금은 가장 "작은" 값을 찾고 있습니다.', answer: '        if s > best:'
    },
    {
      title: '역방향 복호화', goal: '"DAWN"이 출력되어야 합니다.',
      code: ['def decrypt(data):', '    result = data[::-1]', '    retrun result', '', 'print(decrypt("NWAD"))   # 기대 출력: DAWN'],
      bug: 2, accepts: ['return result', 'return data[::-1]'], error: 'SyntaxError: invalid syntax  (3번째 줄: retrun)',
      hint: '철자를 잘 보세요.', answer: '    return result'
    },
    {
      title: '기폭 카운트다운', goal: '3, 2, 1 다음에 "중단"이 출력되어야 합니다.',
      code: ['count = 3', 'while count > 0:', '    print(count)', '    count += 1', 'print("중단")'],
      bug: 3, accepts: ['count -= 1', 'count = count - 1'], error: '무한 루프! count가 4, 5, 6… 계속 커집니다',
      hint: 'count가 줄어들어야 반복이 끝납니다.', answer: '    count -= 1'
    },
    {
      title: '접근 코드 조회', goal: '마지막 코드 "C9"가 출력되어야 합니다.',
      code: ['codes = ["A7", "B3", "C9"]', 'print(codes[3])   # 기대 출력: C9'],
      bug: 1, accepts: ['print(codes[2])', 'print(codes[-1])'], error: 'IndexError: list index out of range  (2번째 줄)',
      hint: '리스트 번호(인덱스)는 0부터 시작합니다.', answer: 'print(codes[2])'
    },
    {
      title: '층수 표시', goal: '"목표 층: 7"이 출력되어야 합니다.',
      code: ['floor = 7', 'print("목표 층: " + floor)'],
      bug: 1, accepts: ['print("목표 층: " + str(floor))', 'print(f"목표 층: {floor}")', 'print("목표 층:", floor)'], error: 'TypeError: can only concatenate str (not "int") to str  (2번째 줄)',
      hint: '문자열과 숫자는 바로 더할 수 없습니다. 숫자를 문자열로 바꿔 보세요.', answer: 'print("목표 층: " + str(floor))'
    }
  ];

  window.UrbanFPS.STORY_INTRO = [
    '2031년 11월, 동부 해안의 항만도시 그레이포트.',
    '민간군사기업 「흑요석(OBSIDIAN)」이 하룻밤 사이에 도시를 무력 점거했다. 지휘관 카르프 대령은 도시 물류창고 지하 변전소 위에 전자기 펄스 폭탄 「프로메테우스」를 설치하고, 오전 6시에 기폭해 동부 해안 전역의 전력과 통신을 마비시키겠다고 선언했다.',
    '민간인 대피는 끝나지 않았다. 학교에는 미처 빠져나오지 못한 교사와 학생들이 인질로 붙잡혀 있고, 도시 상공은 흑요석의 대공포가 지키고 있어 공중 지원도 불가능하다.',
    '당신은 미 특수작전부대 TF-리퍼의 지휘관, 호출부호 「리퍼 0」. 분대원 네 명과 함께 어둠 속에 강하해, 해가 뜨기 전에 프로메테우스를 멈춰라.'
  ];

  window.UrbanFPS.Campaign = class Campaign {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.objects = [];
      this.active = false;
      this.radioQueue = [];
      this.radioTimer = 0;
      this.dom = {
        panel: document.getElementById('obj-panel'),
        chapter: document.getElementById('obj-chapter'),
        text: document.getElementById('obj-text'),
        sub: document.getElementById('obj-sub'),
        clock: document.getElementById('obj-clock'),
        pointer: document.getElementById('obj-pointer'),
        pointerDist: document.getElementById('obj-pointer-dist'),
        radio: document.getElementById('radio-box'),
        radioWho: document.getElementById('radio-who'),
        radioText: document.getElementById('radio-text'),
        card: document.getElementById('chapter-card'),
        cardNo: document.getElementById('chapter-no'),
        cardTitle: document.getElementById('chapter-title'),
        cardEn: document.getElementById('chapter-en'),
        bossBar: document.getElementById('boss-bar'),
        bossFill: document.getElementById('boss-fill'),
        bossName: document.getElementById('boss-name')
      };
    }

    // ---------------------------------------------------------------
    // 시작 / 정리
    // ---------------------------------------------------------------
    start() {
      this.cleanup();
      this.active = true;
      this.missionTime = 0;
      this.timeLeft = DEADLINE;
      this.retries = 0;
      this.hostagesSaved = 0;
      this.hostagesLost = 0;
      this.deviceDisarmed = false;
      this._pickLocations();
      this._buildSetPieces();
      this.dom.panel.classList.remove('hidden');
    }

    cleanup() {
      for (const o of this.objects) this.scene.remove(o);
      this.objects = [];
      this.markers = [];
      this.radioQueue = [];
      this.radioTimer = 0;
      this.active = false;
      this.heli = null;
      this.boss = null;
      if (this.dom.panel) this.dom.panel.classList.add('hidden');
      if (this.dom.pointer) this.dom.pointer.classList.add('hidden');
      if (this.dom.radio) this.dom.radio.classList.add('hidden');
      if (this.dom.bossBar) this.dom.bossBar.classList.add('hidden');
    }

    _add(o) {
      this.scene.add(o);
      this.objects.push(o);
      return o;
    }

    // 맵에서 이야기 무대 선정
    _pickLocations() {
      const map = this.game.map;
      const SP = window.UrbanFPS.PLAYER_SPAWN;
      const spawn = { x: SP.x, z: SP.z };
      const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
      const zones = map.supplyDropZones.filter((z) => Math.abs(z.x) < map.mapHalfSize - 10 && Math.abs(z.z) < map.mapHalfSize - 10);

      // 1장 집결 지점: 강하 지점에서 45~95m 떨어진 교차로
      this.rally = zones.filter((z) => dist(z, spawn) > 45 && dist(z, spawn) < 95).sort((a, b) => dist(a, spawn) - dist(b, spawn))[0] || { x: spawn.x, z: spawn.z - 60 };

      // 5장 최종 목표: 강하 지점에서 가장 먼 물류창고 (없으면 쇼핑몰)
      const blds = map.buildings;
      const finals = blds.filter((b) => b.kind === 'warehouse');
      this.finalB = (finals.length ? finals : blds.filter((b) => b.kind === 'mall')).sort((a, b) => dist({ x: b.cx, z: b.cz }, spawn) - dist({ x: a.cx, z: a.cz }, spawn))[0];
      this.school = blds.find((b) => b.kind === 'school');

      // 2장 정보 단말기 3곳: 일반 건물 중 서로 멀리 떨어진 곳 (최대-최소 거리 탐욕 선택)
      const cands = blds.filter((b) => b.kind === 'normal' && b.floors >= 3 && b.w >= 10 && Math.abs(b.cx) < 140 && Math.abs(b.cz) < 140 &&
        dist({ x: b.cx, z: b.cz }, this.rally) > 25 && (!this.school || dist({ x: b.cx, z: b.cz }, { x: this.school.cx, z: this.school.cz }) > 40));
      const picked = [];
      if (cands.length) {
        picked.push(cands.sort((a, b) => dist({ x: a.cx, z: a.cz }, this.rally) - dist({ x: b.cx, z: b.cz }, this.rally))[0]);
        while (picked.length < 3 && picked.length < cands.length) {
          let best = null;
          let bestD = -1;
          for (const c of cands) {
            if (picked.includes(c)) continue;
            const md = Math.min(...picked.map((p) => dist({ x: p.cx, z: p.cz }, { x: c.cx, z: c.cz })));
            const dr = dist({ x: c.cx, z: c.cz }, this.rally);
            if (md > bestD && dr < 150) { bestD = md; best = c; }
          }
          if (!best) break;
          picked.push(best);
        }
      }
      // 책상 위 노트북 위치 (건물 1층) + 단말기마다 서로 다른 해킹 퍼즐
      const pool = [...window.UrbanFPS.HACK_PUZZLES].sort(() => Math.random() - 0.5);
      this.terminals = picked.map((b, i) => ({ x: b.cx - b.w * 0.22, y: 0.16 + 0.8, z: b.cz - 1.5, done: false, ambushed: false, building: b, puzzle: pool[i % pool.length], index: i }));

      // 4장 대공포 2기: 서로 멀고 학교·최종 목표와 겹치지 않는 교차로
      const far = (z) => (!this.school || dist(z, { x: this.school.cx, z: this.school.cz }) > 45) && (!this.finalB || dist(z, { x: this.finalB.cx, z: this.finalB.cz }) > 45) && dist(z, spawn) > 50;
      const aaC = zones.filter(far);
      let a1 = aaC[Math.floor(aaC.length * 0.3)] || zones[0];
      let a2 = aaC.sort((p, q) => dist(q, a1) - dist(p, a1))[0] || zones[zones.length - 1];
      this.aaSites = [a1, a2].map((z) => ({ x: z.x + 3, z: z.z + 3, destroyed: false, planted: false, fuse: 0 }));

      // 탈출 LZ: 강하 지점
      this.lz = { x: spawn.x + 4, z: spawn.z + 4 };
    }

    // ---------------------------------------------------------------
    // 세트피스 모델 (단말기 · 인질 · 대공포 · 폭탄 · 헬기)
    // ---------------------------------------------------------------
    _buildSetPieces() {
      const M = (c, r = 0.6, m = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      // 단말기 (노트북)
      for (const t of this.terminals) {
        const g = new THREE.Group();
        g.position.set(t.x, t.y, t.z);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.25), M(0x1f2329, 0.5, 0.5));
        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.015), M(0x1f2329, 0.5, 0.5));
        screen.position.set(0, 0.12, 0.12);
        screen.rotation.x = -0.25;
        const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        disp.position.set(0, 0.12, 0.111);
        disp.rotation.x = -0.25;
        disp.rotation.y = Math.PI;
        g.add(base, screen, disp);
        t.screen = disp;
        this._add(g);
      }
      // 인질 4명 (학교 1층 교실 뒤쪽에 무릎 꿇은 채)
      this.hostages = [];
      if (this.school) {
        const em = this.game.enemyManager;
        const civ = [0x2563eb, 0xbe185d, 0x65a30d, 0xca8a04];
        for (let i = 0; i < 4; i++) {
          const skin = [0xd8b08f, 0xc29b7c, 0xe2c1a2, 0x8f6447][i];
          const rig = em._buildHumanoid({
            top: M(civ[i], 0.9, 0), sleeve: M(civ[i], 0.9, 0), pants: M(0x2b2f3a, 0.9, 0), boots: M(0x1c1917, 0.9, 0),
            skin: M(skin, 0.75, 0), skinHex: skin, hair: M(i % 2 ? 0x2a1d14 : 0x5a3a20, 0.9, 0), face: 'human', handStyle: 'relaxed',
            torsoW: i >= 2 ? 0.38 : 0.44, armLen: 0.52
          });
          const g = rig.group;
          g.position.set(this.school.cx - 6 + i * 2.2, 0.16, this.school.cz + 2.6);
          g.rotation.y = Math.PI;
          if (i >= 2) g.scale.setScalar(0.85); // 학생
          this._poseKneel(rig, true);
          this._add(g);
          this.hostages.push({ rig, group: g, freed: false, dead: false, danger: 0, evac: false });
        }
      }
      // 대공포 2기 (2연장)
      for (const a of this.aaSites) {
        const g = new THREE.Group();
        const gy = this.game.map.getGroundHeightAt(a.x, a.z, 0.5);
        g.position.set(a.x, gy, a.z);
        const olive = M(0x4b5320, 0.7, 0.3);
        const dark = M(0x1f2328, 0.5, 0.6);
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 1.8), olive);
        base.position.y = 0.45;
        const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12).rotateZ(Math.PI / 2);
        for (const [wx, wz] of [[-1.2, 0.7], [1.2, 0.7], [-1.2, -0.7], [1.2, -0.7]]) {
          const w = new THREE.Mesh(wheelGeo, dark);
          w.position.set(wx, 0.42, wz);
          g.add(w);
        }
        const turret = new THREE.Group();
        turret.position.y = 0.9;
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.35, 16), olive);
        const shield = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.08), olive);
        shield.position.set(0, 0.5, -0.5);
        const cradle = new THREE.Group();
        cradle.position.set(0, 0.55, 0);
        cradle.rotation.x = 0.75;
        for (const bx of [-0.22, 0.22]) {
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8).rotateX(Math.PI / 2), dark);
          barrel.position.set(bx, 0, -1.2);
          cradle.add(barrel);
          const mag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.5), olive);
          mag.position.set(bx * 2.2, 0.12, 0);
          cradle.add(mag);
        }
        turret.add(ring, shield, cradle);
        g.add(base, turret);
        g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        a.group = g;
        a.turret = turret;
        a.mats = [olive, dark];
        this._add(g);
        // 대공포는 엄폐물로도 사용 (충돌은 단순 원형으로 플레이어만 막음)
      }
      // 프로메테우스 EMP 폭탄
      if (this.finalB) {
        const g = new THREE.Group();
        g.position.set(this.finalB.cx, 0.16, this.finalB.cz);
        const steel = M(0x3a3f47, 0.35, 0.8);
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 1.6), steel);
        body.position.y = 0.6;
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 20), coreMat);
        core.position.y = 1.85;
        const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.3, wireframe: true }));
        cage.position.y = 1.85;
        const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), steel);
        antenna.position.set(0.9, 2.4, 0.5);
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ color: 0xff4d4d }));
        panel.position.set(0, 0.75, 0.81);
        for (const cx of [-1.0, 1.0]) {
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6).rotateZ(Math.PI / 2), M(0x111111, 0.8, 0));
          cable.position.set(cx * 1.6, 0.1, -0.4);
          g.add(cable);
        }
        g.add(body, core, cage, antenna, panel);
        g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        this.device = { group: g, core, coreMat, panel, x: this.finalB.cx, z: this.finalB.cz + 0.9, progress: 0, started: false };
        this._add(g);
      }
    }

    _poseKneel(rig, kneel) {
      if (kneel) {
        rig.body.position.y = -0.42;
        rig.legL.rotation.x = 1.45;
        rig.legR.rotation.x = 1.45;
        rig.kneeL.rotation.x = -2.5;
        rig.kneeR.rotation.x = -2.5;
        // 손을 머리 뒤로
        rig.armL.rotation.set(2.7, 0, -0.5);
        rig.armR.rotation.set(2.7, 0, 0.5);
        rig.elbowL.rotation.x = 2.0;
        rig.elbowR.rotation.x = 2.0;
        rig.headGroup.rotation.x = 0.25;
      } else {
        rig.body.position.y = 0;
        for (const k of ['legL', 'legR', 'kneeL', 'kneeR', 'elbowL', 'elbowR']) rig[k].rotation.set(0, 0, 0);
        rig.armL.rotation.set(0.1, 0, -0.12);
        rig.armR.rotation.set(0.1, 0, 0.12);
        rig.headGroup.rotation.x = 0;
      }
    }

    _buildHeli() {
      const g = new THREE.Group();
      const body = new THREE.MeshStandardMaterial({ color: 0x2f3a2c, roughness: 0.6, metalness: 0.35 });
      const glass = new THREE.MeshStandardMaterial({ color: 0x0d1418, roughness: 0.1, metalness: 0.9 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6, metalness: 0.4 });
      const fus = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 6.0), body);
      fus.position.y = 1.9;
      const nose = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), body);
      nose.position.set(0, 1.85, -3.0);
      nose.scale.set(1, 0.85, 1.1);
      const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 1.2), glass);
      cockpit.position.set(0, 2.45, -2.9);
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 6.5, 10).rotateX(Math.PI / 2), body);
      boom.position.set(0, 2.3, 6.0);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 1.0), body);
      fin.position.set(0, 3.1, 9.0);
      const tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 0.18), dark);
      tailRotor.position.set(0.25, 3.2, 9.1);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.6, 8), dark);
      mast.position.y = 3.2;
      const rotor = new THREE.Group();
      rotor.position.y = 3.55;
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 7.5), dark);
        blade.position.z = 3.6;
        const holder = new THREE.Group();
        holder.rotation.y = (i / 4) * Math.PI * 2;
        holder.add(blade);
        rotor.add(holder);
      }
      for (const sx of [-1.1, 1.1]) {
        const skid = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 5.2), dark);
        skid.position.set(sx, 0.1, 0);
        const strut1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), dark);
        strut1.position.set(sx, 0.55, -1.4);
        const strut2 = strut1.clone();
        strut2.position.z = 1.4;
        g.add(skid, strut1, strut2);
      }
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshBasicMaterial({ color: 0x050607, side: THREE.DoubleSide }));
      door.position.set(1.21, 1.9, 0.4);
      door.rotation.y = Math.PI / 2;
      g.add(fus, nose, cockpit, boom, fin, tailRotor, mast, rotor, door);
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      g.userData.rotor = rotor;
      g.userData.tail = tailRotor;
      return g;
    }

    // 헬기 진입 → 착륙 → (대기) → 이탈
    _callHeli(x, z, onLanded) {
      if (this.heli) this.scene.remove(this.heli.group);
      const group = this._add(this._buildHeli());
      const gy = this.game.map.getGroundHeightAt(x, z, 0.5);
      const from = new V3(x + 260, 70, z - 180);
      group.position.copy(from);
      this.heli = { group, from, to: new V3(x, gy, z), t: 0, state: 'inbound', onLanded, landedTime: 0 };
      this.game.audio.playHelicopter(14);
    }

    _updateHeli(dt) {
      const h = this.heli;
      if (!h) return;
      h.group.userData.rotor.rotation.y += dt * 22;
      h.group.userData.tail.rotation.x += dt * 30;
      const g = h.group;
      if (h.state === 'inbound') {
        h.t = Math.min(1, h.t + dt / 9);
        const e = 1 - Math.pow(1 - h.t, 2.2);
        const hoverY = h.to.y + 14;
        g.position.set(THREE.MathUtils.lerp(h.from.x, h.to.x, e), THREE.MathUtils.lerp(h.from.y, hoverY, e), THREE.MathUtils.lerp(h.from.z, h.to.z, e));
        const dx = h.to.x - h.from.x;
        const dz = h.to.z - h.from.z;
        g.rotation.y = Math.atan2(-dx, -dz);
        g.rotation.x = -0.18 * (1 - h.t);
        if (h.t >= 1) h.state = 'descend';
      } else if (h.state === 'descend') {
        g.position.y = Math.max(h.to.y, g.position.y - dt * 4.5);
        g.rotation.x *= 0.95;
        if (g.position.y <= h.to.y + 0.01) {
          h.state = 'landed';
          if (h.onLanded) h.onLanded();
        }
      } else if (h.state === 'landed') {
        h.landedTime += dt;
      } else if (h.state === 'depart') {
        h.t += dt;
        g.position.y += dt * (3 + h.t * 4);
        g.position.x += dt * h.t * 12;
        g.rotation.x = -0.15;
        if (h.t > 9) {
          this.scene.remove(g);
          this.heli = null;
        }
      }
    }

    // ---------------------------------------------------------------
    // 마커 · 무전 · 장 타이틀
    // ---------------------------------------------------------------
    _marker(x, y, z, color = 0xfbbf24) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.4, 60, 10, 1, true),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })
      );
      beam.position.y = 30;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), new THREE.MeshBasicMaterial({ color, fog: false }));
      gem.position.y = 2.6;
      g.add(beam, gem);
      g.userData.gem = gem;
      this._add(g);
      return g;
    }

    _clearMarkers() {
      for (const m of this.markers || []) {
        this.scene.remove(m);
        this.objects = this.objects.filter((o) => o !== m);
      }
      this.markers = [];
    }

    radio(lines) {
      for (const l of lines) this.radioQueue.push({ who: l[0], text: l[1], dur: l[2] || Math.max(3.2, l[1].length * 0.085) });
    }

    _updateRadio(dt) {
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
        this.game.audio.playRadio();
      }
    }

    _showCard(i) {
      const c = CHAPTERS[i];
      this.dom.cardNo.textContent = c.no;
      this.dom.cardTitle.textContent = c.title;
      this.dom.cardEn.textContent = c.en;
      this.dom.card.classList.remove('hidden', 'show');
      void this.dom.card.offsetWidth; // 애니메이션 재시작
      this.dom.card.classList.add('show');
      clearTimeout(this._cardT);
      this._cardT = setTimeout(() => this.dom.card.classList.add('hidden'), 4200);
    }

    _setObjective(text, target) {
      this.objText = text;
      this.objTarget = target || null;
    }

    _spawn(x, z, n, opts = {}) {
      const em = this.game.enemyManager;
      return em.spawnGroupNear(x, z, n, { wave: 1 + this.chapter, avoid: this.game.playerPos, avoidDist: opts.avoidDist || 28, ...opts });
    }

    _killsSince() {
      return this.game.kills - this.killBase;
    }

    // ---------------------------------------------------------------
    // 장 진행
    // ---------------------------------------------------------------
    beginChapter(i, isRetry = false) {
      const g = this.game;
      this.chapter = i;
      this.phase = 0;
      this.phaseT = 0;
      this.killBase = g.kills;
      this._clearMarkers();
      this.dom.bossBar.classList.add('hidden');
      this.boss = null;
      this.bossDeadRadio = false;
      this.finalDone = false;
      this.aaDoneRadio = false;
      this.waveT = undefined;
      this.boardT = undefined;
      this.pendingNext = null;
      if (i === 3) for (const a of this.aaSites) if (!a.destroyed) { a.guarded = false; a.planted = false; a.fuse = 0; }
      if (i === 1) for (const t of this.terminals) if (!t.done) t.ambushed = false;
      // 체크포인트 저장 (장 시작 시점)
      if (!isRetry) {
        this.checkpoint = {
          pos: g.playerPos.clone(),
          weapons: g.weapons.weapons.map((w) => ({ id: w.id, mag: w.mag, reserve: w.reserve })),
          frag: g.fragCount,
          smoke: g.smokeCount,
          medkits: g.bag.medkits,
          plates: g.bag.plates
        };
      }
      this._showCard(i);
      const S = this;
      switch (i) {
        case 0:
          S.radio([
            ['오버로드', '리퍼 0, 여기는 오버로드. 강하 성공 확인. 현재 시각 04시 25분, 프로메테우스 기폭까지 35분 남았다.'],
            ['오버로드', '북쪽 교차로에 흑요석 순찰대가 있다. 그곳을 교두보로 확보하라.'],
            ['알파-1', '알파, 위치 잡았습니다. 대장 지시만 기다리겠습니다.'],
            ['델타-4', '델타도 준비 완료. 조용히 들어가서 시끄럽게 끝내죠.']
          ]);
          S._setObjective('교두보 확보: 북쪽 교차로로 이동', { x: S.rally.x, y: 0, z: S.rally.z });
          S.markers.push(S._marker(S.rally.x, 0, S.rally.z));
          break;
        case 1:
          S.radio([
            ['오버로드', '좋다, 리퍼. 흑요석의 작전 정보가 도시 곳곳의 노트북 단말기에 흩어져 있다. 세 곳 모두 해킹해라.'],
            ['찰리-3', '단말기 방화벽 스크립트에 일부러 오류가 심어져 있습니다. 틀린 줄을 고쳐서 실행하면 뚫립니다. 그동안 엄호하죠.']
          ]);
          for (const t of S.terminals) if (!t.done) S.markers.push(S._marker(t.x, t.y - 0.8, t.z, 0x22c55e));
          break;
        case 2:
          S.radio([
            ['오버로드', '확인했다. 인질은 서쪽 학교 1층 교실에 있다. 경비병을 제거하고 인질을 풀어줘라.'],
            ['브라보-2', '애들도 있다고 들었습니다… 이번엔 실수하면 안 됩니다, 대장.']
          ]);
          S._setObjective('학교로 이동', { x: S.school.cx, y: 0, z: S.school.cz + 2 });
          S.markers.push(S._marker(S.school.cx, 0, S.school.cz + 2, 0xfbbf24));
          break;
        case 3:
          S.radio([
            ['오버로드', '인질 구조 헬기는 무사히 빠져나갔다. 잘했다.'],
            ['오버로드', '하지만 흑요석의 대공포 두 문이 하늘을 막고 있다. 폭약을 설치해 파괴하라. 그래야 공중 지원이 가능하다.'],
            ['카르프 대령', '…들리나, 침입자. 너희 미국인들은 언제나 늦게 도착하지. 06시면 이 해안은 침묵할 것이다.']
          ]);
          for (const a of S.aaSites) if (!a.destroyed) S.markers.push(S._marker(a.x, 0, a.z, 0xef4444));
          break;
        case 4:
          S.radio([
            ['오버로드', '하늘이 열렸다! 공습 요청기 두 기를 보낸다. [X]로 사용해라.'],
            ['오버로드', '프로메테우스는 동쪽 물류창고 안에 있다. 장치에 해제 코드를 업로드해야 한다. 업로드가 끝날 때까지 장치 곁을 지켜라.'],
            ['알파-1', '카르프도 거기 있을 겁니다. 끝을 내러 가죠.']
          ]);
          if (!isRetry) g.bag.airstrike = Math.min(2, g.bag.airstrike + 2);
          S._setObjective('물류창고로 이동', { x: S.device.x, y: 0, z: S.device.z });
          S.markers.push(S._marker(S.device.x, 0, S.device.z, 0xef4444));
          break;
        case 5:
          S.radio([
            ['오버로드', '프로메테우스 정지 확인! 해안 전역의 전력망 정상… 잘 해냈다, 리퍼.'],
            ['조종사 스카이호크', '스카이호크, 강하 지점으로 진입 중. 3분 안에 태워 간다. 쓰러진 대원이 있으면 반드시 데려와라.'],
            ['델타-4', '해가 뜨네요… 집에 갑시다.']
          ]);
          g.map.setNightMode(false); // 새벽이 밝아옴 (서서히 전환)
          S._spawn(g.playerPos.x, g.playerPos.z, 8, { minD: 35, maxD: 65, roles: ['akm', 'akm', 'rpg', 'akm'] });
          S._setObjective('강하 지점(LZ)으로 이동 — 탈출 헬기 탑승', { x: S.lz.x, y: 0, z: S.lz.z });
          S.markers.push(S._marker(S.lz.x, 0, S.lz.z, 0x38bdf8));
          S._callHeli(S.lz.x, S.lz.z, () => S.radio([['조종사 스카이호크', '착륙했다! 서둘러 탑승해라!']]));
          break;
        default: break;
      }
    }

    // 사망 후 체크포인트에서 재시작
    retryChapter() {
      const g = this.game;
      const cp = this.checkpoint;
      this.retries += 1;
      g.enemyManager.clearAll();
      g.playerPos.copy(cp.pos);
      g.eyeCur = 1.72;
      g.velocityY = 0;
      g.isGrounded = true;
      g.hp = g.maxHp || 150;
      g.armor = Math.max(g.armor, 50);
      g.fragCount = cp.frag;
      g.smokeCount = cp.smoke;
      g.bag.medkits = Math.max(cp.medkits, 1);
      g.bag.plates = cp.plates;
      const CAT = window.UrbanFPS.WEAPON_CATALOG;
      g.weapons.weapons = cp.weapons.map((w) => g.weapons.instantiateWeapon(w.id, CAT[w.id].magSize, Math.max(w.reserve, CAT[w.id].magSize * 3)));
      g.weapons.currentIndex = 0;
      g.weapons._attachCurrentMesh();
      g.allyManager.spawnSquad(g.playerPos);
      g.allyManager.setThermal(g.visionMode === 'thermal' || g.visionMode === 'thermalc');
      // 장 내부 상태 되돌리기
      if (this.chapter === 2) {
        this.hostagesSaved = 0;
        this.hostagesLost = 0;
        for (const h of this.hostages) {
          h.freed = false; h.dead = false; h.danger = 0; h.evac = false;
          h.group.visible = true;
          h.group.rotation.set(0, Math.PI, 0);
          this._poseKneel(h.rig, true);
        }
      }
      if (this.chapter === 4 && this.device) {
        this.device.progress = 0;
        this.device.started = false;
      }
      if (this.heli) { this.scene.remove(this.heli.group); this.heli = null; }
      if (this.timeLeft < 300) this.timeLeft = 300; // 재도전 시 최소 5분 보장
      this.beginChapter(this.chapter, true);
    }

    // ---------------------------------------------------------------
    // 상호작용 (F 길게 누르기)
    // ---------------------------------------------------------------
    handleInteraction(dt) {
      if (!this.active) return false;
      const g = this.game;
      const p = g.playerPos;
      const near = (x, y, z, r) => Math.hypot(x - p.x, z - p.z) < r && Math.abs((p.y - g.eyeCur) - y) < 2.2;
      let target = null;

      if (this.chapter === 1) {
        const t = this.terminals.find((q) => !q.done && near(q.x, q.y - 0.8, q.z, 2.4));
        if (t) {
          // 해킹: [F]를 누르면 코드 편집 화면이 열리고, 틀린 줄을 고쳐 실행하면 성공
          g.dom.interactPrompt.classList.remove('hidden');
          g.dom.interactKey.textContent = 'F';
          g.dom.interactText.textContent = `흑요석 단말기 해킹 — 방화벽 스크립트의 오류 수정 (${t.index + 1}/${this.terminals.length})`;
          if (g.justPressedInteract) {
            g.justPressedInteract = false;
            g.openHack(t.puzzle, `TERMINAL ${t.index + 1}/${this.terminals.length}`, () => this._onTerminal(t));
          }
          return true;
        }
      } else if (this.chapter === 2 && this.phase === 1) {
        const h = this.hostages.find((q) => !q.freed && !q.dead && near(q.group.position.x, 0.16, q.group.position.z, 1.9));
        if (h) target = { key: h, text: '인질 결박 해제', hold: 2.5, done: () => this._onHostage(h) };
      } else if (this.chapter === 3) {
        const a = this.aaSites.find((q) => !q.destroyed && !q.planted && near(q.x, 0, q.z, 3.2));
        if (a) target = { key: a, text: '대공포에 C4 설치', hold: 4, done: () => this._onPlant(a) };
      } else if (this.chapter === 4 && this.device && !this.device.started && near(this.device.x, 0.16, this.device.z, 2.8)) {
        target = { key: this.device, text: '프로메테우스 해제 코드 업로드 시작', hold: 1.5, done: () => this._onDeviceStart() };
      } else if (this.chapter === 5 && this.heli && this.heli.state === 'landed' && near(this.heli.group.position.x, this.heli.group.position.y, this.heli.group.position.z, 5)) {
        target = { key: this.heli, text: '탈출 헬기 탑승 (작전 종료)', hold: 1.2, done: () => this._finish() };
      }

      if (!target) {
        this.holdKey = null;
        this.holdT = 0;
        return false;
      }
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
          target.done();
        }
      } else {
        this.holdT = Math.max(0, this.holdT - dt * 2);
        g.dom.reviveWrap.classList.add('hidden');
      }
      g.justPressedInteract = false;
      return true;
    }

    _onTerminal(t) {
      t.done = true;
      t.screen.material.color.setHex(0x38bdf8);
      this.game.audio.playPickupChime();
      const n = this.terminals.filter((q) => q.done).length;
      const lines = [
        [['찰리-3', '첫 번째 다운로드 완료. 학교에 인질이 붙잡혀 있다는 기록입니다… 아이들까지요.']],
        [['찰리-3', '두 번째 완료. 도시 상공에 대공포 두 문 — 이게 있는 한 공중 지원은 불가능합니다.']],
        [['찰리-3', '마지막 단말기 확보! 프로메테우스의 위치와 해제 코드를 찾았습니다.'], ['오버로드', '훌륭하다. 하지만 먼저 인질부터 구한다.']]
      ][Math.min(2, n - 1)];
      this.radio(lines);
      this._clearMarkers();
      for (const q of this.terminals) if (!q.done) this.markers.push(this._marker(q.x, q.y - 0.8, q.z, 0x22c55e));
      if (n >= this.terminals.length) this._complete();
    }

    _onHostage(h) {
      h.freed = true;
      this._poseKneel(h.rig, false);
      this.game.audio.playPickupChime();
      const n = this.hostages.filter((q) => q.freed).length;
      if (n === 1) this.radio([['인질', '고, 고맙습니다… 저쪽에 학생들이 더 있어요!']]);
      if (n >= this.hostages.filter((q) => !q.dead).length) {
        this.phase = 2;
        this.phaseT = 0;
        this.defendLeft = 120;
        this.waveT = 4;
        this.radio([
          ['오버로드', '인질 확보 확인. 구조 헬기가 출발했다 — 도착까지 2분, 학교를 사수하라!'],
          ['브라보-2', '놈들이 몰려옵니다! 창문 쪽 막아!']
        ]);
      }
    }

    _onPlant(a) {
      a.planted = true;
      a.fuse = 6;
      this.game.audio.playReloadStage('magIn');
      this.radio([['리퍼 0', 'C4 설치 완료 — 폭파까지 6초, 물러나!', 2.5]]);
    }

    _onDeviceStart() {
      this.device.started = true;
      this.radio([
        ['찰리-3', '업로드 시작! 100초 걸립니다. 장치에서 멀어지면 연결이 끊깁니다!'],
        ['카르프 대령', '프로메테우스에 손대지 마라! 전원, 창고로 집결하라!']
      ]);
      this.game.audio.playNvgToggle(true);
    }

    // 장 완료 → 다음 장
    _complete() {
      this._clearMarkers();
      this.game.score += 1500;
      this.game._showBanner(`${CHAPTERS[this.chapter].no} 완료 — ${CHAPTERS[this.chapter].title}`, 2.6);
      this.pendingNext = 4.5; // 무전 여운 후 다음 장
    }

    // ---------------------------------------------------------------
    // 매 프레임
    // ---------------------------------------------------------------
    update(dt) {
      if (!this.active) return;
      const g = this.game;
      const p = g.playerPos;
      this.missionTime += dt;
      this.phaseT += dt;
      this._updateRadio(dt);
      this._updateHeli(dt);
      for (const m of this.markers) m.userData.gem.rotation.y += dt * 2;

      // 기폭 카운트다운 (프로메테우스 해제 전까지)
      if (!this.deviceDisarmed) {
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this._detonate();
          return;
        }
      }

      if (this.pendingNext !== undefined && this.pendingNext !== null) {
        this.pendingNext -= dt;
        if (this.pendingNext <= 0) {
          this.pendingNext = null;
          this.beginChapter(this.chapter + 1);
        }
      } else {
        this._updateChapter(dt);
      }
      this._updateHud();
    }

    _updateChapter(dt) {
      const g = this.game;
      const p = g.playerPos;
      const d2 = (x, z) => Math.hypot(x - p.x, z - p.z);

      if (this.chapter === 0) {
        if (this.phase === 0 && d2(this.rally.x, this.rally.z) < 9) {
          this.phase = 1;
          this.killBase = g.kills;
          this.spawned = this._spawn(this.rally.x, this.rally.z, 20, { minD: 25, maxD: 65, avoidDist: 24 });
          this.radio([['알파-1', '접촉! 사방에서 옵니다!'], ['오버로드', '교두보를 지켜라. 적을 정리하면 다음 단계로 간다.']]);
          this._clearMarkers();
        }
        if (this.phase === 1) {
          const k = this._killsSince();
          const alive = this.spawned.filter((e) => e.alive).length;
          this._setObjective(`교두보의 흑요석 병력 제거 (${Math.min(15, k)}/15)`, null);
          if (k >= 15 || alive === 0) this._complete();
        }
      } else if (this.chapter === 1) {
        const n = this.terminals.filter((q) => q.done).length;
        const next = this.terminals.filter((q) => !q.done).sort((a, b) => d2(a.x, a.z) - d2(b.x, b.z))[0];
        this._setObjective(`정보 단말기 해킹 (${n}/${this.terminals.length})`, next ? { x: next.x, y: next.y - 0.8, z: next.z } : null);
        for (const t of this.terminals) {
          if (!t.done && !t.ambushed && d2(t.x, t.z) < 30) {
            t.ambushed = true;
            this._spawn(t.x, t.z, 9, { minD: 14, maxD: 42, avoidDist: 18 });
            this.radio([['브라보-2', '매복이다! 단말기 주변에 적이 숨어 있었습니다!']]);
          }
        }
        if (this.terminals.length === 0) this._complete();
      } else if (this.chapter === 2) {
        const sc = this.school;
        if (this.phase === 0) {
          if (d2(sc.cx, sc.cz) < 34) {
            this.phase = 1;
            this._spawn(sc.cx, sc.cz, 12, { minD: 6, maxD: 32, avoidDist: 14, roles: ['akm', 'akm', 'svd', 'akm'] });
            this.radio([['카르프 대령', '학교에 손님이 왔군. 인질에게 총을 겨눠라!'], ['브라보-2', '경비병 다수! 인질이 맞지 않게 조심하십쇼!']]);
            this._clearMarkers();
          }
        } else if (this.phase === 1) {
          const freed = this.hostages.filter((q) => q.freed).length;
          const h = this.hostages.find((q) => !q.freed && !q.dead);
          this._setObjective(`인질 결박 해제 (${freed}/4) — 학교 1층 교실`, h ? { x: h.group.position.x, y: 0.16, z: h.group.position.z } : null);
        } else if (this.phase === 2) {
          this.defendLeft -= dt;
          this.waveT -= dt;
          if (this.waveT <= 0 && this.defendLeft > 12) {
            this.waveT = 18;
            this._spawn(sc.cx, sc.cz, 7, { minD: 45, maxD: 80, avoidDist: 30 });
          }
          this._updateHostageDanger(dt);
          const left = Math.max(0, Math.ceil(this.defendLeft));
          this._setObjective(`구조 헬기 도착까지 인질 보호 — ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, { x: sc.cx, y: 0, z: sc.cz + 2 });
          if (this.defendLeft <= 0) {
            this.phase = 3;
            this._setObjective('구조 헬기 착륙 중 — 인질 탑승 엄호', null);
            const lx = sc.cx;
            const lz = sc.cz + sc.d / 2 + 9;
            this._callHeli(lx, lz, () => {
              this.radio([['조종사 스카이호크', '착륙! 민간인 태운다 — 엄호 부탁한다!']]);
              this.boardT = 4;
            });
          }
        } else if (this.phase === 3) {
          if (this.boardT !== undefined && this.boardT > 0) {
            this.boardT -= dt;
            if (this.boardT <= 0) {
              this.hostagesSaved = this.hostages.filter((q) => q.freed && !q.dead).length;
              for (const h of this.hostages) if (!h.dead) h.group.visible = false;
              this.heli.state = 'depart';
              this.heli.t = 0;
              const lost = this.hostagesLost;
              this.radio([['조종사 스카이호크', `민간인 ${this.hostagesSaved}명 탑승 완료, 이탈한다!`]].concat(lost ? [['브라보-2', `…${lost}명은 구하지 못했습니다.`]] : [['브라보-2', '전원 무사합니다! 해냈어요, 대장!']]));
              this._complete();
            }
          }
        }
      } else if (this.chapter === 3) {
        const done = this.aaSites.filter((a) => a.destroyed).length;
        const next = this.aaSites.filter((a) => !a.destroyed).sort((a, b) => d2(a.x, a.z) - d2(b.x, b.z))[0];
        for (const a of this.aaSites) {
          if (!a.destroyed && !a.guarded && d2(a.x, a.z) < 70) {
            a.guarded = true;
            this._spawn(a.x, a.z, 10, { minD: 5, maxD: 28, avoidDist: 22, roles: ['akm', 'rpg', 'akm', 'svd'] });
          }
          if (!a.destroyed) a.turret.rotation.y += dt * 0.25;
          if (a.planted && !a.destroyed) {
            a.fuse -= dt;
            if (Math.floor(a.fuse * 4) !== Math.floor((a.fuse + dt) * 4)) g.audio.playEmptyClick();
            if (a.fuse <= 0) this._destroyAA(a);
          }
        }
        const planted = this.aaSites.find((a) => a.planted && !a.destroyed);
        this._setObjective(planted ? `C4 폭파까지 ${Math.ceil(planted.fuse)}초 — 폭발 반경에서 벗어나라!` : `대공포 폭파 (${done}/2)`, next ? { x: next.x, y: 0, z: next.z } : null);
        if (done >= 2 && !this.aaDoneRadio) {
          this.aaDoneRadio = true;
          this._complete();
        }
      } else if (this.chapter === 4) {
        const dv = this.device;
        if (this.phase === 0 && d2(dv.x, dv.z) < 38) {
          this.phase = 1;
          const bossPos = { x: dv.x + 6, z: dv.z - 6 };
          this.boss = this.game.enemyManager._spawnSoldier(bossPos.x, 0.16, bossPos.z, 5, null, 'commander');
          this._spawn(dv.x, dv.z, 14, { minD: 6, maxD: 36, avoidDist: 14 });
          this.dom.bossName.textContent = '카르프 대령 — 흑요석 지휘관';
          this.dom.bossBar.classList.remove('hidden');
          this.radio([['카르프 대령', '여기까지 오다니. 좋다 — 프로메테우스와 함께 이 도시의 마지막 새벽을 보여주지!'], ['알파-1', '카르프다! 중장갑이니 머리를 노리십쇼!']]);
        }
        if (this.boss) {
          this.dom.bossFill.style.width = `${Math.max(0, (this.boss.hp / this.boss.maxHp) * 100)}%`;
          if (!this.boss.alive && !this.bossDeadRadio) {
            this.bossDeadRadio = true;
            this.dom.bossBar.classList.add('hidden');
            this.game.score += 3000;
            this.radio([['카르프 대령', '06시는… 반드시… 온다…', 3], ['델타-4', '카르프 사살 확인!']]);
          }
        }
        if (dv.started && dv.progress < 1) {
          const inRange = d2(dv.x, dv.z) < 9;
          if (inRange) dv.progress = Math.min(1, dv.progress + dt / 100);
          this.waveT = (this.waveT || 6) - dt;
          if (this.waveT <= 0) {
            this.waveT = 15;
            this._spawn(dv.x, dv.z, 6, { minD: 40, maxD: 75, avoidDist: 30 });
          }
          dv.coreMat.color.setRGB(1 - dv.progress, 0.25 + dv.progress * 0.75, 0.2);
          dv.panel.material.color.setRGB(1 - dv.progress, dv.progress, 0.3);
          this.uploadMsg = inRange ? `해제 코드 업로드 ${Math.floor(dv.progress * 100)}%` : `업로드 중단 — 장치 근처로 복귀! (${Math.floor(dv.progress * 100)}%)`;
          if (dv.progress >= 1) {
            this.deviceDisarmed = true;
            dv.core.scale.setScalar(0.6);
            this.radio([['찰리-3', '업로드 완료! 프로메테우스 정지했습니다!']]);
          }
        }
        const bossAlive = this.boss && this.boss.alive;
        let txt;
        if (this.phase === 0) txt = '물류창고로 이동';
        else if (!dv.started) txt = `프로메테우스에 접근해 해제 시작 [F]${bossAlive ? ' · 카르프 대령 사살' : ''}`;
        else if (dv.progress < 1) txt = `${this.uploadMsg}${bossAlive ? ' · 카르프 대령 사살' : ''}`;
        else if (bossAlive) txt = '프로메테우스 정지 — 카르프 대령을 사살하라';
        else txt = '';
        this._setObjective(txt, { x: dv.x, y: 0, z: dv.z });
        if (this.phase === 1 && dv.progress >= 1 && this.boss && !this.boss.alive && !this.finalDone) {
          this.finalDone = true;
          this._complete();
        }
      } else if (this.chapter === 5) {
        const h = this.heli;
        if (h && h.state === 'landed') this._setObjective('탈출 헬기 탑승 [F] — 쓰러진 분대원은 먼저 부활시켜라', { x: h.group.position.x, y: 0, z: h.group.position.z });
      }
    }

    // 적이 인질 곁에 머물면 인질이 희생됨
    _updateHostageDanger(dt) {
      const ens = this.game.enemyManager.enemies;
      for (const h of this.hostages) {
        if (h.dead || h.evac) continue;
        const hp = h.group.position;
        let threat = false;
        for (const e of ens) {
          if (!e.alive) continue;
          if (Math.hypot(e.group.position.x - hp.x, e.group.position.z - hp.z) < 5 && Math.abs(e.group.position.y - hp.y) < 2) { threat = true; break; }
        }
        h.danger = threat ? h.danger + dt : Math.max(0, h.danger - dt * 0.5);
        if (h.danger > 3) {
          h.dead = true;
          this.hostagesLost += 1;
          h.group.rotation.x = -Math.PI / 2;
          h.group.position.y += 0.15;
          this.radio([['브라보-2', '인질이 당했습니다! 놈들을 교실에 들이지 마십쇼!']]);
        }
      }
    }

    _destroyAA(a) {
      a.destroyed = true;
      const g = this.game;
      const pos = new V3(a.x, a.group.position.y + 1, a.z);
      g.throwables.detonateAt(pos, g.enemyManager, g.playerPos, (dmg, p) => g._onPlayerHit(dmg, p), (e) => { g.kills += 1; g.score += 120; g._creditPlayerKill(false); }, { scale: 2.2 });
      for (const m of a.mats) m.color.setHex(0x1a1a1a);
      a.group.rotation.z = 0.25;
      a.turret.rotation.x = 0.4;
      this._clearMarkers();
      for (const q of this.aaSites) if (!q.destroyed) this.markers.push(this._marker(q.x, 0, q.z, 0xef4444));
      const done = this.aaSites.filter((q) => q.destroyed).length;
      this.radio(done === 1 ? [['오버로드', '대공포 1문 파괴 확인. 하나 남았다!']] : [['오버로드', '두 번째 대공포 파괴! 하늘이 열렸다!']]);
    }

    _detonate() {
      const g = this.game;
      this.active = false;
      const flash = document.getElementById('flash-white');
      if (flash) {
        flash.classList.remove('hidden', 'go');
        void flash.offsetWidth;
        flash.classList.add('go');
        setTimeout(() => flash.classList.add('hidden'), 3000);
      }
      g.audio.playExplosion(0);
      this.radio([['오버로드', '…리퍼? 응답하라, 리퍼… 해안 전역 통신 두절…']]);
      g.storyFailReason = '06:00 — 프로메테우스 기폭. 동부 해안 전역의 전력과 통신이 마비되었다.';
      g.triggerGameOver();
    }

    // ---------------------------------------------------------------
    // HUD
    // ---------------------------------------------------------------
    _updateHud() {
      const g = this.game;
      const c = CHAPTERS[this.chapter] || CHAPTERS[0];
      this.dom.chapter.textContent = `${c.no} · ${c.title}`;
      this.dom.text.textContent = this.objText || '';
      const t = Math.max(0, Math.ceil(this.timeLeft));
      if (this.deviceDisarmed) {
        this.dom.clock.textContent = '프로메테우스 정지됨';
        this.dom.clock.classList.remove('urgent');
      } else {
        this.dom.clock.textContent = `기폭까지 ${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
        this.dom.clock.classList.toggle('urgent', t < 300);
      }
      const squad = g.allyManager.allies.filter((a) => a.alive && !a.downed).length;
      this.dom.sub.textContent = `분대 ${squad}/${g.allyManager.allies.length} · 구출 인질 ${this.hostagesSaved}${this.hostagesLost ? ` · 희생 ${this.hostagesLost}` : ''}`;

      // 화면 위 목표 방향 표시
      const tg = this.objTarget;
      if (!tg) {
        this.dom.pointer.classList.add('hidden');
        return;
      }
      const v = new V3(tg.x, (tg.y || 0) + 2.2, tg.z).project(g.camera);
      const behind = v.z > 1;
      let sx = (v.x * 0.5 + 0.5) * window.innerWidth;
      let sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
      if (behind) { sx = window.innerWidth - sx; sy = window.innerHeight - 60; }
      const m = 40;
      const clamped = behind || sx < m || sx > window.innerWidth - m || sy < m || sy > window.innerHeight - m;
      sx = Math.max(m, Math.min(window.innerWidth - m, sx));
      sy = Math.max(m + 70, Math.min(window.innerHeight - m - 120, sy));
      this.dom.pointer.style.transform = `translate(${sx}px, ${sy}px)`;
      this.dom.pointer.classList.toggle('edge', clamped);
      const d = Math.hypot(tg.x - g.playerPos.x, tg.z - g.playerPos.z);
      this.dom.pointerDist.textContent = `${Math.round(d)}m`;
      this.dom.pointer.classList.remove('hidden');
    }

    // ---------------------------------------------------------------
    // 엔딩
    // ---------------------------------------------------------------
    _finish() {
      const g = this.game;
      const total = g.allyManager.allies.length;
      const squadSafe = g.allyManager.allies.filter((a) => a.alive && !a.downed).length;
      const squadLost = total - squadSafe;
      const saved = this.hostagesSaved;
      const lost = 4 - saved;
      this.active = false;
      this.dom.panel.classList.add('hidden');
      this.dom.pointer.classList.add('hidden');
      this.dom.radio.classList.add('hidden');
      const perfect = squadLost === 0 && lost === 0;
      const title = perfect ? '엔딩 A — 완벽한 새벽' : (squadLost >= 3 ? '엔딩 C — 홀로 맞은 새벽' : '엔딩 B — 잿빛 새벽');
      let story;
      if (perfect) {
        story = [
          '06시. 그레이포트의 하늘 위로 해가 떠오른다.',
          '프로메테우스의 심장은 영원히 멈췄고, 카르프 대령의 야망도 잿더미 속에 묻혔다. 학교에 갇혀 있던 교사와 아이들은 모두 가족의 품으로 돌아갔다.',
          '헬기 안, 분대원들은 말없이 서로의 어깨를 두드린다. 단 한 명도 잃지 않은 밤 — 훗날 TF-리퍼는 그날의 새벽을 「완벽한 새벽」이라 불렀다.'
        ];
      } else if (squadLost >= 3) {
        story = [
          '프로메테우스는 멈췄다. 해안의 불빛은 꺼지지 않았고, 수백만 명의 사람들은 아무 일도 없었다는 듯 아침을 맞는다.',
          `하지만 헬기 안은 너무 조용하다. 함께 강하했던 동료 ${squadLost}명의 자리가 비어 있다.${lost ? ` 학교에서 구하지 못한 ${lost}명의 이름도 보고서 마지막 줄에 남았다.` : ''}`,
          '리퍼 0은 창밖으로 떠오르는 해를 바라본다. 이겼지만, 홀로 맞은 새벽이었다.'
        ];
      } else {
        const losses = [];
        if (squadLost) losses.push(`분대원 ${squadLost}명`);
        if (lost) losses.push(`인질 ${lost}명`);
        story = [
          '프로메테우스는 멈췄다. 동부 해안의 전력망은 무사했고, 카르프 대령의 계획은 실패로 끝났다.',
          `그러나 승리는 언제나 대가를 요구한다. 이 밤, 리퍼는 ${losses.join('과 ')}을(를) 잃었다.`,
          '떠오르는 해는 눈부셨지만, 헬기에 오른 이들에게 그날의 새벽은 잿빛이었다.'
        ];
      }
      const t = Math.floor(this.missionTime);
      g.showEnding({
        title,
        perfect,
        story,
        stats: [
          ['작전 시간', `${Math.floor(t / 60)}분 ${String(t % 60).padStart(2, '0')}초`],
          ['남은 시간', `${Math.floor(this.timeLeft / 60)}분 ${String(Math.floor(this.timeLeft % 60)).padStart(2, '0')}초`],
          ['내 처치', `${g.playerKills}명`],
          ['분대 전체 처치', `${g.kills}명`],
          ['헤드샷', `${g.playerHeadshots}회`],
          ['구출한 인질', `${saved} / 4`],
          ['생존 분대원', `${squadSafe} / ${total}`],
          ['재도전', `${this.retries}회`],
          ['난이도', g.diff.name]
        ]
      });
    }
  };
})();
