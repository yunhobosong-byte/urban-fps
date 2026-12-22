window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 좀비 아포칼립스 (생존) 모드 전용 시스템 — 이 모드에서만 켜짐
//  · 상태: 체력 100 · 배고픔 · 목마름 · 감염도 · 스태미나(기존 2배) · 출혈 · 오염된 상처 · 백신 면역 · 옷 내구도
//  · 시계: 하루 = 실제 24분 (낮 12분 · 밤 12분), 새벽 · 해질녘은 3분에 걸쳐 천천히 바뀜
//  · 물건은 가구(서랍 · 수납장 · 냉장고 …)와 바닥에서 — 뒤진 뒤 원하는 것만 골라 가져감
//  · 가방 칸이 적음 → 배낭을 메야 늘어남 · 무기는 가방에서 3개 골라 1~3번 칸에 장착
//  · 총은 통째로 줍고, 조준경 · 소음기 · 손잡이 · 레이저 · 플래시 같은 부착물은 따로 주워 장착
//  · 제작대 (가방에서 F): 천 · 파이프 · 고철 · 나무로 사제 저격총 · 칼 · 활 · 화살 · 나무창 …
//  · 좀비는 보이거나 소리가 날 때만 쫓아오고, 멀어지면 포기 (총소리에는 다시 몰려옴)
// =====================================================================
(function () {
  const V3 = THREE.Vector3;
  const R = Math.random;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (k) => k * k * (3 - 2 * k);

  // ---------- 아이템 (가방 칸: stack = 한 칸에 들어가는 개수, sz = 차지하는 칸) ----------
  // anim: eat · drink · bandage · spray · medkit · inject · purify · battery
  const ITEMS = {
    beans: { name: '통조림 콩', icon: '🥫', cat: 'food', anim: 'eat', mesh: 'canRed', dur: 4.2, hunger: 38, thirst: -4, desc: '배고픔 +38', stack: 4 },
    tuna: { name: '참치 통조림', icon: '🐟', cat: 'food', anim: 'eat', mesh: 'canBlue', dur: 4.0, hunger: 30, thirst: -2, desc: '배고픔 +30', stack: 4 },
    cereal: { name: '시리얼 바', icon: '🍫', cat: 'food', anim: 'eat', mesh: 'bar', dur: 2.6, hunger: 15, desc: '배고픔 +15', stack: 6 },
    chips: { name: '감자칩', icon: '🥔', cat: 'food', anim: 'eat', mesh: 'chips', dur: 3.0, hunger: 13, thirst: -5, desc: '배고픔 +13 · 목마름 -5', stack: 4 },
    apple: { name: '사과', icon: '🍎', cat: 'food', anim: 'eat', mesh: 'apple', dur: 3.0, hunger: 10, thirst: 6, desc: '배고픔 +10 · 목마름 +6', stack: 6 },
    water: { name: '생수', icon: '💧', cat: 'drink', anim: 'drink', mesh: 'bottle', dur: 3.4, thirst: 45, desc: '목마름 +45', stack: 3 },
    soda: { name: '탄산음료', icon: '🥤', cat: 'drink', anim: 'drink', mesh: 'canSoda', dur: 3.0, thirst: 28, hunger: 4, desc: '목마름 +28', stack: 4 },
    dirty: { name: '오염된 물', icon: '🟤', cat: 'drink', anim: 'drink', mesh: 'bottleDirty', dur: 3.4, thirst: 35, infect: 9, desc: '목마름 +35 · 감염도 +9 (정화제로 깨끗하게)', stack: 3 },
    purifier: { name: '물 정화제', icon: '💊', cat: 'tool', anim: 'purify', mesh: 'bottleDirty', dur: 3.2, desc: '오염된 물 1병 → 생수 1병', stack: 10 },
    bandage: { name: '붕대', icon: '🩹', cat: 'med', anim: 'bandage', mesh: 'roll', dur: 5.0, heal: 15, desc: '출혈 멈춤 · 체력 +15', stack: 5 },
    disinfect: { name: '소독제', icon: '🧴', cat: 'med', anim: 'spray', mesh: 'spray', dur: 3.2, desc: '상처 소독 · 가벼운 감염 -18', stack: 3 },
    medkit: { name: '구급상자', icon: '🧰', cat: 'med', anim: 'medkit', mesh: 'medkit', dur: 7.0, heal: 30, desc: '체력 +30 · 출혈 멈춤', stack: 1 },
    vaccine: { name: '백신', icon: '💉', cat: 'med', anim: 'inject', mesh: 'syringe', dur: 3.4, desc: '감염 치료 · 8분간 면역', stack: 3 },
    battery: { name: '건전지', icon: '🔋', cat: 'tool', anim: 'battery', mesh: 'battery', dur: 2.2, desc: '손전등 배터리 100%', stack: 6 },
    // 제작 재료
    cloth: { name: '천 조각', icon: '🧵', cat: 'mat', desc: '붕대 · 옷 · 소음기 재료', stack: 10, col: 0xb8a888 },
    pipe: { name: '쇠 파이프', icon: '🔩', cat: 'mat', desc: '총열 · 소음기 재료', stack: 5, col: 0x8a8f94 },
    scrap: { name: '고철', icon: '⚙️', cat: 'mat', desc: '칼날 · 화살촉 · 기관부 재료', stack: 10, col: 0x6a5a4a },
    wood: { name: '나무 판자', icon: '🪵', cat: 'mat', desc: '활 · 창 · 개머리판 재료', stack: 8, col: 0x9a6a3a },
    rope: { name: '끈', icon: '🪢', cat: 'mat', desc: '활 시위 재료', stack: 8, col: 0xc8b070 },
    tape: { name: '덕트 테이프', icon: '🎞️', cat: 'mat', desc: '무엇이든 묶는 테이프', stack: 6, col: 0x9aa0a6 },
    // 옷 (입으면 좀비 공격을 잠시 막아줌 — 내구도가 다 닳으면 찢어짐)
    jacket: { name: '가죽 재킷', icon: '🧥', cat: 'wear', armor: 45, desc: '좀비 공격 막기 · 내구도 45', sz: 2, col: 0x4a3020 },
    workwear: { name: '두꺼운 작업복', icon: '🦺', cat: 'wear', armor: 70, desc: '좀비 공격 막기 · 내구도 70', sz: 2, col: 0x5a5a40 },
    padded: { name: '덧댄 옷 (제작)', icon: '👕', cat: 'wear', armor: 38, desc: '천을 겹겹이 덧댄 옷 · 내구도 38', sz: 2, col: 0x7a7060 },
    riot: { name: '진압복', icon: '🛡️', cat: 'wear', armor: 130, desc: '경찰 진압복 · 내구도 130', sz: 3, col: 0x1a1d22 },
    milvest: { name: '군용 방탄복', icon: '🪖', cat: 'wear', armor: 170, desc: '군용 방탄 · 내구도 170', sz: 3, col: 0x4b5a3a },
    // 배낭 (메면 가방 칸이 늘어남)
    bag_s: { name: '책가방', icon: '🎒', cat: 'pack', cap: 6, desc: '가방 칸 +6', sz: 2, col: 0x2a5aa0 },
    bag_m: { name: '등산 배낭', icon: '🎒', cat: 'pack', cap: 12, desc: '가방 칸 +12', sz: 3, col: 0xa04a20 },
    bag_l: { name: '군용 배낭', icon: '🎒', cat: 'pack', cap: 20, desc: '가방 칸 +20', sz: 3, col: 0x4b5a3a },
    // 총기 부착물
    reddot: { name: '레드닷 사이트', icon: '🔴', cat: 'att', slot: 'optic', desc: '1배율 · 빠른 조준', fits: ['smg', 'rifle', 'shotgun', 'sniper'], col: 0x202326 },
    holo: { name: '홀로그램 사이트', icon: '⭕', cat: 'att', slot: 'optic', desc: '1배율 · 넓은 시야', fits: ['smg', 'rifle', 'shotgun', 'sniper'], col: 0x202326 },
    acog: { name: '4배율 스코프', icon: '🔭', cat: 'att', slot: 'optic', desc: '4배 확대', fits: ['rifle', 'sniper', 'smg'], col: 0x202326 },
    scope8: { name: '고배율 스코프 (4~8배)', icon: '🎯', cat: 'att', slot: 'optic', desc: '4~8배 가변 · 원거리', fits: ['rifle', 'sniper'], col: 0x202326 },
    supp: { name: '소음기', icon: '🔇', cat: 'att', slot: 'muzzle', desc: '총소리가 훨씬 작아짐', fits: ['pistol', 'smg', 'rifle', 'sniper'], col: 0x1a1a1a },
    supp_diy: { name: '사제 소음기', icon: '🔇', cat: 'att', slot: 'muzzle', desc: '파이프로 만든 소음기 (조금 덜 조용함)', fits: ['pistol', 'smg', 'rifle', 'sniper'], col: 0x6a6a60 },
    grip: { name: '수직 손잡이', icon: '🕹️', cat: 'att', slot: 'grip', desc: '반동 감소', fits: ['smg', 'rifle', 'shotgun'], col: 0x1a1a1a },
    laser: { name: '레이저 지시기', icon: '🟥', cat: 'att', slot: 'laser', desc: '지향 사격 정확도 향상', fits: ['pistol', 'smg', 'rifle', 'shotgun', 'sniper'], col: 0x2a2a2a },
    wlight: { name: '총기 플래시', icon: '🔦', cat: 'att', slot: 'light', desc: '총을 든 채 [L] 불빛', fits: ['pistol', 'smg', 'rifle', 'shotgun', 'sniper'], col: 0x2a2a2a },
    extmag: { name: '확장 탄창', icon: '📦', cat: 'att', slot: 'mag', desc: '장탄수 +50%', fits: ['pistol', 'smg', 'rifle'], col: 0x2a2a2a }
  };
  for (const it of Object.values(ITEMS)) { if (!it.stack) it.stack = 1; if (!it.sz) it.sz = 1; }
  const ATT_SLOTS = [['optic', '조준경'], ['muzzle', '총구'], ['grip', '손잡이'], ['laser', '레이저'], ['light', '플래시'], ['mag', '탄창']];

  // 탄약 (총과 따로 · 가방 칸 차지)
  const AMMO = {
    '9mm': { name: '9mm 탄', stack: 60, n: [8, 18] },
    '.45ACP': { name: '.45 탄', stack: 50, n: [6, 12] },
    '12ga': { name: '12게이지 산탄', stack: 24, n: [4, 8] },
    '5.56mm': { name: '5.56mm 소총탄', stack: 60, n: [10, 22] },
    '7.62x39mm': { name: '7.62x39 소총탄', stack: 60, n: [8, 18] },
    '7.62x51mm': { name: '7.62x51 저격탄', stack: 30, n: [4, 10] },
    arrow: { name: '화살', stack: 15, n: [2, 5] }
  };

  // 총 (통째로 주움) — mount: 부착물 위치 (총 모델 기준 · 미터)
  //  rail = 조준경 받침 높이 · oz = 조준경 z · gz/gy = 손잡이 · lz/ly = 레이저 · 플래시 (오른쪽 옆)
  const ZGUNS = {
    glock19: { base: 'glock19', name: '글록 19 권총', kind: 'pistol', ammo: '9mm', sz: 1, noise: 70, m: { rail: 0.045, oz: 0.02, ly: -0.02, lz: -0.12, gy: -0.03, gz: -0.12 } },
    m1911: { base: 'm1911', name: '콜트 1911 권총', kind: 'pistol', ammo: '.45ACP', sz: 1, noise: 75, m: { rail: 0.03, oz: 0.02, ly: -0.02, lz: -0.12, gy: -0.03, gz: -0.12 } },
    mp5: { base: 'mp5', name: 'MP5 기관단총', kind: 'smg', ammo: '9mm', sz: 2, noise: 80, m: { rail: 0.068, oz: -0.02, ly: 0.0, lz: -0.3, gy: -0.04, gz: -0.28 } },
    benelli: { base: 'benelli', name: '반자동 산탄총', kind: 'shotgun', ammo: '12ga', sz: 2, noise: 105, m: { rail: 0.066, oz: 0.0, ly: -0.005, lz: -0.42, gy: -0.045, gz: -0.38 } },
    ar15: { base: 'ar15', name: 'AR-15 소총', kind: 'rifle', ammo: '5.56mm', sz: 2, noise: 140, bare: true, m: { rail: 0.07, oz: -0.02, ly: 0.008, lz: -0.36, gy: -0.04, gz: -0.32 } },
    akm: { base: 'akm', name: 'AKM 소총', kind: 'rifle', ammo: '7.62x39mm', sz: 2, noise: 150, m: { rail: 0.074, oz: 0.02, ly: 0.0, lz: -0.34, gy: -0.045, gz: -0.3 } },
    sks: { base: 'sks', name: 'SKS 사냥용 소총', kind: 'rifle', ammo: '7.62x39mm', sz: 2, noise: 145, bare: true, m: { rail: 0.07, oz: -0.02, ly: 0.0, lz: -0.36, gy: -0.045, gz: -0.32 } },
    m24: { base: 'm24', name: 'M24 저격총', kind: 'sniper', ammo: '7.62x51mm', sz: 2, noise: 190, bare: true, m: { rail: 0.07, oz: -0.03, ly: 0.0, lz: -0.42, gy: -0.045, gz: -0.36 } },
    zpipe: { base: 'm1903', name: '사제 저격총', kind: 'sniper', ammo: '7.62x51mm', sz: 2, noise: 180, bare: true, over: { name: '사제 저격총', shortName: '사제 저격총', ammoType: '7.62x51mm', damage: 92, magSize: 1, reloadTime: 2.0, hipSpread: 0.04 }, m: { rail: 0.062, oz: -0.03, ly: 0.0, lz: -0.4, gy: -0.045, gz: -0.36 } },
    bow: { base: 'zbow', name: '사냥용 활 (제작)', kind: 'bow', ammo: 'arrow', sz: 2, noise: 3, m: null }
  };
  // 근접무기 (melee.js 의 MELEE_WEAPONS 인덱스)
  const ZMELEE = {
    knife: { mi: 0, name: '작은 칼', sz: 1 }, machete: { mi: 1, name: '마체테', sz: 1 }, axe: { mi: 2, name: '소방 도끼', sz: 2 },
    bat: { mi: 3, name: '야구 방망이', sz: 2 }, spear: { mi: 5, name: '나무창', sz: 2 }
  };
  // 제작대
  const RECIPES = [
    { id: 'zpipe', name: '사제 저격총', out: ['gun', 'zpipe'], need: { pipe: 2, scrap: 3, wood: 2, tape: 2 }, dur: 9, desc: '파이프 총열 · 단발 · 7.62x51 저격탄 사용' },
    { id: 'bow', name: '사냥용 활', out: ['gun', 'bow'], need: { wood: 3, rope: 2 }, dur: 7, desc: '소리 없는 사냥 · 화살 사용' },
    { id: 'arrow', name: '화살 5개', out: ['ammo', 'arrow', 5], need: { wood: 1, scrap: 1 }, dur: 4, desc: '활 탄약' },
    { id: 'knife', name: '작은 칼', out: ['melee', 'knife'], need: { scrap: 2, cloth: 1, tape: 1 }, dur: 5, desc: '빠른 찌르기 근접무기' },
    { id: 'spear', name: '나무창', out: ['melee', 'spear'], need: { wood: 2, scrap: 1, tape: 1 }, dur: 5, desc: '멀리서 찌르는 근접무기' },
    { id: 'supp_diy', name: '사제 소음기', out: ['item', 'supp_diy', 1], need: { pipe: 1, cloth: 2, tape: 1 }, dur: 5, desc: '총소리를 줄이는 부착물' },
    { id: 'bandage', name: '붕대 2개', out: ['item', 'bandage', 2], need: { cloth: 2 }, dur: 3, desc: '천을 찢어 붕대로' },
    { id: 'padded', name: '덧댄 옷', out: ['item', 'padded', 1], need: { cloth: 4, tape: 2 }, dur: 6, desc: '좀비 공격을 잠시 막는 옷' }
  ];

  // 가구 · 장소별 물건 (개수 범위 · [아이디, 가중치])
  //  아이디: 아이템 · gun:총 · melee:근접 · ammo:탄종 · 묶음(G_*)
  const G = {
    G_pistol: ['gun:glock19', 'gun:m1911'],
    G_long: ['gun:mp5', 'gun:benelli', 'gun:ar15', 'gun:akm', 'gun:sks'],
    G_mil: ['gun:ar15', 'gun:akm', 'gun:m24', 'gun:mp5', 'gun:benelli'],
    G_ammo: Object.keys(AMMO).filter((k) => k !== 'arrow').map((k) => 'ammo:' + k),
    G_att: ['reddot', 'holo', 'acog', 'scope8', 'supp', 'grip', 'laser', 'wlight', 'extmag'],
    G_attLow: ['reddot', 'holo', 'grip', 'laser', 'wlight', 'extmag'],
    G_mat: ['cloth', 'pipe', 'scrap', 'wood', 'rope', 'tape'],
    G_food: ['beans', 'tuna', 'cereal', 'chips', 'apple'],
    G_drink: ['water', 'soda', 'dirty'],
    G_med: ['bandage', 'disinfect', 'medkit', 'vaccine']
  };
  const LOOT = {
    fridge: { n: [0, 3], t: [['water', 5], ['soda', 4], ['apple', 3], ['beans', 1], ['tuna', 1], ['dirty', 1.2]] },
    sink: { n: [0, 2], t: [['dirty', 5], ['disinfect', 3], ['purifier', 3], ['bandage', 1], ['cloth', 1.5]] },
    cabinet: { n: [0, 3], t: [['beans', 5], ['tuna', 4], ['cereal', 4], ['chips', 3], ['water', 3], ['purifier', 2], ['soda', 2], ['battery', 1], ['tape', 1], ['melee:knife', 0.5]] },
    medcab: { n: [0, 2], t: [['bandage', 6], ['disinfect', 5], ['medkit', 1.6], ['vaccine', 0.6]] },
    drawer: { n: [0, 2], t: [['battery', 4], ['bandage', 2], ['ammo:9mm', 3], ['ammo:.45ACP', 1.5], ['cereal', 2], ['cloth', 2], ['tape', 1], ['G_attLow', 0.5], ['G_pistol', 0.35], ['melee:knife', 0.4]] },
    nightstand: { n: [0, 2], t: [['battery', 3], ['ammo:9mm', 3], ['ammo:.45ACP', 2], ['bandage', 2], ['G_pistol', 0.6], ['laser', 0.3], ['cereal', 1]] },
    wardrobe: { n: [0, 2], t: [['cloth', 3], ['jacket', 1.2], ['workwear', 0.8], ['bag_s', 1], ['bag_m', 0.5], ['ammo:12ga', 2], ['gun:benelli', 0.25], ['gun:sks', 0.15], ['melee:bat', 0.6], ['rope', 1]] },
    bookshelf: { n: [0, 1], t: [['battery', 2], ['ammo:9mm', 1], ['vaccine', 0.25], ['cereal', 1], ['tape', 1]] },
    table: { n: [0, 2], t: [['chips', 3], ['cereal', 3], ['soda', 3], ['water', 2], ['battery', 2], ['ammo:9mm', 1]] },
    desk: { n: [0, 2], t: [['battery', 3], ['ammo:9mm', 2], ['tape', 2], ['G_attLow', 0.5], ['G_pistol', 0.25], ['cereal', 2]] },
    boxes: { n: [1, 3], t: [['G_mat', 4], ['ammo:12ga', 2], ['ammo:5.56mm', 1.5], ['ammo:7.62x39mm', 1.5], ['battery', 2], ['beans', 2], ['bag_m', 0.4], ['melee:machete', 0.5]] },
    toolbox: { n: [1, 3], t: [['scrap', 4], ['pipe', 3], ['tape', 3], ['rope', 1.5], ['melee:axe', 0.8], ['battery', 2], ['purifier', 1], ['melee:machete', 0.6], ['melee:knife', 0.8]] },
    shelf: { n: [0, 3], t: [['dirty', 2], ['beans', 2], ['G_mat', 3], ['ammo:12ga', 1.5], ['ammo:7.62x39mm', 1], ['battery', 2], ['melee:bat', 0.4]] },
    // 시설 전용
    locker: { n: [1, 3], t: [['cloth', 2], ['jacket', 1], ['workwear', 1], ['bag_s', 1.4], ['bag_m', 0.6], ['bandage', 2], ['battery', 2], ['G_attLow', 0.6], ['ammo:9mm', 1.5]] },
    gunrack: { n: [1, 3], t: [['G_long', 3], ['G_pistol', 2], ['G_ammo', 4], ['G_att', 3]] },
    crate: { n: [2, 4], t: [['G_ammo', 4], ['G_att', 2], ['G_mat', 2], ['medkit', 1], ['bag_l', 0.6], ['milvest', 0.4], ['G_mil', 0.8]] },
    ammobox: { n: [2, 4], t: [['G_ammo', 8], ['G_att', 1]] },
    register: { n: [0, 2], t: [['battery', 3], ['cereal', 2], ['chips', 2], ['soda', 2]] },
    martshelf: { n: [1, 4], t: [['G_food', 6], ['G_drink', 4], ['purifier', 1.5], ['battery', 2], ['bandage', 1], ['disinfect', 1]] },
    toolcab: { n: [1, 3], t: [['G_mat', 6], ['melee:axe', 0.6], ['wlight', 0.4], ['workwear', 0.5]] },
    medcart: { n: [1, 3], t: [['G_med', 6], ['purifier', 1]] }
  };
  // 장소별 추가 (경찰서 · 군부대 · 송신탑은 무기가 많음)
  const ZONE_BONUS = {
    police: { extra: 1, t: [['G_pistol', 2], ['gun:benelli', 1], ['gun:ar15', 0.6], ['G_ammo', 3], ['riot', 0.6], ['G_attLow', 1.5]] },
    military: { extra: 1, t: [['G_mil', 2], ['G_ammo', 4], ['G_att', 2], ['milvest', 0.5], ['bag_l', 0.6]] },
    tower: { extra: 2, t: [['G_mil', 3], ['gun:m24', 1], ['G_ammo', 5], ['G_att', 4], ['scope8', 1], ['milvest', 0.6], ['bag_l', 0.6]] },
    prison: { extra: 0, t: [['melee:knife', 1], ['riot', 0.4], ['G_pistol', 0.6], ['ammo:12ga', 1], ['cloth', 2]] },
    fire: { extra: 0, t: [['melee:axe', 1], ['workwear', 1], ['G_med', 2]] },
    factory: { extra: 0, t: [['G_mat', 4]] },
    construction: { extra: 0, t: [['G_mat', 4], ['workwear', 0.6]] },
    lumber: { extra: 0, t: [['wood', 4], ['rope', 2], ['melee:axe', 0.6]] },
    school: { extra: 0, t: [['bag_s', 1.5], ['G_food', 1]] },
    city: { extra: 0, t: [['G_attLow', 0.6], ['G_pistol', 0.3]] }
  };
  // 바닥에 떨어진 물건
  const FLOOR = [['G_food', 4], ['G_drink', 3], ['bandage', 2], ['battery', 2], ['G_mat', 3], ['G_ammo', 1.5], ['G_attLow', 0.5], ['G_pistol', 0.25], ['melee:bat', 0.3], ['melee:knife', 0.3], ['cloth', 2]];

  const DAY_SEC = 24 * 60;            // 하루 = 실제 24분 (게임 1분 = 실제 1초)
  const NEED_BASE = 100 / DAY_SEC;    // 가득 채우면 가만히 있을 때 딱 하루 버팀
  const BASE_CAP = 8;                 // 배낭 없이 주머니 칸
  const LEASH = 42;                   // 이 거리보다 멀어지면 좀비가 추적을 포기

  // 활 (무기 목록에 보이지 않게 등록)
  const CAT = window.UrbanFPS.WEAPON_CATALOG;
  if (CAT && !CAT.zbow) {
    Object.defineProperty(CAT, 'zbow', {
      enumerable: false,
      value: {
        id: 'zbow', name: '사냥용 활', shortName: '활', ammoType: 'arrow', opticName: '맨눈 조준', opticType: 'ironsight',
        fireModes: ['SEMI'], defaultFireMode: 'SEMI', rpm: 55, damage: 115, headMultiplier: 2.6, magSize: 1, reserveMax: 30,
        reloadTime: 0.95, adsFov: 58, hipSpread: 0.022, adsSpread: 0.0016, recoilPitch: 0.01, recoilYaw: 0.004, drawTime: 0.45,
        hipPos: { x: 0.16, y: -0.2, z: -0.42 }, adsPos: { x: 0.0, y: -0.06, z: -0.4 }, muzzleZ: -0.4, category: 'DMR',
        range: 70, minDmg: 0.6, longSpread: 0.004, heatMul: 0.2,
        suppressed: true, noFlash: true, soundId: 'bow'
      }
    });
  }

  let UID = 1;

  window.UrbanFPS.ZSurvival = class ZSurvival {
    constructor(game) {
      this.game = game;
      this.on = false;
      this.uiOpen = false;
      this._v1 = new V3();
      this._v2 = new V3();
      this._buildUseRig();
      this._buildDom();
      this.floor = [];
      this.floorGroup = new THREE.Group();
      game.scene.add(this.floorGroup);
      window.addEventListener('beforeunload', () => { if (this.on && !this.game.playerDead) this.save(true); });
      // 가방이 열린 뒤 F를 한 번 떼야 제작대 전환 (길게 눌러 뒤진 F가 그대로 넘어가지 않게)
      this._fHeld = false; this._fDown = false;
      window.addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat) this._fDown = true; });
      window.addEventListener('keyup', (e) => { if (e.code === 'KeyF') { this._fDown = false; this._fHeld = false; } });
    }

    get active() { return this.on; }

    // =================================================================
    // 시작 / 종료
    // =================================================================
    start() {
      const g = this.game;
      this.on = true;
      g.maxHp = 100;
      g.hp = 100;
      g.armor = 0;
      g.staminaMax = 200;
      g.stamina = 200;
      g.fragCount = 0;
      g.smokeCount = 0;
      g.bag.medkits = 0;
      g.bag.adrenaline = 0;
      g.bag.airstrike = 0;
      for (const k of Object.keys(g.bag.ammo)) g.bag.ammo[k] = 0;
      for (const k of Object.keys(AMMO)) g.bag.ammo[k] = 0;
      this.hunger = 85;
      this.thirst = 80;
      this.infection = 0;
      this.bleed = 0;
      this.dirtyWounds = 0;
      this.immuneT = 0;
      this.battery = 100;
      this.torch = false;
      this.inv = {};
      this.guns = [];          // 가진 총 (장착 여부와 무관) { uid, gid, att, mag, inst }
      this.melees = [];        // 가진 근접무기 아이디
      this.slots = [null, null, null]; // 1~3번 칸 { t:'gun', o } | { t:'melee', id }
      this.cur = -1;           // 들고 있는 칸 (-1 = 주먹 · 손전등)
      this.wear = null;
      this.armorHp = 0;
      this.pack = null;
      this.page = 'gear';
      this.loot = null;        // 뒤지는 중인 가구 / 바닥
      this.openAtt = null;     // 부착물 창을 연 총 uid
      this.min = 8 * 60;       // 오전 8시 시작
      this.day = 1;
      this.time = 0;
      this.use = null;
      this.searchT = 0;
      this.searchTarget = null;
      this.stepT = 0;
      this.popT = 0;
      this.alertCd = 0;
      this.saveT = 60;
      this.deathReason = null;
      this.searched = 0;
      this.kills0 = g.kills || 0;
      // 근접: 맨주먹으로 시작
      g.melee.allowed = [4];
      g.melee.onSwing = (m) => this._onSwing(m);
      g.melee.idx = 4;
      g.melee.active = true;
      g.melee._equip();
      this._syncWeapons(null);
      // 손전등 (빛 개수가 바뀌면 셰이더를 다시 컴파일하므로 켜고 끌 때는 밝기만 바꿈)
      if (!this.light) {
        this.light = new THREE.SpotLight(0xfff1d6, 0, 46, 0.5, 0.8, 1.6);
        this.light.position.set(-0.12, -0.08, 0);
        this.lightTarget = new THREE.Object3D();
        this.lightTarget.position.set(-0.05, -0.15, -6);
        g.camera.add(this.light);
        g.camera.add(this.lightTarget);
        this.light.target = this.lightTarget;
      }
      this.light.intensity = 0;
      // 가구 · 바닥 물건 초기화
      for (const c of g.map.zContainers || []) { c.searched = false; c.items = null; }
      this._initFloor();
      // 시계 → 하늘
      g.map.zClock = true;
      this._applyClock(true);
      // 좀비
      g.enemyManager.zsurv = this;
      // HUD
      this.dom.hud.classList.remove('hidden');
      this.dom.clock.classList.remove('hidden');
      this.dom.slots.classList.remove('hidden');
      this._kgSaved = this._kgSaved || g.dom.keyguide.querySelector('.kg-body').innerHTML;
      g.dom.keyguide.querySelector('.kg-body').innerHTML = `
        <div><b>WASD</b> 이동 · <b>Shift</b> 달리기(소리·배고픔↑) · <b>C</b> 앉기(조용히)</div>
        <div><b>좌클릭</b> 주먹/근접 · 사격 · <b>우클릭</b> 조준 · <b>M</b> 지도</div>
        <div><b>F 길게</b> 가구 뒤지기 → 원하는 것만 가져가기 · <b>F</b> 바닥 물건 줍기</div>
        <div><b>Tab · I</b> 가방 (가방 안에서 <b>F</b> = 제작대)</div>
        <div><b>1~3</b> 장착한 무기 · <b>4</b> 주먹·손전등 · <b>L</b> 손전등</div>
        <div><b>H</b> 붕대 · <b>J</b> 소독제 · <b>K</b> 구급상자 · <b>U</b> 백신 · <b>6</b> 먹기 · <b>7</b> 마시기</div>
        <div>좀비는 <b>보거나 소리를 들어야</b> 쫓아오고 멀어지면 포기합니다. 총소리는 멀리 퍼집니다.</div>`;
      this._hudT = 0;
      // 로그인한 사용자: 저장된 게임 이어하기
      const A = window.UrbanFPS.Account;
      const saved = A && A.user && !A.guest ? A.load('zapoc') : null;
      if (saved && saved.v === 2) {
        this._askContinue(saved);
      } else {
        this._initialZombies();
      }
      this._renderSlots();
      this.hud(0, true);
    }

    stop() {
      if (!this.on) return;
      const g = this.game;
      this.on = false;
      this._closeInv();
      this.use = null;
      this.useRoot.visible = false;
      this.dom.hud.classList.add('hidden');
      this.dom.clock.classList.add('hidden');
      this.dom.slots.classList.add('hidden');
      this.dom.modal.classList.add('hidden');
      if (this.light) this.light.intensity = 0;
      this._clearFloorMeshes();
      this.floor = [];
      g.map.zClock = false;
      g.melee.allowed = null;
      g.melee.onSwing = null;
      g.melee.torchOn = false;
      if (g.melee.idx >= 4) g.melee.idx = 0;
      g.enemyManager.zsurv = null;
      g.maxHp = 150;
      g.staminaMax = 100;
      g.staminaRegenMul = 1;
      if (this._kgSaved) g.dom.keyguide.querySelector('.kg-body').innerHTML = this._kgSaved;
    }

    // =================================================================
    // 총 인스턴스 (부착물 반영) · 무기 칸
    // =================================================================
    _newGun(gid, mag = 0, att = null) {
      return { uid: UID++, gid, att: att || {}, mag, inst: null };
    }

    // 총 모델 + 부착물 → 무기 관리자용 인스턴스
    _inst(o) {
      if (o.inst) return o.inst;
      const W = this.game.weapons;
      const def = ZGUNS[o.gid];
      let w;
      if (def.base === 'zbow') {
        w = { ...CAT.zbow, mag: 0, reserve: 0, fireMode: 'SEMI', scopeZoom: 1, meshData: this._buildBowMesh() };
      } else {
        // 원래 달린 조준경은 빼고 만듦 (부착물로 직접 장착)
        const keep = {};
        const noop = () => {};
        const names = ['addRoundRedDotOptic', 'addAcogMesh', 'addScopeMesh', 'addPSOMesh'];
        if (def.bare) {
          for (const n of names) { keep[n] = window[n]; window[n] = noop; }
          keep.buildHoloSight = window.buildHoloSight;
          window.buildHoloSight = () => new THREE.Group();
        }
        try { w = W.instantiateWeapon(def.base, 0, 0); } finally { for (const n in keep) window[n] = keep[n]; }
        if (def.over) Object.assign(w, def.over);
        if (def.bare && window.addIronSights) {
          window.addIronSights(w.meshData.group, 0.066, 0.02, (w.muzzleZ || -0.6) + 0.06, new THREE.MeshStandardMaterial({ color: 0x1d2127, roughness: 0.4, metalness: 0.8 }));
          w.opticType = 'ironsight';
          w.adsPos = { ...w.adsPos, y: -0.066 };
          w.adsFov = 60;
        }
      }
      w.zgid = o.gid;
      w.mag = o.mag;
      this._applyAtt(w, o);
      o.inst = w;
      return w;
    }

    _applyAtt(w, o) {
      const def = ZGUNS[o.gid];
      const A = o.att;
      const grp = w.meshData.group;
      const mnt = def.m;
      const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.45, metalness: 0.7 });
      const matte = new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.6, metalness: 0.4 });
      const glass = new THREE.MeshBasicMaterial({ color: 0xe8e2d4, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false });
      const box = (sx, sy, sz, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); grp.add(m); return m; };
      const cyl = (r, l, mat, x, y, z, seg = 12) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); grp.add(m); return m; };
      w.opticNameZ = '기계식 조준';
      if (mnt && A.optic) {
        const rail = mnt.rail, oz = mnt.oz;
        // 피카티니 레일 받침
        box(0.024, 0.008, 0.12, dark, 0, rail - 0.002, oz);
        if (A.optic === 'reddot' || A.optic === 'holo') {
          const c = rail + 0.024;
          window.addRoundRedDotOptic(grp, c, oz, A.optic === 'holo', dark, glass, matte);
          w.opticType = 'reddot';
          w.acog = false;
          w.adsPos = { ...w.adsPos, y: -c };
          w.adsFov = A.optic === 'holo' ? 57 : 55;
          w.opticNameZ = ITEMS[A.optic].name;
        } else if (A.optic === 'acog') {
          window.addAcogMesh(grp, rail + 0.004, oz, dark, matte, dark, glass);
          w.opticType = 'scope';
          w.acog = true;
          w.defaultZoom = 4; w.minZoom = 4; w.maxZoom = 4; w.zoomAdjustable = false; w.scopeZoom = 4;
          w.adsFov = 27.5;
          w.adsPos = { ...w.adsPos, y: -(rail + 0.036) };
          w.opticNameZ = '4배율 스코프';
        } else if (A.optic === 'scope8') {
          const c = rail + 0.03;
          window.addScopeMesh(grp, c, oz - 0.01, 0.27, dark, matte, 0.034);
          w.opticType = 'scope';
          w.acog = false;
          w.defaultZoom = 8; w.minZoom = 4; w.maxZoom = 8; w.zoomAdjustable = true; w.scopeZoom = 6;
          w.adsFov = 11;
          w.adsPos = { ...w.adsPos, y: -c };
          w.opticNameZ = '고배율 스코프';
        }
      }
      const mz = w.meshData.muzzleZ != null ? w.meshData.muzzleZ : (w.muzzleZ || -0.6);
      const my = w.meshData.muzzleY != null ? w.meshData.muzzleY : 0.012;
      if (A.muzzle) {
        const diy = A.muzzle === 'supp_diy';
        const L = def.kind === 'pistol' ? 0.13 : 0.18;
        cyl(def.kind === 'pistol' ? 0.014 : 0.019, L, diy ? new THREE.MeshStandardMaterial({ color: 0x77776c, roughness: 0.55, metalness: 0.6 }) : dark, 0, my, mz - L / 2 + 0.01, 16);
        if (diy) for (const k of [0.25, 0.6]) cyl(0.0205, 0.025, new THREE.MeshStandardMaterial({ color: 0x8c9096, roughness: 0.8 }), 0, my, mz - L * k, 12);
        if (w.meshData.muzzleFlash) w.meshData.muzzleFlash.position.z = mz - L;
        w.suppressed = true;
        w.soundId = 'vss';
        w.noiseMul = diy ? 0.45 : 0.3;
      }
      if (mnt && A.grip) {
        if (window.UrbanFPS.buildVerticalGrip) {
          const gp = window.UrbanFPS.buildVerticalGrip(dark, dark);
          gp.position.set(0, mnt.gy + 0.003, mnt.gz);
          gp.scale.setScalar(0.85);
          grp.add(gp);
        } else box(0.026, 0.07, 0.03, dark, 0, mnt.gy - 0.035, mnt.gz);
        w.recoilPitch *= 0.72;
        w.recoilYaw *= 0.62;
      }
      if (mnt && A.laser) {
        box(0.018, 0.022, 0.05, dark, 0.03, mnt.ly, mnt.lz);
        const beamMat = new THREE.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 14, 4), beamMat);
        beam.rotation.x = Math.PI / 2;
        beam.position.set(0.03, mnt.ly, mnt.lz - 7.03);
        beam.userData.fpOnly = true;
        grp.add(beam);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff4040 }));
        dot.position.set(0.03, mnt.ly, mnt.lz - 0.027);
        grp.add(dot);
        w.hipSpread *= 0.55;
      }
      if (mnt && A.light) {
        cyl(0.013, 0.07, dark, -0.03, mnt.ly, mnt.lz + 0.04, 14);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.011, 14), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
        lens.position.set(-0.03, mnt.ly, mnt.lz + 0.004);
        lens.rotation.y = Math.PI;
        grp.add(lens);
      }
      if (A.mag) w.magSize = Math.round(w.magSize * 1.5);
      w.name = def.name;
      w.shortName = def.name.replace(/ \(.*\)$/, '');
      w.opticName = w.opticNameZ;
      grp.traverse((ob) => { ob.userData.fpOnly = true; });
    }

    // 활 모델 (활대 · 시위 · 걸린 화살)
    _buildBowMesh() {
      const g = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a24, roughness: 0.6 });
      const wrap = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.9 });
      const str = new THREE.MeshBasicMaterial({ color: 0xe8e0c8 });
      // 활대: 위 · 아래로 휘어진 팔 (활을 옆으로 살짝 기울여 듦)
      const limb = (dir) => {
        const curve = new THREE.QuadraticBezierCurve3(new V3(0, 0.04 * dir, 0), new V3(0, 0.3 * dir, 0.07), new V3(0, 0.5 * dir, -0.05));
        const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.011, 7, false), wood);
        g.add(m);
        return curve.getPoint(1);
      };
      const top = limb(1), bot = limb(-1);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 10), wrap);
      g.add(grip);
      // 시위 (활 끝 → 당김 지점)
      const nock = new V3(0, 0, 0.14);
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, top.distanceTo(nock), 4), str);
      s1.position.copy(top).add(nock).multiplyScalar(0.5); s1.lookAt(nock); s1.rotateX(Math.PI / 2); g.add(s1);
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, bot.distanceTo(nock), 4), str);
      s2.position.copy(bot).add(nock).multiplyScalar(0.5); s2.lookAt(nock); s2.rotateX(Math.PI / 2); g.add(s2);
      // 화살
      const arrow = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.62, 6), new THREE.MeshStandardMaterial({ color: 0xb8925a, roughness: 0.6 }));
      shaft.rotation.x = Math.PI / 2;
      shaft.position.z = -0.17;
      arrow.add(shaft);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.04, 4), new THREE.MeshStandardMaterial({ color: 0x8a8f94, metalness: 0.7, roughness: 0.4 }));
      head.rotation.x = -Math.PI / 2;
      head.position.z = -0.5;
      arrow.add(head);
      for (let i = 0; i < 3; i++) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.016, 0.05), new THREE.MeshStandardMaterial({ color: 0xa01818, side: THREE.DoubleSide }));
        f.position.set(0, 0, 0.1);
        f.rotation.z = (i / 3) * Math.PI * 2;
        f.translateY(0.007);
        arrow.add(f);
      }
      arrow.position.set(0.012, 0, 0);
      g.add(arrow);
      g.rotation.z = 0.35;
      const hand = window.UrbanFPS.buildFPHand ? window.UrbanFPS.buildFPHand(-1, { pose: 'grip' }) : null;
      if (hand) { hand.rotation.set(0, 0, Math.PI / 2); hand.position.set(-0.03, 0.0, 0.045); g.add(hand); }
      const flash = new THREE.Group();
      flash.visible = false;
      const outer = new THREE.Group();
      outer.add(g);
      outer.add(flash);
      outer.traverse((o) => { o.userData.fpOnly = true; });
      return { group: outer, slideMesh: null, magMesh: null, magRestPos: { x: 0, y: 0, z: 0 }, chargingHandle: null, handleRestZ: 0, muzzleFlash: flash, spinner: null, muzzleY: 0, muzzleZ: -0.5, sightDot: null, arrow };
    }

    // 들고 있는 총만 무기 관리자에 넣음 (총이 없으면 보이지 않는 빈 권총)
    _syncWeapons(o) {
      const W = this.game.weapons;
      if (!this.dummy) { this.dummy = W.instantiateWeapon('glock19', 0, 0); this.dummy.zDummy = true; }
      W.weapons = [o ? this._inst(o) : this.dummy];
      W.currentIndex = 0;
      W.reloading = false;
      W.isAds = false;
      W._attachCurrentMesh();
      if (!o) W.weaponRoot.visible = false;
    }

    // 칸 선택: -1 = 주먹 · 손전등
    selectSlot(i, quiet) {
      const g = this.game;
      if (this.use) return;
      const s = i >= 0 ? this.slots[i] : null;
      if (i >= 0 && !s) { g._showBanner(`${i + 1}번 칸이 비어 있습니다 — 가방(Tab)에서 무기를 장착하세요`, 1.6); return; }
      this.cur = s ? i : -1;
      // 쥐고 있던 총의 탄창 상태 저장
      for (const o of this.guns) if (o.inst) o.mag = o.inst.mag;
      if (!s || s.t === 'melee') {
        this._syncWeapons(null);
        g.melee.allowed = [s ? ZMELEE[s.id].mi : 4];
        g.melee.idx = s ? ZMELEE[s.id].mi : 4;
        g.melee.active = true;
        g.melee._equip();
      } else {
        this._syncWeapons(s.o);
        g.melee.exit();
        g.weapons.swappingTimer = g.weapons.getCurrentWeapon().drawTime;
        if (!quiet) g._showBanner(`${s.o.inst.name}${s.o.inst.mag <= 0 ? ' — [R] 재장전' : ''}`, 1.0);
      }
      g._updateWeaponUI();
      this._renderSlots();
    }

    // 지금 손에 든 칸에서 그 물건이 빠지면 주먹으로
    _refreshHeld() {
      if (this.cur >= 0 && !this.slots[this.cur]) this.selectSlot(-1, true);
      else if (this.cur >= 0) this.selectSlot(this.cur, true);
      this._renderSlots();
    }

    // =================================================================
    // 키 입력 (true = 이 모드가 처리함)
    // =================================================================
    onKey(code, wasDown) {
      const g = this.game;
      if (this.modalOpen) return true;
      if (this.uiOpen) {
        if (wasDown) return true;
        if (code === 'Escape' || code === 'Tab' || code === 'KeyI') this._closeInv();
        else if (code === 'KeyF' && !this._fHeld) { this.page = this.page === 'gear' ? 'craft' : 'gear'; this._renderInv(); }
        return true;
      }
      if (wasDown) return ['Tab', 'KeyI', 'KeyL', 'KeyH', 'KeyJ', 'KeyK', 'KeyU', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'KeyN', 'KeyX', 'KeyG', 'KeyT', 'KeyV', 'KeyB'].includes(code);
      switch (code) {
        case 'Tab': case 'KeyI': this._openInv(); return true;
        case 'KeyL': this._toggleTorch(); return true;
        case 'KeyH': this.tryUse('bandage'); return true;
        case 'KeyJ': this.tryUse('disinfect'); return true;
        case 'KeyK': this.tryUse('medkit'); return true;
        case 'KeyU': this.tryUse('vaccine'); return true;
        case 'Digit6': { const f = G.G_food.find((id) => this.inv[id] > 0); if (f) this.tryUse(f); else g._showBanner('먹을 것이 없습니다 — 냉장고 · 주방 수납장을 뒤져 보세요', 1.6); return true; }
        case 'Digit7': { const d = ['water', 'soda'].find((id) => this.inv[id] > 0); if (d) this.tryUse(d); else if (this.inv.dirty > 0) g._showBanner('깨끗한 물이 없습니다 — 오염된 물은 가방에서 직접 마시거나 정화제로 정화하세요', 2); else g._showBanner('마실 것이 없습니다 — 냉장고 · 싱크대를 뒤져 보세요', 1.6); return true; }
        case 'Digit1': case 'Digit2': case 'Digit3': {
          const i = Number(code.slice(5)) - 1;
          if (this.cur === i) this.selectSlot(-1); else this.selectSlot(i);
          return true;
        }
        case 'Digit4': case 'Digit5': if (this.cur !== -1) this.selectSlot(-1); return true;
        case 'KeyN': g._showBanner('야간투시경이 없습니다 — [L] 손전등을 켜세요 (좀비 눈에도 잘 띕니다)', 1.8); return true;
        case 'KeyX': case 'KeyG': case 'KeyT': case 'KeyV': case 'KeyB': return true;
        default: return false;
      }
    }

    onWheel(dir) {
      if (this.use || this.uiOpen) return;
      // 휠: 주먹 → 1 → 2 → 3 (빈 칸은 건너뜀)
      const order = [-1, 0, 1, 2].filter((i) => i === -1 || this.slots[i]);
      const next = order[(order.indexOf(this.cur) + (dir > 0 ? 1 : -1) + order.length) % order.length];
      if (next !== this.cur) this.selectSlot(next, true);
    }

    speedMul() {
      if (this.use) return 0.45;
      let k = 1;
      if (this.hunger <= 0 || this.thirst <= 0) k *= 0.85;
      if (this.infection >= 75) k *= 0.88;
      if (this.wear === 'riot' || this.wear === 'milvest') k *= 0.94; // 무거운 방호복
      return k;
    }
    canSprint() { return !this.use; }

    // 손전등: 맨손 · 근접무기일 때는 손에 든 손전등, 총은 총기 플래시가 있어야 켜짐
    _torchUsable() {
      const s = this.cur >= 0 ? this.slots[this.cur] : null;
      if (!s || s.t === 'melee') return true;
      return !!s.o.att.light;
    }
    _toggleTorch() {
      const g = this.game;
      if (!this.torch && this.battery <= 0) { g._showBanner('손전등 배터리가 없습니다 — 건전지를 찾으세요', 1.6); return; }
      this.torch = !this.torch;
      if (g.audio.playReloadStage) g.audio.playReloadStage('magIn');
      if (this.torch && !this._torchUsable()) g._showBanner('총을 든 채로는 손전등을 쓸 수 없습니다 — 총기 플래시를 달거나 [4] 맨손으로', 2);
      else g._showBanner(this.torch ? `손전등 켬 (배터리 ${Math.ceil(this.battery)}%) — 좀비 눈에 더 잘 띕니다` : '손전등 끔', 1.2);
    }

    // 휘두를 때: 스태미나 · 배고픔 · 목마름 소모 + 작은 소리
    _onSwing(m) {
      const g = this.game;
      if (this.use) return false;
      const cost = m.id === 'axe' ? 16 : m.id === 'bat' ? 12 : m.id === 'fists' ? 7 : m.id === 'spear' ? 10 : 9;
      if (g.stamina < cost * 0.5) { g._showBanner('너무 지쳐서 휘두를 수 없습니다', 0.8); return false; }
      g.stamina = Math.max(0, g.stamina - cost);
      const heavy = m.id === 'axe' || m.id === 'bat' ? 2 : 1;
      this.hunger = Math.max(0, this.hunger - 0.18 * heavy);
      this.thirst = Math.max(0, this.thirst - 0.25 * heavy);
      this.noise(g.playerPos.x, g.playerPos.z, 6);
      return true;
    }

    // 사격 소리: 멀리까지 좀비를 불러들임 (소총 · 저격총은 아주 크게)
    onShot(w) {
      const g = this.game;
      const def = ZGUNS[w && w.zgid] || null;
      const base = def ? def.noise : 90;
      const r = base * (w && w.noiseMul ? w.noiseMul : 1);
      this.noise(g.playerPos.x, g.playerPos.z, r);
      if (def && (def.kind === 'rifle' || def.kind === 'sniper') && !w.suppressed) this._boom(def.kind === 'sniper' ? 1 : 0.7);
    }

    // 소총 · 저격총: 총성 뒤에 묵직한 폭음 · 메아리를 덧붙여 크게
    _boom(k) {
      const A = this.game.audio;
      if (!A || !A.ctx || !A.masterGain) return;
      const ctx = A.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator();
      const gn = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(95, t);
      o.frequency.exponentialRampToValueAtTime(34, t + 0.35);
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(0.9 * k, t + 0.006);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(gn); gn.connect(A.masterGain);
      o.start(t); o.stop(t + 0.55);
      if (A._burst) {
        A._burst(t, 'lowpass', 900, 0.7, 0.7 * k, 0.45, 300);
        A._burst(t + 0.32, 'bandpass', 500, 0.8, 0.22 * k, 0.9, 260); // 먼 메아리
        A._burst(t + 0.75, 'bandpass', 420, 0.8, 0.1 * k, 1.1, 220);
      }
    }

    // 옷이 공격을 먼저 받아냄 (반환값 = 실제 체력 피해)
    absorbHit(dmg) {
      if (!this.on || !this.wear || this.armorHp <= 0) return dmg;
      const a = Math.min(this.armorHp, dmg);
      this.armorHp -= a;
      if (this.armorHp <= 0) {
        const nm = ITEMS[this.wear].name;
        this.wear = null;
        this.armorHp = 0;
        this.game._showBanner(`${nm}이(가) 찢어졌습니다 — 이제 좀비에게 그대로 물립니다`, 2.2);
      }
      return dmg - a;
    }

    // 피격: 출혈 · 감염 (백신 면역 중에는 감염 없음)
    onPlayerHit(dmg) {
      if (!this.on || dmg <= 0) return;
      this.bleed = Math.min(3, this.bleed + (dmg >= 10 ? 1 : 0.5));
      if (this.immuneT <= 0) {
        this.infection = Math.min(100, this.infection + 2.5 + dmg * 0.25);
        this.dirtyWounds = Math.min(3, this.dirtyWounds + 1);
      }
      if (this.use && R() < 0.5) this._cancelUse('공격받아 동작이 끊겼습니다');
    }

    onGameOver(badge, reason) {
      const g = this.game;
      if (g.dom.gameoverTitle) g.dom.gameoverTitle.textContent = this.deathReason === 'infection' ? '감염 — 당신도 그들이 되었다' : this.deathReason === 'starve' ? '굶주림과 탈수로 사망' : '감염자에게 사망';
      if (badge) badge.textContent = `SURVIVED ${this.day} DAY${this.day > 1 ? 'S' : ''} // 생존 실패`;
      if (reason) {
        reason.classList.remove('hidden');
        reason.textContent = `${this.day}일째 ${this._clockText()}에 사망 · 뒤진 가구 ${this.searched}곳${this._accountNote ? ' · ' + this._accountNote : ''}`;
      }
      const wv = document.getElementById('go-wave');
      if (wv) wv.textContent = `${this.day}일`;
      // 죽으면 저장 삭제 (생존 게임)
      const A = window.UrbanFPS.Account;
      if (A && A.user && !A.guest) A.clear('zapoc');
    }

    // =================================================================
    // 매 프레임
    // =================================================================
    update(dt, moving, sprinting) {
      if (!this.on) return;
      const g = this.game;
      if (this.modalOpen) return;
      if (g.playerDead) { this.useRoot.visible = false; this.light.intensity = 0; return; }
      this.time += dt;
      // ---- 시계 ----
      this.min += dt * (1440 / DAY_SEC);
      if (this.min >= 1440) {
        this.min -= 1440;
        this.day += 1;
        g._showBanner(`${this.day}일째 — 오늘도 살아남으세요`, 2.6);
        this.save();
      }
      this._applyClock(false);
      // ---- 자동 저장 (1분마다) ----
      this.saveT -= dt;
      if (this.saveT <= 0) { this.saveT = 60; this.save(true); }

      // ---- 배고픔 · 목마름 (달리기 · 도끼질은 더 빨리 줄어듦) ----
      const drain = sprinting ? 2.6 : moving ? 1.2 : 1;
      this.hunger = Math.max(0, this.hunger - NEED_BASE * 0.9 * drain * dt);
      this.thirst = Math.max(0, this.thirst - NEED_BASE * 1.05 * drain * dt);
      let hpLoss = 0;
      if (this.hunger <= 0) hpLoss += 0.22;
      if (this.thirst <= 0) hpLoss += 0.35;
      g.staminaRegenMul = (this.hunger < 15 || this.thirst < 15) ? 0.5 : 1;
      // ---- 출혈 ----
      if (this.bleed > 0) hpLoss += 0.3 * this.bleed;
      // ---- 감염 ----
      if (this.immuneT > 0) {
        this.immuneT -= dt;
        this.infection = Math.max(0, this.infection - 3 * dt);
        this.dirtyWounds = 0;
      } else {
        // 소독하지 않은 상처는 감염도를 천천히 올림 · 30 넘으면 감염이 스스로 진행
        if (this.dirtyWounds > 0) this.infection += 0.035 * this.dirtyWounds * dt;
        if (this.infection >= 30) this.infection += 0.05 * dt;
        this.infection = Math.min(100, this.infection);
        if (this.infection >= 50) hpLoss += this.infection >= 75 ? 0.3 : 0.12;
      }
      if (hpLoss > 0 && !g.playerDowned) {
        g.hp = Math.max(0, g.hp - hpLoss * dt);
        if (g.hp <= 0) {
          this.deathReason = this.infection >= 50 ? 'infection' : (this.hunger <= 0 || this.thirst <= 0) ? 'starve' : 'bleed';
          g._beginDeath(null);
        }
      }
      if (this.infection >= 100 && !g.playerDead) {
        this.deathReason = 'infection';
        g.hp = 0;
        g._beginDeath(null);
      }
      // 감염이 심하면 화면이 흐려지고 붉게 맥동
      g.suppress = Math.max(g.suppress || 0, this.infection >= 60 ? (this.infection - 60) / 80 : 0);

      // ---- 발소리 (달리기 = 멀리, 걷기 = 가까이, 앉아 걷기 = 거의 없음) ----
      this.stepT -= dt;
      if (moving && this.stepT <= 0) {
        this.stepT = 0.5;
        const r = sprinting ? 15 : g.stance === 'stand' ? 5 : 0;
        if (r > 0) this.noise(g.playerPos.x, g.playerPos.z, r);
      }

      // ---- 손전등 ----
      const lit = this.torch && this._torchUsable();
      if (lit) {
        this.battery = Math.max(0, this.battery - dt * (100 / 660));
        if (this.battery <= 0) { this.torch = false; g._showBanner('손전등 배터리가 다 떨어졌습니다', 1.6); }
      }
      let li = lit ? 1.2 : 0;
      if (lit && this.battery < 10 && Math.sin(this.time * 23) + Math.sin(this.time * 7.3) > 1.3) li *= 0.25;
      this.light.intensity = li;
      g.melee.torchOn = this.torch && g.melee.active && g.melee.cur.id === 'fists';
      // 활: 화살이 걸려 있을 때만 보임
      const cw = g.weapons.getCurrentWeapon();
      if (cw && cw.meshData && cw.meshData.arrow) cw.meshData.arrow.visible = cw.mag > 0;

      // ---- 아이템 사용 동작 (동작 중에는 사격 · 휘두르기 불가) ----
      if (this.use) { g.mouseDownLeft = false; g.justPressedLeft = false; g.weapons.isAds = false; }
      this._updateUse(dt);
      // ---- 바닥 물건 (가까운 것만 모델 표시) ----
      this._updateFloor(dt);
      // ---- 좀비 개체 수 유지 (웨이브 아님) ----
      this._updatePopulation(dt);
      this.alertCd -= dt;
    }

    // ---------- 시계 → 하늘 (새벽 4:30~7:30 · 해질녘 16:30~19:30 에 천천히 전환) ----------
    _applyClock(force) {
      const map = this.game.map;
      const h = this.min / 60;
      let b;
      if (h >= 7.5 && h < 16.5) b = 0;
      else if (h >= 16.5 && h < 19.5) b = ease((h - 16.5) / 3);
      else if (h >= 4.5 && h < 7.5) b = 1 - ease((h - 4.5) / 3);
      else b = 1;
      // 아침 노을은 동쪽, 저녁 노을은 서쪽
      const pal = map.palette;
      if (pal && pal.dusk) pal.dusk.sunPos[0] = h < 12 ? -170 : 170;
      map.isNight = b > 0.5;
      // 실내 천장 반사광: 낮에만 (밤에는 어둡게)
      if (map._sbM && map._sbM.ceiling) map._sbM.ceiling.emissiveIntensity = 1 - b * 0.97;
      if (force || Math.abs(b - map.nightBlend) > 0.002) {
        map.nightBlend = b;
        map.applyAtmosphere();
      }
    }
    _clockText() {
      const m = Math.floor(this.min);
      return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    }
    _phaseText() {
      const h = this.min / 60;
      if (h >= 4.5 && h < 7.5) return '새벽';
      if (h >= 7.5 && h < 16.5) return '낮';
      if (h >= 16.5 && h < 19.5) return '해질녘';
      return '밤';
    }

    // =================================================================
    // 물건 (가구 속 · 바닥 · 가방 공통 형식)
    //  { k:'item', id, n } · { k:'ammo', id, n } · { k:'gun', gid, mag, att } · { k:'melee', id }
    // =================================================================
    _pick(table) {
      let sum = 0;
      for (const [, w] of table) sum += w;
      let r = R() * sum;
      for (const [id, w] of table) { r -= w; if (r <= 0) return id; }
      return table[table.length - 1][0];
    }

    _entryFor(id) {
      if (G[id]) id = G[id][Math.floor(R() * G[id].length)];
      if (id.startsWith('gun:')) {
        const gid = id.slice(4);
        const cat = CAT[ZGUNS[gid].base];
        // 총에 탄이 조금 남아 있기도 함
        return { k: 'gun', gid, mag: R() < 0.35 ? Math.floor(R() * (cat ? cat.magSize : 5)) : 0, att: R() < 0.12 ? { laser: 'laser' } : {} };
      }
      if (id.startsWith('melee:')) return { k: 'melee', id: id.slice(6) };
      if (id.startsWith('ammo:')) { const t = id.slice(5); const a = AMMO[t]; return { k: 'ammo', id: t, n: a.n[0] + Math.floor(R() * (a.n[1] - a.n[0] + 1)) }; }
      return { k: 'item', id, n: 1 };
    }

    _rollLoot(c) {
      const L = LOOT[c.type] || LOOT.drawer;
      const Z = ZONE_BONUS[c.zone] || null;
      let n = L.n[0] + Math.floor(R() * (L.n[1] - L.n[0] + 1));
      const out = [];
      const add = (e) => {
        const same = out.find((o) => o.k === e.k && (e.k === 'item' || e.k === 'ammo') && o.id === e.id);
        if (same) same.n += e.n; else out.push(e);
      };
      for (let i = 0; i < n; i++) add(this._entryFor(this._pick(L.t)));
      if (Z) {
        const extra = Z.extra + (R() < 0.5 ? 1 : 0);
        for (let i = 0; i < extra; i++) if (R() < 0.75) add(this._entryFor(this._pick(Z.t)));
      }
      return out;
    }

    _entryName(e) {
      if (e.k === 'item') return `${ITEMS[e.id].icon} ${ITEMS[e.id].name}${e.n > 1 ? ` ×${e.n}` : ''}`;
      if (e.k === 'ammo') return `🟡 ${AMMO[e.id].name} ×${e.n}`;
      if (e.k === 'gun') { const at = Object.values(e.att || {}).map((a) => ITEMS[a].name); return `🔫 ${ZGUNS[e.gid].name}${at.length ? ` (+${at.join(', ')})` : ''}${e.mag > 0 ? ` · 장전 ${e.mag}발` : ''}`; }
      return `🔪 ${ZMELEE[e.id].name}`;
    }

    // ---------- 가방 칸 ----------
    capacity() { return BASE_CAP + (this.pack ? ITEMS[this.pack].cap : 0); }
    _gunSlotted(o) { return this.slots.some((s) => s && s.t === 'gun' && s.o === o); }
    _meleeSlotCount(id) { return this.slots.filter((s) => s && s.t === 'melee' && s.id === id).length; }
    used(extra) {
      const g = this.game;
      let u = 0;
      const inv = extra && extra.inv ? extra.inv : this.inv;
      for (const id in inv) if (inv[id] > 0) u += Math.ceil(inv[id] / ITEMS[id].stack) * ITEMS[id].sz;
      for (const t in AMMO) {
        const n = (g.bag.ammo[t] || 0) + (extra && extra.ammo && extra.ammo[t] ? extra.ammo[t] : 0);
        if (n > 0) u += Math.ceil(n / AMMO[t].stack);
      }
      for (const o of this.guns) if (!this._gunSlotted(o)) u += ZGUNS[o.gid].sz;
      const cnt = {};
      for (const id of this.melees) cnt[id] = (cnt[id] || 0) + 1;
      for (const id in cnt) u += Math.max(0, cnt[id] - this._meleeSlotCount(id)) * ZMELEE[id].sz;
      if (extra && extra.sz) u += extra.sz;
      return u;
    }
    // 들어가는 개수 (아이템 · 탄은 일부만 들어갈 수도)
    _fitCount(e) {
      const cap = this.capacity();
      if (e.k === 'item' || e.k === 'ammo') {
        let n = 0;
        for (let k = 1; k <= e.n; k++) {
          const ex = e.k === 'item' ? { inv: { ...this.inv, [e.id]: (this.inv[e.id] || 0) + k } } : { ammo: { [e.id]: k } };
          if (this.used(ex) <= cap) n = k; else break;
        }
        return n;
      }
      const sz = e.k === 'gun' ? ZGUNS[e.gid].sz : ZMELEE[e.id].sz;
      return this.used({ sz }) <= cap ? 1 : 0;
    }
    // 가방에 넣기 (들어간 개수 반환 · 남은 것은 e.n 에 남음)
    _take(e) {
      const g = this.game;
      const n = this._fitCount(e);
      if (n <= 0) return 0;
      if (e.k === 'item') { this.inv[e.id] = (this.inv[e.id] || 0) + n; e.n -= n; }
      else if (e.k === 'ammo') { g.bag.ammo[e.id] = (g.bag.ammo[e.id] || 0) + n; e.n -= n; }
      else if (e.k === 'gun') {
        const o = this._newGun(e.gid, e.mag || 0, { ...(e.att || {}) });
        this.guns.push(o);
        // 빈 무기 칸이 있으면 바로 장착
        const free = this.slots.indexOf(null);
        if (free >= 0) { this.slots[free] = { t: 'gun', o }; this._renderSlots(); }
      } else {
        this.melees.push(e.id);
        const free = this.slots.indexOf(null);
        if (free >= 0) { this.slots[free] = { t: 'melee', id: e.id }; this._renderSlots(); }
      }
      if (g.audio.playPickupChime) g.audio.playPickupChime();
      return n;
    }

    // ---------- 바닥 물건 ----------
    _initFloor() {
      this._clearFloorMeshes();
      this.floor = [];
      const spots = this.game.map.zFloorSpots || [];
      for (const s of spots) {
        if (R() > 0.62) continue;
        const e = this._entryFor(this._pick(s.zone && ZONE_BONUS[s.zone] && R() < 0.4 ? ZONE_BONUS[s.zone].t : FLOOR));
        this.floor.push({ x: s.x + (R() - 0.5) * 0.4, y: s.y, z: s.z + (R() - 0.5) * 0.4, e, ry: R() * 6.28, mesh: null });
      }
    }
    _clearFloorMeshes() {
      for (const f of this.floor) if (f.mesh) { this.floorGroup.remove(f.mesh); f.mesh = null; }
    }
    _dropEntry(e) {
      const g = this.game;
      const fwd = this._v1.set(0, 0, -1).applyQuaternion(g.camera.quaternion);
      const x = g.playerPos.x + fwd.x * 0.7, z = g.playerPos.z + fwd.z * 0.7;
      const y = g.map.getGroundHeightAt(x, z, g.playerPos.y - 1.0);
      this.floor.push({ x, y, z, e, ry: R() * 6.28, mesh: null });
    }
    _floorMesh(f) {
      const e = f.e;
      const grp = new THREE.Group();
      const S = (c, r = 0.6, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      if (e.k === 'item' && ITEMS[e.id].mesh) {
        const m = this._mkUseMesh(ITEMS[e.id].mesh).clone();
        m.scale.setScalar(1.15);
        m.traverse((o) => { o.userData.fpOnly = false; });
        // 눕혀 놓기
        if (['canRed', 'canBlue', 'canSoda', 'bottle', 'bottleDirty', 'spray', 'battery', 'roll'].includes(ITEMS[e.id].mesh)) { m.rotation.z = Math.PI / 2; m.position.y = 0.035; } else m.position.y = 0.04;
        grp.add(m);
      } else if (e.k === 'ammo') {
        const st = window.UrbanFPS.AMMO_STYLES && window.UrbanFPS.AMMO_STYLES[e.id];
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.1), S(st ? st.body : 0x7a5a2a, 0.8));
        b.position.y = 0.035;
        grp.add(b);
        const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.161, 0.02, 0.06), S(st ? st.accent : 0xfacc15, 0.5));
        s2.position.y = 0.05;
        grp.add(s2);
      } else if (e.k === 'gun') {
        const long = ZGUNS[e.gid].sz > 1;
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, long ? 0.62 : 0.18), S(0x1d2024, 0.45, 0.6));
        body.position.y = 0.03;
        grp.add(body);
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.1), S(0x15171a, 0.8));
        grip.position.set(0, 0.015, long ? 0.12 : 0.06);
        grip.rotation.x = 0.3;
        grp.add(grip);
        if (long) { const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.3, 8), S(0x2a2d31, 0.4, 0.8)); brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.04, -0.45); grp.add(brl); }
        grp.rotation.z = Math.PI / 2;
        grp.children.forEach((c) => { c.position.x += 0.03; });
      } else if (e.k === 'melee') {
        const h = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, e.id === 'spear' ? 1.4 : 0.6, 8), S(0x7a4a24, 0.7));
        h.rotation.z = Math.PI / 2;
        h.position.y = 0.02;
        grp.add(h);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.05), S(0xb8bcc2, 0.3, 0.9));
        head.position.set(e.id === 'spear' ? 0.72 : 0.3, 0.02, 0);
        grp.add(head);
      } else {
        const it = ITEMS[e.id];
        const big = it.cat === 'wear' || it.cat === 'pack';
        const b = new THREE.Mesh(new THREE.BoxGeometry(big ? 0.42 : 0.12, big ? 0.1 : 0.05, big ? 0.32 : 0.08), S(it.col || 0x666666, 0.85));
        b.position.y = big ? 0.05 : 0.025;
        grp.add(b);
      }
      grp.position.set(f.x, f.y + 0.005, f.z);
      grp.rotation.y = f.ry;
      return grp;
    }
    _updateFloor(dt) {
      this._floorT = (this._floorT || 0) - dt;
      if (this._floorT > 0) return;
      this._floorT = 0.5;
      const pp = this.game.playerPos;
      for (const f of this.floor) {
        const d = Math.abs(f.x - pp.x) + Math.abs(f.z - pp.z);
        if (d < 45 && !f.mesh) { f.mesh = this._floorMesh(f); this.floorGroup.add(f.mesh); }
        else if (d > 60 && f.mesh) { this.floorGroup.remove(f.mesh); f.mesh = null; }
      }
    }

    // =================================================================
    // [F] 가구 뒤지기 (길게) · 바닥 물건 줍기 (짧게)
    // =================================================================
    interact(dt) {
      const g = this.game;
      const P = g.dom.interactPrompt;
      const tapped = g.justPressedInteract;
      g.justPressedInteract = false;
      if (this.use || this.uiOpen || this.modalOpen || g.playerDowned) { P.classList.add('hidden'); this.searchT = 0; return; }
      const cam = g.camera.position;
      const fwd = this._v1.set(0, 0, -1).applyQuaternion(g.camera.quaternion);
      let best = null, bestS = Infinity;
      for (const c of g.map.zContainers || []) {
        const dx = c.x - cam.x, dy = c.y - cam.y, dz = c.z - cam.z;
        if (Math.abs(dx) > 2.4 || Math.abs(dz) > 2.4 || dy > 1.0 || dy < -2.1) continue;
        const d = Math.hypot(dx, dy, dz);
        if (d > 2.25) continue;
        const dot = (dx * fwd.x + dy * fwd.y + dz * fwd.z) / (d || 1);
        if (dot < 0.35 && d > 1.1) continue;
        const s = d - dot * 1.2;
        if (s < bestS) { bestS = s; best = c; }
      }
      // 바닥 물건 (보고 있는 것 우선)
      let fl = null, flS = Infinity;
      for (const f of this.floor) {
        const dx = f.x - cam.x, dy = f.y + 0.05 - cam.y, dz = f.z - cam.z;
        if (Math.abs(dx) > 2.4 || Math.abs(dz) > 2.4) continue;
        const d = Math.hypot(dx, dy, dz);
        if (d > 2.4) continue;
        const dot = (dx * fwd.x + dy * fwd.y + dz * fwd.z) / (d || 1);
        if (dot < 0.8) continue;
        const s = d * 0.6 - dot * 1.6;
        if (s < flS) { flS = s; fl = f; }
      }
      if (fl && (!best || flS < bestS - 0.2)) best = null; else fl = null;
      if (best) {
        // 벽 · 바닥 너머의 가구는 제외
        const tgt = this._v2.set(best.x, best.y, best.z);
        const back = new V3().subVectors(cam, tgt).normalize().multiplyScalar(0.75);
        tgt.add(back);
        if (g.map.isSegmentBlocked(cam, tgt)) best = null;
      }
      if (best !== this.searchTarget) { this.searchTarget = best; this.searchT = 0; }
      if (fl) {
        P.classList.remove('hidden');
        const fit = this._fitCount(fl.e);
        g.dom.interactText.textContent = `[F] ${this._entryName(fl.e)} 줍기${fit <= 0 ? ' — 가방이 꽉 찼습니다' : ''}`;
        if (tapped) {
          const before = fl.e.n;
          const got = this._take(fl.e);
          if (got <= 0) g._showBanner('가방 칸이 모자랍니다 — 배낭을 메거나 물건을 버리세요', 1.6);
          else {
            if ((fl.e.k === 'item' || fl.e.k === 'ammo') && fl.e.n > 0) this._toast(`${this._entryName({ ...fl.e, n: before - fl.e.n })} 주움 (나머지는 칸이 모자람)`);
            else {
              this._toast(`${this._entryName({ ...fl.e, n: before || 1 })} 주움`);
              if (fl.mesh) this.floorGroup.remove(fl.mesh);
              this.floor.splice(this.floor.indexOf(fl), 1);
            }
          }
          this._renderSlots();
        }
        return;
      }
      if (!best) { P.classList.add('hidden'); return; }
      P.classList.remove('hidden');
      if (best.searched) {
        const left = best.items ? best.items.length : 0;
        g.dom.interactText.textContent = left ? `[F] ${best.label} — 남은 물건 ${left}개 보기` : `${best.label} — 비어 있음`;
        if (tapped && left) this._openInv(best);
        return;
      }
      if (g.keys.KeyF) {
        this.searchT += dt;
        if (Math.floor(this.searchT * 1.2) !== Math.floor((this.searchT - dt) * 1.2)) {
          this.noise(g.playerPos.x, g.playerPos.z, 4);
          if (g.audio.playPickupChime && R() < 0.5) g.audio.playPickupChime();
        }
        const T = 1.5;
        const pct = Math.min(100, Math.round((this.searchT / T) * 100));
        const bar = '■'.repeat(Math.round(pct / 10)) + '□'.repeat(10 - Math.round(pct / 10));
        g.dom.interactText.textContent = `${best.label} 뒤지는 중… ${bar}`;
        if (this.searchT >= T) {
          this.searchT = 0;
          best.searched = true;
          best.items = this._rollLoot(best);
          this.searched += 1;
          g.keys.KeyF = false;
          if (best.items.length) this._openInv(best);
          else this._toast(`<span class="zl-src">${best.label}</span> 아무것도 없다`);
        }
      } else {
        this.searchT = 0;
        g.dom.interactText.textContent = `[F 길게] ${best.label} 뒤지기`;
      }
    }

    _toast(html) {
      const el = document.createElement('div');
      el.className = 'zloot-item';
      el.innerHTML = html;
      this.dom.loot.prepend(el);
      while (this.dom.loot.children.length > 5) this.dom.loot.lastChild.remove();
      setTimeout(() => el.classList.add('fade'), 4200);
      setTimeout(() => el.remove(), 5200);
    }

    // =================================================================
    // 아이템 사용 (동작이 끝나야 효과)
    // =================================================================
    tryUse(id) {
      const g = this.game;
      const it = ITEMS[id];
      if (!it) return false;
      if (this.use) { g._showBanner('이미 다른 동작 중입니다', 0.8); return false; }
      if (!(this.inv[id] > 0)) { g._showBanner(`${it.name}이(가) 없습니다`, 1.2); return false; }
      if (it.cat === 'wear') return this.wearItem(id);
      if (it.cat === 'pack') return this.wearPack(id);
      if (it.cat === 'mat' || it.cat === 'att') { g._showBanner(it.cat === 'att' ? '총의 [부착물] 버튼으로 장착하세요' : '제작대(가방에서 F)에서 쓰는 재료입니다', 1.4); return false; }
      if (id === 'purifier' && !(this.inv.dirty > 0)) { g._showBanner('정화할 오염된 물이 없습니다', 1.4); return false; }
      if ((id === 'bandage' || id === 'medkit') && g.hp >= g.maxHp && this.bleed <= 0) { g._showBanner('치료할 필요가 없습니다', 1.0); return false; }
      if (id === 'disinfect' && this.dirtyWounds <= 0 && this.infection <= 0) { g._showBanner('소독할 상처가 없습니다', 1.0); return false; }
      if (id === 'vaccine' && this.infection <= 0 && this.immuneT > 0) { g._showBanner('이미 면역 상태입니다', 1.0); return false; }
      if (id === 'battery' && this.battery >= 99) { g._showBanner('손전등 배터리가 가득 차 있습니다', 1.0); return false; }
      if ((it.cat === 'food') && this.hunger >= 99) { g._showBanner('배가 부릅니다', 1.0); return false; }
      if ((it.cat === 'drink') && this.thirst >= 99) { g._showBanner('목이 마르지 않습니다', 1.0); return false; }
      this._beginUse(id, it.dur, it.anim, it.mesh, it.name);
      return true;
    }

    // 옷 입기 (입던 옷은 가방으로)
    wearItem(id) {
      const g = this.game;
      if (this.wear) {
        // 입던 옷을 가방에 넣을 자리가 있어야 함 (닳은 내구도는 그대로 유지되지 않고 새 옷처럼 취급하지 않음 → 버림)
        g._showBanner(`${ITEMS[this.wear].name}을(를) 벗어 버렸습니다`, 1.2);
      }
      this.inv[id] -= 1; if (this.inv[id] <= 0) delete this.inv[id];
      this.wear = id;
      this.armorHp = ITEMS[id].armor;
      g._showBanner(`${ITEMS[id].name} 착용 — 좀비 공격을 ${ITEMS[id].armor}만큼 막아줍니다`, 1.8);
      if (this.uiOpen) this._renderInv();
      return false;
    }
    wearPack(id) {
      const g = this.game;
      const old = this.pack;
      this.inv[id] -= 1; if (this.inv[id] <= 0) delete this.inv[id];
      this.pack = id;
      if (old) {
        if (this._take({ k: 'item', id: old, n: 1 }) <= 0) { this._dropEntry({ k: 'item', id: old, n: 1 }); g._showBanner(`${ITEMS[old].name}은(는) 바닥에 내려놓았습니다`, 1.4); }
      }
      g._showBanner(`${ITEMS[id].name} 멤 — 가방 칸 ${this.capacity()}칸`, 1.6);
      if (this.uiOpen) this._renderInv();
      return false;
    }
    takeOff(kind) {
      const g = this.game;
      if (kind === 'pack' && this.pack) {
        const id = this.pack;
        this.pack = null;
        if (this.used() > this.capacity()) { this.pack = id; g._showBanner('짐이 너무 많아 배낭을 벗을 수 없습니다', 1.4); return; }
        if (this._take({ k: 'item', id, n: 1 }) <= 0) this._dropEntry({ k: 'item', id, n: 1 });
      } else if (kind === 'wear' && this.wear) {
        g._showBanner(`${ITEMS[this.wear].name}을(를) 벗어 버렸습니다 (닳은 옷)`, 1.4);
        this.wear = null;
        this.armorHp = 0;
      }
      this._renderInv();
    }

    craft(rid) {
      const g = this.game;
      const r = RECIPES.find((x) => x.id === rid);
      if (!r || this.use) return;
      for (const [m, n] of Object.entries(r.need)) if ((this.inv[m] || 0) < n) { g._showBanner('재료가 모자랍니다', 1.2); return; }
      this._closeInv();
      this._beginUse('craft:' + rid, r.dur, 'assemble', 'parts', `${r.name} 제작`);
    }

    _beginUse(id, dur, anim, mesh, label) {
      const g = this.game;
      this.use = { id, t: 0, dur, anim, label };
      g.weapons.isAds = false;
      g.weapons.reloading = false;
      if (g.melee.active) g.melee.t = -1;
      this._showUseMesh(mesh);
      this.useRoot.visible = true;
      this.dom.use.classList.remove('hidden');
      this.dom.useText.textContent = label;
    }

    _cancelUse(msg) {
      this.use = null;
      this.useRoot.visible = false;
      this.dom.use.classList.add('hidden');
      if (this.game.melee.active) this.game.melee.root.visible = true;
      if (msg) this.game._showBanner(msg, 1.2);
    }

    _finishUse(id) {
      const g = this.game;
      if (id.startsWith('craft:')) {
        const r = RECIPES.find((x) => x.id === id.slice(6));
        for (const [m, n] of Object.entries(r.need)) { this.inv[m] -= n; if (this.inv[m] <= 0) delete this.inv[m]; }
        const [k, a, n] = r.out;
        const e = k === 'gun' ? { k: 'gun', gid: a, mag: 0, att: {} } : k === 'melee' ? { k: 'melee', id: a } : k === 'ammo' ? { k: 'ammo', id: a, n } : { k: 'item', id: a, n };
        const want = e.n || 1;
        const got = this._take(e);
        if (got < want) { this._dropEntry(e); g._showBanner(`${r.name} 완성! 가방이 꽉 차서 바닥에 내려놓았습니다`, 2.2); }
        else g._showBanner(`${r.name} 완성!`, 1.8);
        this._renderSlots();
        return;
      }
      const it = ITEMS[id];
      this.inv[id] -= 1;
      if (this.inv[id] <= 0) delete this.inv[id];
      switch (id) {
        case 'dirty':
          this.thirst = clamp(this.thirst + it.thirst, 0, 100);
          if (this.immuneT <= 0) this.infection = Math.min(100, this.infection + it.infect);
          g._showBanner('오염된 물을 마셨습니다 — 속이 메스껍습니다 (감염도 상승)', 2);
          break;
        case 'purifier':
          this.inv.dirty -= 1; if (this.inv.dirty <= 0) delete this.inv.dirty;
          this.inv.water = (this.inv.water || 0) + 1;
          g._showBanner('물을 정화했습니다 — 생수 +1', 1.4);
          break;
        case 'bandage':
          g.hp = Math.min(g.maxHp, g.hp + it.heal);
          this.bleed = 0;
          g._showBanner('붕대를 감았습니다 — 출혈 멈춤 · 체력 +15', 1.4);
          break;
        case 'medkit':
          g.hp = Math.min(g.maxHp, g.hp + 30);
          this.bleed = 0;
          this.dirtyWounds = Math.max(0, this.dirtyWounds - 1);
          g._showBanner('구급상자 사용 — 체력 +30', 1.4);
          break;
        case 'disinfect':
          this.dirtyWounds = 0;
          this.infection = this.infection < 40 ? Math.max(0, this.infection - 18) : Math.max(0, this.infection - 5);
          g._showBanner(this.infection >= 35 ? '상처를 소독했지만 감염이 깊습니다 — 백신이 필요합니다' : '상처를 소독했습니다 — 감염도 감소', 1.8);
          break;
        case 'vaccine':
          this.immuneT = 480;
          this.dirtyWounds = 0;
          g._showBanner('백신 주사 — 감염이 사라지고 8분간 면역', 2);
          break;
        case 'battery':
          this.battery = 100;
          g._showBanner('손전등 건전지 교체 — 100%', 1.2);
          break;
        default:
          if (it.hunger) this.hunger = clamp(this.hunger + it.hunger, 0, 100);
          if (it.thirst) this.thirst = clamp(this.thirst + it.thirst, 0, 100);
          g._showBanner(`${it.name} — ${it.desc}`, 1.2);
      }
    }

    // ---------- 1인칭 사용 동작 ----------
    _buildUseRig() {
      const root = new THREE.Group();
      root.visible = false;
      const skin = new THREE.MeshStandardMaterial({ color: 0x96705a, roughness: 0.8 });
      const sleeve = new THREE.MeshStandardMaterial({ color: 0x3b4450, roughness: 0.95 });
      const mkHand = (side) => {
        const h = window.UrbanFPS.buildFPHand(side, { pose: 'cup', skin: 0xb08670, sleeve: 0x3b4450 });
        root.add(h);
        return h;
      };
      this.hR = mkHand(1);
      this.hL = mkHand(-1);
      this.wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xf1efe6, roughness: 0.95, side: THREE.DoubleSide }));
      this.wrap.rotation.x = Math.PI / 2;
      this.wrap.visible = false;
      this.hL.add(this.wrap);
      this.useMeshes = {};
      this.useRoot = root;
      root.traverse((o) => { o.userData.fpOnly = true; });
      // 소독 분사 입자
      this.mist = [];
      const mm = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.5, depthWrite: false });
      for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), mm); p.visible = false; root.add(p); this.mist.push({ m: p, v: new V3(), life: 0 }); }
      this._useRootAdded = false;
    }

    _labelTex(bg, fg, text) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 64;
      const x = c.getContext('2d');
      x.fillStyle = bg; x.fillRect(0, 0, 256, 64);
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, 6, 256, 4); x.fillRect(0, 54, 256, 4);
      x.fillStyle = fg; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.fillText(text, 128, 42);
      const t = new THREE.CanvasTexture(c);
      return t;
    }

    _mkUseMesh(kind) {
      const g = new THREE.Group();
      const S = (o) => new THREE.MeshStandardMaterial(o);
      const metal = S({ color: 0xc8ccd0, roughness: 0.3, metalness: 0.8 });
      const can = (bg, fg, text) => {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.1, 20, 1, true), S({ map: this._labelTex(bg, fg, text), roughness: 0.5, metalness: 0.2 }));
        g.add(body);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 20), metal); top.position.y = 0.05; g.add(top);
        const bot = top.clone(); bot.position.y = -0.05; g.add(bot);
      };
      switch (kind) {
        case 'canRed': can('#9a2a20', '#f5e6c8', 'BEANS'); break;
        case 'canBlue': can('#1f4a7a', '#ffffff', 'TUNA'); break;
        case 'canSoda': can('#b01e2a', '#ffffff', 'FIZZ'); break;
        case 'bar': { const b = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.018), S({ map: this._labelTex('#6a3a1a', '#ffd27a', 'OAT BAR'), roughness: 0.5 })); g.add(b); break; }
        case 'chips': { const b = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.045), S({ map: this._labelTex('#e0b020', '#a01010', 'CRISPS'), roughness: 0.35, metalness: 0.3 })); g.add(b); break; }
        case 'apple': { const a = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), S({ color: 0xa8201a, roughness: 0.35 })); a.scale.y = 0.9; g.add(a); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.02, 4), S({ color: 0x4a3018 })); st.position.y = 0.036; g.add(st); break; }
        case 'bottle': case 'bottleDirty': {
          const dirty = kind === 'bottleDirty';
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 18), S({ color: dirty ? 0x7a6040 : 0xa8d4f0, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.7 }));
          g.add(b);
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.04, 14), b.material); neck.position.y = 0.105; g.add(neck);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.02, 12), S({ color: dirty ? 0x444444 : 0x2a7ad0, roughness: 0.5 })); cap.position.y = 0.135; g.add(cap);
          const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.0305, 0.0305, 0.06, 18, 1, true), S({ map: this._labelTex(dirty ? '#7a6a50' : '#2a8ad0', '#ffffff', dirty ? '???' : 'SPRING'), roughness: 0.6 })); g.add(lab);
          break;
        }
        case 'roll': { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 16), S({ color: 0xf1efe6, roughness: 0.95 })); r.rotation.z = Math.PI / 2; g.add(r); break; }
        case 'spray': {
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.13, 16), S({ map: this._labelTex('#f1f1f1', '#1a6ad0', 'ANTISEPTIC'), roughness: 0.4 })); g.add(b);
          const hd = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.04), S({ color: 0x1a6ad0, roughness: 0.5 })); hd.position.set(0, 0.08, -0.01); g.add(hd);
          break;
        }
        case 'medkit': {
          const red = S({ color: 0xb81c1c, roughness: 0.5 });
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.16), red); g.add(b);
          const lid = new THREE.Group(); lid.position.set(0, 0.035, 0.08);
          const lm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.16), red); lm.position.set(0, 0.01, -0.08); lid.add(lm);
          const cr1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.022, 0.022), S({ color: 0xffffff })); cr1.position.set(0, 0.012, -0.08); lid.add(cr1);
          const cr2 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.07), S({ color: 0xffffff })); cr2.position.set(0, 0.012, -0.08); lid.add(cr2);
          g.add(lid); g.userData.lid = lid;
          const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 12), S({ color: 0xf1efe6 })); roll.rotation.z = Math.PI / 2; roll.position.set(-0.05, 0.03, 0); g.add(roll);
          break;
        }
        case 'syringe': {
          const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 12), S({ color: 0xd8f0ff, transparent: true, opacity: 0.6, roughness: 0.1 })); glass.rotation.x = Math.PI / 2; g.add(glass);
          const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.07, 10), S({ color: 0x40e0a0, emissive: 0x103020 })); fluid.rotation.x = Math.PI / 2; fluid.position.z = -0.01; g.add(fluid); g.userData.fluid = fluid;
          const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.045, 4), metal); needle.rotation.x = Math.PI / 2; needle.position.z = -0.072; g.add(needle);
          const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 6), S({ color: 0xffffff })); plunger.rotation.x = Math.PI / 2; plunger.position.z = 0.075; g.add(plunger); g.userData.plunger = plunger;
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 10), S({ color: 0xffffff })); cap.rotation.x = Math.PI / 2; cap.position.z = 0.105; plunger.add(cap); cap.position.set(0, 0.03, 0);
          break;
        }
        case 'battery': { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 12), S({ color: 0x1a1a1a, roughness: 0.4 })); g.add(b); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0091, 0.0091, 0.015, 12), S({ color: 0xd4a020, metalness: 0.6, roughness: 0.3 })); t.position.y = 0.02; g.add(t); break; }
        case 'parts': {
          const dark = S({ color: 0x1c1d20, roughness: 0.45, metalness: 0.6 });
          const a = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.24), dark); g.add(a);
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 10), metal); b.rotation.x = Math.PI / 2; b.position.set(0, 0.02, -0.2); g.add(b); g.userData.barrel = b;
          const c = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.05), dark); c.position.set(0, -0.05, 0.05); g.add(c); g.userData.grip = c;
          break;
        }
        default: break;
      }
      g.traverse((o) => { o.userData.fpOnly = true; });
      return g;
    }

    _showUseMesh(kind) {
      const cam = this.game.camera;
      if (!this._useRootAdded) { cam.add(this.useRoot); this._useRootAdded = true; }
      for (const k in this.useMeshes) this.useMeshes[k].visible = false;
      if (!this.useMeshes[kind]) { this.useMeshes[kind] = this._mkUseMesh(kind); this.useRoot.add(this.useMeshes[kind]); }
      this.item = this.useMeshes[kind];
      // 손가락: 오른손은 물건을 쥐고, 왼손은 펴서 받침
      if (window.UrbanFPS.poseFPHand) { window.UrbanFPS.poseFPHand(this.hR, 'grip'); window.UrbanFPS.poseFPHand(this.hL, kind === 'medkit' || kind === 'parts' ? 'cup' : 'open'); }
      this.item.visible = true;
      this.item.scale.setScalar(1);
      this.wrap.visible = false;
      // 정화제: 알약
      if (!this.tablet) { this.tablet = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 10), new THREE.MeshStandardMaterial({ color: 0xffffff })); this.useRoot.add(this.tablet); }
      this.tablet.visible = false;
    }

    _updateUse(dt) {
      const g = this.game;
      if (!this.use) { this.useRoot.visible = false; return; }
      const U = this.use;
      U.t += dt;
      const k = Math.min(1, U.t / U.dur);
      g.weapons.weaponRoot.visible = false;
      g.melee.root.visible = false;
      this.dom.useFill.style.width = `${Math.round(k * 100)}%`;
      const hR = this.hR, hL = this.hL, it = this.item;
      const now = this.time;
      // 기본: 양손 화면 아래 (안 보이는 곳)
      hR.position.set(0.22, -0.5, -0.35); hR.rotation.set(0, 0, 0);
      hL.position.set(-0.22, -0.5, -0.35); hL.rotation.set(0, 0, 0);
      it.position.set(0, 0, 0); it.rotation.set(0, 0, 0);
      this.wrap.visible = false;
      const inK = ease(Math.min(1, k / 0.18));
      const outK = ease(Math.max(0, (k - 0.86) / 0.14));
      const show = inK * (1 - outK);
      const forearm = () => { // 왼팔을 가로로 내밀어 상처 부위를 보여줌
        hL.position.set(lerp(-0.3, -0.06, show), lerp(-0.5, -0.27, show), -0.4);
        hL.rotation.set(0.1, 0, lerp(0, -1.35, show));
      };
      switch (U.anim) {
        case 'eat': {
          // 오른손으로 입까지 들어 올려 3번 베어 먹기 (점점 작아짐)
          const bite = k > 0.2 && k < 0.85 ? Math.max(0, Math.sin(((k - 0.2) / 0.65) * Math.PI * 3)) : 0;
          hR.position.set(lerp(0.24, 0.05, show), lerp(-0.5, -0.17, show) + bite * 0.025, lerp(-0.42, -0.24, show) + bite * 0.04);
          hR.rotation.set(lerp(0, 0.5, show), lerp(0, 0.4, show), 0);
          it.position.set(hR.position.x - 0.02, hR.position.y + 0.06, hR.position.z - 0.04);
          it.rotation.set(0.3, 0.3, 0.2);
          it.scale.setScalar(k > 0.3 ? Math.max(0.45, 1 - (k - 0.3) * 0.8) : 1);
          if (bite > 0.95) g.recoilOffsetPitch += 0.0006;
          break;
        }
        case 'drink': {
          const tilt = k > 0.22 && k < 0.82 ? ease(Math.min(1, (k - 0.22) / 0.15)) * (1 - ease(Math.max(0, (k - 0.7) / 0.12))) : 0;
          hR.position.set(lerp(0.24, 0.04, show), lerp(-0.5, -0.15, show) + tilt * 0.03, lerp(-0.42, -0.23, show));
          hR.rotation.set(tilt * 1.2, 0.3, 0);
          it.position.set(hR.position.x - 0.015, hR.position.y + 0.05 + tilt * 0.02, hR.position.z - 0.03 - tilt * 0.02);
          it.rotation.set(tilt * 1.5, 0, 0);
          break;
        }
        case 'bandage': case 'medkit': {
          let kk = k;
          if (U.anim === 'medkit') {
            // 상자를 열고 → 붕대 꺼내 감기
            const open = ease(clamp(k / 0.25, 0, 1));
            if (k < 0.35) {
              const kin = ease(Math.min(1, k / 0.12));
              it.position.set(0, lerp(-0.45, -0.26, kin), -0.42);
              it.rotation.set(0.5, 0, 0);
              if (it.userData.lid) it.userData.lid.rotation.x = -open * 1.9;
              hL.position.set(-0.13, it.position.y - 0.03, -0.42); hR.position.set(0.13, it.position.y - 0.03, -0.42);
              break;
            }
            it.position.set(0, -0.36, -0.45); it.rotation.set(0.5, 0, 0);
            kk = (k - 0.35) / 0.65;
          } else {
            it.visible = false;
          }
          forearm();
          // 오른손이 붕대 롤을 들고 왼팔 둘레를 감음
          const a = kk * Math.PI * 2 * 5;
          const cx = hL.position.x + 0.03, cy = hL.position.y + 0.01, cz = hL.position.z + 0.1;
          hR.position.set(cx + 0.03 + Math.sin(kk * Math.PI) * 0.02, cy + Math.cos(a) * 0.065, cz + Math.sin(a) * 0.065 - 0.02);
          hR.rotation.set(-a * 0.2, 0.4, 0.3);
          this.wrap.visible = kk > 0.08;
          this.wrap.scale.set(1, Math.max(0.01, Math.min(0.14, kk * 0.16)), 1);
          this.wrap.position.set(0, 0, 0.11);
          break;
        }
        case 'spray': {
          forearm();
          hR.position.set(lerp(0.3, 0.12, show), lerp(-0.5, -0.2, show), -0.34);
          hR.rotation.set(0.1, 0.9, 0);
          it.position.set(hR.position.x - 0.005, hR.position.y + 0.07, hR.position.z - 0.02);
          it.rotation.set(0, 0.9, 0);
          // 칙칙 3번 분사
          for (const pk of [0.32, 0.5, 0.68]) {
            if (k >= pk && k - dt / U.dur < pk) {
              for (const p of this.mist) {
                if (p.life > 0) continue;
                p.life = 0.5;
                p.m.visible = true;
                p.m.position.set(it.position.x - 0.03, it.position.y + 0.08, it.position.z - 0.02);
                p.v.set(-0.4 - R() * 0.3, -0.05 + (R() - 0.5) * 0.2, (R() - 0.5) * 0.25);
                if (R() < 0.3) break;
              }
            }
          }
          break;
        }
        case 'inject': {
          forearm();
          const push = ease(clamp((k - 0.42) / 0.3, 0, 1));
          const near = ease(clamp((k - 0.12) / 0.25, 0, 1)) * (1 - ease(clamp((k - 0.8) / 0.12, 0, 1)));
          hR.position.set(lerp(0.3, 0.02, near), lerp(-0.5, -0.24, show), lerp(-0.34, -0.36, near));
          hR.rotation.set(0, 1.2, 0);
          it.position.set(hR.position.x - 0.02, hR.position.y + 0.02, hR.position.z - 0.01);
          it.rotation.set(0, 1.35, 0);
          if (it.userData.plunger) it.userData.plunger.position.z = 0.075 - push * 0.05;
          if (it.userData.fluid) it.userData.fluid.scale.y = Math.max(0.02, 1 - push);
          break;
        }
        case 'purify': {
          hR.position.set(0.08, lerp(-0.5, -0.24, show), -0.38);
          it.position.set(0.07, hR.position.y + 0.07, -0.39);
          hL.position.set(-0.04, lerp(-0.5, -0.1, show), -0.38);
          hL.rotation.set(-0.6, 0, -0.4);
          if (k > 0.22 && k < 0.5) { this.tablet.visible = true; this.tablet.position.set(0.07, -0.06 - Math.max(0, (k - 0.3) / 0.2) * 0.12, -0.39); }
          if (k > 0.5 && k < 0.88) it.rotation.z = Math.sin(now * 18) * 0.35;
          break;
        }
        case 'battery': {
          hL.position.set(-0.08, lerp(-0.5, -0.24, show), -0.38);
          hR.position.set(0.06, lerp(-0.5, -0.22, show), -0.36);
          hR.rotation.z = Math.sin(now * 10) * 0.5;
          it.position.set(0.04, hR.position.y + 0.05, -0.37);
          break;
        }
        case 'assemble': {
          // 부품을 맞추고 조이는 동작 → 마지막에 총열 · 손잡이가 끼워짐
          it.position.set(0, lerp(-0.45, -0.24, show), -0.42);
          it.rotation.set(0.25, 0.4, 0);
          const b = it.userData.barrel, gp = it.userData.grip;
          if (b) b.position.z = -0.2 - (1 - ease(clamp((k - 0.3) / 0.2, 0, 1))) * 0.15;
          if (gp) gp.position.y = -0.05 - (1 - ease(clamp((k - 0.55) / 0.2, 0, 1))) * 0.1;
          hL.position.set(-0.1, it.position.y - 0.02, -0.4);
          hR.position.set(0.06 + Math.sin(now * 6) * 0.03, it.position.y + 0.02 + Math.cos(now * 5) * 0.02, -0.4 + Math.sin(now * 4) * 0.03);
          hR.rotation.set(0, 0, Math.sin(now * 8) * 0.4);
          break;
        }
        default: break;
      }
      // 분사 입자
      for (const p of this.mist) {
        if (p.life <= 0) continue;
        p.life -= dt;
        p.m.position.addScaledVector(p.v, dt);
        p.m.scale.setScalar(1 + (0.5 - p.life) * 6);
        if (p.life <= 0) p.m.visible = false;
      }
      if (U.t >= U.dur) {
        const id = U.id;
        this.use = null;
        this.useRoot.visible = false;
        this.dom.use.classList.add('hidden');
        if (g.melee.active) g.melee.root.visible = true;
        this._finishUse(id);
        if (this.uiOpen) this._renderInv();
      }
    }

    // =================================================================
    // 좀비: 시야 · 소리 · 배회 (steer = true 면 추적하지 않고 여기서 움직임 처리)
    // =================================================================
    noise(x, z, radius) {
      if (!this.on) return;
      const em = this.game.enemyManager;
      for (const e of em.enemies) {
        if (!e.alive || e.kind !== 'zombie') continue;
        const p = e.group.position;
        const d = Math.hypot(p.x - x, p.z - z);
        if (d > radius) continue;
        const Z = e.z || (e.z = this._zState());
        if (Z.state === 'chase') continue;
        Z.state = 'investigate';
        Z.tx = x + (R() - 0.5) * Math.min(6, d * 0.15);
        Z.tz = z + (R() - 0.5) * Math.min(6, d * 0.15);
        Z.t = 0;
        Z.heardAt = this.time;
      }
    }

    _zState() { return { state: 'idle', t: R() * 4, tx: 0, tz: 0, pt: R() * 0.3, lastSeen: -99, idleFor: 2 + R() * 6 }; }

    steer(e, c, chosen, dist, sameLevel, dt) {
      if (!this.on || !e.realZ) return false;
      if (e.attackT >= 0) return false; // 공격 동작은 끝까지
      const g = this.game;
      const em = g.enemyManager;
      const map = g.map;
      const Z = e.z || (e.z = this._zState());
      const pos = e.group.position;
      const pp = g.playerPos;
      // ---- 인지 (0.25초마다) ----
      Z.pt -= dt;
      if (Z.pt <= 0 && chosen && chosen.type === 'player' && !g.playerDead) {
        Z.pt = 0.22 + R() * 0.12;
        const dx = pp.x - pos.x, dz = pp.z - pos.z;
        const d = Math.hypot(dx, dz);
        const night = map.nightBlend > 0.5;
        let range = night ? 11 : 30;
        if (this.torch) range = Math.max(range, night ? 30 : 32);
        if (g.stance === 'crouch') range *= 0.6; else if (g.stance === 'prone') range *= 0.4;
        if (Z.state === 'chase') range *= 1.5; // 이미 쫓는 중이면 잘 놓치지 않음
        if (d > LEASH) range = 0; // 너무 멀면 보이지 않음 (추적 포기)
        let seen = false;
        if (d < 1.9 && sameLevel) seen = true;
        else if (d < range && Math.abs((pp.y - 1.7) - pos.y) < 4) {
          const ry = e.group.rotation.y;
          const cos = (dx * -Math.sin(ry) + dz * -Math.cos(ry)) / (d || 1);
          if (cos > 0.42 || d < 3.5 || (Z.state === 'chase' && cos > -0.3)) {
            const a = this._v1.set(pos.x, pos.y + 1.6, pos.z);
            const b = this._v2.set(pp.x, pp.y - 0.1, pp.z);
            seen = !map.isSegmentBlocked(a, b);
          }
        }
        if (seen) {
          if (Z.state !== 'chase') {
            if (this.alertCd <= 0) { this.alertCd = 1.2; em.audio.playGroan(d, e.role === 'brute'); }
            // 근처 좀비도 함께 몰려옴
            for (const o of em.enemies) {
              if (o === e || !o.alive || o.kind !== 'zombie') continue;
              const q = o.group.position;
              if (Math.hypot(q.x - pos.x, q.z - pos.z) < 9) {
                const OZ = o.z || (o.z = this._zState());
                if (OZ.state !== 'chase') { OZ.state = 'investigate'; OZ.tx = pp.x; OZ.tz = pp.z; OZ.t = 0; }
              }
            }
          }
          Z.state = 'chase';
          Z.lastSeen = this.time;
          Z.tx = pp.x; Z.tz = pp.z;
        } else if (Z.state === 'chase' && d > LEASH) {
          // 멀어짐 → 추적 포기 (총소리가 나면 다시 몰려옴)
          Z.state = 'idle';
          Z.t = 0;
          Z.idleFor = 2 + R() * 5;
        } else if (Z.state === 'chase' && this.time - Z.lastSeen > 6) {
          // 놓침 → 마지막으로 본 곳을 살펴봄
          Z.state = 'investigate';
          Z.t = 0;
        }
      }
      if (Z.state === 'chase') return false; // 기존 추적 · 공격 로직 사용

      // ---- 조사 · 배회 · 대기 ----
      Z.t += dt;
      let tx = 0, tz = 0, sp = 0;
      if (Z.state === 'investigate') {
        tx = Z.tx - pos.x; tz = Z.tz - pos.z;
        const d = Math.hypot(tx, tz);
        if (d < 1.4 || Z.t > 25) { Z.state = 'idle'; Z.t = 0; Z.idleFor = 3 + R() * 6; }
        else {
          sp = e.speed * 0.75 * (e.speedJitter || 1);
          tx /= d; tz /= d;
          // 목표가 플레이어 근처면 길찾기(흐름장) 사용
          if (Math.hypot(Z.tx - pp.x, Z.tz - pp.z) < 12 && d > 4) {
            const f = map.getFlowDirection(pos.x, pos.z);
            if (f && f.steps > 1) { tx = f.x; tz = f.z; }
          }
        }
      } else if (Z.state === 'wander') {
        tx = Z.tx - pos.x; tz = Z.tz - pos.z;
        const d = Math.hypot(tx, tz);
        if (d < 0.9 || Z.t > 14) { Z.state = 'idle'; Z.t = 0; Z.idleFor = 2 + R() * 7; }
        else { sp = e.speed * 0.32; tx /= d; tz /= d; }
      } else {
        // 대기: 몸을 흔들며 서 있다가 다른 곳으로 어슬렁
        if (Z.t > Z.idleFor) {
          for (let k = 0; k < 6; k++) {
            const a = R() * Math.PI * 2, r = 3 + R() * 10;
            const nx = pos.x + Math.cos(a) * r, nz = pos.z + Math.sin(a) * r;
            if (!map.isNavFree || map.isNavFree(nx, nz)) { Z.tx = nx; Z.tz = nz; break; }
          }
          Z.state = 'wander'; Z.t = 0;
        }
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
        e.upper.rotation.z = Math.sin(this.time * 0.9 + e.walkPhase) * 0.06;
      }
      return true;
    }

    // ---------- 개체 수 유지 ----------
    _roleFor(night) {
      const r = R();
      if (night) return r < 0.14 ? 'runner' : r < 0.18 ? 'brute' : 'walker';
      return r < 0.03 ? 'runner' : r < 0.05 ? 'brute' : 'walker';
    }

    // 지역 밀도 (송신타워 · 군부대 · 교도소 · 도시는 좀비가 더 많음)
    _zoneDens(x, z) {
      const zones = this.game.map.zZones;
      if (!zones || !zones.length) return 1;
      let d = 0.55;
      for (const Z of zones) if (Math.hypot(x - Z.x, z - Z.z) < Z.r) d = Math.max(d, Z.dens || 1);
      return d;
    }
    zoneName(x, z) {
      const zones = this.game.map.zZones;
      if (!zones) return '';
      let best = null, bd = Infinity;
      for (const Z of zones) { const d = Math.hypot(x - Z.x, z - Z.z); if (d < Z.r && d / Z.r < bd) { bd = d / Z.r; best = Z; } }
      return best ? best.name : '';
    }

    _findSpawn(minD, maxD) {
      const g = this.game, map = g.map, pp = g.playerPos;
      const H = (window.UrbanFPS.SUBURB_HALF || 172) - 6;
      const pts = map.spawnPoints || [];
      const lots = (map._sbLots || []).filter((L) => { const d = Math.hypot(L.hx - pp.x, L.hz - pp.z); return d > minD - 15 && d < maxD + 15; });
      for (let tries = 0; tries < 30; tries++) {
        let x, z;
        const r0 = R();
        if (lots.length && r0 < 0.4) {
          const L = lots[Math.floor(R() * lots.length)];
          const side = L.side;
          x = L.x + (R() - 0.5) * 24;
          z = R() < 0.5 ? L.hz + side * (L.D / 2 + 3 + R() * 8) : L.hz - side * (L.D / 2 + 2 + R() * 5);
        } else if (pts.length && r0 < 0.6) {
          const p = pts[Math.floor(R() * pts.length)];
          x = p.x + (R() - 0.5) * 8; z = p.z + (R() - 0.5) * 8;
        } else {
          const a = R() * Math.PI * 2, dd = minD + R() * (maxD - minD);
          x = pp.x + Math.cos(a) * dd; z = pp.z + Math.sin(a) * dd;
        }
        const d = Math.hypot(x - pp.x, z - pp.z);
        if (d < minD || d > maxD) continue;
        if (Math.abs(x) > H || Math.abs(z) > H) continue;
        if (map.isNavFree && !map.isNavFree(x, z)) continue;
        const ty = map.terrainY ? map.terrainY(x, z) : 0;
        const y = map.getGroundHeightAt(x, z, ty + 0.5);
        if (y > ty + 0.5) continue;
        if (d < 70 && !map.isSegmentBlocked(this._v1.set(pp.x, pp.y, pp.z), this._v2.set(x, y + 1.6, z))) continue; // 보이는 곳에는 생기지 않음
        return { x, y, z };
      }
      return null;
    }

    _initialZombies() {
      const g = this.game, em = g.enemyManager, map = g.map;
      for (let i = 0; i < 24; i++) {
        const s = this._findSpawn(30, 150);
        if (s) em._spawnRealZombie(s.x, s.y, s.z, this._roleFor(false));
      }
      // 몇몇 집 안에는 이미 좀비가 (거실에 서 있음)
      const lots = (map._sbLots || []).filter((L) => { const d = Math.hypot(L.hx - g.playerPos.x, L.hz - g.playerPos.z); return d > 30 && d < 220; });
      for (let i = 0; i < 12 && lots.length; i++) {
        const L = lots.splice(Math.floor(R() * lots.length), 1)[0];
        const fz = -L.side;
        const x = L.hx - L.W * 0.12 + (R() - 0.5) * 2, z = L.hz + fz * (L.D * 0.18);
        const e = em._spawnRealZombie(x, 0.16 + (map.terrainY ? map.terrainY(x, z) : 0), z, 'walker');
        e.group.rotation.y = R() * 6.28;
      }
    }

    _updatePopulation(dt) {
      this.popT -= dt;
      if (this.popT > 0) return;
      this.popT = 1.3;
      const g = this.game, em = g.enemyManager, pp = g.playerPos;
      // 멀리 떨어져 쫓지 않는 좀비는 정리
      em.pruneWhere((e) => e.kind === 'zombie' && !(e.z && e.z.state === 'chase') && Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) > 165);
      let near = 0;
      for (const e of em.enemies) if (e.alive && e.kind === 'zombie' && Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) < 120) near++;
      const night = g.map.nightBlend > 0.5;
      const dens = clamp(this._zoneDens(pp.x, pp.z), 0.5, 3);
      const target = Math.min(50, Math.round(((night ? 30 : 18) + Math.min(5, this.day - 1) * 3) * dens));
      if (near < target) {
        const n = Math.min(dens > 1.5 ? 3 : 2, target - near);
        for (let i = 0; i < n; i++) {
          const s = this._findSpawn(48, 110);
          if (!s) continue;
          const e = em._spawnRealZombie(s.x, s.y, s.z, this._roleFor(night || dens > 2.5));
          // 밤에는 일부가 처음부터 플레이어 쪽으로 어슬렁
          if (night && R() < 0.35) { e.z = this._zState(); e.z.state = 'investigate'; e.z.tx = pp.x + (R() - 0.5) * 30; e.z.tz = pp.z + (R() - 0.5) * 30; }
        }
      }
    }

    // =================================================================
    // HUD
    // =================================================================
    hud(dt, force) {
      if (!this.on) return;
      const g = this.game;
      this._hudT -= dt;
      // 기본 HUD 덮어쓰기 (매 프레임: 기본 HUD가 다시 쓰므로)
      g.dom.staminaBar.style.width = `${(g.stamina / (g.staminaMax || 100)) * 100}%`;
      const held = this.cur >= 0 ? this.slots[this.cur] : null;
      if (g.dom.bagAmmo) {
        if (!held || held.t !== 'gun') g.dom.bagAmmo.textContent = '';
        else { const w = g.weapons.getCurrentWeapon(); g.dom.bagAmmo.textContent = `가방 ${g.bag.ammo[w.ammoType] || 0}발`; }
      }
      if (this._hudT > 0 && !force) return;
      this._hudT = 0.12;
      const D = this.dom;
      const set = (k, v, warn) => {
        D.bars[k].fill.style.width = `${clamp(v, 0, 100)}%`;
        D.bars[k].num.textContent = Math.ceil(v);
        D.bars[k].row.classList.toggle('warn', !!warn);
      };
      set('hp', (g.hp / g.maxHp) * 100, g.hp < 30);
      set('hunger', this.hunger, this.hunger < 20);
      set('thirst', this.thirst, this.thirst < 20);
      set('stamina', (g.stamina / (g.staminaMax || 100)) * 100, g.exhausted);
      set('infect', this.infection, this.infection >= 30);
      D.bars.hp.num.textContent = Math.ceil(g.hp);
      const tags = [];
      if (this.bleed > 0) tags.push('<span class="zt bad">🩸 출혈 [H 붕대]</span>');
      if (this.dirtyWounds > 0) tags.push('<span class="zt warn">🦠 오염된 상처 [J 소독]</span>');
      if (this.infection >= 30 && this.immuneT <= 0) tags.push('<span class="zt bad">☣ 감염 진행 중 [U 백신]</span>');
      if (this.immuneT > 0) tags.push(`<span class="zt good">💉 면역 ${Math.ceil(this.immuneT / 60)}분</span>`);
      if (this.hunger <= 0) tags.push('<span class="zt bad">굶주림</span>');
      if (this.thirst <= 0) tags.push('<span class="zt bad">탈수</span>');
      if (this.wear) tags.push(`<span class="zt good">${ITEMS[this.wear].icon} ${Math.ceil(this.armorHp)}/${ITEMS[this.wear].armor}</span>`);
      tags.push(`<span class="zt">🎒 ${this.used()}/${this.capacity()}칸</span>`);
      const lit = this.torch && this._torchUsable();
      tags.push(`<span class="zt ${lit ? 'good' : ''}">🔦 ${lit ? '켬' : this.torch ? '총기 플래시 없음' : '끔'} ${Math.ceil(this.battery)}%</span>`);
      const tagHtml = tags.join('');
      if (tagHtml !== this._lastTags) { D.tags.innerHTML = tagHtml; this._lastTags = tagHtml; }
      D.clockTime.textContent = this._clockText();
      const zn = this.zoneName(g.playerPos.x, g.playerPos.z);
      D.clockDay.textContent = `${this.day}일째 · ${this._phaseText()}${zn ? ' · ' + zn : ''}`;
      const h = this.min / 60;
      const toNight = h < 18 && h >= 6 ? 18 - h : null;
      D.clockSub.textContent = toNight != null ? `해 지기까지 ${Math.floor(toNight)}시간 ${Math.floor((toNight % 1) * 60)}분` : `해 뜨기까지 ${Math.floor(((6 - h) + 24) % 24)}시간`;
      this._renderSlots();
      if (this.uiOpen && R() < 0.15 && this.page === 'gear') this._renderStatus();
    }

    // 화면 가운데 아래: 무기 3칸 + 맨손
    _renderSlots() {
      if (!this.dom || !this.on) return;
      const g = this.game;
      const cell = (i) => {
        const s = i >= 0 ? this.slots[i] : null;
        const on = this.cur === i;
        if (i === -1) return `<div class="zs-slot fist${on ? ' on' : ''}"><span class="k">4</span><span class="n">✊ 주먹 · 손전등</span><span class="a">${this.torch ? '🔦 켬' : '맨손'}</span></div>`;
        if (!s) return `<div class="zs-slot empty"><span class="k">${i + 1}</span><span class="n">비어 있음</span><span class="a">가방에서 장착</span></div>`;
        if (s.t === 'melee') return `<div class="zs-slot${on ? ' on' : ''}"><span class="k">${i + 1}</span><span class="n">🔪 ${ZMELEE[s.id].name}</span><span class="a">근접</span></div>`;
        const o = s.o;
        const w = o.inst;
        const mag = w ? w.mag : o.mag;
        const def = ZGUNS[o.gid];
        const at = Object.values(o.att).map((a) => ITEMS[a].icon).join('');
        return `<div class="zs-slot gun${on ? ' on' : ''}"><span class="k">${i + 1}</span><span class="n">${def.name.replace(/ \(.*\)$/, '')} ${at}</span><span class="a">${mag} / ${g.bag.ammo[def.ammo] || 0} · ${AMMO[def.ammo].name}</span></div>`;
      };
      const html = [0, 1, 2].map(cell).join('') + cell(-1);
      if (html !== this._lastSlots) { this.dom.slots.innerHTML = html; this._lastSlots = html; }
    }

    // =================================================================
    // 가방 · 제작대 화면
    // =================================================================
    _buildDom() {
      const hud = document.getElementById('hud');
      const wrap = document.createElement('div');
      wrap.id = 'zhud';
      wrap.className = 'hidden';
      const rows = [['hp', '체력', '#ef4444'], ['hunger', '배고픔', '#f59e0b'], ['thirst', '목마름', '#38bdf8'], ['stamina', '스태미나', '#a3e635'], ['infect', '감염도', '#a855f7']];
      wrap.innerHTML = `<div class="zh-bars">${rows.map(([k, n, c]) => `<div class="zh-row" data-k="${k}"><span class="zh-name">${n}</span><div class="zh-track"><div class="zh-fill" style="background:${c}"></div></div><span class="zh-num">0</span></div>`).join('')}</div><div class="zh-tags"></div>`;
      hud.appendChild(wrap);
      const clock = document.createElement('div');
      clock.id = 'zclock';
      clock.className = 'hidden';
      clock.innerHTML = '<div class="zc-day">1일째 · 낮</div><div class="zc-time">08:00</div><div class="zc-sub"></div>';
      hud.appendChild(clock);
      const loot = document.createElement('div');
      loot.id = 'zloot';
      hud.appendChild(loot);
      const use = document.createElement('div');
      use.id = 'zuse';
      use.className = 'hidden';
      use.innerHTML = '<div class="zu-text">사용 중</div><div class="zu-track"><div class="zu-fill"></div></div>';
      hud.appendChild(use);
      const slots = document.createElement('div');
      slots.id = 'zslots';
      slots.className = 'hidden';
      hud.appendChild(slots);
      const inv = document.createElement('div');
      inv.id = 'zinv';
      inv.className = 'hidden';
      inv.innerHTML = `<div class="zi-card">
        <div class="zi-head">
          <div class="zi-tabs"><button class="zi-tab" data-act="tab" data-id="gear">🎒 가방</button><button class="zi-tab" data-act="tab" data-id="craft">🔨 제작대</button></div>
          <div class="zi-cap"></div>
          <span class="zi-hint">F: 가방 ↔ 제작대 · Tab/Esc 닫기</span>
        </div>
        <div class="zi-body"></div></div>`;
      document.body.appendChild(inv);
      inv.addEventListener('mousedown', (e) => e.stopPropagation());
      inv.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) this._onAct(b.dataset); });
      inv.addEventListener('contextmenu', (e) => e.preventDefault());
      const modal = document.createElement('div');
      modal.id = 'zmodal';
      modal.className = 'hidden';
      document.body.appendChild(modal);
      modal.addEventListener('mousedown', (e) => e.stopPropagation());
      const bars = {};
      wrap.querySelectorAll('.zh-row').forEach((r) => { bars[r.dataset.k] = { row: r, fill: r.querySelector('.zh-fill'), num: r.querySelector('.zh-num') }; });
      this.dom = {
        hud: wrap, bars, tags: wrap.querySelector('.zh-tags'),
        clock, clockDay: clock.querySelector('.zc-day'), clockTime: clock.querySelector('.zc-time'), clockSub: clock.querySelector('.zc-sub'),
        loot, use, useText: use.querySelector('.zu-text'), useFill: use.querySelector('.zu-fill'), slots, modal,
        inv, invBody: inv.querySelector('.zi-body'), invCap: inv.querySelector('.zi-cap'), tabs: inv.querySelectorAll('.zi-tab')
      };
    }

    _openInv(lootSrc) {
      const g = this.game;
      if (this.uiOpen) return;
      this.uiOpen = true;
      this.loot = lootSrc || null;
      this.page = 'gear';
      this._fHeld = this._fDown;
      g.mouseDownLeft = false;
      g.weapons.isAds = false;
      for (const o of this.guns) if (o.inst) o.mag = o.inst.mag;
      this._renderInv();
      this.dom.inv.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
    }

    _closeInv() {
      if (!this.uiOpen) return;
      this.uiOpen = false;
      this.loot = null;
      this.openAtt = null;
      this.dom.inv.classList.add('hidden');
      const g = this.game;
      if (g.state === 'playing' && !g.playerDowned) g.renderer.domElement.requestPointerLock();
    }

    _onAct(d) {
      const g = this.game;
      const id = d.id;
      const i = d.i != null ? Number(d.i) : -1;
      switch (d.act) {
        case 'tab': this.page = id; break;
        case 'use': if (this.tryUse(id) && this.use) { this._closeInv(); return; } break;
        case 'drop': {
          // 한 칸 분량만 버림
          const it = ITEMS[id];
          const n = Math.min(this.inv[id] || 0, it.stack);
          if (n > 0) { this.inv[id] -= n; if (this.inv[id] <= 0) delete this.inv[id]; this._dropEntry({ k: 'item', id, n }); }
          break;
        }
        case 'dropAmmo': {
          const n = Math.min(g.bag.ammo[id] || 0, AMMO[id].stack);
          if (n > 0) { g.bag.ammo[id] -= n; this._dropEntry({ k: 'ammo', id, n }); }
          break;
        }
        case 'dropGun': {
          const o = this.guns.find((x) => x.uid === i);
          if (!o) break;
          for (let s = 0; s < 3; s++) if (this.slots[s] && this.slots[s].o === o) this.slots[s] = null;
          this.guns.splice(this.guns.indexOf(o), 1);
          this._dropEntry({ k: 'gun', gid: o.gid, mag: o.inst ? o.inst.mag : o.mag, att: { ...o.att } });
          this._refreshHeld();
          break;
        }
        case 'dropMelee': {
          const k = this.melees.indexOf(id);
          if (k < 0) break;
          if (this.melees.filter((m) => m === id).length <= this._meleeSlotCount(id)) { const s = this.slots.findIndex((x) => x && x.t === 'melee' && x.id === id); if (s >= 0) this.slots[s] = null; }
          this.melees.splice(k, 1);
          this._dropEntry({ k: 'melee', id });
          this._refreshHeld();
          break;
        }
        case 'slotGun': {
          const o = this.guns.find((x) => x.uid === i);
          const s = Number(d.s);
          if (!o) break;
          for (let k = 0; k < 3; k++) if (this.slots[k] && this.slots[k].o === o) this.slots[k] = null;
          this.slots[s] = { t: 'gun', o };
          this._refreshHeld();
          break;
        }
        case 'slotMelee': {
          const s = Number(d.s);
          if (this._meleeSlotCount(id) >= this.melees.filter((m) => m === id).length) { const k = this.slots.findIndex((x) => x && x.t === 'melee' && x.id === id); if (k >= 0) this.slots[k] = null; }
          this.slots[s] = { t: 'melee', id };
          this._refreshHeld();
          break;
        }
        case 'unslot': {
          const s = this.slots[i];
          if (!s) break;
          this.slots[i] = null;
          if (this.used() > this.capacity()) { this.slots[i] = s; g._showBanner('가방 칸이 모자라 무기를 내려놓을 수 없습니다 — [버리기]를 쓰세요', 1.8); break; }
          this._refreshHeld();
          break;
        }
        case 'att': this.openAtt = this.openAtt === i ? null : i; break;
        case 'attach': {
          const o = this.guns.find((x) => x.uid === i);
          if (!o || !(this.inv[id] > 0)) break;
          const slot = ITEMS[id].slot;
          const old = o.att[slot];
          this.inv[id] -= 1; if (this.inv[id] <= 0) delete this.inv[id];
          if (old) this.inv[old] = (this.inv[old] || 0) + 1;
          o.att[slot] = id;
          this._rebuildGun(o);
          g._showBanner(`${ZGUNS[o.gid].name}에 ${ITEMS[id].name} 장착`, 1.3);
          break;
        }
        case 'detach': {
          const o = this.guns.find((x) => x.uid === i);
          if (!o || !o.att[id]) break;
          const a = o.att[id];
          if (this._fitCount({ k: 'item', id: a, n: 1 }) <= 0) { g._showBanner('가방 칸이 모자랍니다', 1.2); break; }
          delete o.att[id];
          this.inv[a] = (this.inv[a] || 0) + 1;
          this._rebuildGun(o);
          break;
        }
        case 'take': case 'takeAll': {
          const src = this.loot;
          if (!src) break;
          const list = src.items || [];
          const todo = d.act === 'take' ? [list[i]] : list.slice();
          let full = false;
          for (const e of todo) {
            if (!e) continue;
            const before = e.n;
            const got = this._take(e);
            if (got <= 0) { full = true; continue; }
            if ((e.k === 'item' || e.k === 'ammo') && e.n > 0) { full = true; this._toast(`${this._entryName({ ...e, n: before - e.n })} 가져감`); continue; }
            this._toast(`${this._entryName({ ...e, n: before || 1 })} 가져감`);
            list.splice(list.indexOf(e), 1);
          }
          if (full) g._showBanner('가방 칸이 모자랍니다 — 배낭을 메거나 필요 없는 물건을 버리세요', 1.8);
          if (!list.length) { this._closeInv(); return; }
          break;
        }
        case 'wearOff': this.takeOff('wear'); return;
        case 'packOff': this.takeOff('pack'); return;
        case 'craft': this.craft(id); return;
        case 'save': this.save(false); break;
        default: break;
      }
      if (this.uiOpen) this._renderInv();
      this._renderSlots();
    }

    // 부착물이 바뀌면 총 모델을 다시 만듦 (탄창 · 남는 탄은 가방으로)
    _rebuildGun(o) {
      const g = this.game;
      if (o.inst) o.mag = o.inst.mag;
      o.inst = null;
      const w = this._inst(o);
      if (o.mag > w.magSize) { g.bag.ammo[w.ammoType] = (g.bag.ammo[w.ammoType] || 0) + (o.mag - w.magSize); o.mag = w.magSize; }
      w.mag = o.mag;
      const held = this.cur >= 0 && this.slots[this.cur] && this.slots[this.cur].o === o;
      if (held) this._syncWeapons(o);
    }

    _renderInv() {
      const g = this.game;
      const D = this.dom;
      D.tabs.forEach((t) => t.classList.toggle('on', t.dataset.id === this.page));
      const used = this.used(), cap = this.capacity();
      D.invCap.innerHTML = `<span>가방 칸</span><div class="zi-captrack"><div style="width:${Math.min(100, (used / cap) * 100)}%"></div></div><b class="${used >= cap ? 'full' : ''}">${used} / ${cap}</b>`;
      if (this.page === 'craft') { this._renderCraft(); return; }
      // ---- 왼쪽: 뒤지는 중인 물건 ----
      let lootHtml = '';
      if (this.loot) {
        const list = this.loot.items || [];
        lootHtml = `<div class="zi-col loot"><div class="zi-title">📦 ${this.loot.label}</div>
          ${list.length ? list.map((e, k) => `<div class="zi-row"><span class="zi-nm">${this._entryName(e)}</span><button class="zi-b take" data-act="take" data-i="${k}">가져가기</button></div>`).join('') : '<div class="zi-empty">비었습니다</div>'}
          ${list.length > 1 ? '<button class="zi-b big" data-act="takeAll">모두 가져가기</button>' : ''}
          <div class="zi-tip">필요한 것만 골라 가져가세요. 놔둔 물건은 나중에 다시 와서 가져갈 수 있습니다.</div></div>`;
      }
      // ---- 장비: 무기 3칸 · 옷 · 배낭 ----
      const slotRow = (s, k) => {
        if (!s) return `<div class="zi-slot empty"><span class="k">${k + 1}</span><span class="zi-nm">비어 있음</span></div>`;
        if (s.t === 'melee') return `<div class="zi-slot"><span class="k">${k + 1}</span><span class="zi-nm">🔪 ${ZMELEE[s.id].name}</span><button class="zi-b" data-act="unslot" data-i="${k}">해제</button></div>`;
        return `<div class="zi-slot"><span class="k">${k + 1}</span><span class="zi-nm">🔫 ${ZGUNS[s.o.gid].name}</span><button class="zi-b" data-act="att" data-i="${s.o.uid}">부착물</button><button class="zi-b" data-act="unslot" data-i="${k}">해제</button></div>`;
      };
      const wearHtml = this.wear ? `<div class="zi-slot"><span class="zi-nm">${ITEMS[this.wear].icon} ${ITEMS[this.wear].name}<div class="zi-dur"><div style="width:${(this.armorHp / ITEMS[this.wear].armor) * 100}%"></div></div></span><button class="zi-b" data-act="wearOff">벗기</button></div>` : '<div class="zi-slot empty"><span class="zi-nm">옷 없음 — 두꺼운 옷을 입으면 좀비 공격을 잠시 막아줍니다</span></div>';
      const packHtml = this.pack ? `<div class="zi-slot"><span class="zi-nm">${ITEMS[this.pack].icon} ${ITEMS[this.pack].name} <small>+${ITEMS[this.pack].cap}칸</small></span><button class="zi-b" data-act="packOff">벗기</button></div>` : `<div class="zi-slot empty"><span class="zi-nm">배낭 없음 — 주머니 ${BASE_CAP}칸뿐</span></div>`;
      const gearHtml = `<div class="zi-col"><div class="zi-title">무기 칸 (1~3번 · 화면 아래)</div>${this.slots.map(slotRow).join('')}
        <div class="zi-title">옷</div>${wearHtml}<div class="zi-title">배낭</div>${packHtml}
        ${this._attPanel()}
        <div class="zi-title">상태</div><div class="zi-status"></div></div>`;
      // ---- 가방 속 ----
      const rows = [];
      const slotBtns = (act, key) => [0, 1, 2].map((s) => `<button class="zi-b n" data-act="${act}" ${key} data-s="${s}" title="${s + 1}번 칸에 장착">${s + 1}</button>`).join('');
      for (const o of this.guns) {
        if (this._gunSlotted(o)) continue;
        const at = Object.values(o.att).map((a) => ITEMS[a].name);
        rows.push(`<div class="zi-row gun"><span class="zi-nm">🔫 ${ZGUNS[o.gid].name} <small>${ZGUNS[o.gid].sz}칸${at.length ? ' · ' + at.join(', ') : ''}</small></span>${slotBtns('slotGun', `data-i="${o.uid}"`)}<button class="zi-b" data-act="att" data-i="${o.uid}">부착물</button><button class="zi-b drop" data-act="dropGun" data-i="${o.uid}">버리기</button></div>`);
      }
      const mc = {};
      for (const id of this.melees) mc[id] = (mc[id] || 0) + 1;
      for (const id in mc) {
        const free = mc[id] - this._meleeSlotCount(id);
        if (free <= 0) continue;
        rows.push(`<div class="zi-row"><span class="zi-nm">🔪 ${ZMELEE[id].name}${free > 1 ? ` ×${free}` : ''} <small>${ZMELEE[id].sz}칸</small></span>${slotBtns('slotMelee', `data-id="${id}"`)}<button class="zi-b drop" data-act="dropMelee" data-id="${id}">버리기</button></div>`);
      }
      const order = ['food', 'drink', 'med', 'tool', 'wear', 'pack', 'att', 'mat'];
      const ids = Object.keys(this.inv).filter((id) => this.inv[id] > 0).sort((a, b) => order.indexOf(ITEMS[a].cat) - order.indexOf(ITEMS[b].cat));
      for (const id of ids) {
        const it = ITEMS[id];
        const n = this.inv[id];
        const cells = Math.ceil(n / it.stack) * it.sz;
        const act = ['food', 'drink', 'med', 'tool'].includes(it.cat) ? `<button class="zi-b use" data-act="use" data-id="${id}">사용</button>` : it.cat === 'wear' ? `<button class="zi-b use" data-act="use" data-id="${id}">입기</button>` : it.cat === 'pack' ? `<button class="zi-b use" data-act="use" data-id="${id}">메기</button>` : '';
        rows.push(`<div class="zi-row cat-${it.cat}"><span class="zi-nm">${it.icon} ${it.name} <b>×${n}</b> <small>${cells}칸 · ${it.desc}</small></span>${act}<button class="zi-b drop" data-act="drop" data-id="${id}">버리기</button></div>`);
      }
      for (const t in AMMO) {
        const n = g.bag.ammo[t] || 0;
        if (n <= 0) continue;
        rows.push(`<div class="zi-row ammo"><span class="zi-nm">🟡 ${AMMO[t].name} <b>×${n}</b> <small>${Math.ceil(n / AMMO[t].stack)}칸 · 한 칸 ${AMMO[t].stack}발</small></span><button class="zi-b drop" data-act="dropAmmo" data-id="${t}">버리기</button></div>`);
      }
      const bagHtml = `<div class="zi-col wide"><div class="zi-title">가방 속 <small>(무기는 1·2·3 버튼으로 칸에 장착 · 버리기는 한 칸 분량)</small></div>${rows.length ? rows.join('') : '<div class="zi-empty">비어 있음 — 가구를 뒤지거나 바닥의 물건을 주우세요</div>'}
        <div class="zi-foot"><button class="zi-b" data-act="save">💾 저장</button><span>${this._acctText()}</span></div></div>`;
      D.invBody.innerHTML = lootHtml + gearHtml + bagHtml;
      this._renderStatus();
    }

    // 부착물 창 (선택한 총)
    _attPanel() {
      const o = this.guns.find((x) => x.uid === this.openAtt);
      if (!o) return '';
      const def = ZGUNS[o.gid];
      if (def.kind === 'bow') return `<div class="zi-att"><div class="zi-title">🔧 ${def.name}</div><div class="zi-empty">활에는 부착물을 달 수 없습니다</div></div>`;
      const rows = ATT_SLOTS.map(([slot, label]) => {
        const can = Object.keys(ITEMS).filter((id) => ITEMS[id].cat === 'att' && ITEMS[id].slot === slot && ITEMS[id].fits.includes(def.kind));
        if (!can.length) return '';
        const curA = o.att[slot];
        const have = can.filter((id) => this.inv[id] > 0 && id !== curA);
        return `<div class="zi-attrow"><span class="lbl">${label}</span><span class="cur">${curA ? ITEMS[curA].icon + ' ' + ITEMS[curA].name : '—'}</span>
          ${curA ? `<button class="zi-b" data-act="detach" data-i="${o.uid}" data-id="${slot}">분리</button>` : ''}
          ${have.map((id) => `<button class="zi-b use" data-act="attach" data-i="${o.uid}" data-id="${id}">${ITEMS[id].icon} ${ITEMS[id].name}</button>`).join('')}</div>`;
      }).join('');
      return `<div class="zi-att"><div class="zi-title">🔧 ${def.name} 부착물</div>${rows}<div class="zi-tip">부착물은 가구 · 바닥에서 따로 주워야 합니다. 경찰서 · 군부대 · 송신탑에 많습니다.</div></div>`;
    }

    _renderCraft() {
      const mats = G.G_mat.map((id) => `<span class="zc-mat${this.inv[id] > 0 ? '' : ' none'}">${ITEMS[id].icon} ${ITEMS[id].name} <b>${this.inv[id] || 0}</b></span>`).join('');
      const cards = RECIPES.map((r) => {
        const ok = Object.entries(r.need).every(([m, n]) => (this.inv[m] || 0) >= n);
        return `<div class="zc-card${ok ? ' ok' : ''}"><div class="zc-name">${r.name}</div><div class="zc-desc">${r.desc}</div>
          <div class="zc-need">${Object.entries(r.need).map(([m, n]) => `<span class="${(this.inv[m] || 0) >= n ? 'got' : 'miss'}">${ITEMS[m].icon} ${ITEMS[m].name} ${this.inv[m] || 0}/${n}</span>`).join('')}</div>
          <button class="zi-b big" data-act="craft" data-id="${r.id}" ${ok && !this.use ? '' : 'disabled'}>${ok ? `제작 (${r.dur}초)` : '재료 부족'}</button></div>`;
      }).join('');
      this.dom.invBody.innerHTML = `<div class="zi-col wide craft"><div class="zi-title">🔨 제작대 — 가진 재료</div><div class="zc-mats">${mats}</div>
        <div class="zc-grid">${cards}</div><div class="zi-tip">재료(천 · 파이프 · 고철 · 나무 · 끈 · 테이프)는 차고 · 공구함 · 창고 · 공사장 · 공장 · 벌목장에서 많이 나옵니다.</div></div>`;
    }

    _renderStatus() {
      const g = this.game;
      const el = this.dom.invBody.querySelector('.zi-status');
      if (!el) return;
      const fmtMin = (v, rate) => { const s = v / rate; return s > 3600 ? '하루 이상' : `${Math.floor(s / 60)}분`; };
      el.innerHTML = `
        <div class="zs-r"><span>체력</span><b>${Math.ceil(g.hp)} / ${g.maxHp}</b></div>
        <div class="zs-r"><span>배고픔</span><b>${Math.ceil(this.hunger)} <small>(약 ${fmtMin(this.hunger, NEED_BASE * 0.9)})</small></b></div>
        <div class="zs-r"><span>목마름</span><b>${Math.ceil(this.thirst)} <small>(약 ${fmtMin(this.thirst, NEED_BASE * 1.05)})</small></b></div>
        <div class="zs-r"><span>감염도</span><b style="color:${this.infection >= 30 ? '#c084fc' : '#e5e7eb'}">${Math.ceil(this.infection)}%</b></div>
        <div class="zs-r"><span>출혈 · 상처</span><b>${this.bleed > 0 ? '출혈' : '없음'} · ${this.dirtyWounds > 0 ? `오염 ${this.dirtyWounds}` : '깨끗'}</b></div>
        <div class="zs-r"><span>손전등</span><b>${Math.ceil(this.battery)}%</b></div>`;
    }

    // =================================================================
    // 저장 · 불러오기 (로그인한 사용자만)
    // =================================================================
    _acctText() {
      const A = window.UrbanFPS.Account;
      if (!A || !A.user || A.guest) return '게스트 — 저장되지 않습니다 (메인 메뉴에서 로그인)';
      return `👤 ${A.user} — 1분마다 · 하루가 지날 때 자동 저장`;
    }

    save(silent) {
      const A = window.UrbanFPS.Account;
      if (!this.on || !A || !A.user || A.guest) { if (!silent) this.game._showBanner('게스트는 저장할 수 없습니다 — 메인 메뉴에서 로그인하세요', 1.8); return false; }
      const g = this.game;
      if (g.playerDead) return false;
      for (const o of this.guns) if (o.inst) o.mag = o.inst.mag;
      const cont = [];
      (g.map.zContainers || []).forEach((c, k) => { if (c.searched) cont.push([k, c.items || []]); });
      const data = {
        v: 2, day: this.day, min: this.min, hp: g.hp, stamina: g.stamina, hunger: this.hunger, thirst: this.thirst,
        infection: this.infection, bleed: this.bleed, dirtyWounds: this.dirtyWounds, immuneT: this.immuneT, battery: this.battery,
        inv: this.inv, ammo: Object.fromEntries(Object.keys(AMMO).map((t) => [t, g.bag.ammo[t] || 0])),
        guns: this.guns.map((o) => ({ gid: o.gid, att: o.att, mag: o.mag })), melees: this.melees,
        slots: this.slots.map((s) => (!s ? null : s.t === 'gun' ? { t: 'gun', i: this.guns.indexOf(s.o) } : { t: 'melee', id: s.id })),
        cur: this.cur, wear: this.wear, armorHp: this.armorHp, pack: this.pack, searched: this.searched,
        pos: { x: g.playerPos.x, y: g.playerPos.y, z: g.playerPos.z }, yaw: g.yaw, pitch: g.pitch, cont,
        floor: this.floor.map((f) => ({ x: f.x, y: f.y, z: f.z, ry: f.ry, e: f.e })), t: Date.now()
      };
      const ok = A.save('zapoc', data);
      if (!silent) g._showBanner(ok ? '저장했습니다' : '저장 실패 (저장 공간 부족)', 1.2);
      return ok;
    }

    load(d) {
      const g = this.game;
      this.day = d.day; this.min = d.min; g.hp = d.hp; g.stamina = d.stamina;
      this.hunger = d.hunger; this.thirst = d.thirst; this.infection = d.infection; this.bleed = d.bleed;
      this.dirtyWounds = d.dirtyWounds; this.immuneT = d.immuneT; this.battery = d.battery;
      this.inv = d.inv || {};
      for (const t in AMMO) g.bag.ammo[t] = (d.ammo && d.ammo[t]) || 0;
      this.guns = (d.guns || []).filter((o) => ZGUNS[o.gid]).map((o) => this._newGun(o.gid, o.mag, o.att || {}));
      this.melees = (d.melees || []).filter((id) => ZMELEE[id]);
      this.slots = (d.slots || [null, null, null]).map((s) => (!s ? null : s.t === 'gun' ? (this.guns[s.i] ? { t: 'gun', o: this.guns[s.i] } : null) : (ZMELEE[s.id] ? { t: 'melee', id: s.id } : null)));
      while (this.slots.length < 3) this.slots.push(null);
      this.wear = d.wear || null; this.armorHp = d.armorHp || 0; this.pack = d.pack || null; this.searched = d.searched || 0;
      const C = g.map.zContainers || [];
      for (const [k, items] of d.cont || []) if (C[k]) { C[k].searched = true; C[k].items = items; }
      this._clearFloorMeshes();
      this.floor = (d.floor || []).map((f) => ({ ...f, mesh: null }));
      if (d.pos) { g.playerPos.set(d.pos.x, d.pos.y, d.pos.z); if (g.playerVel) g.playerVel.set(0, 0, 0); }
      if (typeof d.yaw === 'number') g.yaw = d.yaw;
      if (typeof d.pitch === 'number') g.pitch = d.pitch;
      this._applyClock(true);
      this.selectSlot(d.cur != null && this.slots[d.cur] ? d.cur : -1, true);
      g._showBanner(`${this.day}일째 ${this._clockText()} — 저장된 곳에서 이어합니다`, 2.6);
    }

    _askContinue(saved) {
      const g = this.game;
      this.modalOpen = true;
      this.uiOpen = true;
      const M = this.dom.modal;
      const when = new Date(saved.t || Date.now());
      M.innerHTML = `<div class="zm-card"><div class="zm-title">저장된 생존 기록</div>
        <div class="zm-info">${saved.day}일째 · ${String(Math.floor(saved.min / 60)).padStart(2, '0')}:${String(Math.floor(saved.min % 60)).padStart(2, '0')} · 체력 ${Math.ceil(saved.hp)}<br><small>${when.toLocaleString()} 저장</small></div>
        <div class="zm-btns"><button class="zi-b big use" data-m="cont">이어하기</button><button class="zi-b big drop" data-m="new">새로 시작</button></div></div>`;
      M.classList.remove('hidden');
      setTimeout(() => { if (document.pointerLockElement) document.exitPointerLock(); }, 60);
      M.onclick = (e) => {
        const b = e.target.closest('[data-m]');
        if (!b) return;
        M.classList.add('hidden');
        this.modalOpen = false;
        this.uiOpen = false;
        if (b.dataset.m === 'cont') this.load(saved);
        else { const A = window.UrbanFPS.Account; if (A) A.clear('zapoc'); }
        this._initialZombies();
        this._renderSlots();
        g.renderer.domElement.requestPointerLock();
      };
    }
  };
})();
