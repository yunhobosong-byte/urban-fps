window.UrbanFPS = window.UrbanFPS || {};

window.UrbanFPS.AMMO_LABELS = {
  '5.56mm': '5.56x45mm',
  '7.62x51mm': '7.62x51mm NATO',
  '7.62x39mm': '7.62x39mm',
  '9mm': '9x19mm',
  '.45ACP': '.45 ACP',
  '9x39mm': '9x39mm 아음속탄',
  '.408': '.408 CheyTac',
  '12ga': '12 Gauge 벅샷',
  '.50AE': '.50 AE',
  '.50BMG': '.50 BMG',
  '7.62x54R': '7.62x54mmR'
};

// 탄약 종류별 디자인 (맵 드롭 모델 · 인벤토리 아이콘 색상)
window.UrbanFPS.AMMO_STYLES = {
  '5.56mm': { kind: 'can', size: [0.28, 0.18, 0.13], body: 0x4b5a3a, rough: 0.6, metal: 0.4, accent: 0xfacc15, r: 0.0057, caseL: 0.045, bulletL: 0.019, count: 3, glow: 0xfacc15, css: '#facc15' },
  '7.62x51mm': { kind: 'can', size: [0.32, 0.22, 0.15], body: 0x3f4a30, rough: 0.6, metal: 0.4, accent: 0xf97316, r: 0.0075, caseL: 0.051, bulletL: 0.026, count: 4, glow: 0xf97316, css: '#fb923c' },
  '7.62x39mm': { kind: 'crate', size: [0.3, 0.16, 0.2], body: 0x5d6b3a, rough: 0.85, metal: 0, accent: 0xdc2626, r: 0.0076, caseL: 0.039, bulletL: 0.02, caseMat: 'steel', count: 3, glow: 0xef4444, css: '#f87171' },
  '9mm': { kind: 'carton', size: [0.17, 0.06, 0.11], body: 0x2563eb, rough: 0.9, metal: 0, accent: 0xf8fafc, r: 0.0049, caseL: 0.019, bulletL: 0.011, count: 3, glow: 0x60a5fa, css: '#60a5fa' },
  '.45ACP': { kind: 'carton', size: [0.17, 0.065, 0.12], body: 0xb91c1c, rough: 0.9, metal: 0, accent: 0xfef3c7, r: 0.006, caseL: 0.023, bulletL: 0.012, tip: 'lead', count: 3, glow: 0xf87171, css: '#fca5a5' },
  '9x39mm': { kind: 'can', size: [0.24, 0.14, 0.12], body: 0x6b7280, rough: 0.5, metal: 0.6, accent: 0x22c55e, r: 0.0046, caseL: 0.039, bulletL: 0.028, tip: 'lead', count: 3, glow: 0x4ade80, css: '#4ade80' },
  '.408': { kind: 'crate', size: [0.36, 0.13, 0.16], body: 0x8a6a42, rough: 0.75, metal: 0, accent: 0xe5e7eb, r: 0.0105, caseL: 0.077, bulletL: 0.04, count: 2, glow: 0xe5e7eb, css: '#e5e7eb' },
  '12ga': { kind: 'shells', size: [0.17, 0.09, 0.13], body: 0x7f1d1d, rough: 0.85, metal: 0, accent: 0xfde047, glow: 0xf472b6, css: '#f472b6' },
  '.50AE': { kind: 'carton', size: [0.16, 0.07, 0.1], body: 0x111827, rough: 0.5, metal: 0.2, accent: 0xd4a72c, r: 0.0068, caseL: 0.033, bulletL: 0.014, count: 3, glow: 0xd4a72c, css: '#eab308' },
  '.50BMG': { kind: 'can', size: [0.36, 0.25, 0.17], body: 0x38422c, rough: 0.6, metal: 0.4, accent: 0xfde047, r: 0.0105, caseL: 0.099, bulletL: 0.05, count: 2, glow: 0xfde047, css: '#fde047' },
  '7.62x54R': { kind: 'spam', body: 0xa8b0b8, rough: 0.35, metal: 0.85, accent: 0x15803d, r: 0.0075, caseL: 0.054, bulletL: 0.027, count: 3, glow: 0xa3e635, css: '#a3e635' }
};

window.UrbanFPS.WEAPON_CATALOG = {
  m4a1: {
    id: 'm4a1', name: 'M4A1 CARBINE', shortName: 'M4A1', ammoType: '5.56mm',
    opticName: '1x Round Reflex Red Dot', opticType: 'reddot',
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 760, damage: 30, headMultiplier: 2.2, magSize: 30, reserveMax: 180,
    reloadTime: 2.0, adsFov: 56, hipSpread: 0.017, adsSpread: 0.0019,
    recoilPitch: 0.02, recoilYaw: 0.01, drawTime: 0.34,
    hipPos: { x: 0.24, y: -0.22, z: -0.44 }, adsPos: { x: 0, y: -0.092, z: -0.30 }, muzzleZ: -0.55
  },
  ar15: {
    id: 'ar15', name: 'AR-15 DMR', shortName: 'AR-15', ammoType: '5.56mm',
    opticName: '6x Variable Scope (1.5-8x)', opticType: 'scope',
    defaultZoom: 6.0, minZoom: 1.5, maxZoom: 8.0, zoomAdjustable: true,
    fireModes: ['SEMI', 'BURST', 'AUTO'], defaultFireMode: 'SEMI',
    rpm: 520, damage: 55, headMultiplier: 2.5, magSize: 20, reserveMax: 120,
    reloadTime: 2.2, adsFov: 14.6, hipSpread: 0.025, adsSpread: 0.0003,
    recoilPitch: 0.038, recoilYaw: 0.012, drawTime: 0.42,
    hipPos: { x: 0.25, y: -0.23, z: -0.48 }, adsPos: { x: 0, y: -0.098, z: -0.28 }, muzzleZ: -0.713
  },
  p320: {
    id: 'p320', name: 'SIG P320', shortName: 'P320', ammoType: '9mm',
    opticName: 'Round Micro Red Dot', opticType: 'reddot',
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 430, damage: 28, headMultiplier: 2.0, magSize: 17, reserveMax: 102,
    reloadTime: 1.45, adsFov: 62, hipSpread: 0.014, adsSpread: 0.0024,
    recoilPitch: 0.023, recoilYaw: 0.008, drawTime: 0.22,
    hipPos: { x: 0.22, y: -0.21, z: -0.38 }, adsPos: { x: 0, y: -0.064, z: -0.32 }, muzzleZ: -0.52
  },
  scar: {
    id: 'scar', name: 'FN SCAR-H', shortName: 'SCAR', ammoType: '7.62x51mm',
    opticName: 'EOTech 홀로그래픽 사이트', opticType: 'greencircle',
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 625, damage: 45, headMultiplier: 2.35, magSize: 20, reserveMax: 140,
    reloadTime: 2.15, adsFov: 52.0, hipSpread: 0.018, adsSpread: 0.0012,
    recoilPitch: 0.027, recoilYaw: 0.011, drawTime: 0.36,
    hipPos: { x: 0.24, y: -0.22, z: -0.45 }, adsPos: { x: 0, y: -0.1, z: -0.30 }, muzzleZ: -0.58, suppressed: true
  },
  psg1: {
    id: 'psg1', name: 'HK PSG-1', shortName: 'PSG-1', ammoType: '7.62x51mm',
    opticName: '8x Variable Scope (3-12x)', opticType: 'scope',
    defaultZoom: 8.0, minZoom: 3.0, maxZoom: 12.0, zoomAdjustable: true,
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 240, damage: 85, headMultiplier: 2.6, magSize: 10, reserveMax: 60,
    reloadTime: 2.45, adsFov: 11.0, hipSpread: 0.032, adsSpread: 0.00018,
    recoilPitch: 0.048, recoilYaw: 0.01, drawTime: 0.48,
    hipPos: { x: 0.25, y: -0.23, z: -0.49 }, adsPos: { x: 0, y: -0.098, z: -0.28 }, muzzleZ: -0.782
  },
  m24: {
    id: 'm24', name: 'M24 SWS', shortName: 'M24', ammoType: '7.62x51mm',
    opticName: '8x Variable Sniper Scope (4-14x)', opticType: 'scope',
    defaultZoom: 8.0, minZoom: 4.0, maxZoom: 14.0, zoomAdjustable: true,
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 58, damage: 108, headMultiplier: 2.8, magSize: 5, reserveMax: 45,
    reloadTime: 2.6, adsFov: 11.0, hipSpread: 0.036, adsSpread: 0.00012,
    recoilPitch: 0.062, recoilYaw: 0.012, drawTime: 0.48,
    hipPos: { x: 0.25, y: -0.23, z: -0.48 }, adsPos: { x: 0, y: -0.096, z: -0.28 }, muzzleZ: -0.75
  },
  cheytac: {
    id: 'cheytac', name: 'CheyTac M200', shortName: 'CheyTac', ammoType: '.408',
    opticName: '15x Long-Range Scope (5-25x)', opticType: 'scope',
    defaultZoom: 15.0, minZoom: 5.0, maxZoom: 25.0, zoomAdjustable: true,
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 46, damage: 155, headMultiplier: 3.0, magSize: 7, reserveMax: 35,
    reloadTime: 2.9, adsFov: 5.8, hipSpread: 0.042, adsSpread: 0.00008,
    recoilPitch: 0.08, recoilYaw: 0.015, drawTime: 0.56,
    hipPos: { x: 0.26, y: -0.24, z: -0.5 }, adsPos: { x: 0, y: -0.102, z: -0.28 }, muzzleZ: -0.89
  },
  ump45: {
    id: 'ump45', name: 'HK UMP45', shortName: 'UMP45', ammoType: '.45ACP',
    opticName: 'Green Circle-Dot Sight', opticType: 'greencircle',
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 620, damage: 31, headMultiplier: 2.0, magSize: 25, reserveMax: 175,
    reloadTime: 1.85, adsFov: 58, hipSpread: 0.014, adsSpread: 0.002,
    recoilPitch: 0.018, recoilYaw: 0.01, drawTime: 0.28,
    hipPos: { x: 0.23, y: -0.21, z: -0.42 }, adsPos: { x: 0, y: -0.09, z: -0.29 }, muzzleZ: -0.44, suppressed: true
  },
  m16: {
    id: 'm16', name: 'M16A4', shortName: 'M16', ammoType: '5.56mm',
    opticName: 'ACOG TA01NSN 4×32', opticType: 'scope', acog: true,
    defaultZoom: 4.0, minZoom: 4.0, maxZoom: 4.0, zoomAdjustable: false,
    fireModes: ['BURST', 'SEMI'], defaultFireMode: 'BURST',
    rpm: 800, damage: 33, headMultiplier: 2.3, magSize: 30, reserveMax: 180,
    reloadTime: 2.05, adsFov: 27.5, hipSpread: 0.019, adsSpread: 0.001,
    recoilPitch: 0.022, recoilYaw: 0.009, drawTime: 0.36,
    hipPos: { x: 0.24, y: -0.22, z: -0.46 }, adsPos: { x: 0, y: -0.135, z: -0.3 }, muzzleZ: -0.61
  },
  uzi: {
    id: 'uzi', name: 'IMI UZI', shortName: 'UZI', ammoType: '9mm',
    opticName: 'Iron Sight (기계식 조준기)', opticType: 'ironsight',
    fireModes: ['AUTO', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 900, damage: 22, headMultiplier: 1.9, magSize: 32, reserveMax: 224,
    reloadTime: 1.7, adsFov: 61, hipSpread: 0.016, adsSpread: 0.0032,
    recoilPitch: 0.016, recoilYaw: 0.013, drawTime: 0.24,
    hipPos: { x: 0.22, y: -0.21, z: -0.39 }, adsPos: { x: 0, y: -0.068, z: -0.30 }, muzzleZ: -0.27
  },
  glock19: {
    id: 'glock19', name: 'GLOCK 19', shortName: 'G19', ammoType: '9mm',
    opticName: 'Round Micro Red Dot', opticType: 'reddot',
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 460, damage: 26, headMultiplier: 2.0, magSize: 15, reserveMax: 105,
    reloadTime: 1.35, adsFov: 62, hipSpread: 0.013, adsSpread: 0.0022,
    recoilPitch: 0.02, recoilYaw: 0.008, drawTime: 0.2,
    hipPos: { x: 0.22, y: -0.21, z: -0.38 }, adsPos: { x: 0, y: -0.064, z: -0.32 }, muzzleZ: -0.5
  },
  sks: {
    id: 'sks', name: 'SKS CARBINE', shortName: 'SKS', ammoType: '7.62x39mm',
    opticName: '4x Variable Scope (1.5-6x)', opticType: 'scope',
    defaultZoom: 4.0, minZoom: 1.5, maxZoom: 6.0, zoomAdjustable: true,
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 330, damage: 52, headMultiplier: 2.45, magSize: 20, reserveMax: 120,
    reloadTime: 2.35, adsFov: 21.0, hipSpread: 0.023, adsSpread: 0.0007,
    recoilPitch: 0.036, recoilYaw: 0.011, drawTime: 0.4,
    hipPos: { x: 0.24, y: -0.22, z: -0.47 }, adsPos: { x: 0, y: -0.092, z: -0.29 }, muzzleZ: -0.77
  },
  vss: {
    id: 'vss', name: 'VSS VINTOREZ', shortName: 'VSS', ammoType: '9x39mm',
    opticName: '3x PSO Variable Scope (1-4x, 소음기)', opticType: 'scope',
    defaultZoom: 3.0, minZoom: 1.0, maxZoom: 4.0, zoomAdjustable: true,
    fireModes: ['SEMI', 'AUTO'], defaultFireMode: 'SEMI',
    rpm: 680, damage: 46, headMultiplier: 2.4, magSize: 20, reserveMax: 120,
    reloadTime: 2.1, adsFov: 27.5, hipSpread: 0.018, adsSpread: 0.0008,
    recoilPitch: 0.024, recoilYaw: 0.009, drawTime: 0.36,
    hipPos: { x: 0.24, y: -0.22, z: -0.46 }, adsPos: { x: 0, y: -0.094, z: -0.29 }, muzzleZ: -0.713
  },
  akm: {
    id: 'akm', name: 'AKM 7.62', shortName: 'AKM', ammoType: '7.62x39mm',
    opticName: 'Iron Sight (기계식 조준기)', opticType: 'ironsight',
    fireModes: ['AUTO', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 600, damage: 38, headMultiplier: 2.25, magSize: 30, reserveMax: 180,
    reloadTime: 2.25, adsFov: 58, hipSpread: 0.02, adsSpread: 0.0024,
    recoilPitch: 0.029, recoilYaw: 0.014, drawTime: 0.36,
    hipPos: { x: 0.24, y: -0.22, z: -0.45 }, adsPos: { x: 0, y: -0.068, z: -0.30 }, muzzleZ: -0.66
  },
  mpx: {
    id: 'mpx', name: 'SIG MPX', shortName: 'MPX', ammoType: '9mm',
    opticName: 'RMR 리플렉스 도트사이트', opticType: 'reddot',
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 850, damage: 25, headMultiplier: 2.05, magSize: 30, reserveMax: 210,
    reloadTime: 1.75, adsFov: 40.0, hipSpread: 0.013, adsSpread: 0.0014,
    recoilPitch: 0.015, recoilYaw: 0.008, drawTime: 0.26,
    hipPos: { x: 0.23, y: -0.21, z: -0.41 }, adsPos: { x: 0, y: -0.092, z: -0.29 }, muzzleZ: -0.37
  },
  m249: {
    id: 'm249', name: 'M249 SAW', shortName: 'M249', ammoType: '5.56mm',
    opticName: 'Iron Sight (기계식 조준기)', opticType: 'ironsight',
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 800, damage: 32, headMultiplier: 2.1, magSize: 100, reserveMax: 300,
    reloadTime: 3.1, adsFov: 58, hipSpread: 0.026, adsSpread: 0.0036,
    recoilPitch: 0.021, recoilYaw: 0.015, drawTime: 0.52,
    hipPos: { x: 0.25, y: -0.24, z: -0.48 }, adsPos: { x: 0, y: -0.072, z: -0.32 }, muzzleZ: -0.78
  },
  // ---------- 신규 총기 ----------
  hk416: {
    id: 'hk416', name: 'HK416 A5', shortName: 'HK416', ammoType: '5.56mm',
    opticName: '1x Holographic Red Dot', opticType: 'reddot',
    fireModes: ['AUTO', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 850, damage: 31, headMultiplier: 2.2, magSize: 30, reserveMax: 180,
    reloadTime: 2.0, adsFov: 55, hipSpread: 0.016, adsSpread: 0.0017,
    recoilPitch: 0.019, recoilYaw: 0.0095, drawTime: 0.34,
    hipPos: { x: 0.24, y: -0.22, z: -0.44 }, adsPos: { x: 0, y: -0.092, z: -0.30 }, muzzleZ: -0.52
  },
  mk14: {
    id: 'mk14', name: 'Mk 14 EBR', shortName: 'Mk14', ammoType: '7.62x51mm',
    opticName: '4x Variable Scope (2-9x)', opticType: 'scope',
    defaultZoom: 4.0, minZoom: 2.0, maxZoom: 9.0, zoomAdjustable: true,
    fireModes: ['SEMI', 'AUTO'], defaultFireMode: 'SEMI',
    rpm: 600, damage: 58, headMultiplier: 2.45, magSize: 20, reserveMax: 120,
    reloadTime: 2.4, adsFov: 21, hipSpread: 0.022, adsSpread: 0.0006,
    recoilPitch: 0.04, recoilYaw: 0.013, drawTime: 0.44,
    hipPos: { x: 0.25, y: -0.23, z: -0.48 }, adsPos: { x: 0, y: -0.098, z: -0.28 }, muzzleZ: -0.701
  },
  m82: {
    id: 'm82', name: 'Barrett M82A1', shortName: 'M82', ammoType: '.50BMG',
    opticName: '10x Anti-Materiel Scope (6-20x)', opticType: 'scope',
    defaultZoom: 10.0, minZoom: 6.0, maxZoom: 20.0, zoomAdjustable: true,
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 105, damage: 190, headMultiplier: 2.6, magSize: 10, reserveMax: 30,
    reloadTime: 3.4, adsFov: 7.5, hipSpread: 0.05, adsSpread: 0.0001,
    recoilPitch: 0.1, recoilYaw: 0.02, drawTime: 0.7,
    hipPos: { x: 0.27, y: -0.25, z: -0.52 }, adsPos: { x: 0, y: -0.104, z: -0.28 }, muzzleZ: -0.93
  },
  benelli: {
    id: 'benelli', name: 'Benelli M4 Super 90', shortName: 'M4 SG', ammoType: '12ga',
    opticName: 'Ghost Ring Iron Sight', opticType: 'ironsight',
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 260, damage: 17, pellets: 9, headMultiplier: 1.6, magSize: 7, reserveMax: 42,
    reloadTime: 2.8, adsFov: 60, hipSpread: 0.05, adsSpread: 0.032,
    recoilPitch: 0.065, recoilYaw: 0.02, drawTime: 0.45,
    hipPos: { x: 0.24, y: -0.22, z: -0.46 }, adsPos: { x: 0, y: -0.068, z: -0.31 }, muzzleZ: -0.8
  },
  mp5: {
    id: 'mp5', name: 'HK MP5A3', shortName: 'MP5', ammoType: '9mm',
    opticName: 'Diopter Iron Sight', opticType: 'ironsight',
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 800, damage: 24, headMultiplier: 2.0, magSize: 30, reserveMax: 210,
    reloadTime: 1.9, adsFov: 60, hipSpread: 0.014, adsSpread: 0.0022,
    recoilPitch: 0.014, recoilYaw: 0.008, drawTime: 0.28,
    hipPos: { x: 0.23, y: -0.21, z: -0.41 }, adsPos: { x: 0, y: -0.068, z: -0.30 }, muzzleZ: -0.34
  },
  vector: {
    id: 'vector', name: 'KRISS Vector', shortName: 'Vector', ammoType: '.45ACP',
    opticName: 'Compact Red Dot', opticType: 'reddot',
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 1100, damage: 27, headMultiplier: 2.0, magSize: 25, reserveMax: 175,
    reloadTime: 1.9, adsFov: 58, hipSpread: 0.015, adsSpread: 0.002,
    recoilPitch: 0.012, recoilYaw: 0.009, drawTime: 0.26,
    hipPos: { x: 0.23, y: -0.21, z: -0.41 }, adsPos: { x: 0, y: -0.092, z: -0.29 }, muzzleZ: -0.42, suppressed: true
  },
  deagle: {
    id: 'deagle', name: 'Desert Eagle .50', shortName: 'DEagle', ammoType: '.50AE',
    opticName: 'Slide Red Dot', opticType: 'reddot',
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 200, damage: 62, headMultiplier: 2.2, magSize: 7, reserveMax: 42,
    reloadTime: 1.9, adsFov: 60, hipSpread: 0.02, adsSpread: 0.003,
    recoilPitch: 0.06, recoilYaw: 0.015, drawTime: 0.3,
    hipPos: { x: 0.22, y: -0.22, z: -0.4 }, adsPos: { x: 0, y: -0.074, z: -0.34 }, muzzleZ: -0.58
  },
  m1911: {
    id: 'm1911', name: 'Colt M1911A1', shortName: 'M1911', ammoType: '.45ACP',
    opticName: 'Iron Sight (기계식 조준기)', opticType: 'ironsight',
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 400, damage: 34, headMultiplier: 2.0, magSize: 8, reserveMax: 64,
    reloadTime: 1.5, adsFov: 62, hipSpread: 0.015, adsSpread: 0.0026,
    recoilPitch: 0.028, recoilYaw: 0.009, drawTime: 0.22,
    hipPos: { x: 0.22, y: -0.21, z: -0.38 }, adsPos: { x: 0, y: -0.052, z: -0.32 }, muzzleZ: -0.52
  },
  // ---------- 기관총 (보급 · 사격장) ----------
  rpk: {
    id: 'rpk', name: 'RPK 경기관총', shortName: 'RPK', ammoType: '7.62x39mm',
    opticName: 'Iron Sight (기계식 조준기) · 75발 드럼', opticType: 'ironsight',
    fireModes: ['AUTO', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 600, damage: 39, headMultiplier: 2.25, magSize: 75, reserveMax: 225,
    reloadTime: 3.3, adsFov: 57, hipSpread: 0.024, adsSpread: 0.0026,
    recoilPitch: 0.025, recoilYaw: 0.015, drawTime: 0.5, moveMul: 0.9,
    hipPos: { x: 0.24, y: -0.23, z: -0.47 }, adsPos: { x: 0, y: -0.068, z: -0.31 }, muzzleZ: -0.88
  },
  pkm: {
    id: 'pkm', name: 'PKM 다목적기관총', shortName: 'PKM', ammoType: '7.62x54R',
    opticName: 'Iron Sight · 100발 탄통', opticType: 'ironsight',
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 650, damage: 47, headMultiplier: 2.3, magSize: 100, reserveMax: 300,
    reloadTime: 4.4, adsFov: 56, hipSpread: 0.032, adsSpread: 0.0032,
    recoilPitch: 0.029, recoilYaw: 0.02, drawTime: 0.68, moveMul: 0.8,
    hipPos: { x: 0.25, y: -0.25, z: -0.5 }, adsPos: { x: 0, y: -0.068, z: -0.33 }, muzzleZ: -0.95
  },
  m240: {
    id: 'm240', name: 'M240B 다목적기관총', shortName: 'M240B', ammoType: '7.62x51mm',
    opticName: '1x Holographic Sight · 100발 벨트', opticType: 'reddot',
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 700, damage: 46, headMultiplier: 2.3, magSize: 100, reserveMax: 300,
    reloadTime: 4.7, adsFov: 55, hipSpread: 0.034, adsSpread: 0.003,
    recoilPitch: 0.03, recoilYaw: 0.019, drawTime: 0.72, moveMul: 0.77,
    hipPos: { x: 0.25, y: -0.25, z: -0.5 }, adsPos: { x: 0, y: -0.092, z: -0.32 }, muzzleZ: -0.87
  },
  m60: {
    id: 'm60', name: 'M60E4 기관총', shortName: 'M60', ammoType: '7.62x51mm',
    opticName: '2x Variable Scope (1-4x) · 100발 벨트', opticType: 'scope',
    defaultZoom: 2.0, minZoom: 1.0, maxZoom: 4.0, zoomAdjustable: true,
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 600, damage: 45, headMultiplier: 2.3, magSize: 100, reserveMax: 300,
    reloadTime: 4.6, adsFov: 40, hipSpread: 0.033, adsSpread: 0.0026,
    recoilPitch: 0.028, recoilYaw: 0.018, drawTime: 0.7, moveMul: 0.79,
    hipPos: { x: 0.25, y: -0.25, z: -0.5 }, adsPos: { x: 0, y: -0.096, z: -0.3 }, muzzleZ: -0.9
  },
  mg3: {
    id: 'mg3', name: 'MG3 기관총', shortName: 'MG3', ammoType: '7.62x51mm',
    opticName: 'Iron Sight · 1200RPM · 100발 벨트', opticType: 'ironsight',
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 1150, damage: 42, headMultiplier: 2.25, magSize: 100, reserveMax: 300,
    reloadTime: 4.5, adsFov: 56, hipSpread: 0.036, adsSpread: 0.0036,
    recoilPitch: 0.022, recoilYaw: 0.021, drawTime: 0.72, moveMul: 0.77,
    hipPos: { x: 0.25, y: -0.25, z: -0.5 }, adsPos: { x: 0, y: -0.068, z: -0.33 }, muzzleZ: -0.88
  },
  m134: {
    id: 'm134', name: 'M134 MINIGUN', shortName: 'M134', ammoType: '7.62x51mm',
    opticName: '6연장 회전식 · 3000RPM (회전 예열 필요)', opticType: 'none',
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 3000, damage: 34, headMultiplier: 2.0, magSize: 500, reserveMax: 1000,
    reloadTime: 6.2, adsFov: 68, hipSpread: 0.03, adsSpread: 0.016,
    recoilPitch: 0.0065, recoilYaw: 0.009, drawTime: 1.15, moveMul: 0.55, spinUp: 0.6,
    hipPos: { x: 0.2, y: -0.34, z: -0.42 }, adsPos: { x: 0.1, y: -0.27, z: -0.4 }, muzzleZ: -0.92
  }
};

// 총기 분류 (HUD · 바닥 라벨 · 총기 측면 컬러 밴드로 구별)
window.UrbanFPS.WEAPON_CATEGORIES = {
  AR: { label: '돌격소총', short: 'AR', css: '#60a5fa', hex: 0x60a5fa },
  BR: { label: '전투소총', short: 'BR', css: '#fbbf24', hex: 0xfbbf24 },
  DMR: { label: '지정사수', short: 'DMR', css: '#c084fc', hex: 0xc084fc },
  SR: { label: '저격소총', short: 'SR', css: '#f87171', hex: 0xf87171 },
  SMG: { label: '기관단총', short: 'SMG', css: '#34d399', hex: 0x34d399 },
  LMG: { label: '경기관총', short: 'LMG', css: '#fb923c', hex: 0xfb923c },
  SG: { label: '산탄총', short: 'SG', css: '#f472b6', hex: 0xf472b6 },
  GPMG: { label: '다목적기관총', short: 'GPMG', css: '#a3e635', hex: 0xa3e635 },
  MINIGUN: { label: '미니건', short: 'MINI', css: '#f43f5e', hex: 0xf43f5e },
  PISTOL: { label: '권총', short: 'HG', css: '#e5e7eb', hex: 0xe5e7eb }
};

(function assignCategories() {
  const CAT = {
    m4a1: 'AR', m16: 'AR', akm: 'AR', hk416: 'AR',
    scar: 'BR',
    ar15: 'DMR', psg1: 'DMR', sks: 'DMR', vss: 'DMR', mk14: 'DMR',
    m24: 'SR', cheytac: 'SR', m82: 'SR',
    ump45: 'SMG', uzi: 'SMG', mpx: 'SMG', mp5: 'SMG', vector: 'SMG',
    m249: 'LMG', rpk: 'LMG',
    pkm: 'GPMG', m240: 'GPMG', m60: 'GPMG', mg3: 'GPMG',
    m134: 'MINIGUN',
    benelli: 'SG',
    p320: 'PISTOL', glock19: 'PISTOL', deagle: 'PISTOL', m1911: 'PISTOL'
  };
  for (const id of Object.keys(CAT)) window.UrbanFPS.WEAPON_CATALOG[id].category = CAT[id];
  // 모든 총기 반동을 기존의 2/3로 조정
  for (const w of Object.values(window.UrbanFPS.WEAPON_CATALOG)) {
    w.recoilPitch *= 2 / 3;
    w.recoilYaw *= 2 / 3;
  }
  // 유효 사거리(range, m)와 사거리 밖 최소 피해 배율(minDmg) · 원거리 탄 퍼짐(longSpread)
  //  - 유효 사거리까지는 100% 피해, 그 뒤로 서서히 줄어 minDmg 까지
  //  - 저격총이 아닌 총은 멀리 쏠수록 탄이 퍼짐 (longSpread: 100m 당 추가 퍼짐)
  const RANGE = {
    PISTOL: { range: 22, minDmg: 0.4, longSpread: 0.012 },
    SMG: { range: 35, minDmg: 0.45, longSpread: 0.01 },
    SG: { range: 15, minDmg: 0.15, longSpread: 0.012 },
    AR: { range: 85, minDmg: 0.6, longSpread: 0.0045 },
    BR: { range: 110, minDmg: 0.65, longSpread: 0.0035 },
    LMG: { range: 100, minDmg: 0.6, longSpread: 0.005 },
    GPMG: { range: 130, minDmg: 0.65, longSpread: 0.0045 },
    MINIGUN: { range: 70, minDmg: 0.55, longSpread: 0.008 },
    DMR: { range: 180, minDmg: 0.75, longSpread: 0.0012 },
    SR: { range: 450, minDmg: 0.9, longSpread: 0 }
  };
  const PER = { vss: { range: 90 }, sks: { range: 140 }, mpx: { range: 40 }, vector: { range: 30 }, deagle: { range: 35, minDmg: 0.5 }, akm: { range: 75 }, m82: { range: 600 }, cheytac: { range: 650 } };
  for (const w of Object.values(window.UrbanFPS.WEAPON_CATALOG)) {
    Object.assign(w, RANGE[w.category] || RANGE.AR, PER[w.id] || {});
    // 권총은 더 약하게
    if (w.category === 'PISTOL') w.damage = Math.round(w.damage * 0.7);
  }
})();

// 배율 표기: 고정배율은 "4x 고정", 가변은 "1-4x"
window.UrbanFPS.zoomLabel = function zoomLabel(w) {
  return w.zoomAdjustable === false ? `${w.maxZoom}x 고정` : `${w.minZoom}-${w.maxZoom}x`;
};

// 거리 d 에서의 피해 배율
window.UrbanFPS.damageFalloff = function damageFalloff(w, d) {
  const r = w.range || 100;
  if (d <= r) return 1;
  const min = w.minDmg == null ? 0.6 : w.minDmg;
  return Math.max(min, 1 - ((d - r) / (r * 1.5)) * (1 - min));
};

// 각 총기별 고유 외형 정의 (색상 · 총열 · 개머리판 · 탄창 · 부착물)
const LONG_GUN_LOOKS = {
  m4a1: { rec: 'black', recLen: 0.27, hg: 'quad', hgLen: 0.2, hgMat: 'black', barrel: 0.2, muzzle: 'birdcage', stock: 'collapsible', stockMat: 'black', mag: 'stanag', frontPost: true },
  ar15: { rec: 'gray', recLen: 0.28, hg: 'mlok', hgLen: 0.34, hgMat: 'gray', barrel: 0.24, barrelMat: 'steel', muzzle: 'brake', stock: 'precision', stockMat: 'black', mag: 'stanag20' },
  m16: { rec: 'black', recLen: 0.28, hg: 'round', hgLen: 0.3, hgMat: 'black', barrel: 0.3, muzzle: 'birdcage', stock: 'fixed', stockMat: 'black', mag: 'stanag', frontPost: true },
  scar: { rec: 'tan', recLen: 0.31, recH: 0.092, hg: 'quad', hgLen: 0.24, hgMat: 'tan', barrel: 0.2, muzzle: 'brake', stock: 'scar', stockMat: 'tan', mag: 'scar' },
  psg1: { rec: 'black', recLen: 0.36, hg: 'tube', hgLen: 0.3, hgMat: 'black', barrel: 0.42, muzzle: 'crown', stock: 'thumbhole', stockMat: 'black', mag: 'short', cheek: true },
  m24: { rec: 'olive', recLen: 0.32, hg: 'sniperStock', hgLen: 0.42, hgMat: 'olive', barrel: 0.48, barrelMat: 'steel', muzzle: 'crown', stock: 'sniper', stockMat: 'olive', mag: 'floor', bolt: true, bipod: true },
  cheytac: { rec: 'sand', recLen: 0.36, recH: 0.09, hg: 'tube', hgLen: 0.44, hgMat: 'dark', barrel: 0.6, barrelR: 0.017, muzzle: 'bigbrake', stock: 'skeleton', stockMat: 'sand', mag: 'short', bolt: true, bipod: true },
  sks: { rec: 'black', recLen: 0.3, hg: 'wood', hgLen: 0.3, hgMat: 'woodLight', barrel: 0.34, muzzle: 'crown', stock: 'woodFull', stockMat: 'woodLight', mag: 'fixedBox', bayonet: true, gasTube: true, noGrip: true },
  vss: { rec: 'black', recLen: 0.26, hg: 'wood', hgLen: 0.16, hgMat: 'wood', barrel: 0, muzzle: 'suppressor', stock: 'skeletonWood', stockMat: 'wood', mag: 'vss' },
  akm: { rec: 'black', recLen: 0.3, hg: 'wood', hgLen: 0.22, hgMat: 'woodRed', barrel: 0.26, muzzle: 'akbrake', stock: 'woodFull', stockMat: 'woodRed', mag: 'ak', frontPost: true, gasTube: true },
  ump45: { rec: 'black', recLen: 0.32, recH: 0.1, hg: 'none', hgLen: 0, barrel: 0.08, muzzle: 'crown', stock: 'folding', stockMat: 'black', mag: 'ump' },
  mpx: { rec: 'gunmetal', recLen: 0.25, hg: 'mlok', hgLen: 0.16, hgMat: 'gunmetal', barrel: 0.08, muzzle: 'birdcage', stock: 'folding', stockMat: 'gunmetal', mag: 'smg' },
  m249: { rec: 'black', recLen: 0.36, recH: 0.1, hg: 'heat', hgLen: 0.2, hgMat: 'black', barrel: 0.34, muzzle: 'birdcage', stock: 'fixed', stockMat: 'olive', mag: 'box', carryHandle: 'side', bipod: true, feedCover: true },
  hk416: { rec: 'tan', recLen: 0.27, hg: 'quad', hgLen: 0.25, hgMat: 'tan', barrel: 0.17, muzzle: 'brake', stock: 'collapsible', stockMat: 'tan', mag: 'stanag', forwardAssist: true },
  mk14: { rec: 'dark', recLen: 0.3, hg: 'quad', hgLen: 0.3, hgMat: 'black', barrel: 0.34, barrelMat: 'steel', muzzle: 'brake', stock: 'precision', stockMat: 'tan', mag: 'scar', cheek: true },
  m82: { rec: 'dark', recLen: 0.44, recH: 0.11, hg: 'm82', hgLen: 0.4, hgMat: 'dark', barrel: 0.46, barrelR: 0.02, muzzle: 'm82brake', stock: 'fixed', stockMat: 'dark', mag: 'big', bipod: true },
  benelli: { rec: 'black', recLen: 0.3, hg: 'pump', hgLen: 0.22, hgMat: 'black', barrel: 0.42, barrelR: 0.013, muzzle: 'crown', stock: 'fixed', stockMat: 'black', mag: 'shell', tubeMag: true, ghostRing: true },
  mp5: { rec: 'black', recLen: 0.3, recH: 0.08, hg: 'slim', hgLen: 0.16, hgMat: 'black', barrel: 0.06, muzzle: 'mp5', stock: 'collapsible', stockMat: 'black', mag: 'curved9', hkHood: true },
  vector: { rec: 'black', recLen: 0.32, recH: 0.12, hg: 'none', hgLen: 0, barrel: 0.12, muzzle: 'crown', stock: 'folding', stockMat: 'black', mag: 'smg', vectorBody: true },
  // 기관총
  rpk: { rec: 'black', recLen: 0.31, hg: 'wood', hgLen: 0.24, hgMat: 'woodRed', barrel: 0.42, muzzle: 'akbrake', stock: 'woodFull', stockMat: 'woodRed', mag: 'drum', frontPost: true, gasTube: true, bipod: true },
  pkm: { rec: 'dark', recLen: 0.36, recH: 0.098, hg: 'tube', hgLen: 0.12, hgMat: 'dark', barrel: 0.44, barrelR: 0.013, fluted: true, muzzle: 'akbrake', stock: 'skeletonWood', stockMat: 'woodRed', mag: 'pkbox', feedCover: true, bipod: true, carryHandle: 'side', gasTube: true, frontPost: true },
  m240: { rec: 'black', recLen: 0.42, recH: 0.106, hg: 'heat', hgLen: 0.24, hgMat: 'black', barrel: 0.4, barrelR: 0.014, muzzle: 'birdcage', stock: 'fixed', stockMat: 'black', mag: 'beltbox', feedCover: true, bipod: true, carryHandle: 'side' },
  m60: { rec: 'dark', recLen: 0.38, recH: 0.1, hg: 'round', hgLen: 0.26, hgMat: 'black', barrel: 0.36, barrelR: 0.014, muzzle: 'birdcage', stock: 'fixed', stockMat: 'black', mag: 'beltbox', feedCover: true, bipod: true, carryHandle: 'side' },
  mg3: { rec: 'black', recLen: 0.4, recH: 0.1, hg: 'mg3', hgLen: 0.42, hgMat: 'black', barrel: 0.05, muzzle: 'mg3', stock: 'fixed', stockMat: 'black', mag: 'drumLeft', feedCover: true, bipod: true }
};

// M134 미니건: 6연장 회전 총열 + 모터 하우징 + 스페이드 그립
function buildMinigun(group, mats) {
  const add = (geo, mat, x, y, z, parent = group) => {
    const me = new THREE.Mesh(geo, mat);
    me.position.set(x, y, z);
    parent.add(me);
    return me;
  };
  const zCyl = (r1, r2, len, seg = 12) => new THREE.CylinderGeometry(r1, r2, len, seg).rotateX(Math.PI / 2);
  add(new THREE.BoxGeometry(0.13, 0.13, 0.26), mats.dark, 0, 0, 0.08);           // 리시버/모터 하우징
  add(zCyl(0.05, 0.05, 0.12, 14), mats.matte, 0, 0, -0.1);                         // 로터 하우징
  add(zCyl(0.035, 0.035, 0.14, 12), mats.olive, -0.08, 0.02, 0.1);                 // 전기 모터
  add(new THREE.BoxGeometry(0.03, 0.04, 0.2), mats.black, 0, 0.09, -0.05);          // 상단 운반 손잡이
  add(new THREE.BoxGeometry(0.03, 0.05, 0.03), mats.black, 0, 0.07, -0.13);
  add(new THREE.BoxGeometry(0.03, 0.05, 0.03), mats.black, 0, 0.07, 0.03);

  // 회전 총열 묶음 (발사 시 회전)
  const spinner = new THREE.Group();
  spinner.position.set(0, 0, -0.16);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(zCyl(0.0105, 0.0105, 0.7, 8), mats.steel, Math.cos(a) * 0.034, Math.sin(a) * 0.034, -0.35, spinner);
  }
  add(zCyl(0.05, 0.05, 0.03, 14), mats.dark, 0, 0, -0.18, spinner);
  add(zCyl(0.048, 0.048, 0.03, 14), mats.dark, 0, 0, -0.62, spinner);
  add(zCyl(0.012, 0.012, 0.7, 8), mats.dark, 0, 0, -0.35, spinner);
  group.add(spinner);

  // 스페이드 그립 + 방아쇠
  for (const sx of [-0.085, 0.085]) {
    add(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 8), mats.black, sx, -0.02, 0.25);
    add(new THREE.BoxGeometry(0.06, 0.016, 0.02), mats.matte, sx * 0.6, 0.04, 0.25);
    add(new THREE.BoxGeometry(0.06, 0.016, 0.02), mats.matte, sx * 0.6, -0.08, 0.25);
  }
  add(new THREE.BoxGeometry(0.02, 0.02, 0.06), mats.steel, 0.085, 0.05, 0.22);
  // 급탄 슈트 (왼쪽에서 아래로)
  for (let i = 0; i < 5; i++) {
    const seg = add(new THREE.BoxGeometry(0.07, 0.03, 0.08), mats.olive, -0.09 - i * 0.03, -0.04 - i * 0.05, 0.06 + i * 0.02);
    seg.rotation.z = 0.5 + i * 0.12;
  }
  return { spinner, muzzleZ: -0.88, muzzleY: 0 };
}

// ---------------------------------------------------------------------
// 곡선 형상 도우미
//  roundedBoxGeo: 모서리가 둥근 상자 (가로·세로 모서리는 둥근 사각형, 앞뒤 모서리는 베벨)
//  같은 크기는 캐시해서 재사용
// ---------------------------------------------------------------------
const _roundedCache = new Map();
function roundedBoxGeo(w, h, d, rIn) {
  const key = `${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}|${rIn.toFixed(4)}`;
  if (_roundedCache.has(key)) return _roundedCache.get(key);
  let geo;
  const r = Math.min(rIn, w * 0.45, h * 0.45, d * 0.45);
  if (r < 0.0015) {
    geo = new THREE.BoxGeometry(w, h, d);
  } else {
    const b = r * 0.5;
    const sw = w - 2 * b;
    const sh = h - 2 * b;
    const cr = Math.max(0.0004, Math.min(r - b, sw * 0.45, sh * 0.45));
    const s = new THREE.Shape();
    const x0 = -sw / 2;
    const y0 = -sh / 2;
    s.moveTo(x0 + cr, y0);
    s.lineTo(x0 + sw - cr, y0);
    s.quadraticCurveTo(x0 + sw, y0, x0 + sw, y0 + cr);
    s.lineTo(x0 + sw, y0 + sh - cr);
    s.quadraticCurveTo(x0 + sw, y0 + sh, x0 + sw - cr, y0 + sh);
    s.lineTo(x0 + cr, y0 + sh);
    s.quadraticCurveTo(x0, y0 + sh, x0, y0 + sh - cr);
    s.lineTo(x0, y0 + cr);
    s.quadraticCurveTo(x0, y0, x0 + cr, y0);
    const depth = Math.max(0.0005, d - 2 * b);
    geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 3 });
    geo.translate(0, 0, -depth / 2);
  }
  _roundedCache.set(key, geo);
  return geo;
}
// 부품 크기에 맞춘 둥근 상자 (아주 얇은 부품은 일반 상자)
function softBox(w, h, d) {
  const m = Math.min(w, h, d);
  return m < 0.009 ? new THREE.BoxGeometry(w, h, d) : roundedBoxGeo(w, h, d, Math.min(0.012, m * 0.32));
}
window.UrbanFPS.softBox = softBox;

// ---------------------------------------------------------------------
// 수직 손잡이 (사진 참고) — 원점 = 레일 밑면에 닿는 클램프 윗면
//  위: 앞뒤로 넓게 벌어진 레일 클램프 받침 + 고정 나사 · 몸통: 아래로 살짝 가늘어지는 타원 단면
//  아래쪽: 가로 홈 5줄 · 끝: 한 단 가는 마개(배터리 캡) + 세로 홈
// ---------------------------------------------------------------------
function buildVerticalGrip(mat, darkMat) {
  const g = new THREE.Group();
  // 클램프 받침: 레일 양옆을 감싸는 립 + 앞뒤로 벌어진 받침
  const base = new THREE.Mesh(softBox(0.03, 0.009, 0.046), mat);
  base.position.y = -0.0045;
  g.add(base);
  for (const sx of [-1, 1]) {
    const lip = new THREE.Mesh(softBox(0.004, 0.008, 0.044), mat);
    lip.position.set(sx * 0.0145, 0.003, 0);
    g.add(lip);
  }
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.004, 10), darkMat);
  screw.rotation.z = Math.PI / 2;
  screw.position.set(0.016, -0.002, 0);
  g.add(screw);
  // 받침에서 몸통으로 이어지는 목 (앞뒤로 넓은 사다리꼴)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.016, 0.012, 18), mat);
  neck.scale.set(1, 1, 1.45);
  neck.position.y = -0.014;
  g.add(neck);
  // 몸통 (회전체, 앞뒤로 약간 긴 타원)
  const prof = [[0.0, -0.1], [0.0095, -0.1], [0.0108, -0.096], [0.0108, -0.086], [0.0124, -0.084], [0.0127, -0.07], [0.0127, -0.05], [0.013, -0.035], [0.0136, -0.02], [0.0, -0.02]];
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof.map((q) => new THREE.Vector2(q[0], q[1])), 20), mat);
  body.scale.set(1, 1, 1.15);
  g.add(body);
  // 아래쪽 가로 홈 5줄
  for (let i = 0; i < 5; i++) {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(0.0127, 0.0012, 4, 20), darkMat);
    groove.rotation.x = Math.PI / 2;
    groove.scale.set(1, 1.15, 1);
    groove.position.y = -0.056 - i * 0.0062;
    g.add(groove);
  }
  // 마개 세로 홈
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.009, 0.0016), darkMat);
    k.position.set(Math.cos(a) * 0.0108, -0.091, Math.sin(a) * 0.0108 * 1.15);
    g.add(k);
  }
  return g;
}

// ---------------------------------------------------------------------
// Benelli M4 Super 90 (사진 참고)
//  둥근 리시버 + 위 레일 · 뒤쪽 고스트링 가늠자(보호 날개) · 오른쪽 큰 장전손잡이
//  긴 총열 + 아래 관형 탄창 · 앞 고정 밴드 · 총구 가늠쇠(보호 귀) · 합성수지 앞손잡이
//  아래 장전구 · 권총손잡이 · 접이식/신축 스켈레톤 개머리판(볼받침)
// ---------------------------------------------------------------------
function buildBenelliM4(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const shellMat = mats.shell || new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.3, metalness: 0.85 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.016;

  // ---- 둥근 리시버 ----
  sideShape([[-0.13, -0.034], [-0.13, 0.026], [-0.12, 0.036], [0.1, 0.036], [0.12, 0.028], [0.13, 0.0], [0.13, -0.034]], [], 0.046, P, 0, group, 0.008);
  box(0.003, 0.018, 0.07, port, 0.0232, 0.012, -0.05); // 배출구
  // 위 레일 (리시버 전체 길이)
  box(0.022, 0.008, 0.2, D, 0, 0.04, -0.01);
  for (let i = 0; i < 14; i++) box(0.024, 0.004, 0.006, Mt, 0, 0.045, -0.1 + i * 0.0137);
  // 뒤쪽 고스트링 가늠자: 보호 날개 + 구멍 판 (구멍 중심 = 조준선 y 0.068)
  const rsZ = 0.095;
  box(0.03, 0.008, 0.03, D, 0, 0.048, rsZ);
  for (const sx of [-1, 1]) {
    const wing = add(softBox(0.005, 0.03, 0.022), D, sx * 0.014, 0.064, rsZ);
    wing.rotation.z = sx * -0.12;
  }
  {
    const ps = new THREE.Shape();
    ps.moveTo(-0.009, 0.0);
    ps.lineTo(0.009, 0.0);
    ps.lineTo(0.009, 0.022);
    ps.lineTo(-0.009, 0.022);
    ps.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0.068 - 0.052, 0.0052, 0, Math.PI * 2, true);
    ps.holes.push(hole);
    add(new THREE.ExtrudeGeometry(ps, { depth: 0.004, bevelEnabled: false, curveSegments: 18 }), D, 0, 0.052, rsZ).userData.optic = true; // 조준 구멍: 두께 압축 제외
  }
  // 오른쪽 큰 장전손잡이 (앞뒤로)
  const chargingHandle = new THREE.Group();
  const chStem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.016, 8), Mt);
  chStem.rotation.z = Math.PI / 2;
  chStem.position.set(0.03, 0, 0);
  const chKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 12), Mt);
  chKnob.rotation.z = Math.PI / 2;
  chKnob.position.set(0.042, 0, 0);
  chargingHandle.add(chStem, chKnob);
  const handleRestZ = -0.06;
  chargingHandle.position.set(0, 0.012, handleRestZ);
  group.add(chargingHandle);
  // 버튼들 (탄창 해제 · 안전장치)
  add(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 10), Mt, 0.0235, -0.018, 0.02, 0, 0, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.05, 8), Mt, 0, -0.026, 0.07, 0, 0, Math.PI / 2); // 안전 버튼 (관통)

  // ---- 긴 총열 + 아래 관형 탄창 ----
  const bEnd = -0.79;
  cylZ(0.0122, 0.0118, -0.13 - bEnd, D, 0, axisY, (-0.13 + bEnd) / 2, 16);
  cylZ(0.009, 0.009, 0.004, port, 0, axisY, bEnd - 0.001, 12);
  const tubeY = axisY - 0.03;
  const tubeEnd = -0.69;
  cylZ(0.0135, 0.0135, -0.13 - tubeEnd, Mt, 0, tubeY, (-0.13 + tubeEnd) / 2, 16);
  cylZ(0.015, 0.015, 0.022, D, 0, tubeY, tubeEnd - 0.008, 16); // 탄창 끝 캡
  // 앞 고정 밴드 (총열 + 탄창 묶음, 멜빵 고리)
  const bandZ = tubeEnd + 0.03;
  sideShape([[bandZ - 0.012, axisY + 0.014], [bandZ + 0.012, axisY + 0.014], [bandZ + 0.012, tubeY - 0.016], [bandZ - 0.012, tubeY - 0.016]], [], 0.032, D);
  add(new THREE.TorusGeometry(0.007, 0.0018, 6, 12), Mt, -0.018, tubeY, bandZ, 0, Math.PI / 2, 0);

  // ---- 총구 가늠쇠 (보호 귀) — 기둥 끝 = 조준선 y 0.066 ----
  const fsZ = bEnd + 0.02;
  box(0.016, 0.01, 0.026, D, 0, axisY + 0.016, fsZ);
  box(0.004, 0.032, 0.008, D, 0, axisY + 0.034, fsZ); // 기둥 (끝 0.066)
  box(0.0045, 0.004, 0.005, mats.glow || Mt, 0, axisY + 0.048, fsZ); // 야광점
  for (const sx of [-1, 1]) {
    const ear = add(softBox(0.004, 0.03, 0.02), D, sx * 0.011, axisY + 0.03, fsZ);
    ear.rotation.z = sx * -0.15;
  }

  // ---- 합성수지 앞손잡이 (탄창 관을 감쌈, 홈) ----
  const fz0 = -0.135;
  const fLen = 0.27;
  sideShape([[fz0, axisY - 0.006], [fz0 - fLen + 0.02, axisY - 0.006], [fz0 - fLen, axisY - 0.014], [fz0 - fLen, tubeY - 0.012], [fz0 - fLen + 0.03, tubeY - 0.02], [fz0, tubeY - 0.022]], [], 0.044, P, 0, group, 0.01);
  for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) box(0.002, 0.016, 0.004, D, sx * 0.0222, tubeY - 0.002, fz0 - 0.04 - i * 0.022);

  // ---- 아래 장전구 + 장전 중인 탄 (탄창 역할) ----
  box(0.03, 0.006, 0.07, port, 0, -0.034, -0.05); // 장전구
  const magMesh = new THREE.Group();
  const elev = new THREE.Mesh(softBox(0.026, 0.006, 0.06), Mt); // 엘리베이터
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.052, 14), shellMat);
  shell.rotation.x = Math.PI / 2;
  shell.position.set(0, 0.014, 0.0); // 평소엔 리시버 안에 숨음
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.0102, 0.0102, 0.014, 14), brass);
  head.rotation.x = Math.PI / 2;
  head.position.set(0, 0.014, 0.03);
  magMesh.add(elev, shell, head);
  const magRestPos = { x: 0, y: -0.036, z: -0.05 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 방아쇠울 + 권총손잡이 ----
  sideShape([[0.03, -0.034], [0.1, -0.034], [0.1, -0.042], [0.09, -0.064], [0.04, -0.064], [0.03, -0.05]],
    [[[0.04, -0.038], [0.092, -0.038], [0.084, -0.058], [0.044, -0.058]]], 0.012, P);
  box(0.005, 0.022, 0.007, Mt, 0, -0.046, 0.058, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.032, 0.115);
  gripTilt.rotation.x = -0.28;
  group.add(gripTilt);
  sideShape([[-0.02, 0.0], [0.024, 0.0], [0.028, -0.05], [0.026, -0.1], [0.02, -0.11], [-0.018, -0.11], [-0.022, -0.075], [-0.028, -0.06], [-0.022, -0.045], [-0.024, -0.02]], [], 0.034, P, 0, gripTilt, 0.006);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.004, 0.03), D);
    r.position.set(sx * 0.0172, -0.028 - i * 0.012, 0.002);
    gripTilt.add(r);
  }

  // ---- 신축 스켈레톤 개머리판 (위 막대 + 대각 지지대 + 볼받침 + 개머리판 끝) ----
  box(0.03, 0.04, 0.03, P, 0, 0.0, 0.14); // 힌지
  cylZ(0.009, 0.009, 0.2, D, 0, 0.01, 0.24, 12); // 위 막대
  const strut = add(softBox(0.016, 0.012, 0.2), P, 0, -0.05, 0.25);
  strut.rotation.x = 0.32;
  sideShape([[0.3, 0.04], [0.37, 0.04], [0.38, 0.032], [0.38, 0.016], [0.3, 0.016]], [], 0.03, P); // 볼받침
  sideShape([[0.33, 0.016], [0.37, 0.016], [0.375, -0.13], [0.355, -0.134], [0.34, -0.1], [0.33, -0.02]],
    [[[0.345, -0.01], [0.362, -0.01], [0.364, -0.09], [0.352, -0.09]]], 0.032, P);
  box(0.036, 0.17, 0.012, mats.rubber || P, 0, -0.058, 0.383); // 개머리판 패드
  add(new THREE.CylinderGeometry(0.005, 0.005, 0.036, 8), Mt, 0, -0.03, 0.335, 0, 0, Math.PI / 2); // 잠금 버튼

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ: bEnd, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// MG3 (사진 참고)
//  긴 총열 덮개(양옆 타원 구멍 줄 · 오른쪽 총열 교환 큰 구멍) · 원뿔형 총구 증폭기
//  총구 쪽 접이식 가늠쇠 · 덮개 뒤쪽 높은 가늠자 · 앞쪽 양각대
//  상자형 리시버 + 위 급탄 덮개 · 왼쪽 50발 드럼 + 탄띠 · 권총손잡이 · 물고기 꼬리 개머리판
// ---------------------------------------------------------------------
function buildMG3(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.3, metalness: 0.85 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xb08a3e, roughness: 0.3, metalness: 0.85 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 상자형 리시버 + 위 급탄 덮개 ----
  sideShape([[-0.12, -0.036], [-0.12, 0.03], [0.14, 0.03], [0.15, 0.02], [0.15, -0.036]], [], 0.05, D);
  sideShape([[-0.11, 0.03], [-0.11, 0.044], [-0.1, 0.048], [0.05, 0.048], [0.07, 0.038], [0.07, 0.03]], [], 0.054, D);
  box(0.03, 0.01, 0.024, D, 0, 0.05, 0.05); // 덮개 걸쇠
  for (const sx of [-1, 1]) {
    box(0.002, 0.006, 0.22, port, sx * 0.0255, 0.0, 0.02);
    for (const [y, z] of [[-0.02, -0.1], [0.016, -0.08], [-0.02, 0.06], [0.016, 0.1], [-0.02, 0.12]]) {
      add(new THREE.CylinderGeometry(0.003, 0.003, 0.003, 8), Mt, sx * 0.0258, y, z, 0, 0, Math.PI / 2);
    }
  }
  box(0.003, 0.014, 0.05, port, 0.0258, -0.02, -0.06); // 탄피 배출구 (아래쪽)
  // 오른쪽 장전손잡이 (앞뒤로)
  const chargingHandle = new THREE.Group();
  const chStem = new THREE.Mesh(softBox(0.014, 0.008, 0.01), Mt);
  chStem.position.set(0.032, 0, 0);
  const chKnob = new THREE.Mesh(softBox(0.008, 0.016, 0.016), Mt);
  chKnob.position.set(0.04, 0, 0);
  chargingHandle.add(chStem, chKnob);
  const handleRestZ = 0.06;
  chargingHandle.position.set(0, 0.008, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.005, 0.12, port, 0.0258, 0.008, 0.04);

  // ---- 긴 총열 덮개 (양옆 납작한 원통 + 타원 구멍) ----
  const jz0 = -0.12;
  const jz1 = -0.74;
  const jLen = jz0 - jz1;
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x3d4146, roughness: 0.55, metalness: 0.6 });
  const jacket = cylZ(0.024, 0.024, jLen, jacketMat, 0, axisY, (jz0 + jz1) / 2, 20);
  jacket.scale.set(0.9, 1, 1);
  cylZ(0.026, 0.026, 0.02, D, 0, axisY, jz0 - 0.01, 20); // 뒤 고정 링
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = jz0 - 0.07 - i * 0.075;
      if (sx > 0 && i >= 1 && i <= 3) continue; // 오른쪽 큰 교환 구멍 자리
      const slot = add(new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 14), port, sx * 0.0218, axisY + 0.002, z, 0, 0, Math.PI / 2);
      slot.scale.set(1, 1, 3.2); // 길쭉한 타원
    }
  }
  box(0.004, 0.024, 0.21, port, 0.0218, axisY, jz0 - 0.22); // 오른쪽 총열 교환 큰 구멍
  cylZ(0.0105, 0.0105, 0.2, Mt, 0.004, axisY, jz0 - 0.22, 12); // 구멍 속 총열
  for (let i = 0; i < 8; i++) box(0.006, 0.004, 0.012, port, 0, axisY + 0.024, jz0 - 0.05 - i * 0.075); // 위 작은 구멍

  // ---- 원뿔형 총구 증폭기 ----
  cylZ(0.016, 0.016, 0.03, D, 0, axisY, jz1 - 0.012, 18);
  cylZ(0.0115, 0.0145, 0.05, D, 0, axisY, jz1 - 0.05, 18);
  cylZ(0.019, 0.0118, 0.035, D, 0, axisY, jz1 - 0.092, 18); // 끝으로 벌어지는 원뿔
  cylZ(0.0085, 0.0085, 0.004, port, 0, axisY, jz1 - 0.11, 14);
  const muzzleZ = jz1 - 0.112;

  // ---- 총구 쪽 가늠쇠 (조준선 y 0.066) + 덮개 뒤쪽 높은 가늠자 ----
  const fsZ = jz1 + 0.02;
  box(0.016, 0.012, 0.02, D, 0, axisY + 0.026, fsZ);
  box(0.004, 0.03, 0.006, D, 0, axisY + 0.042, fsZ); // 기둥 (끝 = y 0.069)
  box(0.0035, 0.006, 0.004, Mt, 0, axisY + 0.054, fsZ);
  for (const sx of [-1, 1]) box(0.003, 0.016, 0.014, D, sx * 0.008, axisY + 0.034, fsZ);
  // 가늠자: 받침 + U자 홈 판 (홈 바닥 = 조준선 바로 아래)
  const rsZ = jz0 - 0.03;
  box(0.026, 0.012, 0.05, D, 0, 0.04, rsZ);
  {
    const ns = new THREE.Shape();
    ns.moveTo(-0.012, 0.0);
    ns.lineTo(0.012, 0.0);
    ns.lineTo(0.012, 0.022);
    ns.lineTo(0.003, 0.022);
    ns.lineTo(0.003, 0.0175);
    ns.absarc(0, 0.0175, 0.003, 0, Math.PI, true);
    ns.lineTo(-0.003, 0.022);
    ns.lineTo(-0.012, 0.022);
    ns.closePath();
    add(new THREE.ExtrudeGeometry(ns, { depth: 0.004, bevelEnabled: false, curveSegments: 10 }), Mt, 0, 0.046, rsZ + 0.012).userData.optic = true; // 조준 구멍: 두께 압축 제외
  }
  box(0.008, 0.008, 0.012, Mt, 0.016, 0.042, rsZ); // 거리 조절 손잡이

  // ---- 앞쪽 양각대 ----
  const bpZ = jz1 + 0.05;
  box(0.03, 0.018, 0.03, D, 0, axisY - 0.03, bpZ);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.014, axisY - 0.036, bpZ);
    leg.rotation.set(0.1, 0, sx * 0.26);
    const l1 = new THREE.Mesh(softBox(0.012, 0.2, 0.012), D);
    l1.position.y = -0.1;
    const kink = new THREE.Mesh(softBox(0.018, 0.012, 0.012), D);
    kink.position.set(sx * 0.008, -0.07, 0.006);
    const foot = new THREE.Mesh(softBox(0.01, 0.01, 0.04), D);
    foot.position.set(0, -0.2, -0.012);
    foot.rotation.x = -0.2;
    leg.add(l1, kink, foot);
    group.add(leg);
  }

  // ---- 권총손잡이 + 방아쇠울 ----
  sideShape([[0.03, -0.036], [0.1, -0.036], [0.1, -0.046], [0.09, -0.068], [0.04, -0.068], [0.03, -0.054]],
    [[[0.04, -0.04], [0.092, -0.04], [0.084, -0.062], [0.044, -0.062]]], 0.012, D);
  box(0.005, 0.022, 0.007, Mt, 0, -0.048, 0.062, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.034, 0.118);
  gripTilt.rotation.x = -0.22;
  group.add(gripTilt);
  sideShape([[-0.018, 0.0], [0.022, 0.0], [0.024, -0.05], [0.022, -0.098], [0.026, -0.112], [0.01, -0.116], [-0.016, -0.11], [-0.02, -0.06]], [], 0.032, P, 0, gripTilt, 0.006);

  // ---- 물고기 꼬리 개머리판 (위 볼록 · 아래 손 거는 홈) ----
  // 가는 목 → 뒤에서 위·아래로 크게 벌어지는 꼬리 (아래쪽 엄지 홈)
  sideShape([
    [0.145, 0.026], [0.3, 0.02], [0.36, 0.03], [0.41, 0.048], [0.442, 0.058], [0.452, 0.05], [0.452, -0.118], [0.44, -0.128],
    [0.41, -0.12], [0.39, -0.098], [0.375, -0.092], [0.36, -0.104], [0.345, -0.1], [0.33, -0.07], [0.3, -0.042], [0.22, -0.036], [0.145, -0.036]
  ], [], 0.046, P, 0, group, 0.01);
  box(0.048, 0.18, 0.008, D, 0, -0.035, 0.455); // 뒤판
  box(0.04, 0.05, 0.02, D, 0, -0.004, 0.152); // 결합부

  // ---- 왼쪽 50발 드럼 + 탄띠 (탄창 역할) ----
  const magMesh = new THREE.Group();
  const R = 0.055;
  const T = 0.05;
  const dCy = -0.06;
  // 드럼: 세로축 기준 90° 돌려 둥근 면이 앞뒤를 향함, 리시버와 안 겹치게 왼쪽으로
  const drumG = new THREE.Group();
  drumG.position.set(-0.03, dCy, 0);
  drumG.rotation.y = Math.PI / 2;
  magMesh.add(drumG);
  add(new THREE.CylinderGeometry(R, R, T, 32), P, 0, 0, 0, 0, 0, Math.PI / 2, drumG);
  for (const sx of [-1, 1]) {
    add(new THREE.TorusGeometry(R - 0.003, 0.003, 6, 32), D, sx * T / 2, 0, 0, 0, Math.PI / 2, 0, drumG);
    add(new THREE.TorusGeometry(R * 0.55, 0.002, 6, 24), port, sx * (T / 2 + 0.001), 0, 0, 0, Math.PI / 2, 0, drumG);
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 12), D, sx * (T / 2 + 0.003), 0, 0, 0, 0, Math.PI / 2, drumG);
  }
  add(softBox(0.03, 0.03, 0.05), P, 0.01, -0.026, 0.0, 0, 0, 0, magMesh); // 드럼 목 (드럼 위 → 급탄구 쪽)
  const hookD = add(softBox(0.04, 0.008, 0.03), D, 0.028, 0.012, 0.0, 0, 0, 0, magMesh); // 걸이
  hookD.userData.h = 1;
  for (let i = 0; i < 6; i++) {
    const rnd = new THREE.Group();
    rnd.position.set(0.012 + i * 0.003, -0.006 + i * 0.0095, 0.0); // 드럼 목 위 → 왼쪽 급탄판
    const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.005, 0.036, 8), brass);
    caseM.rotation.x = Math.PI / 2;
    caseM.position.z = 0.006;
    const bul = new THREE.Mesh(new THREE.ConeGeometry(0.0038, 0.018, 8), tipMat);
    bul.rotation.x = -Math.PI / 2;
    bul.position.z = -0.021;
    const link = new THREE.Mesh(softBox(0.011, 0.007, 0.012), D);
    link.position.set(-0.001, 0, 0.008);
    rnd.add(caseM, bul, link);
    magMesh.add(rnd);
  }
  // 급탄판 (리시버 왼쪽, 덮개 아래) — 총에 고정
  box(0.012, 0.02, 0.06, D, -0.03, 0.03, -0.06);
  const magRestPos = { x: -0.055, y: -0.02, z: -0.06 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// M60 (사진 참고)
//  긴 리시버 + 위 급탄 덮개(레일 · 가늠자) · 큰 고정 개머리판(위 어깨받침 고리)
//  총열 위 높은 운반 손잡이(검정 손잡이) · 세로 홈 파인 아래 총열덮개 + 위 홈 덮개
//  가스 실린더 + 구멍 뚫린 접힌 양각대 · 비스듬한 높은 가늠쇠 · 갈퀴 소염기
//  가운데 아래 권총손잡이 · 왼쪽 탄띠 + 탄약 주머니 · 2배 가변 스코프
// ---------------------------------------------------------------------
function buildM60(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const olive = new THREE.MeshStandardMaterial({ color: 0x3b3f33, roughness: 0.55, metalness: 0.45 });
  const odGreen = new THREE.MeshStandardMaterial({ color: 0x3f4636, roughness: 0.85, metalness: 0.05 });
  const odDark = new THREE.MeshStandardMaterial({ color: 0x2d3227, roughness: 0.9, metalness: 0.05 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.3, metalness: 0.85 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xa8743a, roughness: 0.35, metalness: 0.8 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 긴 리시버 ----
  sideShape([[-0.14, -0.036], [-0.14, 0.032], [0.12, 0.032], [0.13, 0.024], [0.13, -0.036]], [], 0.054, olive);
  for (const sx of [-1, 1]) {
    box(0.002, 0.006, 0.24, port, sx * 0.0275, 0.012, -0.01);
    box(0.002, 0.004, 0.2, Mt, sx * 0.0275, -0.022, 0.0);
    for (const [y, z] of [[-0.012, -0.12], [-0.012, -0.06], [0.02, -0.1], [-0.026, 0.06], [0.02, 0.1], [-0.012, 0.11]]) {
      add(new THREE.CylinderGeometry(0.003, 0.003, 0.003, 8), Mt, sx * 0.0278, y, z, 0, 0, Math.PI / 2);
    }
  }
  add(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 12), Mt, 0.028, -0.024, -0.03, 0, 0, Math.PI / 2); // 오른쪽 둥근 핀
  // 급탄 덮개 + 레일 (레일 윗면 y 0.051)
  sideShape([[-0.13, 0.032], [-0.13, 0.042], [-0.12, 0.046], [0.04, 0.046], [0.05, 0.04], [0.05, 0.032]], [], 0.056, P);
  box(0.024, 0.005, 0.17, D, 0, 0.0485, -0.04);
  for (let i = 0; i < 12; i++) box(0.026, 0.003, 0.006, Mt, 0, 0.051, -0.115 + i * 0.0137);
  box(0.03, 0.014, 0.02, D, 0, 0.04, 0.06); // 덮개 걸쇠
  box(0.022, 0.012, 0.03, D, 0, 0.044, 0.09); // 뒤 가늠자 받침
  // 오른쪽 장전손잡이 (리시버 아래쪽, 앞뒤로)
  const chargingHandle = new THREE.Group();
  const chRod = new THREE.Mesh(softBox(0.016, 0.008, 0.012), Mt);
  chRod.position.set(0.034, 0, 0);
  const chKnob = new THREE.Mesh(softBox(0.008, 0.018, 0.014), Mt);
  chKnob.position.set(0.044, -0.004, 0);
  chargingHandle.add(chRod, chKnob);
  const handleRestZ = -0.06;
  chargingHandle.position.set(0, -0.02, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.005, 0.15, port, 0.0278, -0.02, -0.02);

  // ---- 세로 홈 파인 아래 총열덮개 + 위 홈 덮개 ----
  const hz0 = -0.14;
  const hLen = 0.27;
  box(0.05, 0.05, hLen, P, 0, axisY - 0.026, hz0 - hLen / 2);
  for (const sx of [-1, 1]) for (let i = 0; i < 26; i++) {
    box(0.003, 0.04, 0.004, D, sx * 0.0255, axisY - 0.026, hz0 - 0.012 - i * 0.0095);
  }
  box(0.042, 0.022, hLen, olive, 0, axisY + 0.014, hz0 - hLen / 2);
  for (let i = 0; i < 15; i++) box(0.044, 0.008, 0.006, D, 0, axisY + 0.024, hz0 - 0.014 - i * 0.017); // 위 홈

  // ---- 높은 운반 손잡이 (총열 위, 검정 손잡이) ----
  const chZ = hz0 - 0.12; // 스코프 대물렌즈보다 앞
  box(0.03, 0.012, 0.03, D, 0.012, axisY + 0.03, chZ);
  sideShape([[chZ - 0.012, axisY + 0.03], [chZ + 0.004, axisY + 0.03], [chZ + 0.004, axisY + 0.09], [chZ - 0.07, axisY + 0.09], [chZ - 0.07, axisY + 0.08], [chZ - 0.006, axisY + 0.08], [chZ - 0.006, axisY + 0.03]], [], 0.008, olive, 0.022);
  const grip = cylZ(0.0095, 0.0095, 0.06, P, 0.022, axisY + 0.096, chZ - 0.036, 12);
  grip.userData.grip = 1;
  for (let i = 0; i < 5; i++) cylZ(0.0101, 0.0101, 0.003, D, 0.022, axisY + 0.096, chZ - 0.012 - i * 0.012, 12);

  // ---- 총열 · 가스 실린더 · 접힌 양각대 ----
  const bEnd = -0.84;
  const bStart = hz0 - hLen;
  cylZ(0.0115, 0.0105, bStart - bEnd, D, 0, axisY, (bStart + bEnd) / 2, 14);
  cylZ(0.013, 0.013, 0.24, olive, 0, axisY - 0.028, bStart - 0.12, 14); // 가스 실린더
  box(0.028, 0.05, 0.026, olive, 0, axisY - 0.012, bStart - 0.245); // 가스 블록
  box(0.04, 0.02, 0.026, D, 0, axisY - 0.04, bStart - 0.235); // 양각대 받침
  for (const sx of [-1, 1]) {
    // 앞으로 접어 총열 밑에 붙인 구멍 뚫린 다리
    sideShape([[bStart - 0.24, axisY - 0.038], [bStart - 0.02, axisY - 0.026], [bStart - 0.01, axisY - 0.034], [bStart - 0.01, axisY - 0.054], [bStart - 0.24, axisY - 0.058]],
      [[[bStart - 0.2, axisY - 0.042], [bStart - 0.05, axisY - 0.036], [bStart - 0.05, axisY - 0.05], [bStart - 0.2, axisY - 0.052]]], 0.006, olive, sx * 0.02);
    for (let i = 0; i < 9; i++) add(new THREE.CylinderGeometry(0.0034, 0.0034, 0.007, 10), D, sx * 0.02, axisY - 0.045, bStart - 0.045 - i * 0.017, 0, 0, Math.PI / 2);
    box(0.008, 0.012, 0.02, P, sx * 0.02, axisY - 0.05, bStart - 0.005); // 발
  }

  // ---- 비스듬한 높은 가늠쇠 + 갈퀴 소염기 ----
  const fsZ = bEnd + 0.04;
  box(0.022, 0.022, 0.024, olive, 0, axisY + 0.004, fsZ);
  const post = add(softBox(0.008, 0.06, 0.01), D, 0, axisY + 0.04, fsZ - 0.008);
  post.rotation.x = 0.22;
  box(0.0035, 0.012, 0.0035, Mt, 0, axisY + 0.07, fsZ - 0.016);
  cylZ(0.0125, 0.0125, 0.012, D, 0, axisY, bEnd - 0.006, 14);
  for (let i = 0; i < 4; i++) { // 갈퀴 4개
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    add(softBox(0.005, 0.005, 0.05), D, Math.cos(a) * 0.0095, axisY + Math.sin(a) * 0.0095, bEnd - 0.037);
  }
  const muzzleZ = bEnd - 0.062;

  // ---- 가운데 아래 권총손잡이 + 방아쇠 ----
  sideShape([[-0.05, -0.036], [0.05, -0.036], [0.05, -0.046], [0.03, -0.05], [-0.05, -0.05]], [], 0.04, olive);
  sideShape([[-0.04, -0.05], [0.02, -0.05], [0.02, -0.058], [0.008, -0.078], [-0.034, -0.078], [-0.04, -0.066]],
    [[[-0.032, -0.054], [0.012, -0.054], [0.004, -0.072], [-0.028, -0.072]]], 0.012, olive);
  box(0.005, 0.02, 0.007, Mt, 0, -0.06, -0.012, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.048, 0.03);
  gripTilt.rotation.x = -0.3;
  group.add(gripTilt);
  sideShape([[-0.02, 0.0], [0.022, 0.0], [0.026, -0.05], [0.026, -0.1], [0.02, -0.11], [-0.018, -0.11], [-0.022, -0.06]], [], 0.032, P, 0, gripTilt, 0.006);
  for (let i = 0; i < 7; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0325, 0.002, 0.03), D);
    r.position.set(0, -0.022 - i * 0.012, 0.002);
    gripTilt.add(r);
  }

  // ---- 큰 고정 개머리판 + 어깨받침 ----
  sideShape([
    [0.125, 0.034], [0.3, 0.034], [0.36, 0.04], [0.42, 0.044], [0.43, 0.036], [0.43, -0.12], [0.415, -0.126], [0.36, -0.12], [0.26, -0.07], [0.125, -0.04]
  ], [], 0.05, P, 0, group, 0.01);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) box(0.002, 0.004, 0.06, D, sx * 0.0252, -0.06 - i * 0.01, 0.39);
  box(0.054, 0.17, 0.01, olive, 0, -0.04, 0.436); // 뒤판
  const rest = add(softBox(0.03, 0.008, 0.05), olive, 0, 0.05, 0.41); // 위 어깨받침 (접힘)
  rest.rotation.x = -0.15;
  add(new THREE.TorusGeometry(0.008, 0.002, 6, 12), Mt, 0, 0.05, 0.37, 0, Math.PI / 2, 0); // 멜빵 고리

  // ---- 왼쪽 탄띠 + 탄약 주머니 (탄창 역할) ----
  const magMesh = new THREE.Group();
  const pouch = new THREE.Mesh(softBox(0.06, 0.1, 0.12), odGreen);
  pouch.position.set(0, -0.05, 0);
  const flap = new THREE.Mesh(softBox(0.062, 0.012, 0.1), odDark);
  const strap = new THREE.Mesh(softBox(0.062, 0.08, 0.012), odDark);
  strap.position.set(0, -0.05, -0.03);
  const strap2 = strap.clone();
  strap2.position.z = 0.03;
  magMesh.add(pouch, flap, strap, strap2);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const inward = t > 0.7 ? (t - 0.7) * 0.05 : 0;
    const rnd = new THREE.Group();
    rnd.position.set(0.018 + inward, 0.008 + t * 0.072, 0.01);
    const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.005, 0.036, 8), brass);
    caseM.rotation.x = Math.PI / 2;
    caseM.position.z = 0.006;
    const bul = new THREE.Mesh(new THREE.ConeGeometry(0.0038, 0.018, 8), tipMat);
    bul.rotation.x = -Math.PI / 2;
    bul.position.z = -0.021;
    const link = new THREE.Mesh(softBox(0.012, 0.007, 0.014), D);
    link.position.set(-0.001, 0, 0.008);
    rnd.add(caseM, bul, link);
    magMesh.add(rnd);
  }
  // 급탄판 (리시버 왼쪽 위, 덮개 아래) — 총에 고정
  box(0.012, 0.014, 0.07, D, -0.031, 0.032, -0.06);
  box(0.004, 0.024, 0.07, Mt, -0.038, 0.024, -0.06);
  const magRestPos = { x: -0.06, y: -0.044, z: -0.07 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 2배 가변 스코프 (덮개 레일 위) ----
  addScopeMesh(group, 0.096, -0.035, 0.16, D, Mt, 0.028);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// M240B (사진 참고)
//  리벳 박힌 긴 상자형 리시버 · 위 급탄 덮개 + 레일(레드닷) · 오른쪽 장전손잡이
//  둥근 회전 운반 손잡이 · 구멍 줄 뚫린 사각 총열덮개 + 옆 레일
//  가스 실린더 아래 넓은 양각대(발판) · 높은 가늠쇠 · 홈 소염기
//  분리된 방아쇠 뭉치 + 비스듬한 손잡이 · 홈 파인 고정 개머리판 · 왼쪽 탄띠 + 탄약 주머니
// ---------------------------------------------------------------------
function buildM240(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const odGreen = new THREE.MeshStandardMaterial({ color: 0x3f4636, roughness: 0.85, metalness: 0.05 });
  const odDark = new THREE.MeshStandardMaterial({ color: 0x2d3227, roughness: 0.9, metalness: 0.05 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.3, metalness: 0.85 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xa8743a, roughness: 0.35, metalness: 0.8 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 리벳 박힌 상자형 리시버 ----
  sideShape([[-0.21, -0.04], [-0.21, 0.03], [0.13, 0.03], [0.14, 0.02], [0.14, -0.04]], [], 0.056, D);
  for (const sx of [-1, 1]) {
    box(0.002, 0.04, 0.3, Mt, sx * 0.0285, -0.008, -0.04); // 옆 판
    for (let i = 0; i < 9; i++) for (const y of [-0.03, 0.016]) {
      add(new THREE.CylinderGeometry(0.0026, 0.0026, 0.003, 8), Mt, sx * 0.03, y, -0.18 + i * 0.036, 0, 0, Math.PI / 2);
    }
    box(0.002, 0.004, 0.26, port, sx * 0.0295, -0.004, -0.05);
  }
  // 아래 앞쪽 둥근 피벗 (사진의 큰 원형 핀)
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.009, 0.009, 0.004, 14), Mt, sx * 0.03, -0.03, -0.2, 0, 0, Math.PI / 2);
  // 급탄 덮개 + 위 레일 (레일 윗면 y 0.052)
  sideShape([[-0.2, 0.03], [-0.2, 0.042], [-0.19, 0.046], [0.1, 0.046], [0.11, 0.038], [0.11, 0.03]], [], 0.058, D);
  box(0.024, 0.006, 0.2, D, 0, 0.049, -0.02);
  for (let i = 0; i < 14; i++) box(0.026, 0.004, 0.006, Mt, 0, 0.052, -0.11 + i * 0.0137);
  box(0.03, 0.012, 0.02, D, 0, 0.044, 0.11); // 덮개 걸쇠
  // 뒤 가늠자 (접힌 상태)
  box(0.02, 0.008, 0.03, D, 0, 0.05, 0.125);
  // 오른쪽 장전손잡이 (리시버 가운데, 앞뒤로)
  const chargingHandle = new THREE.Group();
  const chRod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 8), Mt);
  chRod.rotation.z = Math.PI / 2;
  chRod.position.set(0.04, 0, 0);
  const chKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 10), Mt);
  chKnob.rotation.z = Math.PI / 2;
  chKnob.position.set(0.056, 0, 0);
  chargingHandle.add(chRod, chKnob);
  const handleRestZ = -0.09;
  chargingHandle.position.set(0, -0.006, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.006, 0.16, port, 0.03, -0.006, -0.06);

  // ---- 둥근 회전 운반 손잡이 (리시버 앞, 오른쪽으로 눕힘 — 조준선 가리지 않게) ----
  const carry = new THREE.Group();
  carry.position.set(0, axisY, -0.23);
  carry.rotation.z = -0.95;
  group.add(carry);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 14), D, 0, 0.03, 0, 0, 0, Math.PI / 2, carry); // 회전축 원판
  add(softBox(0.012, 0.04, 0.014), D, 0, 0.05, 0.012, 0.5, 0, 0, carry);
  const hg = add(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 14), P, 0, 0.068, 0.06, Math.PI / 2, 0, 0, carry);
  hg.userData.grip = 1;

  // ---- 구멍 줄 뚫린 사각 총열덮개 + 옆 레일 ----
  const hz0 = -0.215;
  const hLen = 0.22;
  box(0.05, 0.052, hLen, D, 0, axisY + 0.004, hz0 - hLen / 2);
  for (let i = 0; i < 11; i++) {
    const z = hz0 - 0.015 - i * 0.019;
    add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 12), port, 0, axisY + 0.03, z); // 위 구멍 줄
    for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 10), port, sx * 0.0252, axisY + 0.02, z, 0, 0, Math.PI / 2);
  }
  for (const sx of [-1, 1]) {
    box(0.008, 0.016, 0.1, D, sx * 0.028, axisY - 0.006, hz0 - 0.07); // 옆 레일
    for (let i = 0; i < 7; i++) box(0.01, 0.018, 0.005, Mt, sx * 0.029, axisY - 0.006, hz0 - 0.03 - i * 0.0137);
  }
  box(0.054, 0.056, 0.01, D, 0, axisY + 0.004, hz0 - hLen); // 앞 끝 판

  // ---- 총열 · 가스 실린더 · 양각대 ----
  const bEnd = -0.79;
  cylZ(0.0115, 0.0105, hz0 - hLen - bEnd, Mt, 0, axisY, (hz0 - hLen + bEnd) / 2, 14);
  const gcZ = -0.5;
  cylZ(0.012, 0.012, 0.12, D, 0, axisY - 0.03, -0.47, 14); // 가스 실린더
  box(0.03, 0.05, 0.03, D, 0, axisY - 0.012, gcZ - 0.03); // 가스 블록
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 12), Mt, 0.02, axisY - 0.03, gcZ - 0.03, 0, 0, Math.PI / 2); // 조절기
  box(0.04, 0.02, 0.03, D, 0, axisY - 0.05, gcZ + 0.01); // 양각대 받침
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.016, axisY - 0.056, gcZ + 0.01);
    leg.rotation.set(-0.05, 0, sx * 0.32);
    const l1 = new THREE.Mesh(softBox(0.014, 0.2, 0.01), D);
    l1.position.y = -0.1;
    const pad = new THREE.Mesh(softBox(0.02, 0.008, 0.05), P);
    pad.position.set(0, -0.204, -0.012);
    pad.rotation.x = 0.1;
    leg.add(l1, pad);
    group.add(leg);
  }

  // ---- 높은 가늠쇠 + 홈 소염기 ----
  const fsZ = bEnd + 0.03;
  box(0.022, 0.024, 0.024, D, 0, axisY + 0.004, fsZ);
  sideShape([[fsZ - 0.012, axisY + 0.012], [fsZ + 0.012, axisY + 0.012], [fsZ + 0.007, axisY + 0.05], [fsZ - 0.007, axisY + 0.05]], [], 0.012, D);
  for (const sx of [-1, 1]) box(0.003, 0.024, 0.012, D, sx * 0.0085, axisY + 0.056, fsZ);
  box(0.0035, 0.016, 0.0035, Mt, 0, axisY + 0.058, fsZ);
  cylZ(0.0125, 0.0125, 0.06, D, 0, axisY, bEnd - 0.03, 16);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const slot = add(new THREE.BoxGeometry(0.003, 0.003, 0.04), port, Math.cos(a) * 0.0124, axisY + Math.sin(a) * 0.0124, bEnd - 0.036);
    slot.rotation.z = a;
  }
  const muzzleZ = bEnd - 0.062;

  // ---- 분리된 방아쇠 뭉치 + 비스듬한 손잡이 ----
  sideShape([[0.0, -0.04], [0.12, -0.04], [0.12, -0.05], [0.1, -0.056], [0.02, -0.056], [0.0, -0.05]], [], 0.04, D);
  sideShape([[0.05, -0.056], [0.11, -0.056], [0.11, -0.064], [0.1, -0.086], [0.058, -0.086], [0.05, -0.072]],
    [[[0.058, -0.06], [0.104, -0.06], [0.096, -0.08], [0.062, -0.08]]], 0.012, D);
  box(0.005, 0.022, 0.007, Mt, 0, -0.068, 0.078, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.054, 0.035);
  gripTilt.rotation.x = -0.42;
  group.add(gripTilt);
  sideShape([[-0.02, 0.0], [0.022, 0.0], [0.026, -0.05], [0.024, -0.1], [0.018, -0.11], [-0.018, -0.11], [-0.022, -0.06]], [], 0.032, P, 0, gripTilt, 0.006);
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0325, 0.002, 0.03), Mt);
    r.position.set(0, -0.025 - i * 0.013, 0.002);
    gripTilt.add(r);
  }

  // ---- 홈 파인 고정 개머리판 ----
  sideShape([
    [0.135, 0.03], [0.44, 0.024], [0.455, 0.016], [0.458, -0.11], [0.44, -0.116], [0.34, -0.1], [0.26, -0.06], [0.2, -0.05], [0.135, -0.04]
  ], [], 0.046, P, 0, group, 0.01);
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) box(0.002, 0.07 - i * 0.004, 0.006, Mt, sx * 0.0232, -0.05, 0.36 + i * 0.016);
  box(0.05, 0.13, 0.012, mats.rubber || P, 0, -0.044, 0.46);
  add(new THREE.TorusGeometry(0.008, 0.002, 6, 12), Mt, 0, 0.034, 0.44, 0, Math.PI / 2, 0); // 위 멜빵 고리

  // ---- 왼쪽 탄띠 + 탄약 주머니 (탄창 역할) ----
  const magMesh = new THREE.Group();
  const pouch = new THREE.Mesh(softBox(0.06, 0.1, 0.12), odGreen);
  pouch.position.set(0, -0.05, 0);
  const flap = new THREE.Mesh(softBox(0.062, 0.012, 0.1), odDark);
  flap.position.set(0, 0.0, 0);
  const strap = new THREE.Mesh(softBox(0.062, 0.08, 0.012), odDark);
  strap.position.set(0, -0.05, -0.03);
  const strap2 = strap.clone();
  strap2.position.z = 0.03;
  magMesh.add(pouch, flap, strap, strap2);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const inward = t > 0.7 ? (t - 0.7) * 0.05 : 0;
    const rnd = new THREE.Group();
    rnd.position.set(0.018 + inward, 0.008 + t * 0.072, 0.01);
    const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.005, 0.036, 8), brass);
    caseM.rotation.x = Math.PI / 2;
    caseM.position.z = 0.006;
    const bul = new THREE.Mesh(new THREE.ConeGeometry(0.0038, 0.018, 8), tipMat);
    bul.rotation.x = -Math.PI / 2;
    bul.position.z = -0.021;
    const link = new THREE.Mesh(softBox(0.012, 0.007, 0.014), D);
    link.position.set(-0.001, 0, 0.008);
    rnd.add(caseM, bul, link);
    magMesh.add(rnd);
  }
  // 급탄판 (리시버 왼쪽 위, 덮개 아래) — 총에 고정
  box(0.012, 0.014, 0.07, D, -0.032, 0.032, -0.06);
  box(0.004, 0.024, 0.07, Mt, -0.039, 0.024, -0.06);
  const magRestPos = { x: -0.06, y: -0.044, z: -0.07 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 위 레일에 레드닷 ----
  addRoundRedDotOptic(group, 0.092, 0.0, false, D, mats.glass, Mt);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// PKM (사진 참고)
//  긴 프레스 리시버 + 급탄 덮개 · 앞쪽 접이식 가늠자 · 오른쪽 아래 장전손잡이
//  홈 파인 긴 총열 + 아래 가스관 · 가스 블록에 양각대 · 두 귀 달린 가늠쇠 · 홈 소염기
//  총열 위 기울어진 나무 운반 손잡이 · 아래 100발 탄통 + 오른쪽으로 올라가는 탄띠
//  검정 권총손잡이 · 큰 구멍 뚫린 스켈레톤 나무 개머리판
// ---------------------------------------------------------------------
function buildPKM(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a2f16, roughness: 0.45, metalness: 0.05 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x4f1d0c, roughness: 0.5, metalness: 0.05 });
  const khaki = new THREE.MeshStandardMaterial({ color: 0x4e5a2c, roughness: 0.6, metalness: 0.25 });
  const khakiDark = new THREE.MeshStandardMaterial({ color: 0x38411f, roughness: 0.7, metalness: 0.2 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb8913f, roughness: 0.35, metalness: 0.8 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.014;

  // ---- 긴 프레스 리시버 ----
  sideShape([[-0.17, -0.034], [-0.17, 0.03], [0.14, 0.03], [0.155, 0.018], [0.155, -0.034]], [], 0.052, D);
  // 급탄 덮개 (위로 볼록, 뒤쪽 걸쇠)
  sideShape([[-0.09, 0.03], [-0.085, 0.046], [0.11, 0.046], [0.125, 0.036], [0.125, 0.03]], [], 0.054, D);
  box(0.04, 0.012, 0.022, D, 0, 0.05, 0.12); // 덮개 걸쇠
  for (const sx of [-1, 1]) {
    box(0.002, 0.004, 0.17, port, sx * 0.0272, 0.04, 0.02); // 덮개 홈
    box(0.002, 0.006, 0.26, port, sx * 0.0262, -0.012, -0.01); // 리시버 프레스 홈
    for (const [y, z] of [[-0.022, -0.15], [-0.022, -0.1], [0.012, -0.14], [-0.022, 0.08], [-0.022, 0.12], [0.012, 0.13]]) {
      add(new THREE.CylinderGeometry(0.0028, 0.0028, 0.003, 8), Mt, sx * 0.0265, y, z, 0, 0, Math.PI / 2);
    }
  }
  // 앞쪽 접이식 가늠자 (덮개 앞)
  box(0.03, 0.02, 0.05, D, 0, 0.042, -0.125);
  const leaf = add(softBox(0.022, 0.004, 0.06), Mt, 0, 0.056, -0.125);
  leaf.rotation.x = 0.04;
  // 가늠자 판: 가운데 U자 홈(노치) — 홈 바닥 = 조준선 바로 아래, 홈 사이로 가늠쇠가 보임
  {
    const ns = new THREE.Shape();
    ns.moveTo(-0.012, 0.0);
    ns.lineTo(0.012, 0.0);
    ns.lineTo(0.012, 0.016);
    ns.lineTo(0.0032, 0.016);
    ns.lineTo(0.0032, 0.0115);
    ns.absarc(0, 0.0115, 0.0032, 0, Math.PI, true);
    ns.lineTo(-0.0032, 0.016);
    ns.lineTo(-0.012, 0.016);
    ns.closePath();
    add(new THREE.ExtrudeGeometry(ns, { depth: 0.004, bevelEnabled: false, curveSegments: 10 }), Mt, 0, 0.054, -0.1).userData.optic = true; // 조준 구멍: 두께 압축 제외
  }
  // 오른쪽 아래 장전손잡이 (앞뒤로)
  const chargingHandle = new THREE.Group();
  const chStem = new THREE.Mesh(softBox(0.012, 0.01, 0.014), Mt);
  chStem.position.set(0.032, 0, 0);
  const chKnob = new THREE.Mesh(softBox(0.01, 0.024, 0.016), Mt);
  chKnob.position.set(0.04, -0.008, 0);
  chargingHandle.add(chStem, chKnob);
  const handleRestZ = -0.06;
  chargingHandle.position.set(0, -0.016, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.006, 0.12, port, 0.0265, -0.016, -0.03);

  // ---- 홈 파인 긴 총열 + 가스관 ----
  const bStart = -0.17;
  const bEnd = -0.9;
  cylZ(0.0115, 0.0105, bStart - bEnd, Mt, 0, axisY, (bStart + bEnd) / 2, 14);
  for (let i = 0; i < 6; i++) { // 총열 앞쪽 홈 (fluting)
    const a = (i / 6) * Math.PI * 2;
    add(new THREE.BoxGeometry(0.0025, 0.0025, 0.2), port, Math.cos(a) * 0.0108, axisY + Math.sin(a) * 0.0108, -0.36);
  }
  cylZ(0.0145, 0.0145, 0.03, D, 0, axisY, bStart - 0.02, 14); // 총열 고정 고리
  cylZ(0.009, 0.009, 0.34, D, 0, axisY - 0.026, -0.36, 12); // 가스관
  for (const z of [-0.26, -0.4]) box(0.03, 0.01, 0.012, D, 0, axisY - 0.014, z); // 가스관 고정 띠
  const gbZ = -0.53;
  box(0.026, 0.048, 0.032, D, 0, axisY - 0.012, gbZ); // 가스 블록

  // ---- 가스 블록 양각대 ----
  box(0.034, 0.016, 0.026, D, 0, axisY - 0.044, gbZ + 0.01);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.013, axisY - 0.05, gbZ + 0.01);
    leg.rotation.set(0.05, 0, sx * 0.22);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.17, 8), D);
    upper.position.y = -0.085;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.09, 8), Mt);
    lower.position.y = -0.2;
    const foot = new THREE.Mesh(softBox(0.03, 0.006, 0.016), D);
    foot.position.y = -0.247;
    const spur = new THREE.Mesh(softBox(0.004, 0.004, 0.03), D);
    spur.position.set(0, -0.17, 0.015);
    leg.add(upper, lower, foot, spur);
    group.add(leg);
  }

  // ---- 두 귀 달린 가늠쇠 + 홈 소염기 ----
  const fsZ = bEnd + 0.03;
  box(0.022, 0.024, 0.026, D, 0, axisY + 0.004, fsZ);
  sideShape([[fsZ - 0.012, axisY + 0.012], [fsZ + 0.012, axisY + 0.012], [fsZ + 0.008, axisY + 0.03], [fsZ - 0.008, axisY + 0.03]], [], 0.014, D);
  for (const sx of [-1, 1]) box(0.003, 0.034, 0.014, D, sx * 0.0085, axisY + 0.042, fsZ);
  box(0.0035, 0.026, 0.0035, Mt, 0, axisY + 0.039, fsZ); // 기둥 (끝 = 조준선 y 0.066)
  cylZ(0.0125, 0.0125, 0.055, D, 0, axisY, bEnd - 0.022, 16);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const slot = add(new THREE.BoxGeometry(0.003, 0.003, 0.036), port, Math.cos(a) * 0.0124, axisY + Math.sin(a) * 0.0124, bEnd - 0.026);
    slot.rotation.z = a;
  }
  const muzzleZ = bEnd - 0.05;

  // ---- 총열 위 기울어진 나무 운반 손잡이 (뒤쪽이 높게, 조준선 가리지 않게 오른쪽으로 눕힘) ----
  const cz0 = bStart - 0.03;
  cylZ(0.0165, 0.0165, 0.03, D, 0, axisY, cz0, 14); // 총열 고리
  const carry = new THREE.Group();
  carry.position.set(0, axisY, cz0);
  carry.rotation.z = -0.85;
  group.add(carry);
  const cArm = add(softBox(0.012, 0.04, 0.012), D, 0, 0.032, 0.006, 0.3, 0, 0, carry);
  const cWood = add(softBox(0.022, 0.024, 0.12), wood, 0, 0.06, 0.062, -0.38, 0, 0, carry);
  const cCap = add(softBox(0.024, 0.028, 0.01), D, 0, 0.038, 0.004, -0.38, 0, 0, carry);
  for (const sx of [-1, 1]) add(softBox(0.002, 0.004, 0.1), woodDark, sx * 0.0112, 0.06, 0.062, -0.38, 0, 0, carry);
  cArm.userData.c = cWood.userData.c = cCap.userData.c = 1;

  // ---- 아래 100발 탄통 + 오른쪽 탄띠 ----
  const magMesh = new THREE.Group();
  // 100발 탄통: 총열 방향으로 긴 상자가 리시버 아래 똑바로 매달림 (사진 참고)
  //  옆면에 가로로 긴 볼록 패널 3줄 · 뒤쪽 세로 걸쇠 · 위 뚜껑 경계선
  const boxR = new THREE.Group(); // 세로축 기준 90° 돌림 (긴 면이 옆으로)
  boxR.rotation.y = Math.PI / 2;
  magMesh.add(boxR);
  const bL = 0.18; // 길이 (z)
  const bH = 0.12; // 높이 (y)
  const bW = 0.07; // 두께 (x)
  box(bW, bH, bL, khaki, 0, -bH / 2 - 0.004, 0, 0, boxR);
  box(bW + 0.002, 0.004, bL + 0.002, khakiDark, 0, -0.016, 0, 0, boxR); // 뚜껑 경계선
  box(bW - 0.01, 0.006, bL - 0.012, khakiDark, 0, -0.002, 0, 0, boxR); // 뚜껑
  for (const sx of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(softBox(0.004, 0.018, bL - 0.04), khaki);
      rib.position.set(sx * (bW / 2 + 0.001), -0.036 - r * 0.03, -0.008);
      boxR.add(rib);
    }
    const clasp = new THREE.Mesh(softBox(0.004, 0.06, 0.012), D); // 뒤쪽 세로 걸쇠
    clasp.position.set(sx * (bW / 2 + 0.002), -0.058, bL / 2 - 0.016);
    const claspTop = new THREE.Mesh(softBox(0.006, 0.01, 0.016), D);
    claspTop.position.set(sx * (bW / 2 + 0.003), -0.018, bL / 2 - 0.016);
    boxR.add(clasp, claspTop);
  }
  const handle = new THREE.Mesh(softBox(0.008, 0.004, 0.06), D); // 뚜껑 손잡이
  handle.position.set(-0.02, 0.002, 0);
  boxR.add(handle);
  const hook = new THREE.Mesh(softBox(0.03, 0.018, 0.03), D); // 리시버 걸이
  hook.position.set(0, 0.01, 0.0);
  magMesh.add(hook);
  // 탄띠: 탄통 위 왼쪽에서 리시버 왼쪽을 따라 올라가 급탄구(덮개 아래)로 들어감
  //  탄은 총열과 평행(탄두가 총구 쪽), 링크로 이어져 세로로 쌓임 (magMesh 기준 좌표)
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.35, metalness: 0.8 });
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const inward = t > 0.7 ? (t - 0.7) * 0.05 : 0;
    const rnd = new THREE.Group();
    rnd.position.set(-0.042 + inward, 0.006 + t * 0.07, 0.02); // 왼쪽
    const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0054, 0.04, 8), brass);
    caseM.rotation.x = Math.PI / 2;
    caseM.position.z = 0.006;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.003, 8), brass);
    rim.rotation.x = Math.PI / 2;
    rim.position.z = 0.027;
    const bul = new THREE.Mesh(new THREE.ConeGeometry(0.0038, 0.018, 8), tipMat);
    bul.rotation.x = -Math.PI / 2;
    bul.position.z = -0.023;
    const link = new THREE.Mesh(softBox(0.012, 0.007, 0.016), D);
    link.position.set(-0.001, 0, 0.008);
    rnd.add(caseM, rim, bul, link);
    magMesh.add(rnd);
  }
  // 급탄구 (리시버 왼쪽 위, 덮개 아래) — 총에 고정
  box(0.012, 0.014, 0.07, D, -0.03, 0.034, -0.03);
  box(0.004, 0.024, 0.07, Mt, -0.037, 0.026, -0.03);
  const magRestPos = { x: 0.008, y: -0.036, z: -0.04 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 방아쇠울 · 방아쇠 · 검정 권총손잡이 ----
  sideShape([[0.04, -0.034], [0.11, -0.034], [0.112, -0.044], [0.1, -0.066], [0.046, -0.066], [0.038, -0.052]],
    [[[0.048, -0.038], [0.104, -0.038], [0.094, -0.06], [0.052, -0.06]]], 0.012, D);
  box(0.005, 0.022, 0.007, Mt, 0, -0.046, 0.072, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.032, 0.13);
  gripTilt.rotation.x = -0.28;
  group.add(gripTilt);
  sideShape([[-0.02, 0.0], [0.022, 0.0], [0.026, -0.05], [0.026, -0.1], [0.02, -0.11], [-0.018, -0.11], [-0.022, -0.06]], [], 0.032, P, 0, gripTilt, 0.006);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.006, 0.006), Mt);
    d.position.set(sx * 0.0165, -0.03 - i * 0.012, -0.01 + j * 0.01);
    d.rotation.x = Math.PI / 4;
    gripTilt.add(d);
  }

  // ---- 큰 구멍 뚫린 스켈레톤 나무 개머리판 ----
  box(0.04, 0.054, 0.02, D, 0, -0.002, 0.16); // 결합부
  sideShape([
    [0.16, 0.026], [0.45, 0.022], [0.462, 0.014], [0.465, -0.11], [0.45, -0.116], [0.42, -0.11], [0.3, -0.07], [0.16, -0.032]
  ], [
    [[0.22, 0.004], [0.4, 0.0], [0.41, -0.012], [0.41, -0.07], [0.395, -0.082], [0.33, -0.06], [0.22, -0.024]]
  ], 0.044, wood, 0, group, 0.008);
  box(0.046, 0.128, 0.01, D, 0, -0.046, 0.468); // 뒤판
  add(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 8), Mt, 0, 0.026, 0.45); // 뒤판 위 핀
  for (const sx of [-1, 1]) box(0.002, 0.003, 0.2, woodDark, sx * 0.0222, 0.012, 0.32);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// M249 SAW (사진 참고)
//  긴 총열 + 소염기 · 총열 위 접이식 운반 손잡이 · 가늠쇠 · 총열 아래 가스 실린더 · 펼친 양각대
//  질감 패널이 붙은 총열덮개 · 리시버 + 급탄 덮개(뒤 가늠자) · 오른쪽 장전손잡이
//  아래 매달린 둥근 탄약통 · 권총손잡이 · 접이식 관형 개머리판
// ---------------------------------------------------------------------
function buildM249(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.014;

  // ---- 리시버 + 급탄 덮개 ----
  sideShape([[-0.13, -0.03], [-0.13, 0.034], [0.15, 0.034], [0.16, 0.024], [0.16, -0.03]], [], 0.058, D);
  sideShape([[-0.06, 0.034], [-0.06, 0.05], [-0.04, 0.058], [0.13, 0.058], [0.14, 0.048], [0.14, 0.034]], [], 0.06, D); // 급탄 덮개
  for (const sx of [-1, 1]) {
    box(0.002, 0.004, 0.18, port, sx * 0.0302, 0.046, 0.04);
    for (const z of [-0.1, 0.0, 0.12]) add(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 8), Mt, sx * 0.0292, 0.0, z, 0, 0, Math.PI / 2);
  }
  box(0.034, 0.012, 0.03, D, 0, 0.064, -0.06); // 덮개 걸쇠 / 레일 블록
  box(0.004, 0.02, 0.006, Mt, -0.031, -0.014, 0.1); // 탄피 배출 (왼쪽 아래)
  // 뒤 가늠자 (급탄 덮개 뒤쪽)
  // 구멍 뚫린 가늠자(피프) — 구멍 중심 = 조준선 y 0.072, 구멍 너머로 가늠쇠가 보임
  box(0.03, 0.01, 0.026, D, 0, 0.062, 0.11);
  {
    const ps = new THREE.Shape();
    ps.moveTo(-0.014, 0.0);
    ps.lineTo(0.014, 0.0);
    ps.lineTo(0.014, 0.012);
    ps.lineTo(0.011, 0.026);
    ps.lineTo(-0.011, 0.026);
    ps.lineTo(-0.014, 0.012);
    ps.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0.072 - 0.064, 0.0068, 0, Math.PI * 2, true);
    ps.holes.push(hole);
    const pg = new THREE.ExtrudeGeometry(ps, { depth: 0.005, bevelEnabled: false, curveSegments: 20 });
    add(pg, D, 0, 0.064, 0.112).userData.optic = true; // 조준 구멍: 두께 압축 제외
  }
  for (const sx of [-1, 1]) box(0.004, 0.024, 0.016, D, sx * 0.017, 0.072, 0.112); // 보호 귀
  // 오른쪽 장전손잡이 (앞뒤로)
  const chargingHandle = new THREE.Group();
  const chK = new THREE.Mesh(softBox(0.022, 0.012, 0.026), D);
  chK.position.set(0.04, 0, 0);
  chargingHandle.add(chK);
  const handleRestZ = -0.04;
  chargingHandle.position.set(0, 0.004, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.006, 0.14, port, 0.0302, 0.004, -0.02);

  // ---- 질감 총열덮개 ----
  box(0.06, 0.05, 0.16, D, 0, 0.006, -0.21);
  for (const sx of [-1, 1]) {
    box(0.002, 0.032, 0.11, P, sx * 0.0302, 0.004, -0.21);
    for (let i = 0; i < 8; i++) box(0.0025, 0.03, 0.004, Mt, sx * 0.0305, 0.004, -0.255 + i * 0.013);
  }
  box(0.05, 0.02, 0.04, D, 0, -0.03, -0.29); // 가스 블록 받침

  // ---- 총열 · 가스 실린더 · 운반 손잡이 · 가늠쇠 · 소염기 ----
  const bz0 = -0.29;
  cylZ(0.0115, 0.0105, 0.44, Mt, 0, axisY, bz0 - 0.22, 14);
  cylZ(0.009, 0.009, 0.2, D, 0, axisY - 0.026, bz0 - 0.1, 12); // 가스 실린더
  box(0.022, 0.034, 0.026, D, 0, axisY - 0.012, bz0 - 0.2); // 가스 블록
  // 운반 손잡이 (총열 고리에서 오른쪽 대각선 위로 눕힘)
  cylZ(0.016, 0.016, 0.032, D, 0, axisY, bz0 - 0.03, 14); // 총열 고리
  const carry = new THREE.Group();
  carry.position.set(0, axisY, bz0 - 0.03);
  carry.rotation.z = -0.75; // 위쪽이 오른쪽(+x)으로 기울어짐
  group.add(carry);
  const arm = new THREE.Mesh(softBox(0.014, 0.05, 0.016), D);
  arm.position.set(0, 0.038, 0);
  const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.085, 12), P);
  hg.rotation.x = Math.PI / 2;
  hg.position.set(0, 0.066, 0.012);
  const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.006, 12), D);
  cap1.rotation.x = Math.PI / 2;
  cap1.position.set(0, 0.066, -0.032);
  const cap2 = cap1.clone();
  cap2.position.z = 0.056;
  carry.add(arm, hg, cap1, cap2);
  // 가늠쇠
  const fsZ = bz0 - 0.36;
  // 가늠쇠: 원형 후드(링) + 가운데 기둥 (사진 참고)
  box(0.024, 0.024, 0.022, D, 0, axisY + 0.006, fsZ);
  sideShape([[fsZ - 0.012, axisY + 0.016], [fsZ + 0.012, axisY + 0.016], [fsZ + 0.008, axisY + 0.046], [fsZ - 0.008, axisY + 0.046]], [], 0.014, D);
  add(new THREE.TorusGeometry(0.0135, 0.0032, 10, 22), D, 0, axisY + 0.06, fsZ);
  add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.014, 22, 1, true), D, 0, axisY + 0.06, fsZ, Math.PI / 2, 0, 0);
  box(0.0035, 0.016, 0.0035, Mt, 0, axisY + 0.054, fsZ); // 기둥 (끝 = 조준선)
  // 소염기
  cylZ(0.012, 0.012, 0.05, D, 0, axisY, bz0 - 0.465, 14);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const slot = add(new THREE.BoxGeometry(0.003, 0.003, 0.034), port, Math.cos(a) * 0.012, axisY + Math.sin(a) * 0.012, bz0 - 0.47);
    slot.rotation.z = a;
  }
  const muzzleZ = bz0 - 0.49;

  // ---- 펼친 양각대 ----
  const bpZ = bz0 - 0.26;
  box(0.03, 0.016, 0.026, D, 0, axisY - 0.04, bpZ);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.012, axisY - 0.046, bpZ);
    leg.rotation.set(-0.08, 0, sx * 0.2);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.15, 8), D);
    upper.position.y = -0.075;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 8), Mt);
    lower.position.y = -0.18;
    const foot = new THREE.Mesh(softBox(0.026, 0.006, 0.014), D);
    foot.position.y = -0.222;
    leg.add(upper, lower, foot);
    group.add(leg);
  }

  // ---- 아래 매달린 초록 탄약통 (각진 상자 · 앞 아래 모서리 비스듬) ----
  const magMesh = new THREE.Group();
  const odGreen = new THREE.MeshStandardMaterial({ color: 0x3e4a3b, roughness: 0.7, metalness: 0.15 });
  const odDark = new THREE.MeshStandardMaterial({ color: 0x2c3529, roughness: 0.75, metalness: 0.1 });
  // 상자 방향: 세로축 90° + 가로축(옆) 기준 180° 뒤집기 (상자 가운데를 중심으로)
  const boxFlip = new THREE.Group();
  boxFlip.position.y = -0.078;
  boxFlip.rotation.x = Math.PI;
  magMesh.add(boxFlip);
  const boxG = new THREE.Group();
  boxG.position.y = 0.078;
  boxG.rotation.y = Math.PI / 2; // 세로축 기준 180° 더 돌림
  boxFlip.add(boxG);
  sideShape([[-0.075, 0.0], [0.07, 0.0], [0.074, -0.012], [0.074, -0.15], [0.062, -0.156], [-0.03, -0.156], [-0.082, -0.09], [-0.082, -0.012]], [], 0.092, odGreen, 0, boxG, 0.008);
  // 뚜껑 경계선 · 옆 보강 홈 · 걸쇠
  for (const sx of [-1, 1]) {
    const lid = new THREE.Mesh(softBox(0.002, 0.003, 0.15), odDark);
    lid.position.set(sx * 0.0465, -0.022, 0.0);
    const rib = new THREE.Mesh(softBox(0.002, 0.09, 0.004), odDark);
    rib.position.set(sx * 0.0465, -0.085, 0.03);
    const rib2 = rib.clone();
    rib2.position.z = -0.02;
    boxG.add(lid, rib, rib2);
  }
  const latch = new THREE.Mesh(softBox(0.03, 0.022, 0.006), odDark);
  latch.position.set(0, -0.03, 0.077);
  boxG.add(latch);
  // 탄띠: 상자 위에서 리시버 왼쪽을 따라 올라가 급탄판으로 들어감
  //  탄은 총열과 평행(탄두가 총구 쪽), 링크로 이어져 세로로 쌓임 (magMesh 기준 좌표)
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.3, metalness: 0.85 });
  const tip = new THREE.MeshStandardMaterial({ color: 0xb8703a, roughness: 0.35, metalness: 0.8 });
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const inward = t > 0.7 ? (t - 0.7) * 0.05 : 0; // 위쪽은 급탄판으로 휘어 들어감
    const rnd = new THREE.Group();
    rnd.position.set(0.021 + inward, 0.006 + t * 0.07, 0.02);
    const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0046, 0.03, 8), brass);
    caseM.rotation.x = Math.PI / 2;
    caseM.position.z = 0.004;
    const bul = new THREE.Mesh(new THREE.ConeGeometry(0.0036, 0.014, 8), tip);
    bul.rotation.x = -Math.PI / 2;
    bul.position.z = -0.018;
    const link = new THREE.Mesh(softBox(0.0105, 0.006, 0.012), D);
    link.position.set(-0.001, 0, 0.006);
    rnd.add(caseM, bul, link);
    magMesh.add(rnd);
  }
  // 급탄판 (리시버 왼쪽 위, 덮개 아래) — 총에 고정
  box(0.012, 0.014, 0.06, D, -0.034, 0.036, -0.035);
  box(0.004, 0.022, 0.06, Mt, -0.04, 0.03, -0.035);
  // M249 탄약통은 몸통 왼쪽 아래(급탄구 쪽)에 매달림
  const magRestPos = { x: -0.06, y: -0.036, z: -0.05 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 방아쇠울 · 권총손잡이 ----
  sideShape([[0.06, -0.03], [0.13, -0.03], [0.132, -0.04], [0.12, -0.062], [0.066, -0.062], [0.058, -0.048]],
    [[[0.068, -0.034], [0.124, -0.034], [0.114, -0.056], [0.072, -0.056]]], 0.012, D);
  box(0.005, 0.022, 0.007, Mt, 0, -0.042, 0.095, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.028, 0.15);
  gripTilt.rotation.x = -0.34;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.024, 0.0], [0.028, -0.04], [0.026, -0.1], [0.018, -0.108], [-0.016, -0.108], [-0.02, -0.075], [-0.027, -0.062], [-0.02, -0.05], [-0.024, -0.02]
  ], [], 0.034, P, 0, gripTilt, 0.006);

  // ---- 접이식 관형 개머리판 ----
  box(0.04, 0.05, 0.02, D, 0, 0.0, 0.168);
  cylZ(0.008, 0.008, 0.26, D, 0, 0.012, 0.3, 12);
  const brace = add(new THREE.CylinderGeometry(0.0065, 0.0065, 0.27, 10), D, 0, -0.04, 0.3, Math.PI / 2 - 0.22, 0, 0);
  brace.userData.b = 1;
  box(0.03, 0.12, 0.02, P, 0, -0.04, 0.43); // 뒤판
  box(0.03, 0.02, 0.05, D, 0, 0.016, 0.415);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// KRISS Vector (사진 참고)
//  검정 상부(긴 위 레일 · 앞뒤 접이식 가늠자 · 왼쪽 장전손잡이) · 긴 검정 소음기
//  탄색 하부: 앞으로 비스듬히 꺾인 탄창 하우징 + 일체형 각진 방아쇠울 · 검정 손잡이
//  손잡이 뒤 큰 상자형 하우징 · 각진 접이식 개머리판 · 위 레일에 레드닷
// ---------------------------------------------------------------------
function buildVector(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const fde = new THREE.MeshStandardMaterial({ color: 0x9a8668, roughness: 0.75, metalness: 0.05 });
  const fdeDark = new THREE.MeshStandardMaterial({ color: 0x7f6d52, roughness: 0.8, metalness: 0.05 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 검정 상부 ----
  sideShape([[-0.13, -0.002], [-0.13, 0.034], [-0.12, 0.042], [0.13, 0.042], [0.14, 0.034], [0.14, -0.01], [0.11, -0.018], [-0.13, -0.014]], [], 0.05, P);
  box(0.024, 0.008, 0.27, D, 0, 0.046, 0.0);
  for (let i = 0; i < 19; i++) box(0.026, 0.004, 0.006, Mt, 0, 0.052, -0.125 + i * 0.0137);
  for (const sx of [-1, 1]) for (const [y, z] of [[0.02, -0.1], [0.02, 0.0], [0.02, 0.1], [-0.006, 0.05]]) add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.003, 8), Mt, sx * 0.0252, y, z, 0, 0, Math.PI / 2);
  box(0.003, 0.016, 0.05, port, 0.0255, 0.018, 0.0); // 배출구
  // 접이식 가늠쇠 (앞) · 가늠자 (뒤) — 세운 상태
  for (const z of [-0.12, 0.12]) {
    box(0.02, 0.008, 0.018, D, 0, 0.054, z);
    for (const sx of [-1, 1]) box(0.003, 0.018, 0.01, D, sx * 0.007, 0.066, z);
  }
  box(0.003, 0.014, 0.003, Mt, 0, 0.064, -0.12);
  add(new THREE.TorusGeometry(0.0035, 0.0014, 6, 10), Mt, 0, 0.068, 0.12);
  // 왼쪽 장전손잡이 (앞뒤로)
  const chargingHandle = new THREE.Group();
  const chK = new THREE.Mesh(softBox(0.018, 0.01, 0.024), D);
  chK.position.set(-0.034, 0, 0);
  chargingHandle.add(chK);
  const handleRestZ = -0.08;
  chargingHandle.position.set(0, 0.012, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.004, 0.1, port, -0.0255, 0.012, -0.05);

  // ---- 긴 검정 소음기 ----
  cylZ(0.022, 0.022, 0.28, P, 0, axisY, -0.27, 22);
  cylZ(0.0205, 0.022, 0.008, D, 0, axisY, -0.412, 22);
  cylZ(0.0225, 0.0225, 0.012, D, 0, axisY, -0.136, 22);
  const muzzleZ = -0.416;

  // ---- 탄색 하부: 비스듬히 꺾인 탄창 하우징 + 각진 방아쇠울 ----
  sideShape([
    [-0.13, -0.012], [0.03, -0.012], [0.06, -0.03], [0.07, -0.03], [0.065, -0.042], [0.03, -0.042], [-0.02, -0.16], [-0.065, -0.16], [-0.07, -0.15],
    [-0.105, -0.06], [-0.13, -0.04]
  ], [[[-0.015, -0.05], [0.02, -0.05], [-0.012, -0.12], [-0.04, -0.12]]], 0.05, fde, 0, group, 0.006);
  for (const sx of [-1, 1]) {
    box(0.002, 0.004, 0.05, fdeDark, sx * 0.0252, -0.03, -0.1); // 앞쪽 홈
    const slot = add(softBox(0.002, 0.05, 0.006), fdeDark, sx * 0.0252, -0.11, -0.06);
    slot.rotation.x = -0.45;
  }
  // 아래 각진 방아쇠울 (손잡이까지 이어짐)
  sideShape([[0.03, -0.042], [0.11, -0.042], [0.105, -0.05], [0.04, -0.05], [-0.015, -0.155], [-0.025, -0.15]], [], 0.014, fde);
  box(0.005, 0.02, 0.006, Mt, 0, -0.028, 0.06, 0.2);
  // 탄창 (하우징 아래로 살짝 나옴)
  const magMesh = new THREE.Group();
  const magBody = add(softBox(0.028, 0.03, 0.04), P, 0, -0.012, 0, 0, 0, 0, magMesh);
  magBody.rotation.x = -0.45;
  box(0.032, 0.008, 0.046, D, 0, -0.026, 0.004, 0, magMesh);
  const magRestPos = { x: 0, y: -0.148, z: -0.042 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 검정 손잡이 + 뒤 상자형 하우징 ----
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.016, 0.1);
  gripTilt.rotation.x = -0.18;
  group.add(gripTilt);
  sideShape([[-0.02, 0.0], [0.022, 0.0], [0.026, -0.05], [0.024, -0.1], [0.018, -0.108], [-0.016, -0.108], [-0.022, -0.06]], [], 0.032, P, 0, gripTilt, 0.006);
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0325, 0.002, 0.03), Mt);
    r.position.set(0, -0.025 - i * 0.012, 0.002);
    gripTilt.add(r);
  }
  sideShape([[0.13, -0.015], [0.2, -0.015], [0.21, -0.03], [0.21, -0.1], [0.19, -0.12], [0.14, -0.12], [0.13, -0.1]], [], 0.05, P);
  for (const sx of [-1, 1]) box(0.002, 0.06, 0.04, Mt, sx * 0.0252, -0.068, 0.17);

  // ---- 각진 접이식 개머리판 ----
  box(0.03, 0.024, 0.02, D, 0, 0.026, 0.15); // 힌지
  sideShape([
    [0.16, 0.04], [0.29, 0.04], [0.3, 0.032], [0.36, -0.06], [0.36, -0.1], [0.344, -0.104], [0.336, -0.07], [0.29, -0.0], [0.27, 0.02], [0.16, 0.02]
  ], [], 0.03, P);
  box(0.03, 0.05, 0.01, mats.rubber || P, 0, -0.082, 0.36);

  // ---- 위 레일에 레드닷 ----
  addRoundRedDotOptic(group, 0.092, 0.0, false, D, mats.glass, Mt);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// HK MP5 (사진 참고)
//  프레스 리시버(옆 홈 · 위 장전관) · 왼쪽 앞 장전손잡이 · 뒤 드럼 가늠자 · 앞 링 가늠쇠 후드
//  가는 총열덮개 · 트라이러그 총구 + 널링 링 · 하부(방아쇠 뭉치 · 빨간 조정간 표시 · 레버)
//  권총손잡이 + 방아쇠울 · 휜 30발 탄창 · 접이식 스켈레톤 개머리판(멜빵 고리)
// ---------------------------------------------------------------------
function buildMP5(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const red = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.008;

  // ---- 프레스 리시버 + 위 장전관 ----
  sideShape([[-0.13, -0.006], [-0.13, 0.03], [0.12, 0.03], [0.13, 0.024], [0.13, -0.006]], [], 0.044, D);
  cylZ(0.012, 0.012, 0.22, D, 0, 0.036, -0.13, 14); // 장전관 (앞으로)
  for (const sx of [-1, 1]) {
    box(0.003, 0.006, 0.12, port, sx * 0.0222, 0.012, 0.03); // 옆 긴 홈
    box(0.002, 0.003, 0.24, Mt, sx * 0.0222, 0.024, 0.0);
    for (const z of [-0.06, 0.09]) add(new THREE.CylinderGeometry(0.0034, 0.0034, 0.003, 8), Mt, sx * 0.0225, -0.0, z, 0, 0, Math.PI / 2);
  }
  box(0.003, 0.014, 0.05, port, 0.0225, 0.012, -0.02); // 배출구
  // 왼쪽 앞 장전손잡이 (장전관을 따라 앞뒤로)
  const chargingHandle = new THREE.Group();
  const chK = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.012, 12), Mt);
  chK.position.set(-0.016, 0.006, 0);
  const chS = new THREE.Mesh(softBox(0.012, 0.006, 0.008), Mt);
  chS.position.set(-0.01, 0.0, 0);
  chargingHandle.add(chK, chS);
  const handleRestZ = -0.17;
  chargingHandle.position.set(0, 0.042, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.004, 0.08, port, -0.0122, 0.04, -0.14); // 장전손잡이 홈
  // 뒤 드럼 가늠자
  box(0.026, 0.012, 0.024, D, 0, 0.034, 0.11);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 14), Mt, 0, 0.052, 0.112);
  add(new THREE.TorusGeometry(0.0035, 0.0014, 6, 10), D, 0, 0.066, 0.106);
  // 앞 링 가늠쇠 후드 (장전관 끝)
  const fsZ = -0.25;
  box(0.022, 0.036, 0.018, D, 0, 0.032, fsZ);
  add(new THREE.TorusGeometry(0.012, 0.003, 8, 16), D, 0, 0.064, fsZ);
  box(0.003, 0.014, 0.003, Mt, 0, 0.06, fsZ);

  // ---- 가는 총열덮개 ----
  box(0.042, 0.042, 0.13, P, 0, -0.004, -0.19);
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.0034, 0.0034, 0.003, 8), Mt, sx * 0.0212, 0.006, -0.245, 0, 0, Math.PI / 2);

  // ---- 트라이러그 총구 + 널링 링 ----
  cylZ(0.0095, 0.0095, 0.05, Mt, 0, axisY, -0.28, 12);
  cylZ(0.013, 0.013, 0.018, D, 0, axisY, -0.27, 16);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(new THREE.BoxGeometry(0.0018, 0.0018, 0.016), Mt, Math.cos(a) * 0.013, axisY + Math.sin(a) * 0.013, -0.27);
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    add(softBox(0.006, 0.006, 0.016), D, Math.cos(a) * 0.012, axisY + Math.sin(a) * 0.012, -0.292); // 트라이러그
  }
  cylZ(0.011, 0.011, 0.04, D, 0, axisY, -0.32, 14);
  for (const sx of [-1, 1]) box(0.004, 0.012, 0.016, port, sx * 0.011, axisY, -0.322);
  const muzzleZ = -0.34;

  // ---- 하부 (방아쇠 뭉치) + 빨간 조정간 표시 ----
  sideShape([[-0.06, -0.006], [0.1, -0.006], [0.1, -0.032], [0.06, -0.036], [-0.06, -0.036]], [], 0.044, D);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) box(0.001, 0.003, 0.03 - i * 0.008, red, sx * 0.0222, -0.012 - i * 0.008, 0.02);
    const lever = add(softBox(0.003, 0.004, 0.026), Mt, sx * 0.0235, -0.016, 0.038);
    lever.rotation.x = -0.7;
  }
  // 탄창 삽입구 + 멈치 레버
  box(0.034, 0.03, 0.05, D, 0, -0.02, -0.09);
  box(0.03, 0.006, 0.014, Mt, 0, -0.03, -0.058);
  // 방아쇠울 + 방아쇠
  sideShape([[0.0, -0.036], [0.064, -0.036], [0.068, -0.046], [0.058, -0.064], [0.006, -0.064], [0.0, -0.054]],
    [[[0.008, -0.04], [0.058, -0.04], [0.054, -0.058], [0.012, -0.058]]], 0.01, D);
  box(0.005, 0.02, 0.006, Mt, 0, -0.045, 0.03, 0.25);
  // 권총손잡이
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.034, 0.082);
  gripTilt.rotation.x = -0.32;
  group.add(gripTilt);
  sideShape([[-0.02, 0.0], [0.022, 0.0], [0.026, -0.05], [0.026, -0.098], [0.02, -0.108], [-0.016, -0.108], [-0.022, -0.06]], [], 0.032, P, 0, gripTilt, 0.006);

  // ---- 휜 30발 탄창 ----
  const magMesh = new THREE.Group();
  const fr = [];
  const bk = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const a = 0.32 * t * t;
    const cy = -0.16 * t;
    const cz = -Math.sin(a) * 0.08 * t;
    fr.push([cz - 0.019 * Math.cos(a), cy - 0.019 * Math.sin(a)]);
    bk.push([cz + 0.019 * Math.cos(a), cy + 0.019 * Math.sin(a)]);
  }
  sideShape([...fr, ...bk.reverse()], [], 0.024, Mt, 0, magMesh);
  box(0.026, 0.008, 0.042, D, 0, -0.164, -0.026, -0.32, magMesh);
  const magRestPos = { x: 0, y: -0.034, z: -0.09 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 접이식 스켈레톤 개머리판 ----
  box(0.044, 0.05, 0.03, D, 0, 0.004, 0.142); // 개머리판 받침
  add(new THREE.TorusGeometry(0.007, 0.0016, 6, 10), Mt, -0.024, 0.0, 0.14, 0, 0, Math.PI / 2); // 멜빵 고리
  sideShape([
    [0.155, 0.026], [0.36, 0.026], [0.37, 0.016], [0.37, -0.102], [0.358, -0.108], [0.34, -0.108], [0.335, -0.04], [0.28, -0.036], [0.2, -0.034], [0.155, -0.02]
  ], [
    [[0.3, 0.012], [0.35, 0.012], [0.35, -0.09], [0.344, -0.096], [0.344, -0.022], [0.3, -0.02]],
    [[0.2, 0.012], [0.28, 0.012], [0.28, -0.02], [0.2, -0.018]]
  ], 0.026, P);
  for (let i = 0; i < 5; i++) box(0.0265, 0.003, 0.006, Mt, 0, -0.01 - i * 0.02, 0.372); // 뒤 홈

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// SIG MPX (사진 참고)
//  상부(뒤 장전손잡이 · 큰 배출구 · 앞까지 이어진 긴 위 레일) · 짧은 키모드 총열덮개(구멍 줄) + 손 멈춤쇠
//  짧은 총열 + 새장형 소염기 · 하부(양손 조정간 · 방아쇠울) · 질감 손잡이
//  살짝 휜 9mm 탄창(볼록 무늬) · 막대 하나로 이어진 접이식 스켈레톤 개머리판(구멍 2개)
// ---------------------------------------------------------------------
function buildMPX(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 상부 ----
  sideShape([[-0.1, -0.004], [-0.1, 0.032], [-0.09, 0.042], [0.11, 0.042], [0.12, 0.032], [0.12, -0.004]], [], 0.05, D);
  box(0.003, 0.018, 0.05, port, 0.026, 0.016, -0.02); // 큰 배출구
  box(0.002, 0.008, 0.03, Mt, 0.0272, 0.016, -0.02);
  for (const sx of [-1, 1]) box(0.002, 0.003, 0.18, port, sx * 0.0252, 0.032, 0.0);
  // 뒤 장전손잡이 (T자)
  const chargingHandle = new THREE.Group();
  const chBar = new THREE.Mesh(softBox(0.046, 0.008, 0.012), Mt);
  const chStem = new THREE.Mesh(softBox(0.012, 0.007, 0.028), Mt);
  chStem.position.z = -0.014;
  chargingHandle.add(chBar, chStem);
  const handleRestZ = 0.124;
  chargingHandle.position.set(0, 0.036, handleRestZ);
  group.add(chargingHandle);

  // ---- 짧은 키모드 총열덮개 + 긴 위 레일 ----
  const hz0 = -0.1;
  const hLen = 0.2;
  box(0.052, 0.054, hLen, D, 0, axisY + 0.004, hz0 - hLen / 2);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const z = hz0 - 0.02 - i * 0.022;
      box(0.003, 0.008, 0.012, port, sx * 0.0262, axisY + 0.014, z); // 위 구멍 줄
      box(0.003, 0.006, 0.012, port, sx * 0.0262, axisY - 0.008, z); // 아래 구멍 줄
      add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 10), port, sx * 0.0262, axisY + 0.014, z - 0.006, 0, 0, Math.PI / 2);
    }
  }
  box(0.024, 0.008, 0.32, D, 0, 0.046, -0.03 - 0.07); // 위 레일 (상부~덮개 끝)
  for (let i = 0; i < 23; i++) box(0.026, 0.004, 0.006, Mt, 0, 0.052, 0.11 - i * 0.0137);
  // 손 멈춤쇠 (덮개 앞쪽 아래)
  const stop = add(softBox(0.014, 0.03, 0.012), D, 0, axisY - 0.034, hz0 - hLen + 0.02);
  stop.rotation.x = 0.35;

  // ---- 짧은 총열 + 새장형 소염기 ----
  cylZ(0.009, 0.009, 0.03, Mt, 0, axisY, hz0 - hLen - 0.015, 12);
  const fhZ = hz0 - hLen - 0.045;
  cylZ(0.0115, 0.0115, 0.032, D, 0, axisY, fhZ, 14);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const slot = add(new THREE.BoxGeometry(0.003, 0.003, 0.02), port, Math.cos(a) * 0.0114, axisY + Math.sin(a) * 0.0114, fhZ - 0.003);
    slot.rotation.z = a;
  }
  const muzzleZ = fhZ - 0.018;

  // ---- 하부 ----
  sideShape([[-0.08, -0.004], [0.11, -0.004], [0.11, -0.032], [0.06, -0.032], [0.04, -0.036], [-0.02, -0.036], [-0.025, -0.06], [-0.075, -0.06], [-0.082, -0.03]], [], 0.048, D);
  for (const sx of [-1, 1]) {
    box(0.004, 0.006, 0.022, Mt, sx * 0.027, -0.014, 0.06, 0.3);
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10), Mt, sx * 0.026, -0.014, 0.07, 0, 0, Math.PI / 2);
  }
  box(0.004, 0.014, 0.012, Mt, 0.026, -0.02, -0.01); // 탄창 멈치
  sideShape([[0.0, -0.032], [0.07, -0.032], [0.075, -0.042], [0.064, -0.06], [0.008, -0.06], [0.0, -0.05]],
    [[[0.008, -0.036], [0.064, -0.036], [0.06, -0.054], [0.012, -0.054]]], 0.01, D);
  box(0.005, 0.02, 0.006, Mt, 0, -0.04, 0.03, 0.2);
  // 질감 손잡이
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.03, 0.09);
  gripTilt.rotation.x = -0.36;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.024, 0.0], [0.03, -0.015], [0.028, -0.06], [0.031, -0.095], [0.022, -0.108], [-0.016, -0.106], [-0.02, -0.07], [-0.024, -0.025]
  ], [], 0.032, P, 0, gripTilt, 0.006);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.0335, 0.004, 0.004), Mt);
    d.position.set(0, -0.03 - i * 0.013, -0.008 + j * 0.01);
    gripTilt.add(d);
  }

  // ---- 살짝 휜 9mm 탄창 (볼록 무늬) ----
  const magMesh = new THREE.Group();
  const fr = [];
  const bk = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const a = 0.26 * t * t;
    const cy = -0.16 * t;
    const cz = -Math.sin(a) * 0.08 * t;
    fr.push([cz - 0.02 * Math.cos(a), cy - 0.02 * Math.sin(a)]);
    bk.push([cz + 0.02 * Math.cos(a), cy + 0.02 * Math.sin(a)]);
  }
  sideShape([...fr, ...bk.reverse()], [], 0.026, P, 0, magMesh);
  for (const sx of [-1, 1]) for (let r = 0; r < 10; r++) for (let c = 0; c < 2; c++) {
    const t = 0.1 + r * 0.08;
    const a = 0.26 * t * t;
    const dimple = add(new THREE.CylinderGeometry(0.0028, 0.0028, 0.002, 8), Mt, sx * 0.0132, -0.16 * t, -Math.sin(a) * 0.08 * t - 0.007 + c * 0.014, 0, 0, Math.PI / 2, magMesh);
    dimple.userData.d = 1;
  }
  box(0.03, 0.01, 0.046, D, 0, -0.165, -0.018, -0.24, magMesh);
  const magRestPos = { x: 0, y: -0.034, z: -0.05 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 막대 하나 + 접이식 스켈레톤 개머리판 ----
  box(0.03, 0.03, 0.018, D, 0, 0.022, 0.128); // 힌지
  cylZ(0.0075, 0.0075, 0.2, D, 0, 0.026, 0.235, 12);
  sideShape([[0.32, 0.04], [0.36, 0.04], [0.37, 0.03], [0.37, -0.1], [0.355, -0.106], [0.338, -0.1], [0.33, -0.02], [0.32, 0.01]],
    [
      [[0.341, 0.02], [0.358, 0.02], [0.358, 0.0], [0.341, 0.0]],
      [[0.345, -0.03], [0.358, -0.03], [0.356, -0.088], [0.348, -0.088]]
    ], 0.036, P);
  box(0.036, 0.14, 0.008, mats.rubber || P, 0, -0.033, 0.374);
  add(new THREE.TorusGeometry(0.006, 0.0016, 6, 10), Mt, 0, 0.004, 0.14, 0, Math.PI / 2, 0); // 멜빵 고리

  // ---- 위 레일에 RMR ----
  addRoundRedDotOptic(group, 0.092, -0.0, false, D, mats.glass, Mt);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// Barrett M82A1 (사진 참고)
//  앞까지 길게 뻗은 판형 상부 리시버(구멍 줄 · 긴 위 레일 · 오른쪽 장전손잡이 · 위 레이저 장치)
//  하부(권총손잡이 · 방아쇠울) · 큰 10발 상자 탄창 · 아래 접힌 양각대
//  긴 총열 + 화살촉 모양 2단 머즐브레이크 · 뒤쪽 기울어진 개머리 + 고리형 뒤 손잡이 + 버트패드
// ---------------------------------------------------------------------
function buildM82(group, mats) {
  const body = new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.55, metalness: 0.55 });
  const bodyDark = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.6, metalness: 0.5 });
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.014;

  // ---- 육각 단면 상부 리시버 (위·아래 평평 · 옆면이 위아래로 꺾임) + 꺾인 면의 구멍 줄 ----
  const fZ = -0.58;
  const hexR = 0.037;            // 육각형 반지름 (가로 폭 = 2R)
  const hexSY = 1.12;            // 세로 보정 (높이 ≈ 0.072)
  const hexCY = 0.01;            // 단면 중심 높이
  const hexPrism = (z0, z1, rFront, rRear, mat) => {
    const len = z1 - z0;
    const holder = new THREE.Group();
    holder.position.set(0, hexCY, (z0 + z1) / 2);
    holder.scale.set(1, hexSY, 1);
    const geo = new THREE.CylinderGeometry(rRear, rFront, len, 6, 1);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.set(Math.PI / 2, 0, 0);
    const spin = new THREE.Group();
    spin.rotation.z = Math.PI / 2; // 뾰족한 꼭짓점을 좌우로 → 위·아래가 평평
    spin.add(m);
    holder.add(spin);
    group.add(holder);
    return holder;
  };
  // 면이 또렷하게 보이도록 평면 음영
  const bodyFlat = new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.55, metalness: 0.55, flatShading: true });
  hexPrism(fZ, 0.2, hexR, hexR, bodyFlat);
  hexPrism(0.2, 0.33, hexR, hexR * 0.86, bodyFlat); // 뒤로 갈수록 살짝 좁아짐
  // 앞 끝 마감판
  const capH = new THREE.Group();
  capH.position.set(0, hexCY, fZ - 0.002);
  capH.scale.set(1, hexSY, 1);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(hexR * 0.97, hexR * 0.97, 0.006, 6), bodyDark);
  capM.rotation.set(Math.PI / 2, 0, 0);
  const capS = new THREE.Group();
  capS.rotation.z = Math.PI / 2;
  capS.add(capM);
  capH.add(capS);
  group.add(capH);
  // 꺾인 면(위·아래 비스듬한 면)에 구멍 줄
  const faceHole = (sx, upper, z, len) => {
    const r = hexR;
    const uy = upper ? 1 : -1;
    // 면 중점을 중심에서 살짝 바깥으로 (구멍이 면 위에 보이도록)
    const fx = sx * 0.75 * r * 1.03;
    const fy = hexCY + uy * 0.433 * r * hexSY * 1.03;
    const hole = add(new THREE.BoxGeometry(0.016, 0.003, len), port, fx, fy, z);
    hole.rotation.z = Math.atan2(uy * 0.866 * hexSY, -sx * 0.5); // 상자의 가로축을 면 방향에 맞춤
    return hole;
  };
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 8; i++) faceHole(sx, true, -0.24 - i * 0.038, 0.024);
    for (let i = 0; i < 5; i++) faceHole(sx, false, -0.27 - i * 0.05, 0.032);
    box(0.002, 0.006, 0.4, bodyDark, sx * (hexR + 0.0005), hexCY, -0.2); // 옆 꼭짓점 모서리선
  }
  // 긴 위 레일
  box(0.026, 0.01, 0.5, D, 0, 0.052, -0.17);
  for (let i = 0; i < 35; i++) box(0.028, 0.004, 0.007, Mt, 0, 0.059, 0.07 - i * 0.0137);
  // 위 레이저 장치 (레일 앞쪽)
  box(0.03, 0.022, 0.07, bodyDark, 0, 0.072, -0.39);
  add(new THREE.CircleGeometry(0.004, 10), new THREE.MeshBasicMaterial({ color: 0xff3355 }), 0, 0.074, -0.4255, 0, Math.PI, 0);
  // 오른쪽 장전손잡이 (앞뒤로)
  const chargingHandle = new THREE.Group();
  const chK = new THREE.Mesh(softBox(0.016, 0.014, 0.03), D);
  chK.position.set(0.044, 0, 0);
  const chS = new THREE.Mesh(softBox(0.012, 0.008, 0.012), D);
  chS.position.set(0.036, 0, 0);
  chargingHandle.add(chK, chS);
  const handleRestZ = -0.05;
  chargingHandle.position.set(0, 0.026, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.006, 0.12, port, 0.0352, 0.026, -0.05);
  box(0.003, 0.018, 0.08, port, 0.0352, 0.008, 0.06); // 배출구

  // ---- 하부 + 방아쇠울 + 권총손잡이 ----
  sideShape([[-0.16, -0.028], [0.12, -0.028], [0.12, -0.05], [0.06, -0.054], [-0.03, -0.054], [-0.16, -0.05]], [], 0.06, bodyDark);
  sideShape([[0.04, -0.05], [0.11, -0.05], [0.112, -0.06], [0.098, -0.084], [0.046, -0.084], [0.038, -0.07]],
    [[[0.048, -0.054], [0.104, -0.054], [0.094, -0.078], [0.052, -0.078]]], 0.012, bodyDark);
  box(0.005, 0.022, 0.007, Mt, 0, -0.064, 0.07, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.05, 0.13);
  gripTilt.rotation.x = -0.36;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.024, 0.0], [0.028, -0.04], [0.026, -0.1], [0.018, -0.108], [-0.016, -0.108], [-0.02, -0.075], [-0.027, -0.062], [-0.02, -0.05], [-0.024, -0.02]
  ], [], 0.034, P, 0, gripTilt, 0.006);

  // ---- 큰 10발 상자 탄창 ----
  const magMesh = new THREE.Group();
  box(0.05, 0.13, 0.11, bodyDark, 0, -0.065, 0, 0, magMesh);
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) box(0.002, 0.1, 0.006, Mt, sx * 0.0255, -0.066, -0.04 + i * 0.02, 0, magMesh);
  box(0.054, 0.012, 0.114, D, 0, -0.13, 0, 0, magMesh);
  const magRestPos = { x: 0, y: -0.05, z: -0.06 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 접힌 양각대 (판 아래) ----
  box(0.034, 0.016, 0.04, D, 0, -0.03, fZ + 0.02);
  for (const sx of [-1, 1]) {
    box(0.008, 0.008, 0.18, bodyDark, sx * 0.014, -0.038, fZ + 0.11);
    for (let i = 0; i < 6; i++) box(0.009, 0.003, 0.012, port, sx * 0.014, -0.034, fZ + 0.05 + i * 0.024);
  }
  box(0.044, 0.006, 0.02, D, 0, -0.042, fZ + 0.2); // 다리 발

  // ---- 긴 총열 + 화살촉 2단 머즐브레이크 ----
  cylZ(0.0135, 0.0125, 0.26, D, 0, axisY, fZ - 0.13, 16);
  const mbZ = fZ - 0.3;
  sideShape([[mbZ + 0.04, 0.0], [mbZ - 0.02, -0.022], [mbZ - 0.045, -0.018], [mbZ - 0.045, 0.018], [mbZ - 0.02, 0.022]].map(([z, y]) => [z, y + axisY]), [], 0.05, D);
  for (const sx of [-1, 1]) for (const dz of [-0.012, -0.032]) box(0.004, 0.022, 0.01, port, sx * 0.024, axisY, mbZ + dz);
  const muzzleZ = mbZ - 0.05;

  // ---- 뒤 개머리 (기울어진 버트) + 고리형 뒤 손잡이 + 버트패드 ----
  sideShape([[0.33, 0.03], [0.4, 0.034], [0.415, 0.02], [0.425, -0.09], [0.405, -0.1], [0.38, -0.06], [0.33, -0.004]], [], 0.05, body);
  // 고리형 뒤 손잡이 (개머리 아래 비스듬한 막대)
  const hook = add(softBox(0.016, 0.016, 0.21), bodyDark, 0, -0.065, 0.31);
  hook.rotation.x = -0.45;
  box(0.016, 0.05, 0.014, bodyDark, 0, -0.04, 0.22);
  box(0.054, 0.14, 0.03, P, 0, -0.034, 0.43); // 버트패드 (두꺼운 고무)
  for (let i = 0; i < 4; i++) box(0.0545, 0.003, 0.031, Mt, 0, -0.09 + i * 0.035, 0.43);

  // ---- 10배 대물 스코프 ----
  addScopeMesh(group, 0.104, -0.01, 0.29, D, Mt, 0.04);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// CheyTac M200 (탄색, 사진 참고)
//  리시버(위 레일 · 옆 긴 창 · 볼트 손잡이) · 굵은 원통 총열덮개 + 구멍 뚫린 받침 브래킷
//  덮개 앞쪽 양각대(접이 다리 · 발판) · 홈 파인 긴 총열 + 구멍 난 머즐브레이크
//  검정 상자 탄창 · 검정 권총손잡이 · 막대 2개로 이어진 스켈레톤 개머리판(볼받침 · 뒤판 · 외다리)
// ---------------------------------------------------------------------
function buildM200(group, mats) {
  const tan = new THREE.MeshStandardMaterial({ color: 0x9c8664, roughness: 0.55, metalness: 0.3 });
  const tanDark = new THREE.MeshStandardMaterial({ color: 0x7e6b50, roughness: 0.6, metalness: 0.3 });
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.02;

  // ---- 리시버 + 위 레일 + 옆 긴 창 ----
  sideShape([[-0.15, -0.03], [-0.15, 0.044], [0.12, 0.044], [0.14, 0.03], [0.14, -0.03]], [], 0.05, tan);
  box(0.024, 0.01, 0.24, D, 0, 0.05, -0.01);
  for (let i = 0; i < 17; i++) box(0.026, 0.004, 0.006, Mt, 0, 0.057, -0.12 + i * 0.0137);
  for (const sx of [-1, 1]) {
    box(0.003, 0.012, 0.13, D, sx * 0.0252, 0.022, -0.04); // 옆 긴 창
    add(new THREE.CylinderGeometry(0.0036, 0.0036, 0.003, 8), Mt, sx * 0.0255, 0.0, 0.1, 0, 0, Math.PI / 2);
  }
  // 볼트 손잡이 (오른쪽, 앞뒤로)
  const chargingHandle = new THREE.Group();
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 8), Mt);
  arm.rotation.z = Math.PI / 2 - 0.5;
  arm.position.set(0.035, -0.006, 0);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 12, 10), P);
  knob.position.set(0.054, -0.018, 0);
  chargingHandle.add(arm, knob);
  const handleRestZ = 0.08;
  chargingHandle.position.set(0, 0.026, handleRestZ);
  group.add(chargingHandle);

  // ---- 굵은 원통 총열덮개 + 받침 브래킷 ----
  const tZ0 = -0.15;
  const tLen = 0.32;
  cylZ(0.033, 0.033, tLen, tan, 0, axisY + 0.006, tZ0 - tLen / 2, 22);
  cylZ(0.035, 0.035, 0.014, D, 0, axisY + 0.006, tZ0 - 0.012, 22); // 결합 링
  cylZ(0.034, 0.034, 0.006, tanDark, 0, axisY + 0.006, tZ0 - 0.12, 22);
  box(0.003, 0.006, 0.02, port, 0.033, axisY + 0.02, tZ0 - 0.05);
  cylZ(0.03, 0.033, 0.01, tanDark, 0, axisY + 0.006, tZ0 - tLen - 0.004, 22);
  // 구멍 뚫린 받침 브래킷 (덮개 아래, 사진의 둥근 구멍 5개)
  const bz0 = tZ0 - 0.005;
  const holes = [];
  for (let i = 0; i < 5; i++) {
    const cz = bz0 - 0.03 - i * 0.026;
    const pts = [];
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; pts.push([cz + Math.cos(a) * 0.008, -0.036 + Math.sin(a) * 0.008]); }
    holes.push(pts);
  }
  sideShape([[bz0, -0.012], [bz0 - 0.17, -0.012], [bz0 - 0.18, -0.024], [bz0 - 0.15, -0.052], [bz0 - 0.01, -0.052], [bz0, -0.04]], holes, 0.02, tan);

  // ---- 양각대 (덮개 앞쪽, 다리 2개 펼침) ----
  const bpZ = tZ0 - tLen + 0.05;
  box(0.05, 0.018, 0.03, tanDark, 0, axisY - 0.03, bpZ);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.02, axisY - 0.038, bpZ);
    leg.rotation.set(-0.12, 0, sx * 0.22);
    const upper = new THREE.Mesh(softBox(0.012, 0.13, 0.012), tan);
    upper.position.y = -0.065;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.06, 8), D);
    lower.position.y = -0.15;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 14), D);
    foot.position.y = -0.18;
    leg.add(upper, lower, foot);
    group.add(leg);
  }

  // ---- 홈 파인 긴 총열 + 머즐브레이크 ----
  const bZ0 = tZ0 - tLen;
  cylZ(0.0115, 0.0105, 0.36, D, 0, axisY + 0.006, bZ0 - 0.18, 16);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(new THREE.BoxGeometry(0.003, 0.003, 0.3), port, Math.cos(a) * 0.011, axisY + 0.006 + Math.sin(a) * 0.011, bZ0 - 0.16).rotation.z = a;
  }
  const mbZ = bZ0 - 0.39;
  cylZ(0.016, 0.016, 0.05, D, 0, axisY + 0.006, mbZ, 18);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.004, 0.004, 0.004, 10), port, sx * 0.0158, axisY + 0.006, mbZ - 0.016 + i * 0.016, 0, 0, Math.PI / 2);
  const muzzleZ = mbZ - 0.026;

  // ---- 검정 상자 탄창 · 방아쇠울 · 권총손잡이 ----
  const magMesh = new THREE.Group();
  box(0.036, 0.1, 0.09, P, 0, -0.05, 0, 0, magMesh);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) box(0.002, 0.08, 0.006, Mt, sx * 0.0185, -0.052, -0.03 + i * 0.02, 0, magMesh);
  box(0.04, 0.01, 0.094, Mt, 0, -0.102, 0, 0, magMesh);
  const magRestPos = { x: 0, y: -0.03, z: -0.07 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);
  sideShape([[0.03, -0.03], [0.1, -0.03], [0.102, -0.042], [0.088, -0.064], [0.036, -0.064], [0.028, -0.05]],
    [[[0.038, -0.034], [0.094, -0.034], [0.084, -0.058], [0.042, -0.058]]], 0.012, tan);
  box(0.005, 0.022, 0.007, Mt, 0, -0.044, 0.065, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.028, 0.118);
  gripTilt.rotation.x = -0.38;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.024, 0.0], [0.028, -0.04], [0.026, -0.1], [0.018, -0.108], [-0.016, -0.108], [-0.02, -0.075], [-0.027, -0.062], [-0.02, -0.05], [-0.024, -0.02]
  ], [], 0.032, P, 0, gripTilt, 0.006);

  // ---- 막대 2개 + 스켈레톤 개머리판 + 외다리 ----
  cylZ(0.006, 0.006, 0.24, D, 0, 0.012, 0.26, 10);
  cylZ(0.006, 0.006, 0.24, D, 0, -0.022, 0.26, 10);
  box(0.034, 0.05, 0.016, tanDark, 0, -0.004, 0.146);
  sideShape([[0.37, 0.05], [0.47, 0.05], [0.48, 0.042], [0.48, -0.1], [0.468, -0.106], [0.44, -0.106], [0.44, -0.04], [0.38, -0.03], [0.37, 0.0]],
    [[[0.392, 0.03], [0.43, 0.03], [0.43, -0.012], [0.392, -0.008]]], 0.044, tan);
  box(0.044, 0.01, 0.11, tan, 0, 0.056, 0.42); // 볼받침
  box(0.05, 0.16, 0.016, P, 0, -0.03, 0.486); // 뒤판
  const mono = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 10), D); // 외다리
  mono.position.set(0, -0.15, 0.455);
  group.add(mono);
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.005, 14), D, 0, -0.196, 0.455);
  box(0.016, 0.03, 0.016, tanDark, 0, -0.112, 0.455);

  // ---- 15배 장거리 스코프 ----
  addScopeMesh(group, 0.102, -0.02, 0.29, D, Mt, 0.04);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY + 0.006 };
}

// ---------------------------------------------------------------------
// M24 SWS (사진 참고)
//  검정 합성 개머리판(긴 앞부분 · 세운 권총손잡이 · 볼받침 · 높이 조절 뒤판 + 간격 링)
//  레밍턴 700 원통 리시버 + 위 레일 · 오른쪽 볼트 손잡이(둥근 손잡이) · 굵게 시작해 가늘어지는 총열
//  방아쇠울 · 바닥판 · 멜빵 고리 2개 · 8배 가변 스코프
// ---------------------------------------------------------------------
function buildM24(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const port = mats.port;
  const stockMat = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.82, metalness: 0.05 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 3, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.018;

  // ---- 합성 개머리판 ----
  sideShape([
    [-0.43, -0.006], [-0.43, 0.012], [-0.13, 0.016], [0.1, 0.016], [0.13, 0.008], [0.2, 0.02], [0.33, 0.026], [0.345, 0.02],
    [0.345, -0.088], [0.33, -0.094], [0.24, -0.06], [0.2, -0.05], [0.185, -0.1], [0.16, -0.108], [0.135, -0.1], [0.12, -0.04], [-0.13, -0.036], [-0.43, -0.03]
  ], [], 0.048, stockMat, 0, group, 0.01);
  // 높이 조절 뒤판 + 간격 링(사진의 뒤 프레임)
  box(0.044, 0.13, 0.012, stockMat, 0, -0.034, 0.37);
  for (const y of [0.0, -0.06]) cylZ(0.004, 0.004, 0.024, Mt, 0, y, 0.356, 8);
  box(0.03, 0.01, 0.026, Mt, 0, -0.096, 0.356);
  // 멜빵 고리 (개머리 · 앞부분)
  add(new THREE.TorusGeometry(0.008, 0.0018, 6, 12), Mt, 0, -0.098, 0.3, 0, Math.PI / 2, 0);
  add(new THREE.TorusGeometry(0.008, 0.0018, 6, 12), Mt, 0, -0.04, -0.36, 0, Math.PI / 2, 0);

  // ---- 레밍턴 700 리시버 + 위 레일 ----
  cylZ(0.019, 0.019, 0.22, D, 0, axisY + 0.006, -0.03, 18);
  box(0.022, 0.008, 0.2, D, 0, axisY + 0.028, -0.03);
  for (let i = 0; i < 14; i++) box(0.024, 0.004, 0.006, Mt, 0, axisY + 0.034, -0.12 + i * 0.0137);
  box(0.003, 0.014, 0.07, port, 0.0185, axisY + 0.012, 0.0); // 배출구
  // 볼트 (뒤로 튀어나온 몸통 + 오른쪽 손잡이, 장전 시 앞뒤로)
  const chargingHandle = new THREE.Group();
  const boltBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.05, 14), D);
  boltBody.rotation.x = Math.PI / 2;
  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.011, 0.024, 14), D);
  shroud.rotation.x = Math.PI / 2;
  shroud.position.z = 0.034;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.045, 8), Mt);
  arm.rotation.z = Math.PI / 2 - 0.35;
  arm.position.set(0.022, -0.008, 0.005);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 10), Mt);
  knob.position.set(0.043, -0.016, 0.006);
  chargingHandle.add(boltBody, shroud, arm, knob);
  const handleRestZ = 0.09;
  chargingHandle.position.set(0, axisY + 0.006, handleRestZ);
  group.add(chargingHandle);

  // ---- 방아쇠울 · 방아쇠 · 바닥판 (탄창 역할) ----
  sideShape([[0.04, -0.034], [0.105, -0.034], [0.108, -0.044], [0.094, -0.064], [0.046, -0.064], [0.038, -0.05]],
    [[[0.048, -0.038], [0.1, -0.038], [0.088, -0.058], [0.05, -0.058]]], 0.012, Mt);
  box(0.005, 0.022, 0.007, Mt, 0, -0.046, 0.075, 0.25);
  const magMesh = new THREE.Group();
  box(0.026, 0.006, 0.09, Mt, 0, 0, 0, 0, magMesh); // 바닥판
  box(0.024, 0.03, 0.07, D, 0, 0.016, 0, 0, magMesh); // 내부 탄창 (재장전 시 보임)
  const magRestPos = { x: 0, y: -0.036, z: -0.02 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 굵게 시작해 가늘어지는 총열 ----
  cylZ(0.0115, 0.0094, 0.6, D, 0, axisY, -0.44, 14);
  cylZ(0.0102, 0.0102, 0.01, Mt, 0, axisY, -0.745, 14); // 총구 크라운 (둘레 살짝 키움)
  const muzzleZ = -0.75;

  // ---- 8배 가변 스코프 ----
  addScopeMesh(group, 0.096, -0.03, 0.29, D, Mt, 0.035);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// Mk14 EBR (사진 참고)
//  브론즈 섀시: 구멍 뚫린 레일 총열덮개(위·옆 레일) + 가운데 검정 고무 레일 덮개
//  M14 리시버(검정 · 오른쪽 작동간 · 뒤 구멍 가늠자) · 20발 상자 탄창 · 검정 권총손잡이
//  가스 실린더 · 가늠쇠 · 긴 소염기 · 신축식 개머리판(브론즈 튜브 + 볼받침 + 뒤판)
// ---------------------------------------------------------------------
function buildMK14(group, mats) {
  const bronze = new THREE.MeshStandardMaterial({ color: 0x6f5e48, roughness: 0.45, metalness: 0.55 });
  const bronzeDark = new THREE.MeshStandardMaterial({ color: 0x54473a, roughness: 0.5, metalness: 0.5 });
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const rubber = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.95, metalness: 0 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.01;

  // ---- 브론즈 섀시 (리시버를 감싸는 몸체 + 손잡이 받침) ----
  sideShape([[-0.13, -0.04], [-0.13, 0.02], [0.14, 0.02], [0.155, 0.012], [0.155, -0.04], [0.12, -0.048], [-0.1, -0.048]], [], 0.058, bronze);
  for (const sx of [-1, 1]) {
    box(0.003, 0.012, 0.2, bronzeDark, sx * 0.0292, -0.016, 0.0); // 옆면 홈
    for (const z of [-0.1, -0.04, 0.06, 0.12]) add(new THREE.CylinderGeometry(0.0032, 0.0032, 0.003, 8), D, sx * 0.0295, 0.004, z, 0, 0, Math.PI / 2);
  }
  // ---- M14 리시버 (검정) + 작동간 + 가늠자 ----
  sideShape([[-0.12, 0.018], [-0.12, 0.036], [-0.1, 0.044], [0.1, 0.044], [0.12, 0.036], [0.12, 0.018]], [], 0.04, D);
  box(0.024, 0.008, 0.2, D, 0, 0.05, -0.01); // 위 레일
  for (let i = 0; i < 14; i++) box(0.026, 0.004, 0.006, Mt, 0, 0.056, -0.1 + i * 0.0137);
  box(0.022, 0.018, 0.024, D, 0, 0.052, 0.11); // 뒤 구멍 가늠자
  add(new THREE.TorusGeometry(0.004, 0.0015, 6, 10), Mt, 0, 0.064, 0.122);
  // 오른쪽 작동간 (장전손잡이 겸, 앞뒤로)
  const chargingHandle = new THREE.Group();
  const opRod = new THREE.Mesh(softBox(0.006, 0.01, 0.16), D);
  opRod.position.set(0.026, 0, -0.06);
  const opKnob = new THREE.Mesh(softBox(0.014, 0.014, 0.014), D);
  opKnob.position.set(0.032, 0.002, 0.012);
  chargingHandle.add(opRod, opKnob);
  const handleRestZ = 0.0;
  chargingHandle.position.set(0, 0.03, handleRestZ);
  group.add(chargingHandle);

  // ---- 레일 총열덮개 (구멍) + 검정 고무 덮개 ----
  const hz0 = -0.13;
  const hLen = 0.28;
  const hC = hz0 - hLen / 2;
  box(0.06, 0.06, hLen, bronze, 0, axisY + 0.002, hC);
  box(0.024, 0.008, hLen, bronzeDark, 0, axisY + 0.036, hC); // 위 레일
  for (let i = 0; i < 20; i++) box(0.026, 0.004, 0.006, bronzeDark, 0, axisY + 0.042, hz0 - 0.008 - i * 0.0137);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 5; i++) box(0.003, 0.01, 0.022, port, sx * 0.0302, axisY + 0.016, hz0 - hLen + 0.02 + i * 0.03); // 앞쪽 구멍
    box(0.008, 0.016, 0.1, bronzeDark, sx * 0.032, axisY - 0.008, hz0 - hLen + 0.06); // 앞 측면 레일
    for (let i = 0; i < 7; i++) box(0.004, 0.018, 0.006, D, sx * 0.0365, axisY - 0.008, hz0 - hLen + 0.018 + i * 0.0137);
  }
  // 가운데 검정 고무 덮개 (옆·아래를 감쌈)
  box(0.066, 0.052, 0.15, rubber, 0, axisY - 0.004, hz0 - 0.09);
  for (let i = 0; i < 6; i++) box(0.0665, 0.002, 0.004, P, 0, axisY - 0.004 + (i - 2.5) * 0.008, hz0 - 0.16);

  // ---- 20발 상자 탄창 ----
  const magMesh = new THREE.Group();
  box(0.034, 0.105, 0.07, P, 0, -0.052, 0, 0, magMesh);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) box(0.002, 0.075, 0.006, Mt, sx * 0.0175, -0.055, -0.02 + i * 0.02, 0, magMesh);
  box(0.038, 0.01, 0.074, Mt, 0, -0.106, 0, 0, magMesh);
  magMesh.rotation.x = 0.06;
  const magRestPos = { x: 0, y: -0.046, z: -0.04 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 방아쇠울 · 방아쇠 · 검정 권총손잡이 ----
  sideShape([[0.035, -0.046], [0.11, -0.046], [0.112, -0.056], [0.1, -0.078], [0.042, -0.078], [0.034, -0.064]],
    [[[0.044, -0.05], [0.104, -0.05], [0.094, -0.072], [0.048, -0.072]]], 0.012, D);
  box(0.005, 0.022, 0.007, Mt, 0, -0.058, 0.07, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.044, 0.128);
  gripTilt.rotation.x = -0.36;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.024, 0.0], [0.028, -0.04], [0.026, -0.1], [0.018, -0.108], [-0.016, -0.108], [-0.02, -0.075], [-0.027, -0.062], [-0.02, -0.05], [-0.024, -0.02]
  ], [], 0.032, P, 0, gripTilt, 0.006);
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0335, 0.002, 0.032), Mt);
    r.position.set(0, -0.03 - i * 0.011, 0.003);
    gripTilt.add(r);
  }

  // ---- 가스 실린더 · 총열 · 가늠쇠 · 긴 소염기 ----
  const fz = hz0 - hLen;
  cylZ(0.0095, 0.0095, 0.13, D, 0, axisY, fz - 0.06, 12);
  cylZ(0.008, 0.008, 0.06, D, 0, axisY - 0.018, fz - 0.03, 10); // 가스 실린더
  box(0.02, 0.03, 0.022, D, 0, axisY - 0.008, fz - 0.065); // 가스 블록
  const fsZ = fz - 0.12;
  box(0.016, 0.018, 0.016, D, 0, axisY + 0.01, fsZ);
  for (const sx of [-1, 1]) box(0.003, 0.03, 0.012, D, sx * 0.0075, axisY + 0.03, fsZ);
  box(0.003, 0.022, 0.003, Mt, 0, axisY + 0.028, fsZ);
  cylZ(0.0115, 0.0115, 0.07, D, 0, axisY, fz - 0.16, 14);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const slot = add(new THREE.BoxGeometry(0.003, 0.003, 0.05), port, Math.cos(a) * 0.0114, axisY + Math.sin(a) * 0.0114, fz - 0.165);
    slot.rotation.z = a;
  }
  const muzzleZ = fz - 0.196;

  // ---- 신축식 개머리판 (브론즈 튜브 + 볼받침 + 뒤판) ----
  cylZ(0.014, 0.014, 0.2, bronze, 0, 0.0, 0.25, 16);
  cylZ(0.011, 0.011, 0.2, bronzeDark, 0, -0.03, 0.25, 12);
  box(0.04, 0.018, 0.12, P, 0, 0.026, 0.3); // 볼받침
  sideShape([[0.33, 0.04], [0.37, 0.042], [0.384, 0.034], [0.386, -0.1], [0.372, -0.104], [0.33, -0.05]],
    [[[0.344, -0.012], [0.368, -0.012], [0.368, -0.07], [0.35, -0.05]]], 0.042, bronze);
  box(0.046, 0.15, 0.012, P, 0, -0.03, 0.388);
  box(0.012, 0.016, 0.04, D, 0, -0.045, 0.2); // 조절 레버

  // ---- 위 레일에 배율 스코프 ----
  addScopeMesh(group, 0.098, -0.02, 0.22, D, Mt, 0.029);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// SKS (사진 참고)
//  일체형 나무 개머리판(앞 총열덮개 ~ 손목 ~ 개머리) · 나무 상부 덮개(가스관) · 드러난 가스관
//  리시버 + 노리쇠 뭉치(장전손잡이) · 가늠자 · 고정 탄창 · 둥근 방아쇠울
//  총열 아래 접힌 대검(은색 칼날) · 가늠쇠 탑 · 홈 파인 총구 연장부 · 4배 스코프(리시버 위 마운트)
// ---------------------------------------------------------------------
function buildSKS(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const port = mats.port;
  const wood = new THREE.MeshStandardMaterial({ color: 0x7e3f1e, roughness: 0.42, metalness: 0.05 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x5c2c14, roughness: 0.5, metalness: 0.05 });
  const blade = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.2, metalness: 0.95 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 일체형 나무 개머리판 ----
  sideShape([
    [-0.37, -0.016], [-0.365, 0.008], [-0.12, 0.008], [0.135, 0.008], [0.16, 0.022], [0.22, 0.006], [0.45, 0.014],
    [0.462, 0.008], [0.462, -0.112], [0.448, -0.118], [0.3, -0.074], [0.2, -0.056], [0.155, -0.058], [0.12, -0.036],
    [-0.12, -0.036], [-0.36, -0.03]
  ], [], 0.044, wood, 0, group, 0.008);
  for (const sx of [-1, 1]) box(0.002, 0.004, 0.2, woodDark, sx * 0.0222, -0.012, -0.24); // 앞 총열덮개 홈
  box(0.046, 0.13, 0.01, D, 0, -0.05, 0.466); // 뒤판
  add(new THREE.TorusGeometry(0.008, 0.0018, 6, 12), Mt, -0.022, -0.1, 0.43, 0, 0, Math.PI / 2); // 멜빵 고리

  // ---- 리시버 + 노리쇠 뭉치 ----
  sideShape([[-0.12, 0.004], [-0.12, 0.036], [-0.1, 0.044], [0.12, 0.044], [0.138, 0.034], [0.138, 0.004]], [], 0.04, D);
  box(0.032, 0.012, 0.15, D, 0, 0.05, 0.02); // 노리쇠 뭉치 위
  box(0.003, 0.016, 0.06, port, 0.021, 0.03, -0.01); // 배출구
  const chargingHandle = new THREE.Group();
  const chK = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.024, 10), Mt);
  chK.rotation.z = Math.PI / 2;
  chK.position.set(0.03, 0, 0);
  chargingHandle.add(chK);
  const handleRestZ = 0.08;
  chargingHandle.position.set(0, 0.03, handleRestZ);
  group.add(chargingHandle);
  // 가늠자 (리시버 앞 위)
  box(0.026, 0.016, 0.04, D, 0, 0.052, -0.11);
  const leaf = add(softBox(0.018, 0.004, 0.05), Mt, 0, 0.062, -0.11);
  leaf.rotation.x = 0.05;
  // 스코프 마운트 블록
  box(0.028, 0.012, 0.1, D, 0, 0.06, 0.03);

  // ---- 나무 상부 덮개 + 드러난 가스관 ----
  const upper = add(new THREE.CylinderGeometry(0.017, 0.017, 0.2, 16, 1, false, -Math.PI / 2, Math.PI), wood, 0, 0.046, -0.225, Math.PI / 2, 0, 0);
  upper.scale.set(1, 1, 0.75);
  box(0.034, 0.03, 0.2, wood, 0, 0.031, -0.225);
  for (let i = 0; i < 4; i++) box(0.0345, 0.004, 0.012, woodDark, 0, 0.03, -0.15 - i * 0.045); // 덮개 홈
  cylZ(0.0095, 0.0095, 0.1, Mt, 0, 0.044, -0.375, 12);
  box(0.024, 0.03, 0.016, D, 0, 0.032, -0.33); // 가스 블록 고정
  box(0.022, 0.036, 0.022, D, 0, 0.026, -0.425);

  // ---- 고정 탄창 · 방아쇠울 ----
  const magMesh = new THREE.Group();
  sideShape([[-0.05, 0.0], [0.03, 0.0], [0.024, -0.04], [-0.04, -0.044]], [], 0.028, D, 0, magMesh);
  box(0.03, 0.006, 0.06, Mt, 0, -0.04, -0.008, 0, magMesh);
  const magRestPos = { x: 0, y: -0.034, z: -0.02 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);
  add(new THREE.TorusGeometry(0.018, 0.0035, 8, 18), D, 0, -0.055, 0.075, 0, Math.PI / 2, 0); // 둥근 방아쇠울
  box(0.005, 0.024, 0.007, Mt, 0, -0.048, 0.072, 0.25);

  // ---- 총열 · 접힌 대검 · 가늠쇠 탑 · 총구 연장부 ----
  cylZ(0.0085, 0.0085, 0.26, Mt, 0, axisY, -0.49, 12);
  box(0.004, 0.016, 0.25, blade, 0, axisY - 0.02, -0.47); // 칼날
  box(0.006, 0.004, 0.25, blade, 0, axisY - 0.011, -0.47);
  box(0.014, 0.02, 0.03, D, 0, axisY - 0.014, -0.585); // 대검 접철부
  const fsZ = -0.6;
  box(0.02, 0.022, 0.022, D, 0, axisY, fsZ);
  for (const sx of [-1, 1]) box(0.003, 0.032, 0.012, D, sx * 0.008, axisY + 0.028, fsZ);
  box(0.003, 0.022, 0.003, Mt, 0, axisY + 0.026, fsZ);
  cylZ(0.009, 0.009, 0.07, D, 0, axisY, -0.645, 12);
  for (let i = 0; i < 5; i++) cylZ(0.0115, 0.0115, 0.005, D, 0, axisY, -0.625 - i * 0.01, 14);
  const muzzleZ = -0.68;

  // ---- 4배 스코프 ----
  addScopeMesh(group, 0.098, 0.02, 0.22, D, Mt, 0.029);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// HK PSG-1 (사진 참고)
//  긴 프레스 리시버 + 위쪽 장전관(왼쪽 장전손잡이) · 각진 질감 총열덮개 · 총구 쪽 가늠쇠 후드
//  클로 마운트 + 8배 가변 스코프 · 큰 방아쇠울 · 호두나무 타깃 손잡이(손가락 홈 + 손바닥 받침)
//  짧은 일자 탄창 · 높이 조절 볼받침이 달린 큰 정밀 개머리판 + 조절식 뒤판
// ---------------------------------------------------------------------
function buildPSG1(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const walnut = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.5, metalness: 0.05 });
  const walnutDark = new THREE.MeshStandardMaterial({ color: 0x55321a, roughness: 0.55, metalness: 0.05 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.006;

  // ---- 긴 프레스 리시버 + 위쪽 장전관 ----
  sideShape([[-0.19, -0.03], [-0.19, 0.04], [0.15, 0.04], [0.165, 0.03], [0.165, -0.03]], [], 0.05, D);
  for (const sx of [-1, 1]) {
    box(0.002, 0.004, 0.3, port, sx * 0.0252, 0.022, -0.02); // 옆면 프레스 홈
    for (const z of [-0.15, 0.13]) add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.003, 8), Mt, sx * 0.0255, -0.018, z, 0, 0, Math.PI / 2);
  }
  box(0.003, 0.016, 0.06, port, 0.026, 0.012, 0.0); // 배출구
  cylZ(0.012, 0.012, 0.32, D, 0, 0.034, -0.35, 14); // 장전관 (총열덮개 위로)
  // 왼쪽 장전손잡이 (장전관 홈 따라 앞뒤로)
  const chargingHandle = new THREE.Group();
  const chK = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.026, 10), Mt);
  chK.rotation.z = Math.PI / 2;
  chK.position.set(-0.024, 0, 0);
  chargingHandle.add(chK);
  const handleRestZ = -0.22;
  chargingHandle.position.set(0, 0.038, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.004, 0.1, port, -0.0122, 0.038, -0.24);
  // 클로 마운트 받침 (스코프용)
  box(0.03, 0.012, 0.12, D, 0, 0.046, -0.02);
  for (const z of [-0.07, 0.03]) box(0.036, 0.008, 0.014, D, 0, 0.044, z);

  // ---- 각진 질감 총열덮개 ----
  const hz0 = -0.195;
  box(0.06, 0.05, 0.3, P, 0, -0.004, hz0 - 0.15);
  for (const sx of [-1, 1]) for (let i = 0; i < 12; i++) box(0.0015, 0.04, 0.012, Mt, sx * 0.0302, -0.004, hz0 - 0.02 - i * 0.024); // 질감 띠
  box(0.05, 0.006, 0.28, Mt, 0, -0.031, hz0 - 0.15);

  // ---- 총열 · 가늠쇠 후드 ----
  cylZ(0.0085, 0.0085, 0.18, Mt, 0, axisY, hz0 - 0.38, 12);
  const fsZ = hz0 - 0.31;
  box(0.026, 0.05, 0.02, D, 0, 0.02, fsZ); // 장전관 끝 + 가늠쇠 받침
  add(new THREE.TorusGeometry(0.009, 0.003, 6, 14), D, 0, 0.056, fsZ);
  box(0.003, 0.012, 0.003, Mt, 0, 0.052, fsZ);
  cylZ(0.011, 0.011, 0.02, D, 0, axisY, hz0 - 0.47, 12);
  const muzzleZ = hz0 - 0.485;

  // ---- 방아쇠울 · 방아쇠 · 탄창 멈치 · 조정간 ----
  sideShape([[0.035, -0.03], [0.115, -0.03], [0.118, -0.045], [0.1, -0.072], [0.04, -0.072], [0.032, -0.05]],
    [[[0.043, -0.035], [0.108, -0.035], [0.094, -0.066], [0.046, -0.066]]], 0.012, D);
  box(0.006, 0.026, 0.008, Mt, 0, -0.046, 0.07, 0.3);
  box(0.008, 0.012, 0.014, Mt, 0, -0.036, -0.01);
  box(0.004, 0.006, 0.026, Mt, -0.027, -0.01, 0.1, 0.4);
  add(new THREE.CylinderGeometry(0.007, 0.007, 0.003, 12), Mt, -0.026, -0.01, 0.112, 0, 0, Math.PI / 2);

  // ---- 호두나무 타깃 손잡이 + 손바닥 받침 ----
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.03, 0.135);
  gripTilt.rotation.x = -0.3;
  group.add(gripTilt);
  sideShape([
    [-0.024, 0.0], [0.026, 0.0], [0.034, -0.02], [0.03, -0.05], [0.036, -0.08], [0.034, -0.11], [0.03, -0.125],
    [-0.018, -0.125], [-0.022, -0.105], [-0.03, -0.095], [-0.022, -0.082], [-0.03, -0.07], [-0.022, -0.056], [-0.03, -0.044], [-0.024, -0.03]
  ], [], 0.038, walnut, 0, gripTilt, 0.008);
  for (const sx of [-1, 1]) {
    const st = new THREE.Mesh(softBox(0.002, 0.07, 0.036), walnutDark); // 체크 무늬 면
    st.position.set(sx * 0.0195, -0.065, 0.004);
    gripTilt.add(st);
  }
  const shelf = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.012, 20), P); // 손바닥 받침
  shelf.scale.set(0.85, 1, 1.25);
  shelf.position.set(0, -0.13, 0.006);
  gripTilt.add(shelf);
  const shelfKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 10), Mt);
  shelfKnob.position.set(0, -0.14, 0.03);
  gripTilt.add(shelfKnob);

  // ---- 짧은 일자 탄창 ----
  const magMesh = new THREE.Group();
  box(0.03, 0.075, 0.058, D, 0, -0.037, 0, 0, magMesh);
  for (const sx of [-1, 1]) box(0.002, 0.05, 0.005, Mt, sx * 0.0152, -0.04, 0.012, 0, magMesh);
  box(0.034, 0.01, 0.062, Mt, 0, -0.077, 0.0, 0, magMesh);
  const magRestPos = { x: 0, y: -0.03, z: -0.06 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 큰 정밀 개머리판 + 높이 조절 볼받침 + 조절식 뒤판 ----
  sideShape([
    [0.165, 0.036], [0.4, 0.036], [0.42, 0.03], [0.42, -0.105], [0.405, -0.11], [0.33, -0.08], [0.24, -0.04], [0.165, -0.03]
  ], [], 0.046, P, 0, group, 0.008);
  box(0.044, 0.03, 0.16, P, 0, 0.056, 0.32); // 볼받침
  for (const z of [0.27, 0.37]) box(0.03, 0.008, 0.012, D, 0, 0.04, z);
  for (const sx of [-1, 1]) {
    box(0.002, 0.008, 0.02, port, sx * 0.0232, 0.012, 0.3); // 조절 슬롯
    add(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 10), Mt, sx * 0.0235, -0.04, 0.38, 0, 0, Math.PI / 2);
  }
  box(0.05, 0.17, 0.016, P, 0, -0.035, 0.43); // 조절식 뒤판
  box(0.046, 0.024, 0.02, P, 0, -0.112, 0.43); // 뒤판 아래 돌출

  // ---- 8배 가변 스코프 ----
  addScopeMesh(group, 0.098, -0.02, 0.29, D, Mt, 0.035);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// AR-15 (모던 라이플, 사진 참고)
//  긴 M-LOK 자유부동 총열덮개(긴 슬롯 2줄 · 위 레일 일체) · 슬롯형 머즐브레이크
//  접이식 가늠쇠·가늠자(스코프와 함께 쓰도록 접은 상태) · 상·하부 · 모던 손잡이
//  폴리머 탄창(창 · 질감 패널) · 각진 신축식 개머리판(멜빵 슬롯 · QD 소켓)
//  위 레일에 6배 가변 스코프
// ---------------------------------------------------------------------
function buildAR15(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 상부 ----
  sideShape([[-0.13, -0.002], [-0.13, 0.03], [-0.12, 0.04], [0.118, 0.04], [0.128, 0.03], [0.128, -0.002]], [], 0.05, D);
  box(0.003, 0.016, 0.07, D, 0.0262, 0.016, -0.005);
  sideShape([[0.06, 0.008], [0.082, 0.008], [0.09, 0.03], [0.07, 0.036], [0.06, 0.03]], [], 0.01, D, 0.03);
  cylZ(0.0075, 0.0075, 0.028, Mt, 0.03, 0.03, 0.1, 12);
  const chargingHandle = new THREE.Group();
  const chBar = new THREE.Mesh(softBox(0.05, 0.008, 0.012), Mt);
  const chStem = new THREE.Mesh(softBox(0.012, 0.007, 0.03), Mt);
  chStem.position.z = -0.015;
  chargingHandle.add(chBar, chStem);
  const handleRestZ = 0.134;
  chargingHandle.position.set(0, 0.034, handleRestZ);
  group.add(chargingHandle);

  // ---- 하부 ----
  sideShape([
    [-0.112, -0.002], [0.13, -0.002], [0.13, -0.03], [0.07, -0.03], [0.05, -0.034], [-0.03, -0.034], [-0.035, -0.054], [-0.11, -0.054], [-0.116, -0.03]
  ], [], 0.048, D);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12), Mt, 0.026, -0.016, -0.02, 0, 0, Math.PI / 2);
  box(0.004, 0.018, 0.012, Mt, -0.026, -0.008, -0.03);
  box(0.004, 0.006, 0.024, Mt, -0.027, -0.012, 0.06, 0.3);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10), Mt, -0.026, -0.012, 0.07, 0, 0, Math.PI / 2);
  for (const z of [-0.11, 0.11]) add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.054, 8), Mt, 0, 0.0, z, 0, 0, Math.PI / 2);
  sideShape([[0.0, -0.03], [0.075, -0.03], [0.08, -0.04], [0.07, -0.058], [0.01, -0.058], [0.0, -0.05]],
    [[[0.008, -0.034], [0.068, -0.034], [0.064, -0.053], [0.012, -0.053]]], 0.01, D);
  box(0.005, 0.022, 0.006, Mt, 0, -0.04, 0.03, 0.15); // 일자형 방아쇠
  // 모던 손잡이 (뒤쪽이 부풀고 손가락 돌기 없음 · 질감)
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.028, 0.095);
  gripTilt.rotation.x = -0.36;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.024, 0.0], [0.03, -0.015], [0.028, -0.06], [0.031, -0.095], [0.022, -0.108], [-0.016, -0.106], [-0.02, -0.07], [-0.024, -0.025]
  ], [], 0.032, P, 0, gripTilt, 0.006);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.0335, 0.004, 0.004), Mt);
    d.position.set(0, -0.03 - i * 0.013, -0.008 + j * 0.01);
    gripTilt.add(d);
  }

  // ---- 폴리머 탄창 (잔탄 창 · 질감 패널) ----
  const magMesh = new THREE.Group();
  const fr = [];
  const bk = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const a = 0.3 * t * t;
    const cy = -0.165 * t;
    const cz = -Math.sin(a) * 0.08 * t;
    fr.push([cz - 0.031 * Math.cos(a), cy - 0.031 * Math.sin(a) * 0.6]);
    bk.push([cz + 0.031 * Math.cos(a), cy + 0.031 * Math.sin(a) * 0.6]);
  }
  sideShape([...fr, ...bk.reverse()], [], 0.029, P, 0, magMesh);
  for (const sx of [-1, 1]) {
    box(0.002, 0.08, 0.006, port, sx * 0.0148, -0.07, 0.016, 0.1, magMesh); // 잔탄 창
    const tex = add(softBox(0.002, 0.07, 0.03), Mt, sx * 0.0148, -0.09, -0.012, 0.12, 0, 0, magMesh);
    tex.rotation.z = 0;
  }
  box(0.034, 0.012, 0.068, P, 0, -0.17, -0.026, -0.18, magMesh);
  const magRestPos = { x: 0, y: -0.03, z: -0.072 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 긴 M-LOK 총열덮개 + 위 레일 일체 ----
  const hgZ0 = -0.13;
  const hgLen = 0.4;
  const hgC = hgZ0 - hgLen / 2;
  const hg = add(new THREE.CylinderGeometry(0.027, 0.027, hgLen, 10), D, 0, axisY + 0.002, hgC, Math.PI / 2, Math.PI / 10, 0);
  hg.scale.set(1, 1, 1.12);
  box(0.024, 0.008, 0.25 + hgLen, D, 0, 0.044, (0.12 + hgZ0 - hgLen) / 2);
  for (let i = 0; i < 47; i++) box(0.026, 0.004, 0.006, Mt, 0, 0.05, 0.115 - i * 0.0137);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = hgZ0 - 0.028 - i * 0.036;
      box(0.003, 0.006, 0.026, port, sx * 0.0268, axisY + 0.012, z);
      box(0.003, 0.006, 0.026, port, sx * 0.024, axisY - 0.012, z);
    }
  }
  for (let i = 0; i < 9; i++) box(0.01, 0.003, 0.026, port, 0, axisY - 0.0285, hgZ0 - 0.03 - i * 0.04);
  box(0.054, 0.054, 0.012, D, 0, axisY + 0.004, hgZ0 - 0.002); // 배럴 너트 쪽 테두리
  box(0.02, 0.008, 0.024, D, 0, axisY - 0.032, hgZ0 - 0.07); // 아래 QD 블록
  // 접은 가늠쇠 · 가늠자 (레일 위에 눕힘)
  box(0.02, 0.008, 0.024, D, 0, 0.056, hgZ0 - hgLen + 0.016);
  box(0.016, 0.004, 0.02, Mt, 0, 0.061, hgZ0 - hgLen + 0.018);
  box(0.02, 0.008, 0.024, D, 0, 0.056, 0.106);
  box(0.016, 0.004, 0.02, Mt, 0, 0.061, 0.104);

  // ---- 총열 + 슬롯형 머즐브레이크 ----
  cylZ(0.0085, 0.0085, 0.05, Mt, 0, axisY, hgZ0 - hgLen - 0.022, 12);
  const mbZ = hgZ0 - hgLen - 0.068;
  cylZ(0.0115, 0.0115, 0.044, D, 0, axisY, mbZ, 16);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) box(0.004, 0.012, 0.006, port, sx * 0.011, axisY, mbZ - 0.012 + i * 0.012);
  box(0.006, 0.004, 0.03, port, 0, axisY + 0.011, mbZ);
  const muzzleZ = mbZ - 0.024;

  // ---- 버퍼튜브 + 각진 신축식 개머리판 ----
  cylZ(0.0145, 0.0145, 0.18, D, 0, 0.012, 0.22, 16);
  box(0.03, 0.03, 0.014, D, 0, 0.012, 0.135);
  sideShape([
    [0.21, 0.034], [0.36, 0.036], [0.374, 0.03], [0.376, -0.084], [0.366, -0.088], [0.35, -0.08], [0.28, -0.028], [0.21, -0.012]
  ], [[[0.322, -0.03], [0.346, -0.03], [0.346, -0.06], [0.33, -0.06]]], 0.04, P);
  for (const sx of [-1, 1]) {
    box(0.0015, 0.005, 0.05, port, sx * 0.0202, 0.02, 0.27);
    box(0.0015, 0.005, 0.03, port, sx * 0.0202, 0.02, 0.35);
  }
  add(new THREE.CylinderGeometry(0.005, 0.005, 0.042, 12), Mt, 0, -0.048, 0.338, 0, 0, Math.PI / 2); // QD 소켓
  box(0.042, 0.12, 0.012, mats.rubber || P, 0, -0.024, 0.378);
  box(0.012, 0.012, 0.05, P, 0, -0.02, 0.24, 0.25);

  // ---- 위 레일에 6배 가변 스코프 ----
  addScopeMesh(group, 0.098, -0.04, 0.22, D, Mt, 0.029);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// FN SCAR-H (탄색, 사진 참고)
//  키 큰 일체형 상부(긴 위 레일 · 옆면 긴 홈 · 앞쪽 검정 측면/하부 레일) · 왼쪽 장전손잡이
//  접이식 가늠쇠·가늠자(검정) · 짧은 총열 + 탄색 소음기(뒤쪽 널링 띠) · 탄색 수직 손잡이
//  폴리머 하부(넓은 삽입구 · 조정간) · 20발 상자 탄창(홈) · 손잡이 · 접이식 개머리판(볼받침 · 버트)
//  탄색 EOTech 홀로그래픽
// ---------------------------------------------------------------------
function buildSCARH(group, mats) {
  const tan = new THREE.MeshStandardMaterial({ color: 0xa48c66, roughness: 0.55, metalness: 0.3 });
  const tanDark = new THREE.MeshStandardMaterial({ color: 0x8c7654, roughness: 0.6, metalness: 0.25 });
  const tanPoly = new THREE.MeshStandardMaterial({ color: 0xb8a382, roughness: 0.75, metalness: 0.05 });
  const D = mats.dark;
  const Mt = mats.matte;
  const port = mats.port;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 키 큰 일체형 상부 (총열덮개까지) ----
  const fz = -0.34;
  sideShape([[fz, -0.024], [fz, 0.046], [0.12, 0.046], [0.132, 0.036], [0.132, -0.004], [-0.06, -0.004], [-0.1, -0.024]], [], 0.056, tan);
  // 옆면 긴 홈 (사진의 길쭉한 창들) + 아래 긴 홈
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) box(0.003, 0.009, 0.028, port, sx * 0.0282, 0.03, -0.2 - i * 0.04);
    box(0.003, 0.006, 0.2, port, sx * 0.0282, 0.012, -0.06);
    for (const [y, z] of [[0.018, -0.105], [0.006, -0.105], [0.03, 0.09], [0.0, 0.1]]) add(new THREE.CylinderGeometry(0.003, 0.003, 0.003, 8), D, sx * 0.0285, y, z, 0, 0, Math.PI / 2);
  }
  // 위 레일 (앞~뒤 끝까지)
  box(0.024, 0.008, 0.46, D, 0, 0.05, (0.12 + fz) / 2);
  for (let i = 0; i < 33; i++) box(0.026, 0.004, 0.006, tanDark, 0, 0.056, 0.115 - i * 0.0137);
  // 앞쪽 검정 측면 레일 · 하부 레일
  for (const sx of [-1, 1]) {
    box(0.008, 0.022, 0.12, D, sx * 0.031, 0.01, fz + 0.065);
    for (let i = 0; i < 8; i++) box(0.004, 0.024, 0.006, Mt, sx * 0.0355, 0.01, fz + 0.015 + i * 0.0137);
  }
  box(0.024, 0.008, 0.16, D, 0, -0.03, fz + 0.085);
  for (let i = 0; i < 11; i++) box(0.026, 0.004, 0.006, Mt, 0, -0.036, fz + 0.014 + i * 0.0137);
  // 왼쪽 장전손잡이 (앞뒤로)
  const chargingHandle = new THREE.Group();
  const chK = new THREE.Mesh(softBox(0.02, 0.012, 0.014), D);
  chK.position.set(-0.04, 0, 0);
  const chS = new THREE.Mesh(softBox(0.012, 0.006, 0.008), D);
  chS.position.set(-0.031, 0, 0);
  chargingHandle.add(chK, chS);
  const handleRestZ = -0.12;
  chargingHandle.position.set(0, 0.03, handleRestZ);
  group.add(chargingHandle);
  box(0.003, 0.006, 0.17, port, -0.0285, 0.03, -0.04);
  box(0.003, 0.018, 0.06, port, 0.0285, 0.026, 0.0); // 배출구 (오른쪽)
  // 접이식 가늠쇠 (앞) · 가늠자 (뒤)
  box(0.022, 0.01, 0.02, D, 0, 0.06, fz + 0.012);
  for (const sx of [-1, 1]) box(0.004, 0.022, 0.012, D, sx * 0.008, 0.074, fz + 0.012);
  box(0.003, 0.016, 0.003, Mt, 0, 0.072, fz + 0.012);
  box(0.022, 0.01, 0.02, D, 0, 0.06, 0.112);
  box(0.02, 0.018, 0.005, D, 0, 0.072, 0.115);
  add(new THREE.TorusGeometry(0.0035, 0.0014, 6, 10), Mt, 0, 0.074, 0.112);

  // ---- 폴리머 하부 ----
  sideShape([
    [-0.1, -0.004], [0.12, -0.004], [0.12, -0.032], [0.07, -0.032], [0.05, -0.036], [-0.025, -0.036], [-0.03, -0.06], [-0.11, -0.06], [-0.112, -0.03]
  ], [], 0.052, tanPoly);
  for (const sx of [-1, 1]) {
    box(0.004, 0.006, 0.024, D, sx * 0.028, -0.014, 0.05, 0.3);
    add(new THREE.CylinderGeometry(0.0065, 0.0065, 0.003, 10), D, sx * 0.027, -0.014, 0.06, 0, 0, Math.PI / 2);
  }
  box(0.004, 0.014, 0.016, D, 0.027, -0.024, -0.02);
  sideShape([[0.0, -0.032], [0.072, -0.032], [0.076, -0.042], [0.066, -0.062], [0.008, -0.062], [0.0, -0.052]],
    [[[0.008, -0.036], [0.064, -0.036], [0.06, -0.056], [0.012, -0.056]]], 0.011, tanPoly);
  box(0.005, 0.022, 0.006, D, 0, -0.042, 0.028, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.03, 0.09);
  gripTilt.rotation.x = -0.34;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.024, 0.0], [0.028, -0.04], [0.026, -0.1], [0.018, -0.108], [-0.016, -0.108], [-0.02, -0.075], [-0.027, -0.062], [-0.02, -0.05], [-0.024, -0.02]
  ], [], 0.032, tanPoly, 0, gripTilt, 0.006);
  for (let i = 0; i < 7; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0335, 0.002, 0.032), tanDark);
    r.position.set(0, -0.03 - i * 0.01, 0.003);
    gripTilt.add(r);
  }

  // ---- 20발 상자 탄창 (일자, 홈) ----
  const magMesh = new THREE.Group();
  box(0.034, 0.12, 0.074, tanPoly, 0, -0.06, 0, 0, magMesh);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) box(0.002, 0.09, 0.006, tanDark, sx * 0.0175, -0.062, -0.022 + i * 0.022, 0, magMesh);
  box(0.038, 0.012, 0.078, tanDark, 0, -0.122, 0.0, 0, magMesh);
  magMesh.rotation.x = 0.06;
  const magRestPos = { x: 0, y: -0.034, z: -0.068 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 탄색 수직 손잡이 ----
  const vgrip = buildVerticalGrip(tanPoly, tanDark);
  vgrip.position.set(0, -0.034, fz + 0.06);
  group.add(vgrip);

  // ---- 총열 + 탄색 소음기 ----
  cylZ(0.0095, 0.0095, 0.035, D, 0, axisY, fz - 0.016, 12);
  cylZ(0.022, 0.022, 0.024, tanDark, 0, axisY, fz - 0.045, 20);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(new THREE.BoxGeometry(0.0022, 0.0022, 0.022), tan, Math.cos(a) * 0.0222, axisY + Math.sin(a) * 0.0222, fz - 0.045);
  }
  cylZ(0.0215, 0.0215, 0.17, tan, 0, axisY, fz - 0.142, 22);
  cylZ(0.019, 0.0215, 0.01, tanDark, 0, axisY, fz - 0.232, 22);
  const muzzleZ = fz - 0.24;

  // ---- 접이식 개머리판 ----
  box(0.034, 0.05, 0.022, D, 0, 0.012, 0.142); // 접철 힌지
  add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.04, 10), Mt, 0, 0.032, 0.142, 0, 0, Math.PI / 2);
  sideShape([
    [0.152, 0.036], [0.34, 0.032], [0.43, 0.022], [0.452, 0.012], [0.452, -0.118], [0.432, -0.124], [0.4, -0.09], [0.32, -0.052], [0.2, -0.036], [0.152, -0.03]
  ], [[[0.38, -0.02], [0.408, -0.02], [0.408, -0.044], [0.38, -0.044]]], 0.042, tanPoly, 0, group, 0.008);
  box(0.044, 0.02, 0.15, tanPoly, 0, 0.044, 0.31); // 볼받침
  for (let i = 0; i < 6; i++) box(0.043, 0.003, 0.006, tanDark, 0, -0.1 + i * 0.002, 0.42 - i * 0.008); // 아래 미끄럼 홈
  box(0.044, 0.14, 0.012, mats.rubber || D, 0, -0.053, 0.458);
  box(0.012, 0.014, 0.024, D, 0, -0.04, 0.22); // 길이 조절 버튼

  // ---- 탄색 EOTech ----
  const holo = buildHoloSight(D, Mt, 0xa08b68);
  holo.position.set(0, 0.1, 0.0);
  group.add(holo);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// HK416 A5 (탄색, 사진 참고)
//  긴 슬림 HKey 총열덮개(긴 홈 · 위 레일 일체 · 앞쪽 QD 소켓) · 짧게 드러난 총열 + 소염기
//  탄색 상·하부(플랫탑 레일 · 양손 조작 레버 · 넓은 탄창 삽입구) · 인체공학 손잡이
//  어두운 강철 탄창(휜 STANAG) · HK 슬림 신축식 개머리판(갈비 홈 · 기울어진 윗면)
// ---------------------------------------------------------------------
function buildHK416(group, mats) {
  const tan = new THREE.MeshStandardMaterial({ color: 0xa38d68, roughness: 0.6, metalness: 0.25 });
  const tanDark = new THREE.MeshStandardMaterial({ color: 0x8a7556, roughness: 0.65, metalness: 0.2 });
  const tanPoly = new THREE.MeshStandardMaterial({ color: 0xb19c78, roughness: 0.78, metalness: 0.05 });
  const D = mats.dark;
  const Mt = mats.matte;
  const port = mats.port;
  const magSteel = new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.4, metalness: 0.8 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 상부 (플랫탑) ----
  sideShape([[-0.13, -0.002], [-0.13, 0.03], [-0.12, 0.04], [0.118, 0.04], [0.128, 0.03], [0.128, -0.002]], [], 0.05, tan);
  box(0.003, 0.016, 0.07, tanDark, 0.0262, 0.016, -0.005); // 배출구 덮개
  sideShape([[0.06, 0.008], [0.082, 0.008], [0.09, 0.03], [0.07, 0.036], [0.06, 0.03]], [], 0.01, tan, 0.03);
  cylZ(0.0075, 0.0075, 0.028, tanDark, 0.03, 0.03, 0.1, 12);
  // T자 장전손잡이
  const chargingHandle = new THREE.Group();
  const chBar = new THREE.Mesh(softBox(0.05, 0.008, 0.012), D);
  const chStem = new THREE.Mesh(softBox(0.012, 0.007, 0.03), D);
  chStem.position.z = -0.015;
  chargingHandle.add(chBar, chStem);
  const handleRestZ = 0.134;
  chargingHandle.position.set(0, 0.034, handleRestZ);
  group.add(chargingHandle);

  // ---- 하부 (넓게 벌어진 탄창 삽입구 · 양손 레버) ----
  sideShape([
    [-0.112, -0.002], [0.13, -0.002], [0.13, -0.03], [0.07, -0.03], [0.05, -0.034], [-0.025, -0.034], [-0.03, -0.058], [-0.115, -0.058], [-0.12, -0.03]
  ], [], 0.05, tan);
  for (const sx of [-1, 1]) {
    box(0.004, 0.006, 0.024, D, sx * 0.028, -0.012, 0.06, 0.3); // 조정간 (양쪽)
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10), D, sx * 0.027, -0.012, 0.07, 0, 0, Math.PI / 2);
    box(0.004, 0.012, 0.016, D, sx * 0.027, -0.02, -0.022); // 탄창 멈치 (양쪽)
  }
  box(0.004, 0.02, 0.014, D, -0.027, -0.006, -0.035); // 노리쇠 멈치
  for (const z of [-0.11, 0.11]) add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.056, 8), D, 0, 0.0, z, 0, 0, Math.PI / 2);
  // 방아쇠울 (아래로 넓은 겨울용) + 방아쇠
  sideShape([[0.0, -0.03], [0.078, -0.03], [0.082, -0.04], [0.072, -0.062], [0.008, -0.062], [0.0, -0.05]],
    [[[0.008, -0.034], [0.07, -0.034], [0.066, -0.056], [0.012, -0.056]]], 0.011, tan);
  box(0.005, 0.022, 0.006, D, 0, -0.04, 0.03, 0.25);
  // 인체공학 손잡이 (손바닥 부풀림 + 뒤쪽 돌기)
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.028, 0.096);
  gripTilt.rotation.x = -0.34;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.024, 0.0], [0.03, -0.012], [0.029, -0.05], [0.032, -0.085], [0.028, -0.104], [0.012, -0.112], [-0.016, -0.11], [-0.022, -0.085], [-0.02, -0.04], [-0.025, -0.02]
  ], [], 0.034, tanPoly, 0, gripTilt, 0.007);
  for (const sx of [-1, 1]) {
    const pnl = new THREE.Mesh(softBox(0.002, 0.06, 0.03), tanDark);
    pnl.position.set(sx * 0.0175, -0.058, 0.004);
    gripTilt.add(pnl);
  }

  // ---- 어두운 강철 탄창 ----
  const magMesh = new THREE.Group();
  const fr = [];
  const bk = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const a = 0.34 * t * t;
    const cy = -0.17 * t;
    const cz = -Math.sin(a) * 0.085 * t;
    fr.push([cz - 0.031 * Math.cos(a), cy - 0.031 * Math.sin(a) * 0.6]);
    bk.push([cz + 0.031 * Math.cos(a), cy + 0.031 * Math.sin(a) * 0.6]);
  }
  sideShape([...fr, ...bk.reverse()], [], 0.028, magSteel, 0, magMesh);
  for (const sx of [-1, 1]) for (const dz of [-0.012, 0.012]) add(softBox(0.002, 0.11, 0.006), magSteel, sx * 0.0145, -0.075, dz - 0.008, 0.12, 0, 0, magMesh);
  box(0.032, 0.01, 0.068, D, 0, -0.174, -0.03, -0.2, magMesh);
  const magRestPos = { x: 0, y: -0.03, z: -0.074 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 위 레일 (상부 ~ 총열덮개 끝까지 이어짐) ----
  const hgZ0 = -0.13;
  const hgLen = 0.32;
  box(0.024, 0.008, 0.25 + hgLen, D, 0, 0.044, (0.12 + hgZ0 - hgLen) / 2);
  for (let i = 0; i < 40; i++) box(0.026, 0.004, 0.006, tanDark, 0, 0.05, 0.115 - i * 0.0137);

  // ---- 슬림 HKey 총열덮개 (팔각 단면 + 긴 홈) ----
  const hgC = hgZ0 - hgLen / 2;
  const hg = add(new THREE.CylinderGeometry(0.03, 0.03, hgLen, 8), tan, 0, axisY + 0.002, hgC, Math.PI / 2, Math.PI / 8, 0);
  hg.scale.set(1, 1, 1.08);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = hgZ0 - 0.03 - i * 0.032;
      box(0.003, 0.008, 0.022, port, sx * 0.03, axisY + 0.006, z);
      box(0.003, 0.008, 0.022, port, sx * 0.024, axisY - 0.016, z);
    }
    add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 10), D, sx * 0.031, axisY + 0.002, hgZ0 - hgLen + 0.03, 0, 0, Math.PI / 2); // QD 소켓
  }
  for (let i = 0; i < 6; i++) box(0.012, 0.003, 0.024, port, 0, axisY - 0.026, hgZ0 - 0.04 - i * 0.045);
  cylZ(0.028, 0.03, 0.01, D, 0, axisY + 0.002, hgZ0 - hgLen - 0.004, 8); // 앞 끝 마감
  box(0.054, 0.05, 0.012, tanDark, 0, axisY + 0.004, hgZ0 - 0.002); // 결합부

  // ---- 짧게 드러난 총열 + 소염기 ----
  cylZ(0.0085, 0.0085, 0.03, D, 0, axisY, hgZ0 - hgLen - 0.022, 12);
  cylZ(0.0105, 0.0105, 0.036, D, 0, axisY, hgZ0 - hgLen - 0.052, 14);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const slot = add(new THREE.BoxGeometry(0.003, 0.003, 0.022), port, Math.cos(a) * 0.0104, axisY + Math.sin(a) * 0.0104, hgZ0 - hgLen - 0.055);
    slot.rotation.z = a;
  }
  const muzzleZ = hgZ0 - hgLen - 0.072;

  // ---- 버퍼튜브 + HK 슬림 신축식 개머리판 ----
  cylZ(0.0145, 0.0145, 0.16, D, 0, 0.012, 0.21, 16);
  box(0.03, 0.03, 0.014, D, 0, 0.012, 0.135);
  sideShape([
    [0.2, 0.03], [0.33, 0.046], [0.37, 0.05], [0.38, 0.042], [0.382, -0.08], [0.37, -0.086], [0.34, -0.07], [0.27, -0.03], [0.2, -0.014]
  ], [], 0.042, tanPoly, 0, group, 0.008);
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) box(0.0015, 0.004, 0.08 - i * 0.008, tanDark, sx * 0.0212, 0.03 - i * 0.012, 0.31 + i * 0.004);
  box(0.044, 0.124, 0.012, mats.rubber || D, 0, -0.018, 0.384);
  box(0.012, 0.012, 0.05, tanDark, 0, -0.02, 0.23, 0.25);

  // ---- 위 레일에 도트사이트 ----
  addRoundRedDotOptic(group, 0.092, -0.03, false, D, mats.glass, Mt);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// AKM (사진 참고)
//  경사형 총구 보정기 · 가늠쇠 탑(보호 귀) · 청소봉 · 가스 블록 + 착검 돌기
//  나무 하부 총열덮개(손가락 홈) + 나무 상부 덮개(가스관) · 가늠자 블록
//  프레스 리시버(홈 파인 덮개 · 리벳 · 긴 안전레버 · 장전손잡이) · AK 방아쇠울
//  갈색 베이클라이트 손잡이(체크 무늬) · 휜 강철 탄창(세로 홈) · 나무 개머리판 + 뒤판 · 멜빵 고리
// ---------------------------------------------------------------------
function buildAKM(group, mats, opt = {}) {
  const rpk = !!opt.rpk; // RPK: 긴 중총열 · 총구 앞 양각대 · 75발 드럼 · 클럽풋 개머리판
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  // 적갈색 합판 나무 (니스 광택) · 짙은 결 · 베이클라이트 손잡이
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a3216, roughness: 0.36, metalness: 0.06 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x4a1a08, roughness: 0.5, metalness: 0.05 });
  const woodGrain = new THREE.MeshStandardMaterial({ color: 0x5c230c, roughness: 0.45, metalness: 0.05 });
  const bakelite = new THREE.MeshStandardMaterial({ color: 0x5e2410, roughness: 0.3, metalness: 0.12 });
  const magSteel = new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.45, metalness: 0.75 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.014;

  // ---- 프레스 리시버 ----
  sideShape([[-0.15, -0.032], [-0.15, 0.03], [0.125, 0.03], [0.14, 0.022], [0.14, -0.032]], [], 0.05, D);
  // 홈 파인 덮개 (위가 둥근 판 + 뒤쪽 계단 + 세로 홈)
  const cover = add(new THREE.CylinderGeometry(0.0245, 0.0245, 0.25, 16, 1, false, -Math.PI / 2, Math.PI), D, 0, 0.03, 0.002, Math.PI / 2, 0, 0);
  cover.scale.set(1, 1, 0.42);
  box(0.044, 0.008, 0.018, D, 0, 0.034, 0.128);
  for (const sx of [-1, 1]) box(0.002, 0.004, 0.2, port, sx * 0.016, 0.038, 0.0);
  // 옆면 리벳 · 프레스 자국
  for (const sx of [-1, 1]) {
    for (const [y, z] of [[-0.018, -0.13], [-0.018, -0.1], [0.012, -0.12], [-0.018, 0.06], [-0.018, 0.1], [0.012, 0.11], [-0.002, -0.02]]) {
      add(new THREE.CylinderGeometry(0.0028, 0.0028, 0.003, 8), Mt, sx * 0.0255, y, z, 0, 0, Math.PI / 2);
    }
    box(0.002, 0.008, 0.022, port, sx * 0.0255, -0.02, -0.06);
  }
  box(0.003, 0.016, 0.07, port, 0.0258, 0.014, -0.03); // 배출구
  // AKM 특징: 탄창 위 타원형 눌린 자국(딤플) · 앞뒤 트러니언 판 · 리벳 줄
  for (const sx of [-1, 1]) {
    const dimple = add(new THREE.CylinderGeometry(0.0075, 0.0075, 0.002, 16), port, sx * 0.0252, -0.012, -0.075, 0, 0, Math.PI / 2);
    dimple.scale.set(1, 1, 1.9);
    dimple.material = new THREE.MeshStandardMaterial({ color: 0x0e1013, roughness: 0.5, metalness: 0.7 });
    box(0.002, 0.05, 0.03, Mt, sx * 0.0255, -0.004, -0.135); // 앞 트러니언
    box(0.002, 0.05, 0.02, Mt, sx * 0.0255, -0.004, 0.125); // 뒤 트러니언
    for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.003, 8), Mt, sx * 0.0262, -0.024 + i * 0.012, -0.142, 0, 0, Math.PI / 2);
    for (let i = 0; i < 2; i++) add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.003, 8), Mt, sx * 0.0262, -0.02 + i * 0.016, 0.128, 0, 0, Math.PI / 2);
  }
  box(0.002, 0.004, 0.24, port, -0.0258, 0.02, 0.0); // 왼쪽 위 가이드 홈
  // 긴 안전레버 (오른쪽, 비스듬히)
  const safety = add(softBox(0.003, 0.012, 0.11), Mt, 0.0275, 0.005, 0.03);
  safety.rotation.x = -0.18;
  box(0.006, 0.012, 0.014, Mt, 0.029, -0.008, 0.085);
  const tab = add(softBox(0.004, 0.006, 0.016), Mt, 0.03, -0.016, 0.088); // 조정간 손가락 걸이
  tab.rotation.x = -0.4;
  for (let i = 0; i < 2; i++) box(0.0015, 0.002, 0.018, port, 0.0262, -0.006 - i * 0.012, 0.06); // 조정간 표시 (AB/OD)
  // 장전손잡이 (오른쪽, 앞뒤로)
  const chargingHandle = new THREE.Group();
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0055, 0.022, 10), Mt);
  knob.rotation.z = Math.PI / 2;
  knob.position.set(0.034, 0, 0);
  const bar = new THREE.Mesh(softBox(0.008, 0.008, 0.03), Mt);
  bar.position.set(0.026, 0, 0.01);
  chargingHandle.add(knob, bar);
  const handleRestZ = -0.03;
  chargingHandle.position.set(0, 0.018, handleRestZ);
  group.add(chargingHandle);
  // 가늠자 블록 + 가늠자 판 (리시버 앞 위)
  box(0.028, 0.022, 0.05, D, 0, 0.04, -0.15);
  const leaf = add(softBox(0.02, 0.004, 0.06), Mt, 0, 0.054, -0.15);
  leaf.rotation.x = 0.05;
  // 가늠자 판: 가운데 U자 홈 — 홈 바닥(y 0.0655) 위로 가늠쇠 기둥 끝(0.069)이 보임
  {
    const ns = new THREE.Shape();
    ns.moveTo(-0.01, 0.0);
    ns.lineTo(0.01, 0.0);
    ns.lineTo(0.01, 0.015);
    ns.lineTo(0.0028, 0.015);
    ns.lineTo(0.0028, 0.0115);
    ns.absarc(0, 0.0115, 0.0028, 0, Math.PI, true);
    ns.lineTo(-0.0028, 0.015);
    ns.lineTo(-0.01, 0.015);
    ns.closePath();
    add(new THREE.ExtrudeGeometry(ns, { depth: 0.004, bevelEnabled: false, curveSegments: 10 }), Mt, 0, 0.0565, -0.127).userData.optic = true; // 조준 구멍: 두께 압축 제외
  }
  box(0.024, 0.008, 0.012, D, 0, 0.058, -0.14); // 거리 조절 슬라이더
  for (let i = 0; i < 6; i++) box(0.0205, 0.001, 0.0015, Mt, 0, 0.0565, -0.17 + i * 0.008); // 거리 눈금

  // ---- AK 방아쇠울 · 방아쇠 · 탄창 멈치 ----
  sideShape([[0.018, -0.032], [0.1, -0.032], [0.1, -0.038], [0.088, -0.064], [0.026, -0.064], [0.018, -0.05]],
    [[[0.028, -0.036], [0.092, -0.036], [0.082, -0.058], [0.03, -0.058]]], 0.012, D);
  box(0.005, 0.024, 0.007, Mt, 0, -0.045, 0.052, 0.25);
  box(0.008, 0.016, 0.012, Mt, 0, -0.04, 0.008);

  // ---- 베이클라이트 손잡이 (체크 무늬) ----
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.03, 0.118);
  gripTilt.rotation.x = -0.32;
  group.add(gripTilt);
  sideShape([[-0.02, 0.0], [0.022, 0.0], [0.026, -0.05], [0.026, -0.1], [0.02, -0.11], [-0.018, -0.11], [-0.022, -0.06]], [], 0.032, bakelite, 0, gripTilt);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.006, 0.006), woodDark);
        d.position.set(sx * 0.0165, -0.03 - i * 0.012, -0.01 + j * 0.01);
        d.rotation.x = Math.PI / 4;
        gripTilt.add(d);
      }
    }
  }

  // ---- 휜 강철 탄창 (세로 홈) / RPK 75발 드럼 ----
  const magMesh = new THREE.Group();
  if (rpk) {
    const R = 0.082;
    const T = 0.05;
    const cz = -0.035;
    const cyD = -0.115;
    // 급탄 목 (리시버 탄창 구멍으로 들어감)
    const neck = add(softBox(0.03, 0.06, 0.05), magSteel, 0, -0.02, -0.004, 0, 0, 0, magMesh);
    neck.rotation.x = -0.25;
    // 드럼 몸체 — 90° 돌려 둥근 면이 앞(총구 방향)을 향함 (사진 참고)
    const dg = new THREE.Group();
    dg.position.z = cz;
    dg.rotation.y = Math.PI / 2;
    magMesh.add(dg);
    add(new THREE.CylinderGeometry(R, R, T, 32), D, 0, cyD, 0, 0, 0, Math.PI / 2, dg);
    // 둘레 세로 골 (사진처럼 촘촘한 홈)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const rib = add(new THREE.BoxGeometry(T * 0.86, 0.006, 0.006), Mt, 0, cyD + Math.sin(a) * (R + 0.001), Math.cos(a) * (R + 0.001), a, 0, 0, dg);
      rib.userData.rib = 1;
    }
    // 양면: 테두리 링 + 동심 홈 + 가운데 감는 손잡이 축
    for (const sx of [-1, 1]) {
      add(new THREE.TorusGeometry(R - 0.004, 0.004, 6, 32), Mt, sx * (T / 2), cyD, 0, 0, Math.PI / 2, 0, dg);
      add(new THREE.TorusGeometry(R * 0.62, 0.0025, 6, 28), port, sx * (T / 2 + 0.001), cyD, 0, 0, Math.PI / 2, 0, dg);
      add(new THREE.TorusGeometry(R * 0.32, 0.0025, 6, 20), port, sx * (T / 2 + 0.001), cyD, 0, 0, Math.PI / 2, 0, dg);
    }
    add(new THREE.CylinderGeometry(0.014, 0.014, T + 0.014, 14), magSteel, 0, cyD, 0, 0, 0, Math.PI / 2, dg);
    add(softBox(0.006, 0.05, 0.01), magSteel, -(T / 2 + 0.01), cyD, 0, 0, 0, 0, dg); // 와인딩 레버
    const magRestPos = { x: 0, y: -0.028, z: -0.07 };
    magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
    group.add(magMesh);
    var drumRest = magRestPos;
  } else {
  const fr = [];
  const bk = [];
  const mLen = 0.2;
  const mW = 0.064;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const a = 0.6 * t * t;
    const cy = -mLen * t;
    const cz = -Math.sin(a) * mLen * 0.55 * t;
    fr.push([cz - (mW / 2) * Math.cos(a), cy - (mW / 2) * Math.sin(a)]);
    bk.push([cz + (mW / 2) * Math.cos(a), cy + (mW / 2) * Math.sin(a)]);
  }
  sideShape([...fr, ...bk.reverse()], [], 0.03, magSteel, 0, magMesh);
  // 세로 홈 (휜 몸체를 따라 4줄)
  for (const sx of [-1, 1]) {
    for (let r = 0; r < 4; r++) {
      const off = -0.018 + r * 0.012;
      for (let k = 0; k < 6; k++) {
        const t0 = 0.12 + k * 0.13;
        const a = 0.6 * t0 * t0;
        const cy = -mLen * t0;
        const cz = -Math.sin(a) * mLen * 0.55 * t0 + off * Math.cos(a);
        const seg = add(new THREE.BoxGeometry(0.002, 0.026, 0.0035), D, sx * 0.0155, cy + off * Math.sin(a), cz, 0, 0, 0, magMesh);
        seg.rotation.x = a * 0.9;
      }
    }
  }
  box(0.033, 0.012, 0.066, magSteel, 0, -0.204, -0.062, -0.6, magMesh);
  var drumRest = { x: 0, y: -0.028, z: -0.07 };
  magMesh.position.set(drumRest.x, drumRest.y, drumRest.z);
  group.add(magMesh);
  }
  const magRestPos = drumRest;

  // ---- 나무 총열덮개: 하부(손가락 홈) + 상부(가스관 덮개) ----
  const hz0 = -0.155;
  sideShape([[hz0, 0.024], [hz0 - 0.2, 0.024], [hz0 - 0.205, 0.016], [hz0 - 0.205, -0.02], [hz0 - 0.15, -0.032], [hz0 - 0.1, -0.026], [hz0 - 0.05, -0.034], [hz0, -0.03]], [], 0.05, wood, 0, group, 0.008);
  box(0.054, 0.012, 0.012, D, 0, 0.0, hz0 - 0.21); // 앞 고정 쇠
  const lever = add(softBox(0.004, 0.006, 0.03), Mt, 0.028, -0.004, hz0 - 0.2); // 덮개 고정 레버
  lever.rotation.x = 0.15;
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) box(0.0012, 0.0014, 0.17, woodGrain, sx * 0.0252, 0.012 - i * 0.012, hz0 - 0.1);
  box(0.054, 0.05, 0.01, D, 0, -0.002, hz0 + 0.002); // 뒤 고정 쇠
  // 상부 덮개 (나무, 반원통 위)
  // 가스관: 나무 덮개 앞쪽으로만 드러남
  cylZ(0.0105, 0.0105, 0.11, Mt, 0, 0.046, hz0 - 0.18, 12);
  for (const z of [hz0 - 0.15, hz0 - 0.2]) box(0.003, 0.012, 0.01, port, 0.0102, 0.046, z);
  // 상부 나무 덮개 (위가 둥근 판)
  const upper = add(new THREE.CylinderGeometry(0.0175, 0.0175, 0.125, 16, 1, false, -Math.PI / 2, Math.PI), wood, 0, 0.048, hz0 - 0.065, Math.PI / 2, 0, 0);
  upper.scale.set(1, 1, 0.75);
  box(0.035, 0.016, 0.125, wood, 0, 0.042, hz0 - 0.065);
  box(0.038, 0.03, 0.01, D, 0, 0.044, hz0 - 0.004);
  for (const sx of [-1, 1]) box(0.002, 0.004, 0.08, woodDark, sx * 0.0176, 0.044, hz0 - 0.065);

  // ---- 가스 블록 · 총열 · 청소봉 · 가늠쇠 · 보정기 ----
  const gbZ = hz0 - 0.235;
  sideShape([[gbZ + 0.02, axisY - 0.012], [gbZ - 0.018, axisY - 0.012], [gbZ - 0.026, axisY + 0.01], [gbZ - 0.02, 0.054], [gbZ + 0.03, 0.054], [gbZ + 0.03, 0.036], [gbZ + 0.012, 0.03]], [], 0.026, D);
  box(0.01, 0.014, 0.022, D, 0, axisY - 0.018, gbZ); // 착검 돌기
  const bEnd = rpk ? -0.82 : -0.57; // 총열 끝 (가늠쇠 위치 기준)
  cylZ(rpk ? 0.0108 : 0.0092, rpk ? 0.0108 : 0.0092, -0.15 - bEnd + 0.02, Mt, 0, axisY, (-0.15 + bEnd - 0.02) / 2, 12);
  cylZ(0.0028, 0.0028, rpk ? 0.5 : 0.3, Mt, 0, axisY - 0.018, rpk ? -0.6 : -0.5, 8); // 청소봉
  const fsZ = bEnd - 0.01;
  box(0.022, 0.024, 0.026, D, 0, axisY, fsZ);
  sideShape([[fsZ - 0.012, axisY + 0.01], [fsZ + 0.012, axisY + 0.01], [fsZ + 0.008, axisY + 0.04], [fsZ - 0.008, axisY + 0.04]], [], 0.014, D);
  for (const sx of [-1, 1]) box(0.003, 0.03, 0.014, D, sx * 0.0085, axisY + 0.052, fsZ);
  box(0.003, 0.018, 0.003, Mt, 0, axisY + 0.046, fsZ);
  box(0.008, 0.01, 0.012, D, 0, axisY - 0.02, fsZ + 0.006); // 청소봉 고정
  let muzzleZ;
  if (rpk) {
    // 나사 보호캡 (원통) + 총구 앞 양각대
    cylZ(0.0118, 0.0118, 0.03, D, 0, axisY, fsZ - 0.03, 14);
    cylZ(0.0108, 0.0118, 0.006, Mt, 0, axisY, fsZ - 0.047, 14);
    muzzleZ = fsZ - 0.05;
    const bpZ = fsZ + 0.05;
    box(0.03, 0.026, 0.026, D, 0, axisY - 0.004, bpZ); // 양각대 클램프
    for (const sx of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.012, axisY - 0.016, bpZ);
      leg.rotation.set(0.12, 0, sx * 0.26); // 옆으로 벌어지고 살짝 앞으로 기운 양각대
      const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.005, 0.24, 8), D);
      l1.position.y = -0.12;
      const foot = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.02, 8), D);
      foot.position.y = -0.248;
      foot.rotation.x = Math.PI;
      const plate = new THREE.Mesh(softBox(0.022, 0.004, 0.012), D);
      plate.position.y = -0.225;
      leg.add(l1, foot, plate);
      group.add(leg);
    }
  } else {
    // 경사형 총구 보정기 (앞이 비스듬히 잘린 모양)
    cylZ(0.0115, 0.0115, 0.04, D, 0, axisY, -0.625, 14);
    const slant = add(new THREE.CylinderGeometry(0.0115, 0.0115, 0.016, 14), D, 0, axisY + 0.003, -0.648, Math.PI / 2 + 0.5, 0, 0);
    slant.scale.set(1, 1, 0.7);
    muzzleZ = -0.66;
  }

  // ---- 나무 개머리판 + 뒤판 + 멜빵 고리 ----
  if (rpk) {
    // 클럽풋(club foot) 개머리판: 아래로 깊게 떨어지고 뒤꿈치 앞이 오목
    sideShape([
      [0.135, 0.026], [0.44, 0.02], [0.452, 0.016], [0.455, -0.13], [0.44, -0.136], [0.37, -0.132], [0.355, -0.115], [0.35, -0.092], [0.33, -0.08], [0.135, -0.032]
    ], [], 0.046, wood, 0, group, 0.009);
    for (const sx of [-1, 1]) box(0.002, 0.004, 0.24, woodDark, sx * 0.0232, -0.004, 0.3);
  } else {
  sideShape([
    [0.135, 0.026], [0.44, 0.02], [0.452, 0.016], [0.455, -0.112], [0.44, -0.116], [0.3, -0.07], [0.135, -0.032]
  ], [], 0.044, wood, 0, group, 0.009);
  }
  // 나무 결 (개머리판 옆면)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const g = add(softBox(0.0012, 0.0016, 0.22 - i * 0.03), woodGrain, sx * 0.0232, 0.006 - i * 0.015, 0.3 + i * 0.012);
      g.rotation.x = -0.1 - i * 0.04;
    }
  }
  if (rpk) box(0.05, 0.152, 0.01, D, 0, -0.057, 0.459); else box(0.048, 0.134, 0.01, D, 0, -0.048, 0.459);
  box(0.03, 0.05, 0.012, D, 0, 0.0, 0.135); // 리시버 결합
  add(new THREE.TorusGeometry(0.009, 0.002, 6, 12), Mt, -0.022, -0.1, 0.42, 0, 0, Math.PI / 2);
  add(new THREE.TorusGeometry(0.008, 0.0018, 6, 12), Mt, -0.012, axisY - 0.006, gbZ - 0.012, 0, 0, Math.PI / 2);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// M16A2 (사진 참고)
//  운반 손잡이(뒤쪽 가늠자 일체) · 길고 둥근 홈 총열덮개 + 델타링 · 긴 총열 · 삼각 가늠쇠 · A2 소염기
//  하부 · A2 손잡이 · 회색 알루미늄 STANAG 탄창 · 고정식 A2 개머리판(뒤판 · 멜빵 고리)
//  ACOG 는 운반 손잡이 위에 손잡이용 마운트로 얹음
// ---------------------------------------------------------------------
function buildM16A2(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 상부 + 운반 손잡이 ----
  sideShape([[-0.13, -0.002], [-0.13, 0.03], [-0.12, 0.04], [0.118, 0.04], [0.128, 0.03], [0.128, -0.002]], [], 0.05, D);
  // 손잡이: 앞다리 · 위 막대 · 뒤 가늠자 블록 (가운데 창이 뚫린 측면 윤곽)
  sideShape([
    [-0.085, 0.04], [-0.07, 0.04], [-0.058, 0.072], [0.07, 0.072], [0.075, 0.04], [0.118, 0.04], [0.118, 0.06], [0.11, 0.092], [-0.06, 0.092], [-0.08, 0.075]
  ], [[[-0.048, 0.046], [0.066, 0.046], [0.062, 0.066], [-0.044, 0.066]]], 0.022, D);
  // 뒤 가늠자: 구멍 가늠자 + 편차 드럼 + 고저 드럼
  box(0.012, 0.016, 0.008, D, 0, 0.098, 0.1);
  add(new THREE.TorusGeometry(0.0035, 0.0014, 6, 10), Mt, 0, 0.1, 0.104);
  add(new THREE.CylinderGeometry(0.007, 0.007, 0.006, 14), Mt, 0.014, 0.096, 0.1, 0, 0, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 18), Mt, 0, 0.056, 0.098);
  // 손잡이 위 홈
  box(0.008, 0.003, 0.11, port, 0, 0.0925, 0.02);
  // 배출구 덮개 · 탄피 막이 · 전진기
  box(0.003, 0.016, 0.07, D, 0.0262, 0.016, -0.005);
  sideShape([[0.06, 0.008], [0.082, 0.008], [0.09, 0.03], [0.07, 0.036], [0.06, 0.03]], [], 0.01, D, 0.03);
  cylZ(0.0075, 0.0075, 0.028, Mt, 0.03, 0.03, 0.1, 12);
  // T자 장전손잡이 (손잡이 밑, 뒤로 당겨짐)
  const chargingHandle = new THREE.Group();
  const chBar = new THREE.Mesh(softBox(0.05, 0.008, 0.012), Mt);
  const chStem = new THREE.Mesh(softBox(0.012, 0.007, 0.03), Mt);
  chStem.position.z = -0.015;
  chargingHandle.add(chBar, chStem);
  const handleRestZ = 0.134;
  chargingHandle.position.set(0, 0.034, handleRestZ);
  group.add(chargingHandle);

  // ---- 하부 ----
  sideShape([
    [-0.112, -0.002], [0.13, -0.002], [0.13, -0.03], [0.07, -0.03], [0.05, -0.034], [-0.03, -0.034], [-0.035, -0.054], [-0.11, -0.054], [-0.116, -0.03]
  ], [], 0.048, D);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12), Mt, 0.026, -0.016, -0.02, 0, 0, Math.PI / 2);
  box(0.004, 0.018, 0.012, Mt, -0.026, -0.008, -0.03);
  box(0.004, 0.006, 0.024, Mt, -0.027, -0.012, 0.06, 0.3);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10), Mt, -0.026, -0.012, 0.07, 0, 0, Math.PI / 2);
  for (const z of [-0.11, 0.11]) add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.054, 8), Mt, 0, 0.0, z, 0, 0, Math.PI / 2);
  sideShape([[0.0, -0.03], [0.075, -0.03], [0.08, -0.04], [0.07, -0.058], [0.01, -0.058], [0.0, -0.05]],
    [[[0.008, -0.034], [0.068, -0.034], [0.064, -0.053], [0.012, -0.053]]], 0.01, D);
  box(0.005, 0.022, 0.006, Mt, 0, -0.04, 0.03, 0.25);
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.028, 0.095);
  gripTilt.rotation.x = -0.38;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.022, 0.0], [0.026, -0.04], [0.024, -0.1], [0.018, -0.108], [-0.016, -0.108], [-0.02, -0.075], [-0.027, -0.062], [-0.02, -0.05], [-0.024, -0.02]
  ], [], 0.03, P, 0, gripTilt);
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0315, 0.002, 0.034), P);
    r.position.set(0, -0.03 - i * 0.011, 0.002);
    gripTilt.add(r);
  }

  // ---- 회색 알루미늄 STANAG 탄창 ----
  const magMat = mats.gray || Mt;
  const magMesh = new THREE.Group();
  const fr = [];
  const bk = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const a = 0.34 * t * t;
    const cy = -0.17 * t;
    const cz = -Math.sin(a) * 0.085 * t;
    fr.push([cz - 0.031 * Math.cos(a), cy - 0.031 * Math.sin(a) * 0.6]);
    bk.push([cz + 0.031 * Math.cos(a), cy + 0.031 * Math.sin(a) * 0.6]);
  }
  sideShape([...fr, ...bk.reverse()], [], 0.028, magMat, 0, magMesh);
  for (const sx of [-1, 1]) for (const dz of [-0.012, 0.012]) add(softBox(0.002, 0.11, 0.006), magMat, sx * 0.0145, -0.075, dz - 0.008, 0.12, 0, 0, magMesh);
  box(0.032, 0.01, 0.068, P, 0, -0.174, -0.03, -0.2, magMesh);
  const magRestPos = { x: 0, y: -0.03, z: -0.072 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 길고 둥근 홈 총열덮개 + 델타링 ----
  const hgZ0 = -0.13;
  const hgLen = 0.27;
  const hgC = hgZ0 - hgLen / 2;
  cylZ(0.034, 0.034, 0.014, D, 0, axisY, hgZ0 - 0.005, 18); // 델타링
  cylZ(0.0295, 0.027, hgLen, P, 0, axisY, hgC, 20);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = add(new THREE.BoxGeometry(0.004, 0.005, hgLen - 0.02), P, Math.cos(a) * 0.029, axisY + Math.sin(a) * 0.029, hgC);
    rib.rotation.z = a;
  }
  cylZ(0.022, 0.028, 0.012, D, 0, axisY, hgZ0 - hgLen - 0.002, 16); // 앞 마개

  // ---- 총열 · 삼각 가늠쇠 · A2 소염기 ----
  const fsbZ = hgZ0 - hgLen - 0.03;
  cylZ(0.0095, 0.0095, 0.03, Mt, 0, axisY, hgZ0 - hgLen - 0.012, 12);
  box(0.02, 0.022, 0.024, D, 0, axisY, fsbZ);
  sideShape([[fsbZ - 0.012, axisY + 0.01], [fsbZ + 0.014, axisY + 0.01], [fsbZ + 0.006, axisY + 0.05], [fsbZ - 0.006, axisY + 0.05]], [], 0.012, D);
  for (const sx of [-1, 1]) box(0.003, 0.02, 0.012, D, sx * 0.0075, axisY + 0.058, fsbZ);
  box(0.003, 0.016, 0.003, Mt, 0, axisY + 0.056, fsbZ);
  box(0.008, 0.012, 0.016, D, 0, axisY - 0.016, fsbZ + 0.004);
  add(new THREE.TorusGeometry(0.008, 0.0018, 6, 12), Mt, 0, axisY - 0.026, fsbZ + 0.004, 0, Math.PI / 2, 0);
  cylZ(0.0085, 0.0085, 0.13, Mt, 0, axisY, fsbZ - 0.078, 12);
  const fhZ = fsbZ - 0.162;
  cylZ(0.0105, 0.0105, 0.04, D, 0, axisY, fhZ, 14);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + Math.PI * 0.12; // A2: 아래쪽은 막힘
    const slot = add(new THREE.BoxGeometry(0.003, 0.003, 0.026), port, Math.cos(a) * 0.0104, axisY + Math.sin(a) * 0.0104, fhZ - 0.004);
    slot.rotation.z = a;
  }
  const muzzleZ = fhZ - 0.022;

  // ---- 고정식 A2 개머리판 ----
  box(0.03, 0.034, 0.014, D, 0, 0.012, 0.135);
  sideShape([
    [0.13, 0.034], [0.42, 0.03], [0.432, 0.026], [0.434, -0.088], [0.42, -0.092], [0.3, -0.06], [0.13, -0.03]
  ], [], 0.044, P, 0, group, 0.008);
  box(0.046, 0.124, 0.01, D, 0, -0.03, 0.437); // 뒤판
  box(0.03, 0.03, 0.002, port, 0.0001, -0.03, 0.4425); // 뒤판 덮개 홈
  add(new THREE.TorusGeometry(0.009, 0.002, 6, 12), Mt, 0, -0.098, 0.4, 0, Math.PI / 2, 0); // 멜빵 고리

  // ---- 운반 손잡이 위 ACOG ----
  addAcogMesh(group, 0.093, -0.005, D, Mt, P, mats.glass);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// M4A1 카빈 (사진 참고)
//  새장형 소염기 · 단 있는 총열 · 삼각 가늠쇠(FSB) · 네 면 레일 총열덮개
//  플랫탑 상부(위 레일 · 접이식 가늠자 · 전진기 · 배출구 덮개 · T자 장전손잡이)
//  하부(벌어진 탄창 삽입구 · 방아쇠울 · A2 권총손잡이) · 휜 STANAG 탄창(창 2개)
//  버퍼튜브 + 6단 신축식 개머리판(갈비 홈 · 조절 레버 · 멜빵 고리)
// ---------------------------------------------------------------------
function buildM4A1(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const port = mats.port;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 상부 리시버 ----
  sideShape([[-0.13, -0.002], [-0.13, 0.03], [-0.12, 0.04], [0.118, 0.04], [0.128, 0.03], [0.128, -0.002]], [], 0.05, D);
  // 위 레일 + 이빨
  box(0.024, 0.008, 0.235, D, 0, 0.044, -0.005);
  for (let i = 0; i < 17; i++) box(0.026, 0.004, 0.006, Mt, 0, 0.05, -0.115 + i * 0.0135);
  // 배출구 덮개 (오른쪽) · 탄피 막이 · 전진기
  box(0.003, 0.016, 0.07, D, 0.0262, 0.016, -0.005);
  box(0.002, 0.003, 0.068, Mt, 0.0275, 0.022, -0.005);
  const defl = [[0.06, 0.008], [0.082, 0.008], [0.09, 0.03], [0.07, 0.036], [0.06, 0.03]];
  sideShape(defl, [], 0.01, D, 0.03);
  cylZ(0.0075, 0.0075, 0.028, Mt, 0.03, 0.03, 0.1, 12);
  // (뒤 접이식 가늠자 제거)
  // T자 장전손잡이 (뒤로 당겨지는 부분)
  const chargingHandle = new THREE.Group();
  const chBar = new THREE.Mesh(softBox(0.05, 0.008, 0.012), Mt);
  const chStem = new THREE.Mesh(softBox(0.012, 0.007, 0.03), Mt);
  chStem.position.z = -0.015;
  chargingHandle.add(chBar, chStem);
  const handleRestZ = 0.134;
  chargingHandle.position.set(0, 0.034, handleRestZ);
  group.add(chargingHandle);

  // ---- 하부 리시버 (탄창 삽입구가 아래로 벌어짐) ----
  sideShape([
    [-0.112, -0.002], [0.13, -0.002], [0.13, -0.03], [0.07, -0.03], [0.05, -0.034], [-0.03, -0.034], [-0.035, -0.054], [-0.11, -0.054], [-0.116, -0.03]
  ], [], 0.048, D);
  // 탄창 멈치(오른쪽) · 노리쇠 멈치(왼쪽) · 조정간(왼쪽) · 분해 핀
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12), Mt, 0.026, -0.016, -0.02, 0, 0, Math.PI / 2);
  box(0.004, 0.018, 0.012, Mt, -0.026, -0.008, -0.03);
  box(0.004, 0.006, 0.024, Mt, -0.027, -0.012, 0.06, 0.3);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10), Mt, -0.026, -0.012, 0.07, 0, 0, Math.PI / 2);
  for (const z of [-0.11, 0.11]) add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.054, 8), Mt, 0, 0.0, z, 0, 0, Math.PI / 2);
  // 방아쇠울 + 방아쇠
  sideShape([[0.0, -0.03], [0.075, -0.03], [0.08, -0.04], [0.07, -0.058], [0.01, -0.058], [0.0, -0.05]],
    [[[0.008, -0.034], [0.068, -0.034], [0.064, -0.053], [0.012, -0.053]]], 0.01, D);
  box(0.005, 0.022, 0.006, Mt, 0, -0.04, 0.03, 0.25);
  // A2 권총손잡이 (손가락 돌기 + 미끄럼 방지 격자)
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.028, 0.095);
  gripTilt.rotation.x = -0.38;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.022, 0.0], [0.026, -0.04], [0.024, -0.1], [0.018, -0.108], [-0.016, -0.108], [-0.02, -0.075], [-0.027, -0.062], [-0.02, -0.05], [-0.024, -0.02]
  ], [], 0.03, P, 0, gripTilt);
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0315, 0.002, 0.034), P);
    r.position.set(0, -0.03 - i * 0.011, 0.002);
    gripTilt.add(r);
  }

  // ---- PMAG 폴리머 탄창 (덜 휨 · 잔탄 확인 창 · 아래 미끄럼 방지 격자 · 넓은 바닥판) ----
  const magMesh = new THREE.Group();
  const magPts = [];
  const steps = 10;
  const len = 0.168;
  const wM = 0.062;
  const curve = 0.22;
  const fr = [];
  const bk = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = curve * t * t;
    const cy = -len * t;
    const cz = -Math.sin(a) * len * 0.5 * t;
    fr.push([cz - (wM / 2) * Math.cos(a), cy - (wM / 2) * Math.sin(a) * 0.6]);
    bk.push([cz + (wM / 2) * Math.cos(a), cy + (wM / 2) * Math.sin(a) * 0.6]);
  }
  magPts.push(...fr, ...bk.reverse());
  sideShape(magPts, [], 0.029, P, 0, magMesh);
  const winMat = new THREE.MeshStandardMaterial({ color: 0x3a3a34, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.85 });
  for (const sx of [-1, 1]) {
    // 위쪽 테두리 턱
    add(softBox(0.002, 0.012, 0.058), P, sx * 0.0148, -0.012, 0, 0, 0, 0, magMesh);
    // 잔탄 확인 창 (세로 띠)
    add(new THREE.BoxGeometry(0.0012, 0.1, 0.008), winMat, sx * 0.0147, -0.072, 0.014, 0.1, 0, 0, magMesh);
    // 아래쪽 미끄럼 방지 격자
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      add(new THREE.BoxGeometry(0.0016, 0.005, 0.005), P, sx * 0.0153, -0.128 - r * 0.009, -0.03 + c * 0.011 + r * 0.0018, 0.18, 0, 0, magMesh);
    }
  }
  // 넓은 바닥판 (앞으로 살짝 튀어나옴)
  box(0.034, 0.012, 0.07, P, 0, -0.173, -0.026, -0.14, magMesh);
  box(0.028, 0.004, 0.06, D, 0, -0.18, -0.027, -0.14, magMesh);
  const magRestPos = { x: 0, y: -0.03, z: -0.072 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 네 면 레일 총열덮개 ----
  const hgZ0 = -0.13;
  const hgLen = 0.2;
  const hgC = hgZ0 - hgLen / 2;
  box(0.05, 0.05, hgLen, D, 0, axisY, hgC);
  box(0.054, 0.054, 0.012, D, 0, axisY, hgZ0 - 0.004); // 델타링 쪽 테두리
  for (const [x, y, w, h] of [[0, axisY + 0.029, 0.022, 0.008], [0, axisY - 0.029, 0.022, 0.008], [0.029, axisY, 0.008, 0.022], [-0.029, axisY, 0.008, 0.022]]) {
    box(w, h, hgLen - 0.01, D, x, y, hgC);
    for (let i = 0; i < 14; i++) {
      const tz = hgZ0 - 0.012 - i * 0.0132;
      if (y > axisY) box(0.024, 0.004, 0.006, Mt, x, y + 0.005, tz);
      else if (y < axisY) box(0.024, 0.004, 0.006, Mt, x, y - 0.005, tz);
      else box(0.004, 0.024, 0.006, Mt, x + Math.sign(x) * 0.005, y, tz);
    }
  }
  // 아래 레일 덮개 (뒤쪽) + 앞쪽에 수직 손잡이
  box(0.02, 0.006, 0.07, P, 0, axisY - 0.04, hgZ0 - 0.045);
  const vgrip = buildVerticalGrip(P, D);
  vgrip.position.set(0, axisY - 0.037, hgZ0 - 0.14);
  group.add(vgrip);
  // 옆 레일 갈비형 덮개 (왼쪽 전체, 오른쪽은 PEQ 뒤쪽까지)
  const coverMat = P;
  const ribCover = (sx, z0, z1) => {
    const cl = z0 - z1;
    box(0.006, 0.026, cl, coverMat, sx * 0.0345, axisY, (z0 + z1) / 2);
    for (let k = 0; k < Math.floor(cl / 0.011); k++) box(0.0035, 0.027, 0.004, coverMat, sx * 0.0385, axisY, z0 - 0.007 - k * 0.011);
  };
  ribCover(-1, hgZ0 - 0.012, hgZ0 - hgLen + 0.012);
  ribCover(1, hgZ0 - 0.012, hgZ0 - 0.1);
  // 오른쪽 레일 앞쪽 PEQ 레이저 박스
  const peqMat = new THREE.MeshStandardMaterial({ color: 0x2a2b28, roughness: 0.75, metalness: 0.1 });
  const peqZ = hgZ0 - 0.15;
  box(0.008, 0.024, 0.05, D, 0.037, axisY, peqZ); // 레일 클램프
  box(0.026, 0.038, 0.07, peqMat, 0.054, axisY + 0.004, peqZ);
  box(0.022, 0.006, 0.03, D, 0.054, axisY + 0.025, peqZ + 0.01); // 위 버튼 · 스위치
  for (const [dy, r] of [[0.011, 0.0068], [-0.006, 0.0058]]) {
    cylZ(r, r, 0.006, Mt, 0.054, axisY + 0.004 + dy, peqZ - 0.037, 14);
    cylZ(r * 0.7, r * 0.7, 0.002, mats.glass || Mt, 0.054, axisY + 0.004 + dy, peqZ - 0.041, 14);
  }
  cylZ(0.004, 0.004, 0.012, D, 0.054, axisY - 0.017, peqZ + 0.02, 10); // 리모트 단자

  // ---- 총열 · 삼각 가늠쇠 · 소염기 ----
  const fsbZ = hgZ0 - hgLen - 0.03;
  cylZ(0.0095, 0.0095, 0.05, Mt, 0, axisY, hgZ0 - hgLen - 0.01, 12);
  // FSB: 총열을 감싼 고리 + 삼각 기둥 + 보호 날개 + 가늠쇠 기둥 + 아래 착검 돌기
  box(0.02, 0.022, 0.024, D, 0, axisY, fsbZ);
  sideShape([[fsbZ - 0.012, axisY + 0.01], [fsbZ + 0.014, axisY + 0.01], [fsbZ + 0.006, axisY + 0.05], [fsbZ - 0.006, axisY + 0.05]], [], 0.012, D);
  for (const sx of [-1, 1]) box(0.003, 0.02, 0.012, D, sx * 0.0075, axisY + 0.058, fsbZ);
  box(0.003, 0.016, 0.003, Mt, 0, axisY + 0.056, fsbZ);
  box(0.008, 0.012, 0.016, D, 0, axisY - 0.016, fsbZ + 0.004);
  add(new THREE.TorusGeometry(0.008, 0.0018, 6, 12), Mt, 0, axisY - 0.026, fsbZ + 0.004, 0, Math.PI / 2, 0); // 멜빵 고리
  // 단 있는 총열 (M203 홈)
  cylZ(0.0088, 0.0088, 0.06, Mt, 0, axisY, fsbZ - 0.042, 12);
  cylZ(0.0078, 0.0078, 0.04, Mt, 0, axisY, fsbZ - 0.092, 12);
  cylZ(0.0085, 0.0085, 0.035, Mt, 0, axisY, fsbZ - 0.13, 12);
  // 새장형 소염기 (홈 5개)
  const fhZ = fsbZ - 0.165;
  cylZ(0.0105, 0.0105, 0.04, D, 0, axisY, fhZ, 14);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const slot = add(new THREE.BoxGeometry(0.003, 0.003, 0.026), port, Math.cos(a) * 0.0104, axisY + Math.sin(a) * 0.0104, fhZ - 0.004);
    slot.rotation.z = a;
  }
  const muzzleZ = fhZ - 0.022;

  // ---- 버퍼튜브 + 6단 신축식 개머리판 ----
  cylZ(0.0145, 0.0145, 0.2, D, 0, 0.012, 0.23, 16);
  for (let i = 0; i < 6; i++) box(0.006, 0.004, 0.006, Mt, 0, -0.003, 0.18 + i * 0.024);
  box(0.03, 0.03, 0.016, D, 0, 0.012, 0.136); // 캐슬 너트 · 엔드 플레이트
  sideShape([
    [0.215, 0.032], [0.35, 0.034], [0.362, 0.03], [0.364, -0.072], [0.352, -0.078], [0.33, -0.06], [0.26, -0.022], [0.215, -0.012]
  ], [], 0.04, P);
  for (let i = 0; i < 4; i++) {
    for (const sx of [-1, 1]) box(0.0015, 0.004, 0.1, port, sx * 0.0202, 0.012 - i * 0.009, 0.29 - i * 0.008);
  }
  box(0.012, 0.012, 0.05, P, 0, -0.02, 0.238, 0.25); // 조절 레버
  box(0.044, 0.112, 0.012, mats.rubber || P, 0, -0.021, 0.366); // 버트패드
  add(new THREE.TorusGeometry(0.008, 0.0018, 6, 12), Mt, 0, -0.088, 0.355, 0, Math.PI / 2, 0); // 멜빵 고리

  // ---- 위 레일에 RMR 도트사이트 ----
  addRoundRedDotOptic(group, 0.092, -0.03, false, D, mats.glass, Mt);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// VSS 빈토레즈 (사진 참고)
//  앞: 일체형 굵은 소음기(총구 쪽 가늠쇠) + 천을 감은 사각 총열덮개 + 위쪽 가늠자
//  가운데: AK식 리시버(덮개·장전손잡이·큰 안전레버) · 짧은 10발 탄창 · AK식 방아쇠울
//  뒤: 큰 구멍 두 개가 뚫린 나무 스켈레톤 개머리판(손잡이 일체) + 구멍 난 고무 버트패드
//  왼쪽 측면 레일에 PSO 조준경
// ---------------------------------------------------------------------
function buildVSS(group, mats) {
  const D = mats.dark;
  const Mt = mats.matte;
  const P = mats.black;
  const wood = new THREE.MeshStandardMaterial({ color: 0xb0743a, roughness: 0.55, metalness: 0.05 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x8a5626, roughness: 0.6, metalness: 0.05 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.98, metalness: 0 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group, bevMax = 0.004) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(bevMax, thick * 0.22);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 3, curveSegments: 6 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  // 둥근 모서리 다각형 구멍 (원을 따라 점 생성)
  const roundHole = (z0, z1, y0, y1, r = 0.012) => {
    const pts = [];
    const corners = [[z1 - r, y1 - r, 0], [z0 + r, y1 - r, Math.PI / 2], [z0 + r, y0 + r, Math.PI], [z1 - r, y0 + r, Math.PI * 1.5]];
    for (const [cz, cy, a0] of corners) {
      for (let k = 0; k <= 4; k++) {
        const a = a0 + (k / 4) * (Math.PI / 2);
        pts.push([cz + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    }
    return pts;
  };
  const axisY = 0.006;

  // ---- AK식 리시버 ----
  sideShape([[-0.145, -0.03], [-0.145, 0.03], [-0.13, 0.036], [0.1, 0.036], [0.118, 0.028], [0.118, -0.03]], [], 0.05, D);
  // 덮개 (위가 둥근 판) + 뒤쪽 계단
  const cover = add(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 16, 1, false, -Math.PI / 2, Math.PI), D, 0, 0.034, -0.015, Math.PI / 2, 0, 0);
  cover.scale.set(1, 1, 0.45);
  box(0.044, 0.01, 0.02, D, 0, 0.04, 0.1);
  // 옆면 프레스 홈 · 리벳
  for (const sx of [-1, 1]) {
    box(0.002, 0.012, 0.1, mats.port, sx * 0.0252, -0.012, -0.05);
    for (const [y, z] of [[-0.02, -0.12], [-0.02, 0.08], [0.012, 0.08], [0.012, -0.12]]) add(new THREE.CylinderGeometry(0.0025, 0.0025, 0.003, 8), Mt, sx * 0.0255, y, z, 0, 0, Math.PI / 2);
  }
  box(0.003, 0.02, 0.07, mats.port, 0.0258, 0.016, -0.03); // 탄피 배출구
  // 큰 안전 레버 (오른쪽, AK식 긴 판)
  const safety = add(softBox(0.003, 0.012, 0.085), Mt, 0.0275, 0.008, 0.02);
  safety.rotation.x = -0.12;
  box(0.006, 0.01, 0.012, Mt, 0.029, 0.0, 0.065);
  // 장전 손잡이 (오른쪽, 앞뒤로 움직임)
  const chargingHandle = new THREE.Group();
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.024, 10), Mt);
  knob.rotation.z = Math.PI / 2;
  knob.position.set(0.034, 0, 0);
  chargingHandle.add(knob);
  const handleRestZ = -0.03;
  chargingHandle.position.set(0, 0.02, handleRestZ);
  group.add(chargingHandle);

  // ---- 방아쇠울 (AK식 납작한 고리) + 방아쇠 ----
  sideShape([[0.035, -0.03], [0.1, -0.03], [0.1, -0.036], [0.088, -0.062], [0.04, -0.062], [0.035, -0.05]],
    [[[0.044, -0.034], [0.092, -0.034], [0.082, -0.056], [0.046, -0.056]]], 0.012, D);
  box(0.005, 0.024, 0.007, Mt, 0, -0.043, 0.06, 0.25);
  box(0.006, 0.01, 0.014, Mt, 0, -0.034, 0.025); // 탄창 멈치

  // ---- 짧은 10발 탄창 (홈 파인 폴리머) ----
  const magMesh = new THREE.Group();
  box(0.032, 0.1, 0.056, P, 0, -0.05, 0, 0, magMesh);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) box(0.002, 0.07, 0.004, P, sx * 0.0165, -0.055, -0.018 + i * 0.012, 0, magMesh);
  box(0.035, 0.01, 0.06, D, 0, -0.103, 0.002, 0, magMesh);
  magMesh.rotation.x = 0.1;
  const magRestPos = { x: 0, y: -0.028, z: -0.06 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 일체형 소음기 + 총열덮개 ----
  // 천을 감은 사각 총열덮개
  box(0.054, 0.056, 0.19, cloth, 0, axisY + 0.002, -0.24);
  for (let i = 0; i < 5; i++) box(0.0545, 0.0565, 0.003, P, 0, axisY + 0.002, -0.16 - i * 0.04);
  box(0.05, 0.05, 0.012, D, 0, axisY, -0.146); // 리시버 결합부
  // 소음기 본체 (굵은 원통) + 고정 링 + 앞 마개
  add(new THREE.CylinderGeometry(0.0225, 0.0225, 0.27, 22), mats.black, 0, axisY, -0.47, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0235, 0.0235, 0.03, 22), D, 0, axisY, -0.352, Math.PI / 2);
  for (const z of [-0.365, -0.5]) add(new THREE.TorusGeometry(0.0228, 0.0014, 4, 22), Mt, 0, axisY, z);
  add(new THREE.CylinderGeometry(0.019, 0.0225, 0.012, 22), D, 0, axisY, -0.611, Math.PI / 2);
  const muzzleZ = -0.62;
  // 가늠자 (덮개 앞쪽 위) · 가늠쇠 (총구 쪽 위, 보호 날개)
  box(0.02, 0.008, 0.03, D, 0, axisY + 0.034, -0.17);
  const leaf = add(softBox(0.016, 0.004, 0.034), Mt, 0, axisY + 0.04, -0.17);
  leaf.rotation.x = 0.08;
  box(0.012, 0.01, 0.014, D, 0, axisY + 0.027, -0.585);
  for (const sx of [-1, 1]) box(0.003, 0.016, 0.012, D, sx * 0.006, axisY + 0.038, -0.585);
  box(0.003, 0.014, 0.004, D, 0, axisY + 0.036, -0.585);

  // ---- 나무 스켈레톤 개머리판 (손잡이 일체, 큰 구멍 두 개) ----
  sideShape([
    [0.108, 0.034], [0.395, 0.026], [0.42, 0.018], [0.425, -0.104], [0.165, -0.122], [0.14, -0.118], [0.118, -0.095], [0.098, -0.03], [0.108, -0.03]
  ], [
    roundHole(0.16, 0.235, -0.1, -0.006, 0.014),
    roundHole(0.262, 0.392, -0.084, -0.004, 0.016)
  ], 0.034, wood, 0, group, 0.007);
  // 손잡이 쪽 어두운 나뭇결 띠 · 개머리판 금속 결합판
  box(0.0345, 0.004, 0.05, woodDark, 0, -0.06, 0.13);
  box(0.04, 0.05, 0.012, D, 0, 0.004, 0.113);
  // 구멍 난 고무 버트패드
  box(0.036, 0.13, 0.014, P, 0, -0.042, 0.432);
  for (let r = 0; r < 6; r++) {
    for (const sx of [-1, 1]) add(new THREE.CircleGeometry(0.0026, 8), mats.port, sx * 0.0182, -0.095 + r * 0.021, 0.432, 0, sx * Math.PI / 2, 0);
  }

  // ---- 왼쪽 측면 레일 + PSO 조준경 ----
  box(0.006, 0.02, 0.09, D, -0.028, 0.004, -0.02);
  addPSOMesh(group, 0.098, -0.04, D, Mt, P);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// ---------------------------------------------------------------------
// UMP45 (사진 참고): 긴 원통 소음기 · 평평한 상부 + 위 레일 · 후드형 가늠쇠 / 가늠자 블록
//  앞쪽 측면 레일 블록 + 하부 레일 수직 손잡이 · 왼쪽 앞 장전 손잡이
//  일체형 큰 방아쇠울 · 뒤로 기운 권총손잡이 · 일자형 .45 탄창(잔탄 확인창)
//  삼각 구멍이 뚫린 스켈레톤 접이식 개머리판
// ---------------------------------------------------------------------
function buildUMP45(group, mats) {
  const P = mats.black;            // 폴리머 몸체
  const D = mats.dark;             // 금속
  const Mt = mats.matte;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  // 측면 윤곽(z, y)을 X 두께로 돌출 (구멍 지원)
  const sideShape = (outer, holes, thick, mat, x = 0, parent = group) => {
    const sh = new THREE.Shape();
    sh.moveTo(-outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) sh.lineTo(-outer[i][0], outer[i][1]);
    sh.closePath();
    for (const h of holes || []) {
      const ph = new THREE.Path();
      ph.moveTo(-h[0][0], h[0][1]);
      for (let i = 1; i < h.length; i++) ph.lineTo(-h[i][0], h[i][1]);
      ph.closePath();
      sh.holes.push(ph);
    }
    const bev = Math.min(0.004, thick * 0.2);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, x, 0, 0, 0, Math.PI / 2, 0, parent);
  };
  const axisY = 0.012;

  // ---- 상부 리시버 (앞쪽이 약간 낮아지는 긴 몸체) ----
  sideShape([
    [-0.2, -0.026], [-0.2, 0.036], [-0.19, 0.044], [0.13, 0.044], [0.145, 0.036], [0.15, 0.0], [0.15, -0.026]
  ], [], 0.058, P);
  // 하부: 탄창 삽입구 ~ 손잡이 뿌리
  sideShape([
    [-0.075, -0.024], [0.13, -0.024], [0.13, -0.052], [0.085, -0.052], [0.06, -0.044], [-0.04, -0.044], [-0.075, -0.034]
  ], [], 0.052, P);
  // 몸체 옆면 패널 라인 · 각인 자리 · 탄피 배출구
  for (const sx of [-1, 1]) {
    box(0.002, 0.003, 0.32, mats.port, sx * 0.0292, 0.004, -0.03);
    box(0.002, 0.016, 0.05, D, sx * 0.0293, 0.02, 0.02);
  }
  box(0.003, 0.018, 0.06, mats.port, 0.0295, 0.026, -0.03); // 배출구 (오른쪽)
  // 위 레일 (짧은 피카티니) + 이빨
  box(0.024, 0.008, 0.17, D, 0, 0.048, 0.0);
  for (let i = 0; i < 12; i++) box(0.026, 0.004, 0.006, Mt, 0, 0.054, -0.075 + i * 0.0135);
  // 가늠쇠: 둥근 보호 후드 + 기둥
  box(0.03, 0.012, 0.028, P, 0, 0.05, -0.175);
  for (const sx of [-1, 1]) box(0.006, 0.03, 0.022, P, sx * 0.012, 0.068, -0.175);
  box(0.004, 0.02, 0.006, D, 0, 0.064, -0.175);
  // 가늠자: 회전 드럼 블록
  box(0.032, 0.02, 0.03, P, 0, 0.054, 0.128);
  add(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 12), D, 0, 0.068, 0.128, 0, 0, Math.PI / 2);

  // ---- 앞쪽 레일: 양옆 홈 블록 + 아래 레일 + 수직 손잡이 ----
  for (const sx of [-1, 1]) {
    box(0.008, 0.024, 0.09, D, sx * 0.032, 0.012, -0.135);
    for (let i = 0; i < 7; i++) box(0.01, 0.026, 0.005, Mt, sx * 0.033, 0.012, -0.172 + i * 0.012);
    for (const z of [-0.178, -0.092]) add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.004, 8), Mt, sx * 0.037, 0.012, z, 0, 0, Math.PI / 2);
  }
  box(0.024, 0.008, 0.09, D, 0, -0.03, -0.135);
  for (let i = 0; i < 6; i++) box(0.026, 0.004, 0.006, Mt, 0, -0.036, -0.17 + i * 0.013);
  // 수직 손잡이 (홈 파인 원통 + 끝 마개)
  add(new THREE.CylinderGeometry(0.012, 0.0125, 0.075, 14), P, 0, -0.075, -0.14);
  for (let i = 0; i < 6; i++) add(new THREE.TorusGeometry(0.0125, 0.0018, 4, 14), P, 0, -0.06 - i * 0.009, -0.14, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.014, 0.012, 0.01, 14), D, 0, -0.116, -0.14);
  box(0.02, 0.01, 0.03, D, 0, -0.037, -0.14);

  // ---- 장전 손잡이 (왼쪽 위 앞, 앞뒤로 움직임) ----
  const chargingHandle = new THREE.Group();
  const ch = new THREE.Mesh(softBox(0.022, 0.01, 0.014), D);
  ch.position.set(-0.04, 0, 0);
  const chStem = new THREE.Mesh(softBox(0.014, 0.007, 0.008), D);
  chStem.position.set(-0.03, 0, 0);
  chargingHandle.add(ch, chStem);
  const handleRestZ = -0.16;
  chargingHandle.position.set(0, 0.038, handleRestZ);
  group.add(chargingHandle);
  box(0.004, 0.006, 0.07, mats.port, -0.0295, 0.038, -0.13); // 장전 손잡이 홈

  // ---- 방아쇠울 (일체형 큰 고리) · 방아쇠 · 손잡이 ----
  sideShape([
    [0.01, -0.044], [0.095, -0.044], [0.1, -0.075], [0.09, -0.086], [0.02, -0.086], [0.006, -0.074]
  ], [[[0.022, -0.05], [0.086, -0.05], [0.09, -0.07], [0.082, -0.078], [0.03, -0.078], [0.02, -0.068]]], 0.016, P);
  box(0.006, 0.026, 0.008, D, 0, -0.058, 0.045, 0.2);
  // 권총손잡이: 뒤로 기울고 손가락 홈
  const gripTilt = new THREE.Group();
  gripTilt.position.set(0, -0.05, 0.112);
  gripTilt.rotation.x = -0.32;
  group.add(gripTilt);
  sideShape([
    [-0.022, 0.0], [0.024, 0.0], [0.028, -0.03], [0.026, -0.07], [0.03, -0.1], [0.024, -0.115], [-0.016, -0.115], [-0.024, -0.1], [-0.02, -0.06], [-0.026, -0.03]
  ], [], 0.032, P, 0, gripTilt);
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0335, 0.0022, 0.03), P);
    r.position.set(0, -0.03 - i * 0.012, 0.002);
    gripTilt.add(r);
  }
  // 조정간 (왼쪽) · 탄창 멈치
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 10), D, -0.03, -0.006, 0.075, 0, 0, Math.PI / 2);
  box(0.004, 0.006, 0.022, D, -0.032, -0.006, 0.086, 0.4);
  box(0.006, 0.012, 0.014, D, -0.028, -0.034, -0.03);

  // ---- 탄창: 일자형 .45 (아래가 살짝 앞으로) + 잔탄 확인창 + 바닥판 ----
  const magMesh = new THREE.Group();
  box(0.03, 0.17, 0.044, P, 0, -0.085, 0, 0, magMesh);
  for (const sx of [-1, 1]) {
    box(0.0015, 0.12, 0.006, mats.shellBrass || D, sx * 0.0152, -0.09, 0.004, 0, magMesh);
    for (let i = 0; i < 8; i++) box(0.002, 0.0025, 0.007, mats.port, sx * 0.0155, -0.04 - i * 0.015, 0.004, 0, magMesh);
  }
  box(0.034, 0.012, 0.05, D, 0, -0.172, 0.0, 0, magMesh);
  box(0.031, 0.02, 0.046, P, 0, -0.004, 0, 0, magMesh);
  magMesh.rotation.x = 0.06;
  const magRestPos = { x: 0, y: -0.03, z: -0.03 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // ---- 소음기: 긴 원통 + 앞 마개 + 뒤 결합 링 ----
  box(0.034, 0.03, 0.016, D, 0, axisY, -0.207);
  add(new THREE.CylinderGeometry(0.0235, 0.0235, 0.018, 20), D, 0, axisY, -0.22, Math.PI / 2);
  for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.0236, 0.0012, 4, 20), Mt, 0, axisY, -0.214 - i * 0.004);
  add(new THREE.CylinderGeometry(0.021, 0.021, 0.2, 22), mats.black, 0, axisY, -0.33, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0205, 0.021, 0.008, 22), D, 0, axisY, -0.434, Math.PI / 2);
  const muzzleZ = -0.44;
  const muzzleY = axisY;

  // ---- 스켈레톤 접이식 개머리판 (삼각 구멍) ----
  box(0.03, 0.05, 0.02, P, 0, 0.004, 0.158); // 접철 힌지 블록
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.034, 10), D, 0, 0.024, 0.158, 0, 0, Math.PI / 2);
  sideShape([
    [0.165, 0.03], [0.32, 0.03], [0.345, 0.04], [0.36, 0.035], [0.362, -0.11], [0.338, -0.112], [0.33, -0.08], [0.165, -0.03]
  ], [
    [[0.18, 0.016], [0.25, 0.016], [0.18, -0.018]],
    [[0.265, 0.016], [0.322, 0.016], [0.322, -0.058], [0.2, -0.024]],
    [[0.336, 0.02], [0.348, 0.02], [0.348, -0.09], [0.336, -0.085]]
  ], 0.022, P);
  box(0.03, 0.15, 0.012, mats.rubber || P, 0, -0.035, 0.364); // 버트패드

  // 위 레일에 그린서클 도트사이트
  addRoundRedDotOptic(group, 0.092, -0.01, true, D, mats.glass, Mt);

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY };
}

function buildLongGun(id, group, mats) {
  if (id === 'ump45') return buildUMP45(group, mats);
  if (id === 'm4a1') return buildM4A1(group, mats);
  if (id === 'm16') return buildM16A2(group, mats);
  if (id === 'akm') return buildAKM(group, mats);
  if (id === 'rpk') return buildAKM(group, mats, { rpk: true });
  if (id === 'hk416') return buildHK416(group, mats);
  if (id === 'scar') return buildSCARH(group, mats);
  if (id === 'ar15') return buildAR15(group, mats);
  if (id === 'psg1') return buildPSG1(group, mats);
  if (id === 'sks') return buildSKS(group, mats);
  if (id === 'mk14') return buildMK14(group, mats);
  if (id === 'm24') return buildM24(group, mats);
  if (id === 'cheytac') return buildM200(group, mats);
  if (id === 'm82') return buildM82(group, mats);
  if (id === 'mpx') return buildMPX(group, mats);
  if (id === 'mp5') return buildMP5(group, mats);
  if (id === 'vector') return buildVector(group, mats);
  if (id === 'm249') return buildM249(group, mats);
  if (id === 'pkm') return buildPKM(group, mats);
  if (id === 'm240') return buildM240(group, mats);
  if (id === 'm60') return buildM60(group, mats);
  if (id === 'mg3') return buildMG3(group, mats);
  if (id === 'benelli') return buildBenelliM4(group, mats);
  if (id === 'vss') return buildVSS(group, mats);
  const cfg = window.UrbanFPS.WEAPON_CATALOG[id];
  const L = LONG_GUN_LOOKS[id] || LONG_GUN_LOOKS.m4a1;
  const cat = window.UrbanFPS.WEAPON_CATEGORIES[cfg.category] || window.UrbanFPS.WEAPON_CATEGORIES.AR;
  const m = (k) => mats[k] || mats.black;
  const recLen = L.recLen;
  const recH = L.recH || 0.082;

  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => {
    const me = new THREE.Mesh(softBox(w, h, d), mat);
    me.position.set(x, y, z);
    me.rotation.x = rx;
    parent.add(me);
    return me;
  };
  const cyl0 = (r, len, mat, x, y, z, parent) => {
    const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
    me.rotation.x = Math.PI / 2;
    me.position.set(x, y, z);
    parent.add(me);
    return me;
  };
  const cyl = (r1, r2, len, mat, x, y, z, seg = 12) => {
    const me = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), mat);
    me.rotation.x = Math.PI / 2;
    me.position.set(x, y, z);
    group.add(me);
    return me;
  };
  // 측면(YZ 평면) 윤곽을 X 방향 두께로 돌출 — 곡선 부품용. pts 는 [z, y] 목록
  const sideExtrude = (pts, thick, mat, x, y, z, parent = group, smooth = true) => {
    const s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    const bev = Math.min(0.003, thick * 0.25);
    const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, thick - bev * 2), bevelEnabled: smooth, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    const me = new THREE.Mesh(geo, mat);
    me.rotation.y = Math.PI / 2; // shape x→ -z, shape y→ y, depth → x
    me.position.set(x, y, z);
    parent.add(me);
    return me;
  };
  // 아치형 곡선 탄창 윤곽 생성 (앞쪽으로 휘어짐). len=길이, w=앞뒤 폭, curve=휨 각
  const curvedMagPts = (len, w, curve, steps = 10) => {
    const fr = [];
    const bk = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = curve * t * t;
      const cy = -len * t;
      const cz = -Math.sin(a) * len * 0.5 * t; // 진행할수록 앞(-z 의 shape 기준 +x)으로
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      // shape x = -z 방향 (rotation.y = π/2 이므로 shape +x → world -z)
      fr.push([-cz + (w / 2) * nx, cy + (w / 2) * ny * 0.6]);
      bk.push([-cz - (w / 2) * nx, cy - (w / 2) * ny * 0.6]);
    }
    return fr.concat(bk.reverse());
  };

  // Receiver (upper + lower)
  box(0.056, recH * 0.55, recLen, m(L.rec), 0, recH * 0.2, 0);
  box(0.052, recH * 0.5, recLen * 0.82, m(L.rec), 0, -recH * 0.25, 0.01);
  if (cfg.opticType !== 'ironsight' && cfg.id !== 'vss') {
    box(0.026, 0.012, recLen * 0.9, mats.black, 0, recH * 0.475 + 0.006, 0);
  }

  const front = -recLen / 2;
  const back = recLen / 2;

  // Handguard
  let hgEnd = front;
  if (L.hg !== 'none' && L.hgLen > 0) {
    const hgL = L.hgLen;
    const zc = front - hgL / 2 + 0.01;
    if (L.hg === 'round') cyl(0.031, 0.031, hgL, m(L.hgMat), 0, 0.006, zc, 14);
    else if (L.hg === 'tube') cyl(0.026, 0.026, hgL, m(L.hgMat), 0, 0.01, zc, 12);
    else if (L.hg === 'heat') {
      box(0.06, 0.05, hgL, m(L.hgMat), 0, 0, zc);
      box(0.05, 0.012, hgL * 0.9, mats.steel, 0, 0.032, zc);
    } else if (L.hg === 'sniperStock') box(0.062, 0.07, hgL, m(L.hgMat), 0, -0.014, zc);
    else if (L.hg === 'pump') {
      box(0.05, 0.05, hgL, m(L.hgMat), 0, -0.012, zc);
      for (let i = 0; i < 6; i++) box(0.054, 0.006, 0.012, mats.matte, 0, -0.03, zc - hgL / 2 + 0.02 + i * (hgL - 0.04) / 5);
    } else if (L.hg === 'slim') {
      cyl(0.024, 0.028, hgL, m(L.hgMat), 0, -0.004, zc, 12);
    } else if (L.hg === 'mg3') {
      // 냉각 구멍이 뚫린 총열 재킷
      cyl(0.026, 0.026, hgL, m(L.hgMat), 0, 0.012, zc, 14);
      for (let i = 0; i < 9; i++) {
        const hz = zc - hgL / 2 + 0.03 + i * (hgL - 0.06) / 8;
        box(0.054, 0.012, 0.022, mats.port, 0, 0.012, hz);
        box(0.012, 0.054, 0.022, mats.port, 0, 0.012, hz + 0.02);
      }
    } else if (L.hg === 'm82') {
      box(0.07, 0.07, hgL, m(L.hgMat), 0, 0.006, zc);
      for (let i = 0; i < 5; i++) box(0.072, 0.03, 0.035, mats.black, 0, 0.012, zc - hgL / 2 + 0.05 + i * (hgL - 0.1) / 4);
    } else box(0.054, 0.06, hgL, m(L.hgMat), 0, 0.008, zc);

    if (L.hg === 'quad') {
      box(0.066, 0.012, hgL * 0.9, mats.black, 0, 0.014, zc);
      box(0.012, 0.012, hgL * 0.9, mats.black, 0, -0.026, zc);
    } else if (L.hg === 'mlok') {
      for (let i = 0; i < 3; i++) box(0.058, 0.009, 0.03, mats.black, 0, 0.01, zc - hgL / 2 + (i + 1) * hgL / 4);
    }
    hgEnd = front - hgL + 0.02;
  }

  // Barrel & muzzle device
  let muzzleZ;
  const muzzleY = 0.012;
  const bR = L.barrelR || 0.011;
  if (L.muzzle === 'suppressor') {
    const sLen = 0.42;
    cyl(0.025, 0.025, sLen, mats.black, 0, 0.012, hgEnd - sLen / 2 + 0.04, 14);
    muzzleZ = hgEnd - sLen + 0.02;
  } else {
    const bLen = L.barrel;
    cyl(bR, bR * 1.08, bLen, m(L.barrelMat || 'matte'), 0, 0.012, hgEnd - bLen / 2 + 0.03, 10);
    const tip = hgEnd - bLen + 0.03;
    if (L.fluted) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        box(0.004, 0.004, bLen * 0.7, mats.port, Math.cos(a) * bR, 0.012 + Math.sin(a) * bR, hgEnd - bLen * 0.45);
      }
    }
    if (L.muzzle === 'mg3') {
      cyl(0.022, 0.03, 0.09, mats.black, 0, 0.012, tip - 0.045, 12);
      box(0.012, 0.05, 0.016, mats.black, 0, 0.045, hgEnd + 0.02);
    }
    if (L.muzzle === 'brake') { box(0.028, 0.026, 0.06, mats.black, 0, 0.012, tip - 0.03); muzzleZ = tip - 0.07; }
    else if (L.muzzle === 'bigbrake') { box(0.046, 0.036, 0.11, mats.black, 0, 0.012, tip - 0.055); muzzleZ = tip - 0.12; }
    else if (L.muzzle === 'birdcage') { cyl(0.015, 0.015, 0.05, mats.black, 0, 0.012, tip - 0.025, 8); muzzleZ = tip - 0.06; }
    else if (L.muzzle === 'akbrake') { cyl(0.015, 0.012, 0.045, mats.black, 0, 0.012, tip - 0.022, 8); muzzleZ = tip - 0.055; }
    else if (L.muzzle === 'm82brake') {
      box(0.08, 0.045, 0.13, mats.dark, 0, 0.012, tip - 0.065);
      box(0.084, 0.03, 0.02, mats.black, 0, 0.012, tip - 0.035);
      box(0.084, 0.03, 0.02, mats.black, 0, 0.012, tip - 0.09);
      muzzleZ = tip - 0.14;
    } else if (L.muzzle === 'mp5') {
      cyl(0.013, 0.013, 0.04, mats.black, 0, 0.012, tip - 0.02, 8);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        box(0.006, 0.006, 0.02, mats.black, Math.cos(a) * 0.015, 0.012 + Math.sin(a) * 0.015, tip - 0.01);
      }
      muzzleZ = tip - 0.045;
    }
    else if (L.muzzle === 'mg3') muzzleZ = tip - 0.1;
    else muzzleZ = tip - 0.01;
    if (L.bayonet) box(0.008, 0.018, 0.22, mats.steel, 0, -0.014, tip - 0.06);
  }

  if (L.frontPost) box(0.012, 0.05, 0.016, mats.black, 0, 0.045, hgEnd - 0.02);
  if (L.gasTube) cyl(0.009, 0.009, L.hgLen + 0.06, mats.matte, 0, 0.047, front - L.hgLen / 2, 8);

  // Stock
  const sm = m(L.stockMat);
  switch (L.stock) {
    case 'collapsible':
      cyl(0.012, 0.012, 0.18, mats.black, 0, 0.0, back + 0.09, 8);
      box(0.04, 0.1, 0.07, sm, 0, -0.025, back + 0.17);
      break;
    case 'fixed':
      box(0.044, 0.09, 0.25, sm, 0, -0.02, back + 0.125);
      box(0.046, 0.11, 0.02, mats.black, 0, -0.03, back + 0.255);
      break;
    case 'precision':
      box(0.042, 0.1, 0.2, sm, 0, -0.02, back + 0.1);
      box(0.024, 0.03, 0.12, sm, 0, 0.04, back + 0.1);
      break;
    case 'scar':
      box(0.046, 0.07, 0.2, sm, 0, -0.005, back + 0.1);
      box(0.04, 0.115, 0.045, sm, 0, -0.025, back + 0.2);
      break;
    case 'thumbhole':
      box(0.046, 0.04, 0.26, sm, 0, 0.02, back + 0.13);
      box(0.046, 0.04, 0.2, sm, 0, -0.065, back + 0.14);
      box(0.046, 0.13, 0.05, sm, 0, -0.022, back + 0.255);
      break;
    case 'sniper':
      box(0.05, 0.1, 0.3, sm, 0, -0.028, back + 0.15);
      box(0.05, 0.06, 0.12, sm, 0, -0.075, back + 0.02);
      break;
    case 'skeleton':
      box(0.03, 0.02, 0.3, sm, 0, 0.02, back + 0.15);
      box(0.03, 0.02, 0.26, sm, 0, -0.05, back + 0.13);
      box(0.046, 0.13, 0.04, sm, 0, -0.015, back + 0.3);
      box(0.022, 0.04, 0.08, sm, 0, 0.045, back + 0.2);
      break;
    case 'woodFull':
      box(0.044, 0.08, 0.27, sm, 0, -0.035, back + 0.13, 0.12);
      break;
    case 'skeletonWood':
      box(0.04, 0.03, 0.24, sm, 0, 0.0, back + 0.12);
      box(0.04, 0.03, 0.2, sm, 0, -0.07, back + 0.12);
      box(0.044, 0.11, 0.035, sm, 0, -0.035, back + 0.24);
      break;
    case 'folding':
    default:
      box(0.014, 0.05, 0.22, sm, 0.036, -0.012, back - 0.06);
      box(0.03, 0.06, 0.03, sm, 0.0, -0.02, back + 0.02);
      break;
  }

  if (L.cheek) box(0.03, 0.028, 0.12, sm, 0, 0.052, back + 0.12);

  if (!L.noGrip) {
    const gripMat = L.stockMat === 'woodRed' ? mats.woodRed : L.stockMat === 'wood' ? mats.wood : (L.stockMat === 'tan' || L.stockMat === 'sand') ? sm : mats.black;
    // 인체공학 곡선 권총손잡이: 손가락 홈 + 뒤쪽 비버테일 곡선
    const gp = [
      [0.022, 0.0], [0.03, -0.012], [0.026, -0.03], [0.03, -0.05], [0.026, -0.07], [0.03, -0.09], [0.034, -0.112],
      [0.03, -0.122], [0.0, -0.124], [-0.022, -0.118], [-0.03, -0.1], [-0.033, -0.06], [-0.036, -0.02], [-0.04, -0.004], [-0.03, 0.0]
    ];
    const grip = sideExtrude(gp, 0.034, gripMat, 0, -recH * 0.38, back - 0.075, group);
    grip.rotation.x = 0; // rotation.y 가 π/2 이므로 기울기는 그룹 회전으로
    const gripTilt = new THREE.Group();
    gripTilt.position.set(0, -recH * 0.38, back - 0.075);
    gripTilt.rotation.x = -0.3;
    group.add(gripTilt);
    group.remove(grip);
    grip.position.set(0, 0, 0);
    gripTilt.add(grip);
    // 그립 측면 미끄럼 방지 텍스처 (가는 가로 홈)
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.0355, 0.0022, 0.03), gripMat);
      rib.position.set(0, -0.03 - i * 0.012, 0.003 + i * 0.0006);
      gripTilt.add(rib);
    }
  }

  // Magazine (group so the reload animation can move it)
  const magMesh = new THREE.Group();
  const magMat = L.mag === 'ak' ? mats.bakelite : L.mag === 'scar' ? mats.tan : L.mag === 'box' ? mats.olive : L.mag === 'smg' ? mats.gunmetal : mats.matte;
  let magX = 0;
  switch (L.mag) {
    case 'stanag': {
      // 살짝 휘어진 30발 STANAG + 리브 + 바닥판
      sideExtrude(curvedMagPts(0.17, 0.062, 0.32), 0.028, magMat, 0, 0, 0, magMesh);
      for (let i = 0; i < 3; i++) box(0.031, 0.004, 0.05, magMat, 0, -0.03 - i * 0.03, -0.002 - i * 0.002, 0, magMesh);
      box(0.034, 0.01, 0.07, mats.black, 0, -0.172, -0.026, 0.3, magMesh);
      break;
    }
    case 'stanag20': box(0.03, 0.1, 0.064, magMat, 0, -0.05, 0, 0.05, magMesh); break;
    case 'scar': box(0.032, 0.14, 0.068, magMat, 0, -0.07, 0, 0.12, magMesh); break;
    case 'ak': {
      // 바나나형 AK 탄창: 강한 곡선 + 보강 리브 + 바닥판
      sideExtrude(curvedMagPts(0.21, 0.066, 0.85, 14), 0.031, magMat, 0, 0, 0, magMesh);
      box(0.034, 0.012, 0.074, magMat, 0, -0.006, 0.0, 0, magMesh);
      box(0.035, 0.012, 0.07, mats.black, 0, -0.2, -0.085, 0.85, magMesh);
      for (const sx of [-0.0165, 0.0165]) box(0.003, 0.11, 0.008, magMat, sx, -0.08, -0.012, 0.3, magMesh);
      break;
    }
    case 'short': box(0.034, 0.075, 0.075, magMat, 0, -0.037, 0, 0, magMesh); break;
    case 'floor': box(0.04, 0.02, 0.09, m(L.stockMat), 0, -0.01, 0, 0, magMesh); break;
    case 'fixedBox': box(0.032, 0.05, 0.085, magMat, 0, -0.025, 0, 0, magMesh); break;
    case 'vss': box(0.03, 0.09, 0.06, magMat, 0, -0.045, 0, 0.08, magMesh); break;
    case 'ump': box(0.03, 0.17, 0.046, mats.black, 0, -0.085, 0, 0.03, magMesh); break;
    case 'smg': box(0.028, 0.16, 0.04, magMat, 0, -0.08, 0, 0.1, magMesh); break;
    case 'big':
      box(0.05, 0.1, 0.11, mats.dark, 0, -0.05, 0, 0.05, magMesh);
      box(0.052, 0.012, 0.112, mats.black, 0, -0.1, -0.004, 0.05, magMesh);
      break;
    case 'shell':
      box(0.03, 0.012, 0.06, mats.matte, 0, -0.006, 0, 0, magMesh);
      cyl0(0.009, 0.05, mats.shell, 0, -0.02, 0, magMesh);
      break;
    case 'curved9':
      sideExtrude(curvedMagPts(0.17, 0.036, 0.6, 12), 0.026, mats.matte, 0, 0, 0, magMesh);
      box(0.029, 0.008, 0.042, mats.black, 0, -0.165, -0.05, 0.6, magMesh);
      break;
    case 'box':
      magX = -0.04;
      box(0.1, 0.13, 0.12, magMat, 0, -0.065, 0, 0, magMesh);
      box(0.03, 0.03, 0.05, mats.steel, 0.05, 0.0, 0, 0, magMesh);
      break;
    case 'drum': {
      // 75발 드럼 탄창
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 18), mats.bakelite);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(0, -0.11, -0.01);
      magMesh.add(drum);
      box(0.03, 0.06, 0.05, mats.bakelite, 0, -0.025, 0, 0.1, magMesh);
      box(0.074, 0.02, 0.02, mats.matte, 0, -0.11, -0.01, 0, magMesh);
      break;
    }
    case 'drumLeft': {
      // MG3 50발 벨트 드럼 (왼쪽 부착)
      magX = -0.07;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 18), mats.olive);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(0, -0.06, 0);
      magMesh.add(drum);
      for (let i = 0; i < 4; i++) box(0.012, 0.02, 0.008, mats.shellBrass || mats.steel, 0.04 + i * 0.006, -0.0 + i * 0.012, 0, 0, magMesh);
      break;
    }
    case 'pkbox':
      // PKM 100발 탄통 (리시버 아래)
      box(0.07, 0.13, 0.13, mats.olive, 0, -0.08, 0.01, 0, magMesh);
      box(0.074, 0.012, 0.134, mats.dark, 0, -0.02, 0.01, 0, magMesh);
      box(0.02, 0.02, 0.06, mats.steel, 0.04, -0.06, 0.01, 0, magMesh);
      break;
    case 'beltbox':
      // 벨트 탄약 파우치 + 노출된 탄띠
      magX = -0.05;
      box(0.11, 0.12, 0.13, magMat === mats.matte ? mats.olive : magMat, 0, -0.07, 0, 0, magMesh);
      box(0.11, 0.012, 0.14, mats.black, 0, -0.012, 0, 0, magMesh);
      for (let i = 0; i < 5; i++) box(0.008, 0.024, 0.01, mats.shellBrass || mats.steel, 0.06, 0.004, -0.04 + i * 0.02, 0, magMesh);
      break;
    default: box(0.032, 0.14, 0.066, magMat, 0, -0.07, 0, 0.12, magMesh);
  }
  const magRestPos = { x: magX, y: -recH * 0.5, z: front + recLen * 0.3 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);

  // Charging handle / bolt
  const isBolt = !!L.bolt || id === 'akm';
  const chargingHandle = new THREE.Mesh(new THREE.BoxGeometry(isBolt ? 0.05 : 0.058, 0.016, 0.032), mats.matte);
  const handleRestZ = isBolt ? back - 0.06 : back - 0.02;
  chargingHandle.position.set(isBolt ? 0.04 : 0, isBolt ? 0.02 : recH * 0.42, handleRestZ);
  group.add(chargingHandle);
  if (L.bolt) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mats.black);
    knob.position.set(0.028, 0, 0);
    chargingHandle.add(knob);
  }

  // Extras: carry handle, feed cover, bipod
  if (L.carryHandle === 'top') {
    box(0.03, 0.028, 0.14, mats.black, 0, recH * 0.5 + 0.03, 0.03);
    box(0.02, 0.03, 0.02, mats.black, 0, recH * 0.5 + 0.012, -0.03);
    box(0.02, 0.03, 0.02, mats.black, 0, recH * 0.5 + 0.012, 0.09);
  } else if (L.carryHandle === 'side') {
    box(0.016, 0.016, 0.12, mats.black, -0.05, recH * 0.45, -0.02);
    box(0.03, 0.012, 0.012, mats.black, -0.036, recH * 0.45, -0.08);
  }
  if (L.feedCover) box(0.064, 0.022, 0.17, mats.black, 0, recH * 0.48, -0.02);
  if (L.tubeMag) {
    cyl(0.012, 0.012, L.barrel * 0.85, mats.black, 0, -0.016, hgEnd - L.barrel * 0.42 + 0.03, 10);
    box(0.016, 0.03, 0.014, mats.black, 0, -0.004, hgEnd - L.barrel * 0.85 + 0.04);
  }
  if (L.hkHood) {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 6, 14), mats.black);
    hood.position.set(0, 0.058, hgEnd - 0.01);
    group.add(hood);
    box(0.006, 0.042, 0.012, mats.black, 0, 0.034, hgEnd - 0.01);
    cyl(0.012, 0.012, 0.04, mats.black, 0, 0.034, front + 0.02, 8); // cocking tube
  }
  if (L.vectorBody) {
    // Kriss Super-V: angled lower housing in front of the trigger
    box(0.05, 0.1, 0.1, m(L.rec), 0, -0.07, front + 0.05, -0.35);
    box(0.052, 0.04, 0.16, mats.matte, 0, recH * 0.38, front - 0.03);
  }
  if (L.forwardAssist) cyl(0.009, 0.009, 0.03, mats.matte, 0.03, recH * 0.25, back - 0.07, 8);

  // ---------- Detail pass (higher fidelity on every long gun) ----------
  // Picatinny rail teeth on the top rail
  if (cfg.opticType !== 'ironsight' && cfg.id !== 'vss') {
    const n = Math.floor(recLen * 0.85 / 0.013);
    for (let i = 0; i < n; i++) box(0.028, 0.004, 0.006, mats.matte, 0, recH * 0.475 + 0.014, -recLen * 0.42 + i * 0.013);
  }
  // Ejection port + dust cover (right side)
  box(0.004, recH * 0.26, recLen * 0.28, mats.port, 0.029, recH * 0.22, -recLen * 0.02);
  box(0.003, recH * 0.08, recLen * 0.3, mats.matte, 0.0305, recH * 0.38, -recLen * 0.02);
  // Receiver pins
  for (const pz of [-recLen * 0.3, recLen * 0.25]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 8), mats.steel);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0, -recH * 0.25, pz);
    group.add(pin);
  }
  // Fire selector (left)
  box(0.006, 0.01, 0.02, mats.steel, -0.03, -recH * 0.12, back - 0.09);
  // Trigger guard (둥근 고리 윤곽) & 곡선 방아쇠
  {
    const gy = -recH * 0.5;
    const gz = back - 0.12;
    const outer = [];
    const inner = [];
    const N = 12;
    for (let i = 0; i <= N; i++) {
      const a = Math.PI * (i / N);
      // 앞쪽(-z)이 둥글고 뒤로 이어지는 U 자형
      outer.push([0.034 * Math.cos(a) * -1 + 0.0, -0.034 * Math.sin(a) * 0.95]);
      inner.push([0.028 * Math.cos(a) * -1 + 0.0, -0.028 * Math.sin(a) * 0.9]);
    }
    const pts = outer.concat(inner.reverse());
    // shape x → world -z: outer[0] = x -0.034 → world z +0.034 (뒤쪽)
    sideExtrude(pts.map(p => [p[0], p[1]]), 0.011, m(L.rec), 0, gy + 0.002, gz, group, false);
    // 방아쇠: 3 마디로 휘어진 블레이드
    const trig = [[0.004, 0], [0.0045, -0.008], [0.002, -0.016], [-0.003, -0.022], [-0.006, -0.021], [-0.002, -0.015], [-0.0005, -0.008], [-0.001, 0]];
    sideExtrude(trig, 0.006, mats.steel, 0, gy - 0.002, gz + 0.004, group, false);
  }
  // 탄창 멈치 (우측) / 볼트 캐치 (좌측) / 탄창 삽입구 플레어
  {
    const magZ = front + recLen * 0.3;
    const cylX = (r, len, mat, x, y, z) => {
      const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
      me.rotation.z = Math.PI / 2;
      me.position.set(x, y, z);
      group.add(me);
      return me;
    };
    if (!['box', 'drumLeft', 'pkbox', 'beltbox', 'floor', 'shell'].includes(L.mag)) {
      cylX(0.0055, 0.006, mats.matte, 0.029, -recH * 0.32, magZ + 0.045);
      box(0.004, 0.022, 0.012, mats.matte, -0.028, -recH * 0.18, magZ + 0.05);
      box(0.06, 0.008, 0.074, m(L.rec), 0, -recH * 0.5 - 0.002, magZ);
    }
    // 리시버 측면 패널 라인 (상·하부 경계)
    box(0.058, 0.0025, recLen * 0.96, mats.port, 0, recH * 0.0, 0);
    // 브라스 디플렉터 (AR 계열 우측 뒤쪽 돌기)
    if (L.forwardAssist) {
      const defl = [[0, 0], [0.018, 0], [0.026, 0.012], [0.01, 0.018], [0, 0.012]];
      const d = sideExtrude(defl, 0.012, m(L.rec), 0.032, recH * 0.18, back - 0.07, group);
      d.rotation.z = 0;
    }
  }
  // 개머리판 고무 버트패드 + 핸드가드 레일 볼트
  {
    const stockEnd = { collapsible: 0.205, fixed: 0.265, precision: 0.2, scar: 0.222, thumbhole: 0.28, sniper: 0.3, skeleton: 0.32, woodFull: 0.265, skeletonWood: 0.257 }[L.stock];
    if (stockEnd && !L.noButtpad) {
      const padH = { collapsible: 0.1, fixed: 0.11, precision: 0.1, scar: 0.115, thumbhole: 0.13, sniper: 0.1, skeleton: 0.13, woodFull: 0.08, skeletonWood: 0.11 }[L.stock];
      const padY = { collapsible: -0.025, fixed: -0.03, precision: -0.02, scar: -0.025, thumbhole: -0.022, sniper: -0.028, skeleton: -0.015, woodFull: -0.06, skeletonWood: -0.035 }[L.stock];
      box(0.046, padH, 0.014, mats.rubber || mats.black, 0, padY, back + stockEnd + 0.006);
      for (let i = 0; i < 4; i++) box(0.047, 0.0025, 0.0145, mats.port, 0, padY - padH * 0.35 + i * padH * 0.23, back + stockEnd + 0.006);
    }
    if (L.hg !== 'none' && L.hgLen > 0.12 && !['round', 'tube', 'slim', 'mg3', 'pump'].includes(L.hg)) {
      for (let i = 0; i < 3; i++) {
        const sz = front - 0.03 - i * (L.hgLen - 0.06) / 2;
        for (const sx of [-0.029, 0.029]) {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.004, 8), mats.steel);
          bolt.rotation.z = Math.PI / 2;
          bolt.position.set(sx, 0.01, sz);
          group.add(bolt);
        }
      }
    }
  }
  // Gas block in front of the handguard
  if (L.barrel > 0.1 && L.muzzle !== 'suppressor') box(0.026, 0.03, 0.026, mats.dark, 0, 0.018, hgEnd - 0.012);
  // Sling swivel on the stock
  const swivel = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.002, 6, 10), mats.steel);
  swivel.position.set(0, -0.07, back + 0.16);
  group.add(swivel);
  // Bore (dark muzzle hole)
  const bore = new THREE.Mesh(new THREE.CircleGeometry(L.muzzle === 'suppressor' ? 0.008 : 0.006, 10), mats.port);
  bore.position.set(0, 0.012, muzzleZ + 0.012);
  bore.rotation.y = Math.PI;
  group.add(bore);
  if (L.bipod) {
    box(0.03, 0.02, 0.03, mats.black, 0, -0.03, hgEnd + 0.06);
    box(0.008, 0.008, 0.17, mats.black, -0.016, -0.042, hgEnd + 0.15);
    box(0.008, 0.008, 0.17, mats.black, 0.016, -0.042, hgEnd + 0.15);
  }

  // Optic / sight
  const darkMetal = mats.dark;
  if (cfg.opticType === 'reddot' || cfg.opticType === 'greencircle') {
    addRoundRedDotOptic(group, 0.092, -0.02, cfg.opticType === 'greencircle', darkMetal, mats.glass, mats.matte);
  } else if (cfg.opticType === 'scope' && cfg.id === 'vss') {
    addPSOMesh(group, 0.098, -0.04, darkMetal, mats.matte, mats.black);
  } else if (cfg.opticType === 'scope' && cfg.acog) {
    addAcogMesh(group, recH * 0.475 + 0.012, -0.02, darkMetal, mats.matte, mats.black, mats.glass);
  } else if (cfg.opticType === 'scope') {
    const sLen = (cfg.defaultZoom >= 8) ? 0.29 : 0.22;
    const objR = (cfg.defaultZoom >= 12) ? 0.04 : (cfg.defaultZoom >= 8) ? 0.035 : 0.029;
    addScopeMesh(group, 0.096, -0.03, sLen, darkMetal, mats.matte, objR);
  } else if (cfg.opticType === 'ironsight') {
    if (L.ghostRing) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 6, 14), darkMetal);
      ring.position.set(0, 0.068, back - 0.05);
      group.add(ring);
      box(0.004, 0.02, 0.006, darkMetal, 0, 0.06, Math.max(hgEnd + 0.03, -0.55));
      box(0.003, 0.003, 0.003, new THREE.MeshBasicMaterial({ color: 0xffd700 }), 0, 0.069, Math.max(hgEnd + 0.03, -0.55));
    } else {
      addIronSights(group, 0.068, back - 0.05, Math.max(hgEnd + 0.03, -0.5), darkMetal);
    }
  }

  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY };
}

window.UrbanFPS.DROP_WEAPON_IDS = [
  'scar', 'psg1', 'm24', 'cheytac', 'ump45', 'm16', 'uzi',
  'glock19', 'sks', 'vss', 'akm', 'mpx', 'm249',
  'hk416', 'mk14', 'm82', 'benelli', 'mp5', 'vector', 'deagle', 'm1911', 'rpk'
];

// 기관총: 보급 상자(중화기 보급)에서 주로 획득
window.UrbanFPS.MACHINE_GUN_IDS = ['m249', 'rpk', 'pkm', 'm240', 'm60', 'mg3', 'm134'];

window.UrbanFPS.isPistol = function isPistol(id) {
  const c = window.UrbanFPS.WEAPON_CATALOG[id];
  return !!c && c.category === 'PISTOL';
};

// ---------------------------------------------------------------------
// UZI (사진 참고)
//  상자형 프레스 리시버(앞쪽 옆면 가로 홈) · 위 덮개 + 위쪽 장전손잡이 · 보호 귀 달린 가늠쇠/가늠자
//  총열 고정 너트 + 짧은 총열 · 앞 손잡이 · 손잡이 속 탄창(아래로 길게) · 손잡이 안전장치
//  방아쇠울 · 아래로 접힌 금속 개머리판(팔 2개 + 버트)
// ---------------------------------------------------------------------
function buildUZI(group, D, Mt, P) {
  const port = new THREE.MeshBasicMaterial({ color: 0x050607 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, mat, x, y, z, rx = 0, parent = group) => add(softBox(w, h, d), mat, x, y, z, rx, 0, 0, parent);
  const cylZ = (r1, r2, len, mat, x, y, z, seg = 14, parent = group) => add(new THREE.CylinderGeometry(r1, r2, len, seg), mat, x, y, z, Math.PI / 2, 0, 0, parent);
  const axisY = 0.012;

  // 상자형 리시버 + 위 덮개
  box(0.05, 0.058, 0.29, D, 0, 0.01, -0.01);
  box(0.052, 0.012, 0.24, D, 0, 0.042, 0.0);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) box(0.003, 0.004, 0.11, Mt, sx * 0.0255, -0.008 + i * 0.008, -0.095); // 앞쪽 가로 홈
    box(0.002, 0.04, 0.003, port, sx * 0.0253, 0.012, 0.03); // 덮개 경계
  }
  box(0.003, 0.016, 0.05, port, 0.0258, 0.018, 0.04); // 배출구 (오른쪽)
  // 위쪽 장전손잡이 (앞뒤로)
  const chargingHandle = new THREE.Group();
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.014, 12), Mt);
  knob.position.y = 0.007;
  const stem = new THREE.Mesh(softBox(0.008, 0.008, 0.02), D);
  chargingHandle.add(knob, stem);
  const handleRestZ = -0.06;
  chargingHandle.position.set(0, 0.05, handleRestZ);
  group.add(chargingHandle);
  box(0.004, 0.003, 0.12, port, 0, 0.0485, -0.03); // 장전손잡이 홈
  // 가늠쇠 (앞) · 가늠자 (뒤) — 보호 귀
  for (const [z, post] of [[-0.14, true], [0.12, false]]) {
    box(0.03, 0.02, 0.02, D, 0, 0.047, z);
    for (const sx of [-1, 1]) box(0.004, 0.02, 0.016, D, sx * 0.0115, 0.064, z);
    if (post) box(0.003, 0.014, 0.003, Mt, 0, 0.062, z);
    else add(new THREE.TorusGeometry(0.0035, 0.0014, 6, 10), Mt, 0, 0.066, z);
  }
  // 총열 고정 너트 + 짧은 총열
  cylZ(0.02, 0.02, 0.016, D, 0, axisY, -0.162, 16);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    add(new THREE.BoxGeometry(0.003, 0.003, 0.016), Mt, Math.cos(a) * 0.0205, axisY + Math.sin(a) * 0.0205, -0.162);
  }
  cylZ(0.0095, 0.0095, 0.09, Mt, 0, axisY, -0.215, 12);
  const muzzleZ = -0.26;
  // 앞 손잡이 (폴리머)
  box(0.054, 0.026, 0.11, P, 0, -0.026, -0.1);
  // 방아쇠울 + 방아쇠
  const tg = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0035, 8, 16, Math.PI), D);
  tg.rotation.set(0, Math.PI / 2, Math.PI);
  tg.scale.set(1, 0.9, 1.2);
  tg.position.set(0, -0.02, -0.028);
  group.add(tg);
  box(0.005, 0.02, 0.006, Mt, 0, -0.032, -0.024, 0.2);
  // 손잡이 (탄창이 지나감) + 손잡이 안전장치 + 홈
  const gripG = new THREE.Group();
  gripG.position.set(0, -0.02, 0.012);
  gripG.rotation.x = -0.12;
  group.add(gripG);
  const grip = new THREE.Mesh(softBox(0.036, 0.11, 0.05), P);
  grip.position.y = -0.055;
  gripG.add(grip);
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.0365, 0.002, 0.04), Mt);
    r.position.set(0, -0.02 - i * 0.014, -0.002);
    gripG.add(r);
  }
  const safety = new THREE.Mesh(softBox(0.02, 0.06, 0.008), Mt);
  safety.position.set(0, -0.05, 0.028);
  gripG.add(safety);
  // 손잡이 속 탄창 (아래로 길게 튀어나옴)
  const magMesh = new THREE.Group();
  box(0.026, 0.2, 0.034, Mt, 0, -0.1, 0, 0, magMesh);
  box(0.03, 0.01, 0.038, D, 0, -0.2, 0, 0, magMesh);
  magMesh.rotation.x = -0.12;
  const magRestPos = { x: 0, y: -0.02, z: 0.012 };
  magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
  group.add(magMesh);
  // 아래로 접힌 금속 개머리판
  box(0.044, 0.03, 0.02, D, 0, 0.0, 0.142); // 접철 힌지
  for (const sx of [-1, 1]) {
    const arm = add(softBox(0.006, 0.012, 0.15), D, sx * 0.021, -0.05, 0.108);
    arm.rotation.x = 1.0;
  }
  box(0.05, 0.012, 0.06, D, 0, -0.112, 0.07); // 버트판 (접혀 아래)
  box(0.052, 0.03, 0.01, D, 0, -0.1, 0.1);
  return { magMesh, magRestPos, chargingHandle, handleRestZ, muzzleZ, muzzleY: axisY };
}

// 고품질 다층 총구 화염 메시
window.UrbanFPS.createEnhancedMuzzleFlash = function createEnhancedMuzzleFlash(x, y, z) {
  const T = window.UrbanFPS.flashTextures ? window.UrbanFPS.flashTextures() : null;
  if (T) {
    // 절차적 텍스처 + 가산 합성 (블룸과 어울려 실제 발광처럼 보임)
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const mk = (tex, opacity) => new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
    });
    // 정면 별 (총열과 수직) 2장: 큰 것 + 작은 것을 엇갈려 겹침
    const starMat = mk(T.stars[0], 1);
    const star = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), starMat);
    star.position.z = -0.025;
    const star2Mat = mk(T.stars[1], 0.85);
    const star2 = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), star2Mat);
    star2.position.z = -0.07;
    star2.rotation.z = 0.6;
    g.add(star, star2);
    // 측면 불꽃 3장 (총열 축을 따라 60°씩 회전) → 옆에서 봐도 입체적인 원뿔 화염
    const sideMats = [];
    const sideGeo = new THREE.PlaneGeometry(0.42, 0.105);
    sideGeo.translate(0.21, 0, 0); // 왼쪽 끝이 총구
    for (let i = 0; i < 3; i++) {
      const m = mk(T.sides[i % T.sides.length], 0.95);
      sideMats.push(m);
      const holder = new THREE.Group();
      holder.rotation.z = (i * Math.PI) / 3;
      const p = new THREE.Mesh(sideGeo, m);
      p.rotation.y = Math.PI / 2; // +x(텍스처 길이) → -z (총구 앞)
      holder.add(p);
      g.add(holder);
    }
    // 은은한 빛 번짐
    const glowMat = mk(T.glow, 0.55);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), glowMat);
    glow.position.z = -0.05;
    g.add(glow);
    g.userData = { star, star2, starMat, star2Mat, sideMats, glowMat, glow, stars: T.stars, sides: T.sides };
    g.visible = false;
    return g;
  }
  const flashGroup = new THREE.Group();
  flashGroup.position.set(x, y, z);

  const outerMat = new THREE.MeshBasicMaterial({ color: 0xff7a00, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfffde0, transparent: true, opacity: 0.98, side: THREE.DoubleSide, depthWrite: false });
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xff4400, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });

  // 방사형 플레어 (8방향, 크기 다양)
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const len = 0.09 + (i % 2 === 0 ? 0.04 : 0.0);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.032), i < 4 ? outerMat : rimMat);
    p.rotation.z = angle;
    flashGroup.add(p);
  }

  // 옆 불꽃 (가스 방출)
  const side1 = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.028), rimMat);
  side1.rotation.z = Math.PI / 6;
  side1.position.z = 0.01;
  const side2 = side1.clone();
  side2.rotation.z = -Math.PI / 6;
  flashGroup.add(side1, side2);

  // 전방 가스 콘 (더 길고 날카롭게)
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.22, 8), coreMat);
  cone.rotation.x = -Math.PI / 2;
  cone.position.z = -0.1;
  flashGroup.add(cone);

  // 2단 코어: 외부 오렌지 + 내부 흰색
  const outerCore = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), outerMat);
  flashGroup.add(outerCore);
  const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), coreMat);
  flashGroup.add(innerCore);

  // 가스 역류 (뒤쪽으로 약간)
  const backBlast = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), rimMat);
  backBlast.rotation.x = Math.PI / 2;
  backBlast.position.z = 0.05;
  flashGroup.add(backBlast);

  flashGroup.visible = false;
  return flashGroup;
};

// ---------------------------------------------------------------------
// RMR 형태 리플렉스 도트사이트 (검정)
//  원점 = 렌즈 중심. 앞쪽 보호 후드(어깨가 꺾인 사다리꼴 테두리 + 렌즈창),
//  뒤로 낮아지는 측면 날개, 낮은 받침, 뒤쪽 발광부, 양옆 밝기 버튼, 조절 나사
//  s: 크기 배율 (소총 1, 권총 0.78)
// ---------------------------------------------------------------------
function buildRMR(s, darkMetal, matteMetal, glassMat, dotColor = 0xff1e1e) {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x * s, y * s, z * s);
    m.rotation.set(rx, ry, rz);
    m.scale.setScalar(s);
    g.add(m);
    return m;
  };
  const L = 0.046;            // 전체 길이
  const front = -0.02;        // 후드 앞면 z
  // 받침 (밑판)
  add(softBox(0.03, 0.009, L), darkMetal, 0, -0.0135, 0);
  // 앞 후드: 정면 실루엣(어깨가 꺾인 사다리꼴 + 둥근 정수리) 에 렌즈창 구멍
  const sh = new THREE.Shape();
  sh.moveTo(-0.015, -0.018);
  sh.lineTo(0.015, -0.018);
  sh.lineTo(0.015, 0.004);
  sh.lineTo(0.0105, 0.0125);
  sh.quadraticCurveTo(0, 0.0185, -0.0105, 0.0125);
  sh.lineTo(-0.015, 0.004);
  sh.closePath();
  const hole = new THREE.Path();
  const hw = 0.0115;
  const hb = -0.0085;
  const ht = 0.0095;
  hole.moveTo(-hw + 0.003, hb);
  hole.lineTo(hw - 0.003, hb);
  hole.quadraticCurveTo(hw, hb, hw, hb + 0.003);
  hole.lineTo(hw - 0.0015, ht - 0.004);
  hole.quadraticCurveTo(0, ht + 0.002, -hw + 0.0015, ht - 0.004);
  hole.lineTo(-hw, hb + 0.003);
  hole.quadraticCurveTo(-hw, hb, -hw + 0.003, hb);
  sh.holes.push(hole);
  const hood = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.001, bevelSegments: 2, curveSegments: 6 });
  add(hood, darkMetal, 0, 0, front - 0.004);
  // 측면 날개: 후드 어깨에서 뒤로 내려가는 쐐기 (위에서 보면 렌즈를 감싸는 모양)
  const wing = new THREE.Shape();
  wing.moveTo(0, -0.012);
  wing.lineTo(0, 0.006);
  wing.lineTo(0.016, -0.004);
  wing.lineTo(0.03, -0.009);
  wing.lineTo(0.03, -0.012);
  wing.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wing, { depth: 0.0035, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 1 });
  for (const sx of [-1, 1]) add(wingGeo, darkMetal, sx * 0.0128 + 0.00175, 0, front + 0.006, 0, -Math.PI / 2, 0);
  // 렌즈 (호박빛이 살짝 도는 반사 코팅)
  const lensMat = new THREE.MeshStandardMaterial({ color: 0xd8c9a0, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
  const lens = add(new THREE.PlaneGeometry(0.022, 0.017), lensMat, 0, 0.0005, front + 0.001);
  lens.renderOrder = 3;
  // 뒤쪽 발광부(LED 하우징) + 배터리 받침 홈
  add(softBox(0.012, 0.006, 0.009), darkMetal, 0, -0.0105, 0.017);
  add(new THREE.CircleGeometry(0.0016, 10), new THREE.MeshBasicMaterial({ color: 0x220000 }), 0, -0.0095, 0.0124, 0, Math.PI, 0);
  // 양옆 밝기 버튼 (+/−)
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.0028, 0.0028, 0.002, 10), matteMetal, sx * 0.0156, -0.012, 0.006, 0, 0, Math.PI / 2);
  // 조절 나사: 위(고저) · 오른쪽(편차)
  add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0015, 8), matteMetal, 0, -0.0088, 0.009);
  add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0015, 8), matteMetal, 0.0155, -0.0135, -0.004, 0, 0, Math.PI / 2);
  // 받침 고정 나사 2개
  for (const sz of [-0.014, 0.014]) add(new THREE.CylinderGeometry(0.0018, 0.0018, 0.001, 8), matteMetal, 0, -0.009, sz);
  // 빨간 점 (렌즈 바로 뒤, 원점)
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.00052, 12), new THREE.MeshBasicMaterial({ color: dotColor }));
  dot.position.set(0, 0, front * s + 0.0025);
  g.add(dot);
  g.userData.baseBottom = -0.018 * s;
  return g;
}

// Round tube / circular optic helper
// ---------------------------------------------------------------------
// 홀로그래픽 조준경 (EOTech 552 형태) — 원점 = 렌즈창 중심
//  위: 모서리가 둥근 사각 후드 + 큰 렌즈창, 뒤쪽 두꺼운 테두리
//  아래 뒷면: 조작판 (ON/OFF 버튼 · ▼▲ 밝기 버튼 · 모서리 나사 4개)
//  오른쪽: 조절 구멍 2개 + 나사 · 앞: 길게 뻗은 배터리부 · 바닥: 레일 클램프 + 손나사
// ---------------------------------------------------------------------
function buildHoloSight(darkMetal, matteMetal, bodyColor = 0x1d1f22) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.72, metalness: 0.25 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };
  const rrect = (path, w, h, cy, r) => {
    const x0 = -w / 2, x1 = w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
    path.moveTo(x0 + r, y0);
    path.lineTo(x1 - r, y0);
    path.quadraticCurveTo(x1, y0, x1, y0 + r);
    path.lineTo(x1, y1 - r);
    path.quadraticCurveTo(x1, y1, x1 - r, y1);
    path.lineTo(x0 + r, y1);
    path.quadraticCurveTo(x0, y1, x0, y1 - r);
    path.lineTo(x0, y0 + r);
    path.quadraticCurveTo(x0, y0, x0 + r, y0);
  };
  const frame = (w, h, cy, r, hw, hh, hcy, hr, depth, bev) => {
    const sh = new THREE.Shape();
    rrect(sh, w, h, cy, r);
    const hole = new THREE.Path();
    rrect(hole, hw, hh, hcy, hr);
    sh.holes.push(hole);
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 2, curveSegments: 5 });
  };
  // 후드 (렌즈창 터널)
  add(frame(0.042, 0.034, 0.002, 0.006, 0.031, 0.024, 0.002, 0.004, 0.044, 0.002), body, 0, 0, -0.024);
  // 뒤쪽 두꺼운 테두리 (사진의 고무 같은 테)
  add(frame(0.046, 0.038, 0.002, 0.008, 0.031, 0.024, 0.002, 0.004, 0.006, 0.0018), body, 0, 0, 0.02);
  // 렌즈창 유리 (아주 옅은 반사)
  const glass = add(new THREE.PlaneGeometry(0.03, 0.023), new THREE.MeshStandardMaterial({ color: 0xc9d4d8, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }), 0, 0.002, -0.02);
  glass.renderOrder = 3;
  // 아래 몸체
  add(softBox(0.042, 0.024, 0.05), body, 0, -0.026, -0.002);
  // 뒷면 조작판 + 버튼
  add(softBox(0.04, 0.022, 0.005), body, 0, -0.026, 0.025);
  add(new THREE.CylinderGeometry(0.0042, 0.0042, 0.004, 14), darkMetal, 0, -0.025, 0.028, Math.PI / 2);
  for (const sx of [-1, 1]) {
    add(softBox(0.009, 0.007, 0.003), darkMetal, sx * 0.012, -0.025, 0.0285);
    const tri = add(new THREE.ConeGeometry(0.0022, 0.0035, 3), matteMetal, sx * 0.012, -0.025, 0.0302, Math.PI / 2, 0, sx > 0 ? 0 : Math.PI);
    tri.rotation.set(Math.PI / 2, 0, sx > 0 ? Math.PI : 0);
  }
  for (const [x, y] of [[-0.016, -0.018], [0.016, -0.018], [-0.016, -0.034], [0.016, -0.034]]) {
    add(new THREE.CylinderGeometry(0.0018, 0.0018, 0.002, 8), matteMetal, x, y, 0.0278, Math.PI / 2);
  }
  // 오른쪽 조절 구멍 2개 (어두운 원 + 안쪽 나사) + 작은 나사
  for (const z of [-0.012, 0.007]) {
    add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.002, 16), new THREE.MeshBasicMaterial({ color: 0x060708 }), 0.0212, -0.021, z, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.0036, 0.0036, 0.002, 12), matteMetal, 0.0205, -0.021, z, 0, 0, Math.PI / 2);
  }
  add(new THREE.CylinderGeometry(0.0018, 0.0018, 0.002, 8), matteMetal, 0.0212, -0.034, -0.002, 0, 0, Math.PI / 2);
  // 앞으로 뻗은 배터리부 + 앞 마개
  add(softBox(0.032, 0.02, 0.06), body, 0, -0.028, -0.055);
  add(softBox(0.03, 0.017, 0.004), darkMetal, 0, -0.028, -0.086);
  add(new THREE.CylinderGeometry(0.0026, 0.0026, 0.004, 10), matteMetal, 0.0165, -0.028, -0.07, 0, 0, Math.PI / 2);
  // 레일 클램프 + 왼쪽 손나사
  add(softBox(0.036, 0.007, 0.1), darkMetal, 0, -0.0415, -0.035);
  add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 12), matteMetal, -0.021, -0.041, -0.035, 0, 0, Math.PI / 2);
  // 홀로그램 레티클: 녹색 큰 원 + 가운데 점 (렌즈창 중심)
  const green = new THREE.MeshBasicMaterial({ color: 0x22ff55 });
  add(new THREE.RingGeometry(0.0031, 0.0036, 28), green, 0, 0, 0.004);
  add(new THREE.CircleGeometry(0.0004, 12), green, 0, 0, 0.0045);
  return g;
}

function addRoundRedDotOptic(group, yCenter, zPos, isGreenCircle, darkMetal, glassMat, matteMetal) {
  if (!isGreenCircle) {
    // RMR + 라이저 마운트 (레일 위로 렌즈 높이를 맞춤)
    const rmr = buildRMR(1, darkMetal, matteMetal || darkMetal, glassMat);
    rmr.position.set(0, yCenter, zPos);
    group.add(rmr);
    const railTop = 0.052;
    const baseY = yCenter - 0.018;
    const rh = Math.max(0.004, baseY - railTop);
    const riser = new THREE.Mesh(softBox(0.028, rh, 0.05), darkMetal);
    riser.position.set(0, railTop + rh / 2, zPos);
    group.add(riser);
    const clamp = new THREE.Mesh(softBox(0.034, 0.008, 0.036), darkMetal);
    clamp.position.set(0, railTop - 0.002, zPos);
    group.add(clamp);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 10), matteMetal || darkMetal);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(-0.02, railTop - 0.002, zPos);
    group.add(knob);
    return;
  }
  // 그린서클 = 홀로그래픽 조준경
  {
    const holo = buildHoloSight(darkMetal, matteMetal || darkMetal);
    holo.position.set(0, yCenter, zPos);
    group.add(holo);
    return;
  }
  const riser = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.065), darkMetal);
  riser.position.set(0, yCenter - 0.032, zPos);
  group.add(riser);

  // Circular cylindrical optic housing (Aimpoint/Trijicon round tube style)
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.068, 18, 1, true),
    darkMetal
  );
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0, yCenter, zPos);
  group.add(tube);

  const ringFront = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0035, 8, 20), darkMetal);
  ringFront.position.set(0, yCenter, zPos - 0.034);
  const ringBack = ringFront.clone();
  ringBack.position.z = zPos + 0.034;
  group.add(ringFront, ringBack);

  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.021, 18), glassMat);
  lens.position.set(0, yCenter, zPos);
  group.add(lens);

  if (isGreenCircle) {
    const greenMat = new THREE.MeshBasicMaterial({ color: 0x22ff55 });
    const circleReticle = new THREE.Mesh(new THREE.RingGeometry(0.0031, 0.0036, 24), greenMat);
    circleReticle.position.set(0, yCenter, zPos + 0.002);
    const centerDot = new THREE.Mesh(new THREE.CircleGeometry(0.0004, 12), greenMat);
    centerDot.position.set(0, yCenter, zPos + 0.0025);
    group.add(circleReticle, centerDot);
  } else {
    // 작지만 화면에서 확실히 보이는 크기 (너무 작으면 픽셀 단위 이하로 사라짐)
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.00052, 12), redMat);
    dot.position.set(0, yCenter, zPos + 0.002);
    group.add(dot);
  }
}

function addIronSights(group, yCenter, zRear, zFront, darkMetal) {
  const rearL = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.016, 0.014), darkMetal);
  rearL.position.set(-0.007, yCenter, zRear);
  const rearR = rearL.clone();
  rearR.position.x = 0.007;
  const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.018, 0.008), darkMetal);
  frontPost.position.set(0, yCenter - 0.002, zFront);
  const frontHood = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0022, 6, 12, Math.PI), darkMetal);
  frontHood.position.set(0, yCenter - 0.001, zFront);
  group.add(rearL, rearR, frontPost, frontHood);
}

// ---------------------------------------------------------------------
// ACOG 4×32 (TA31 형태, 사진 참고) — 각진 앞 하우징 + 광섬유
//  · 앞: 32mm 대물렌즈 경통 (살짝 벌어진 후드)
//  · 가운데: 위가 평평하고 모서리가 둥근 프리즘 하우징 (뒤쪽이 비스듬히 낮아짐)
//  · 뒤: 가는 접안 경통 + 고무 아이컵
//  · 위·오른쪽 조절 다이얼 캡, 아래 일체형 레일 클램프 + 왼쪽 손나사 2개
//  railTop: 레일 윗면 높이, zc: 하우징 중심 위치
// ---------------------------------------------------------------------
function addAcogMesh(group, railTop, zc, darkMetal, matteMetal, rubber, glassMat) {
  // (사진 참고: TA31 형태) 뒤 굵은 접안부 + 사각 플랜지 / 가운데 경통 + 위·오른쪽 다이얼
  //  앞: 위로 솟는 각진 대물 하우징 + 윗면 빨간 광섬유 / 아래: 길고 낮은 플랫탑 마운트
  const g = new THREE.Group();
  g.position.set(0, railTop, zc);
  group.add(g);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };
  const sideExtrude = (prof, thick, mat, bev = 0.005) => {
    const sh = new THREE.Shape();
    sh.moveTo(-prof[0][0], prof[0][1]);
    for (let i = 1; i < prof.length; i++) sh.lineTo(-prof[i][0], prof[i][1]);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 3, curveSegments: 4 });
    geo.translate(0, 0, -(thick - bev * 2) / 2);
    return add(geo, mat, 0, 0, 0, 0, Math.PI / 2, 0);
  };
  const axisY = 0.042; // 광축 높이 (레일 윗면 기준)

  // ---- 마운트: 레일 클램프 블록 + 위 받침 (뒤쪽 비스듬) + 가로 볼트 + 왼쪽 손나사 ----
  add(softBox(0.03, 0.011, 0.086), darkMetal, 0, 0.0055, 0);
  sideExtrude([[0.046, 0.0095], [-0.059, 0.0095], [-0.059, 0.022], [0.03, 0.022]], 0.034, darkMetal, 0.003);
  for (const bz of [0.022, -0.045]) {
    add(new THREE.CylinderGeometry(0.0034, 0.0034, 0.037, 10), matteMetal, 0, 0.005, bz, 0, 0, Math.PI / 2);
  }
  const nut = add(new THREE.CylinderGeometry(0.0075, 0.0075, 0.007, 12), matteMetal, -0.021, 0.006, -0.03, 0, 0, Math.PI / 2);
  nut.userData.knob = true;
  for (let k = 0; k < 8; k++) {
    const an = (k / 8) * Math.PI * 2;
    add(new THREE.BoxGeometry(0.0072, 0.0015, 0.0015), darkMetal, -0.021, 0.006 + Math.cos(an) * 0.0075, -0.03 + Math.sin(an) * 0.0075, an);
  }

  // ---- 앞 대물 하우징 (각진 측면 윤곽: 위가 앞쪽으로 솟음) ----
  sideExtrude([
    [0.034, 0.0215], [-0.059, 0.0205], [-0.0605, 0.074], [-0.054, 0.0785], [0.02, 0.062], [0.03, 0.0545]
  ], 0.044, darkMetal, 0.006);
  // 옆면 오목 패널 (각진 하우징 옆 홈)
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.001, 0.003, 0.07), matteMetal, sx * 0.0222, 0.028, -0.014, 0.01);
    add(new THREE.BoxGeometry(0.001, 0.003, 0.06), matteMetal, sx * 0.0222, 0.064, -0.028, 0.2);
  }
  // 앞 렌즈 (안으로 들어간 대물렌즈 + 테두리)
  add(new THREE.CylinderGeometry(0.019, 0.019, 0.004, 22), rubber, 0, axisY + 0.002, -0.0595, Math.PI / 2);
  add(new THREE.TorusGeometry(0.0188, 0.0016, 6, 22), matteMetal, 0, axisY + 0.002, -0.0615);
  const lensF = add(new THREE.CircleGeometry(0.0172, 22), new THREE.MeshStandardMaterial({ color: 0x3a2c18, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.55 }), 0, axisY + 0.002, -0.0617, 0, Math.PI, 0);
  lensF.renderOrder = 2;

  // ---- 윗면 광섬유 (빨간 집광 섬유 + 투명 덮개 + 양옆 턱) ----
  const fz0 = 0.026, fy0 = 0.0605, fz1 = -0.054, fy1 = 0.0785;
  const fl = Math.hypot(fz1 - fz0, fy1 - fy0);
  const fa = Math.atan2(fy1 - fy0, fz0 - fz1);
  const fcz = (fz0 + fz1) / 2;
  const fcy = (fy0 + fy1) / 2 + 0.0055;
  const fiberMat = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xaa1010, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.1 });
  const fiberCover = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35 });
  add(new THREE.BoxGeometry(0.004, 0.003, fl * 0.94), fiberMat, 0, fcy + 0.002, fcz, fa);
  add(new THREE.BoxGeometry(0.003, 0.0025, fl * 0.9), fiberMat, 0.006, fcy + 0.0015, fcz, fa);
  add(new THREE.BoxGeometry(0.02, 0.003, fl * 0.96), fiberCover, 0, fcy + 0.004, fcz, fa);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.004, 0.006, fl), darkMetal, sx * 0.0125, fcy + 0.003, fcz, fa);

  // ---- 가운데 경통 + 사각 플랜지 (모서리 나사) ----
  add(new THREE.CylinderGeometry(0.0185, 0.021, 0.042, 20), darkMetal, 0, axisY, 0.036, Math.PI / 2);
  add(softBox(0.044, 0.046, 0.02), darkMetal, 0, axisY, 0.066);
  for (const sx of [-1, 1]) for (const dy of [-0.018, 0.018]) {
    add(new THREE.CylinderGeometry(0.0026, 0.0026, 0.003, 8), matteMetal, sx * 0.0222, axisY + dy, 0.072, 0, 0, Math.PI / 2);
  }

  // ---- 뒤 접안부 (굵은 경통 + 고무 링) ----
  add(new THREE.CylinderGeometry(0.0185, 0.0185, 0.02, 20), darkMetal, 0, axisY, 0.085, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0212, 0.0205, 0.018, 22), rubber, 0, axisY, 0.102, Math.PI / 2);
  add(new THREE.TorusGeometry(0.0195, 0.0024, 6, 22), rubber, 0, axisY, 0.111);
  add(new THREE.CylinderGeometry(0.0214, 0.0214, 0.003, 22), matteMetal, 0, axisY, 0.096, Math.PI / 2);
  add(new THREE.CircleGeometry(0.015, 18), glassMat, 0, axisY, 0.104);

  // ---- 조절 다이얼 (위: 고저 / 오른쪽: 편차) ----
  const cap = (x, y, z, rz) => {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.rotation.z = rz;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0125, 0.006, 18), darkMetal);
    base.position.y = 0.003;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.0108, 0.0108, 0.009, 18), matteMetal);
    top.position.y = 0.0105;
    c.add(base, top);
    for (let k = 0; k < 2; k++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0108, 0.0009, 4, 18), darkMetal);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.008 + k * 0.004;
      c.add(ring);
    }
    g.add(c);
  };
  cap(0, axisY + 0.017, 0.041, 0);
  cap(0.017, axisY, 0.041, -Math.PI / 2);

  if (window.UrbanFPS.weaponEnvMap) g.traverse((o) => { if (o.isMesh && o.material.metalness > 0.5 && !o.material.envMap) { o.material.envMap = window.UrbanFPS.weaponEnvMap; } });
  return g;
}

// ---------------------------------------------------------------------
// PSO-1 형태 조준경 (VSS)
//  앞: 대물렌즈 통 · 가운데: 사각 터렛 블록 + 숫자 고저 다이얼 / 오른쪽 편차 다이얼
//  뒤: 잘록한 목 → 홈이 파인 굵은 접안부 → 나팔형 고무 아이컵
//  왼쪽: 측면 마운트 프레임(창이 뚫린 브래킷) + 조명 스위치 상자 + 황동 배터리통 + 끈 달린 렌즈캡
// ---------------------------------------------------------------------
let _psoDrumTex = null;
function psoDrumTexture() {
  if (_psoDrumTex) return _psoDrumTex;
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#16181a';
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = '#e8e4d8';
  ctx.font = 'bold 30px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const nums = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
  nums.forEach((n, i) => {
    const x = (i + 0.5) * (512 / nums.length);
    ctx.fillText(n, x, 26);
    ctx.fillRect(x - 1, 46, 2, 12);
    ctx.fillRect(x + 512 / nums.length / 2 - 1, 50, 2, 8);
  });
  _psoDrumTex = new THREE.CanvasTexture(cv);
  return _psoDrumTex;
}

function addPSOMesh(group, yCenter, zPos, darkMetal, matteMetal, rubber) {
  const g = new THREE.Group();
  g.position.set(0, yCenter, zPos);
  group.add(g);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };
  const paint = new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: 0.7, metalness: 0.35 }); // 망치 도장 느낌의 무광 흑색
  const brass = new THREE.MeshStandardMaterial({ color: 0xb59a5a, roughness: 0.35, metalness: 0.85 });
  const rub = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9, metalness: 0.05 });

  // 본체 회전체: (z, 반지름) — 앞(-z)에서 뒤(+z)로
  const prof = [
    [-0.15, 0], [-0.15, 0.0192], [-0.146, 0.0204], [-0.052, 0.0204], [-0.05, 0.0186], [-0.042, 0.0178],
    [0.03, 0.0178], [0.036, 0.0188], [0.042, 0.0188], [0.046, 0.0158], [0.066, 0.0136],
    [0.09, 0.0158], [0.104, 0.021], [0.11, 0.0232], [0.156, 0.0205], [0.161, 0.0148],
    [0.166, 0.0156], [0.17, 0.0138], [0.175, 0.0148], [0.19, 0.0238], [0.193, 0.0252], [0.193, 0.022], [0.18, 0.0125], [0.178, 0]
  ];
  // Lathe: 축 = 로컬 Y → X축 -90° 회전하면 Y 가 -Z 가 되므로 t = -z, 증가 순서로 정렬
  const pts = prof.map(([z, r]) => new THREE.Vector2(r, -z)).reverse();
  add(new THREE.LatheGeometry(pts, 24), paint, 0, 0, 0, -Math.PI / 2);
  // 대물렌즈 통의 홈 · 눈금선
  for (const z of [-0.142, -0.07]) add(new THREE.TorusGeometry(0.0205, 0.0009, 4, 22), darkMetal, 0, 0, z);
  add(new THREE.BoxGeometry(0.0012, 0.0012, 0.04), brass, -0.006, 0.0205, -0.12);
  add(new THREE.CircleGeometry(0.0185, 20), new THREE.MeshStandardMaterial({ color: 0x2b2416, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.6 }), 0, 0, -0.1505, 0, Math.PI, 0);
  // 접안부 세로 홈 (고무 그립 갈비)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rib = add(new THREE.BoxGeometry(0.0035, 0.003, 0.042), paint, Math.cos(a) * 0.0214, Math.sin(a) * 0.0214, 0.133);
    rib.rotation.z = a;
    rib.rotation.x = 0.06 * Math.sin(a) * 0;
  }
  // 아이컵 안쪽 유리
  add(new THREE.CircleGeometry(0.0118, 18), new THREE.MeshBasicMaterial({ color: 0x0a0d10 }), 0, 0, 0.1785);

  // 터렛 블록 + 고저 다이얼(숫자 띠) + 황동 나사
  add(softBox(0.032, 0.016, 0.054), paint, 0, 0.0185, -0.008);
  for (const [sx, sz] of [[-0.012, -0.03], [0.012, -0.03], [-0.012, 0.014], [0.012, 0.014]]) {
    add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.001, 8), brass, sx, 0.0268, sz);
  }
  const drumMat = [new THREE.MeshStandardMaterial({ map: psoDrumTexture(), roughness: 0.6, metalness: 0.3 }), paint, paint];
  add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.011, 28), drumMat, 0, 0.033, -0.008);
  add(new THREE.CylinderGeometry(0.0145, 0.0145, 0.007, 28), darkMetal, 0, 0.042, -0.008);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    add(new THREE.BoxGeometry(0.0014, 0.0068, 0.0014), paint, Math.cos(a) * 0.0146, 0.042, -0.008 + Math.sin(a) * 0.0146);
  }
  for (const [sx, sz] of [[-0.006, -0.011], [0.006, -0.005]]) add(new THREE.CylinderGeometry(0.0018, 0.0018, 0.001, 8), brass, sx, 0.0459, sz);
  // 오른쪽 편차 다이얼
  const wd = new THREE.Group();
  wd.position.set(0.024, 0.004, -0.008);
  wd.rotation.z = -Math.PI / 2;
  const wdBase = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.008, 24), drumMat);
  const wdCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.005, 24), darkMetal);
  wdCap.position.y = 0.0065;
  wd.add(wdBase, wdCap);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.0013, 0.005, 0.0013), paint);
    k.position.set(Math.cos(a) * 0.0126, 0.0065, Math.sin(a) * 0.0126);
    wd.add(k);
  }
  g.add(wd);

  // ---- 왼쪽 측면 마운트 ----
  const mx = -0.034;
  // 조준경을 붙잡는 위쪽 팔
  add(softBox(0.02, 0.012, 0.07), paint, -0.022, -0.012, -0.01);
  // 창이 뚫린 세로 브래킷 (테두리 4개 + 가운데 기둥)
  const bTop = -0.016;
  const bBot = -0.088;
  const bH = bTop - bBot;
  add(softBox(0.008, bH, 0.012), paint, mx, (bTop + bBot) / 2, -0.046);
  add(softBox(0.008, bH, 0.012), paint, mx, (bTop + bBot) / 2, 0.026);
  add(softBox(0.008, 0.012, 0.084), paint, mx, bBot + 0.006, -0.01);
  add(softBox(0.008, 0.01, 0.084), paint, mx, -0.05, -0.01);
  // 도브테일 레일 클램프 + 고정 레버
  add(softBox(0.012, 0.016, 0.07), darkMetal, mx + 0.006, bBot - 0.002, -0.01);
  const lever = add(softBox(0.004, 0.006, 0.05), paint, mx - 0.007, bBot + 0.004, 0.005);
  lever.rotation.x = -0.15;
  add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.006, 10), matteMetal, mx - 0.008, bBot + 0.004, 0.03, 0, 0, Math.PI / 2);
  // 황동 고정 나사들
  for (const [y, z] of [[bBot + 0.01, -0.046], [bBot + 0.022, -0.046], [bBot + 0.01, 0.026], [-0.03, 0.026]]) {
    add(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0012, 10), brass, mx - 0.0045, y, z, 0, 0, Math.PI / 2);
  }
  // 조명 스위치 상자 (ВКЛ / ВЫКЛ) + 토글
  add(softBox(0.014, 0.03, 0.026), paint, mx - 0.004, -0.034, -0.06);
  add(softBox(0.004, 0.012, 0.01), darkMetal, mx - 0.012, -0.036, -0.053);
  const wire = add(new THREE.TorusGeometry(0.008, 0.0012, 4, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 }), mx + 0.004, -0.024, -0.046, 0, Math.PI / 2, 0);
  wire.scale.set(1, 0.7, 1);
  // 황동 배터리통 (뒤로 향한 원통 + 널링 캡)
  add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.03, 16), paint, mx + 0.002, -0.066, 0.042, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0075, 0.0075, 0.016, 16), brass, mx + 0.002, -0.066, 0.064, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0082, 0.0078, 0.012, 18), darkMetal, mx + 0.002, -0.066, 0.078, Math.PI / 2);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    add(new THREE.BoxGeometry(0.0012, 0.0012, 0.011), paint, mx + 0.002 + Math.cos(a) * 0.0082, -0.066 + Math.sin(a) * 0.0082, 0.078);
  }
  // 끈 달린 고무 렌즈캡 (스위치 상자 앞에 매달림)
  const capG = new THREE.Group();
  capG.position.set(mx - 0.012, -0.06, -0.09);
  capG.rotation.set(0.3, 0.6, 0.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 6, 20), rub);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 18), rub);
  disc.position.z = -0.002;
  capG.add(ring, disc);
  g.add(capG);
  const strap = add(new THREE.TorusGeometry(0.02, 0.0012, 4, 14, Math.PI * 0.9), rub, mx - 0.008, -0.045, -0.078, 0, Math.PI / 2, 0.6);
  strap.scale.set(1, 1.3, 1);

  if (window.UrbanFPS.weaponEnvMap) g.traverse((o) => { if (o.isMesh && !Array.isArray(o.material) && o.material.metalness > 0.5 && !o.material.envMap) o.material.envMap = window.UrbanFPS.weaponEnvMap; });
  return g;
}

function addScopeMesh(group, yCenter, zPos, length, darkMetal, matteMetal, objRadius = 0.031) {
  // 일체형 곡선 바디 (LatheGeometry): 접안부 → 파워링 → 튜브 → 대물렌즈 벨
  const L = length;
  const tR = 0.0205;
  const back = L / 2 + 0.065;   // 접안부 끝 (+z 쪽)
  const front = -L / 2 - 0.075; // 대물렌즈 끝 (-z 쪽)
  const prof = [
    [0.0, back + 0.002],
    [0.0225, back + 0.002],
    [0.0262, back - 0.004],
    [0.0268, back - 0.03],      // 접안 고무
    [0.0255, back - 0.045],
    [0.0232, back - 0.052],
    [0.0236, back - 0.06],      // 파워링
    [0.0236, back - 0.074],
    [tR, back - 0.088],
    [tR, front + 0.09],         // 메인 튜브
    [tR + 0.0012, front + 0.083],
    [objRadius * 0.92, front + 0.035], // 벨 곡선
    [objRadius, front + 0.012],
    [objRadius + 0.0015, front + 0.004],
    [objRadius + 0.0015, front],
    [0.0, front]
  ];
  // Lathe 는 y 축 기준 회전 → 프로파일의 두 번째 값을 y 로 쓰고 x 축 회전으로 눕힌다
  const pts = prof.map(p => new THREE.Vector2(p[0], -p[1]));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), darkMetal);
  body.rotation.x = -Math.PI / 2;
  body.position.set(0, yCenter, zPos);
  group.add(body);

  // 파워 링 돌기 (손잡이 핀) & 배율 눈금 띠
  const ring = (r, w, z, mat) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 22), mat);
    m.position.set(0, yCenter, zPos + z);
    group.add(m);
    return m;
  };
  ring(0.0238, 0.0012, back - 0.062, matteMetal);
  ring(0.0238, 0.0012, back - 0.072, matteMetal);
  ring(0.0268, 0.0008, back - 0.012, matteMetal);
  ring(0.0268, 0.0008, back - 0.022, matteMetal);
  const throwLever = new THREE.Mesh(softBox(0.006, 0.014, 0.008), matteMetal);
  throwLever.position.set(0.024, yCenter + 0.008, zPos + back - 0.067);
  group.add(throwLever);
  ring(objRadius + 0.0005, 0.0011, front + 0.008, matteMetal);

  // 스코프 링 2개 + 일체형 마운트 (둥근 모서리)
  const ringZ = [zPos + L * 0.3, zPos - L * 0.28];
  for (const rz of ringZ) {
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.0222, 0.0034, 8, 20), darkMetal);
    r1.position.set(0, yCenter, rz);
    group.add(r1);
    const cap = new THREE.Mesh(softBox(0.026, 0.006, 0.014), darkMetal);
    cap.position.set(0, yCenter + 0.024, rz);
    group.add(cap);
    for (const sx of [-0.016, 0.016]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.004, 8), matteMetal);
      screw.position.set(sx, yCenter + 0.028, rz);
      group.add(screw);
    }
    const leg = new THREE.Mesh(softBox(0.02, 0.018, 0.016), darkMetal);
    leg.position.set(0, yCenter - 0.03, rz);
    group.add(leg);
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.006, 8), matteMetal);
    clamp.rotation.z = Math.PI / 2;
    clamp.position.set(0.013, yCenter - 0.034, rz);
    group.add(clamp);
  }
  const mount = new THREE.Mesh(softBox(0.03, 0.01, Math.abs(ringZ[0] - ringZ[1]) + 0.03), darkMetal);
  mount.position.set(0, yCenter - 0.04, (ringZ[0] + ringZ[1]) / 2);
  group.add(mount);

  // 터렛: 하우징 + 널링 캡 + 눈금 띠
  const saddle = new THREE.Mesh(softBox(0.034, 0.03, 0.04), darkMetal);
  saddle.position.set(0, yCenter + 0.004, zPos);
  group.add(saddle);
  const turret = (axis) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0125, 0.012, 16), darkMetal);
    base.position.y = 0.006;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.0128, 0.0128, 0.012, 24), matteMetal);
    knob.position.y = 0.018;
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.0128, 16, 6, 0, Math.PI * 2, 0, Math.PI * 0.18), matteMetal);
    top.position.y = 0.0118 + 0.012;
    g.add(base, knob, top);
    for (let i = 0; i < 12; i++) { // 널링 홈
      const a = (i / 12) * Math.PI * 2;
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.011, 0.0016), darkMetal);
      k.position.set(Math.cos(a) * 0.0129, 0.018, Math.sin(a) * 0.0129);
      g.add(k);
    }
    if (axis === 'y') g.position.set(0, yCenter + 0.016, zPos);
    else { g.rotation.z = -Math.PI / 2; g.position.set(0.016, yCenter, zPos); }
    group.add(g);
  };
  turret('y');
  turret('x');
  // 좌측 패럴랙스/조명 노브
  const para = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 18), matteMetal);
  para.rotation.z = Math.PI / 2;
  para.position.set(-0.023, yCenter, zPos);
  group.add(para);

  // 플립업 렌즈 캡 (열린 상태)
  const capMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.8, metalness: 0.05 });
  const fCap = new THREE.Mesh(new THREE.CylinderGeometry(objRadius + 0.003, objRadius + 0.003, 0.004, 20), capMat);
  fCap.position.set(-(objRadius + 0.006), yCenter + objRadius * 0.4, zPos + front - 0.004);
  fCap.rotation.set(Math.PI / 2, 0, Math.PI / 2 - 0.35);
  group.add(fCap);
  const rCap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.004, 20), capMat);
  rCap.position.set(0.03, yCenter + 0.014, zPos + back + 0.006);
  rCap.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.35);
  group.add(rCap);
}

// 조준경 부품 표시: 이 함수들이 그룹에 추가한 객체에 userData.optic = true (두께 압축 제외용)
{
  const markOptic = (fn) => function (group, ...args) {
    const n0 = group.children.length;
    const r = fn.call(this, group, ...args);
    for (let i = n0; i < group.children.length; i++) group.children[i].userData.optic = true;
    return r;
  };
  addRoundRedDotOptic = markOptic(addRoundRedDotOptic);
  addAcogMesh = markOptic(addAcogMesh);
  addPSOMesh = markOptic(addPSOMesh);
  addScopeMesh = markOptic(addScopeMesh);
  const _buildRMR = buildRMR;
  buildRMR = function (...a) { const g = _buildRMR(...a); g.userData.optic = true; return g; };
  const _buildHolo = buildHoloSight;
  buildHoloSight = function (...a) { const g = _buildHolo(...a); g.userData.optic = true; return g; };
}

// 지정사수 소총 길이 배율 (모델 + 카탈로그 총구 위치에 같이 적용)
window.UrbanFPS.DMR_LENGTH_SCALE = { ar15: 1.15, psg1: 1.15, sks: 1.15, vss: 1.15, mk14: 1.15 };

window.UrbanFPS.buildWeaponMesh = function buildWeaponMesh(id) {
  const group = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1d2127, roughness: 0.38, metalness: 0.82 });
  const matteMetal = new THREE.MeshStandardMaterial({ color: 0x2e343d, roughness: 0.48, metalness: 0.65 });
  const steelGray = new THREE.MeshStandardMaterial({ color: 0x7c848e, roughness: 0.28, metalness: 0.88 });
  const polymer = new THREE.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.78, metalness: 0.12 });
  const tanPolymer = new THREE.MeshStandardMaterial({ color: 0x9b8662, roughness: 0.72, metalness: 0.12 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e21, roughness: 0.68 });
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3f4c38, roughness: 0.75 });
  // 광학 렌즈: 파란 코팅 느낌을 줄인 거의 투명한 유리 (약간의 호박색 반사)
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xe8e2d4, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false });

  let slideMesh = null;
  let magMesh = null;
  let chargingHandle = null;
  let magRestPos = { x: 0, y: -0.1, z: -0.05 };
  let handleRestZ = 0.12;
  let muzzleZ = -0.7;
  let muzzleY = 0.012;
  let spinner = null;

  if (window.UrbanFPS.isPistol(id)) {
    const P = {
      p320: { frame: tanPolymer, slide: darkMetal, len: 0.21, h: 0.034, w: 0.035, optic: 'rds', sightY: 0.064 },
      glock19: { frame: polymer, slide: darkMetal, len: 0.2, h: 0.034, w: 0.034, optic: 'rds', sightY: 0.064 },
      m1911: { frame: steelGray, slide: steelGray, len: 0.22, h: 0.03, w: 0.03, optic: 'iron', sightY: 0.052, grips: woodMat, hammer: true },
      deagle: {
        frame: new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.22, metalness: 0.95 }),
        slide: new THREE.MeshStandardMaterial({ color: 0xc9ced5, roughness: 0.18, metalness: 0.95 }),
        len: 0.27, h: 0.042, w: 0.04, optic: 'rds', sightY: 0.074, grips: polymer, hammer: true, rib: true
      }
    }[id] || { frame: polymer, slide: darkMetal, len: 0.2, h: 0.034, w: 0.034, optic: 'rds', sightY: 0.064 };
    const add = (geo, mat, x, y, z, rx = 0, parent = group) => {
      const me = new THREE.Mesh(geo, mat);
      me.position.set(x, y, z);
      me.rotation.x = rx;
      parent.add(me);
      return me;
    };
    const B = (w, h, d) => softBox(w, h, d);
    const slideFront = -0.025 - P.len / 2;

    // Frame, dust cover rail, grip (with side panels), beavertail, trigger guard & trigger
    add(B(P.w * 1.02, 0.026, P.len * 0.88), P.frame, 0, 0, -0.02);
    add(B(P.w * 0.8, 0.01, 0.05), P.frame, 0, -0.016, slideFront + 0.06);
    add(B(P.w * 0.97, 0.108, 0.052), P.frame, 0, -0.062, 0.047, -0.26);
    if (P.grips) {
      add(B(P.w * 1.12, 0.07, 0.04), P.grips, 0, -0.06, 0.047, -0.26);
    } else {
      for (let i = 0; i < 4; i++) add(B(P.w * 1.04, 0.004, 0.046), polymer, 0, -0.03 - i * 0.018, 0.04 + i * 0.005, -0.26);
    }
    add(B(P.w * 0.9, 0.01, 0.03), P.frame, 0, 0.0, 0.08, 0.35);
    {
      // 둥근 방아쇠울 (반 토러스) + 곡선 방아쇠
      const tg = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0042, 8, 18, Math.PI), P.frame);
      tg.rotation.set(0, Math.PI / 2, Math.PI);
      tg.scale.set(1, 1.0, 1.05);
      tg.position.set(0, -0.013, -0.012);
      group.add(tg);
      const trig = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0028, 6, 10, Math.PI * 0.55), steelGray);
      trig.rotation.set(0, Math.PI / 2, -Math.PI * 0.3);
      trig.position.set(0, -0.022, 0.004);
      group.add(trig);
      // 프레임 앞쪽 레일 홈 + 측면 텍스처
      for (let i = 0; i < 2; i++) add(B(P.w * 0.84, 0.003, 0.006), polymer, 0, -0.021, slideFront + 0.045 + i * 0.014);
      // 테이크다운 레버 & 슬라이드 정지 레버
      add(B(0.003, 0.006, 0.012), steelGray, -P.w / 2 - 0.002, 0.004, -0.02);
      add(B(0.003, 0.004, 0.026), steelGray, -P.w / 2 - 0.002, 0.008, 0.005);
    }
    add(B(0.006, 0.01, 0.014), steelGray, -P.w / 2 - 0.002, -0.004, 0.02); // slide stop / mag release

    // Magazine with base plate
    magMesh = new THREE.Group();
    add(B(P.w * 0.8, 0.095, 0.04), darkMetal, 0, 0, 0, 0, magMesh);
    add(B(P.w * 0.95, 0.01, 0.046), polymer, 0, -0.05, 0.002, 0, magMesh);
    magRestPos = { x: 0, y: -0.068, z: 0.048 };
    magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
    magMesh.rotation.x = -0.26;
    group.add(magMesh);

    // Slide: body, serrations, ejection port, sights, optic
    slideMesh = new THREE.Group();
    const sy = 0.012 + P.h / 2;
    add(B(P.w, P.h, P.len), P.slide, 0, sy, -0.025, 0, slideMesh);
    if (P.rib) add(B(P.w * 0.55, 0.008, P.len * 0.9), P.slide, 0, sy + P.h / 2 + 0.004, -0.03, 0, slideMesh);
    for (let i = 0; i < 6; i++) {
      add(B(P.w + 0.002, P.h * 0.75, 0.0025), polymer, 0, sy, -0.025 + P.len / 2 - 0.012 - i * 0.0065, 0, slideMesh);
    }
    add(B(0.003, P.h * 0.45, 0.04), new THREE.MeshBasicMaterial({ color: 0x050607 }), P.w / 2 + 0.0005, sy + P.h * 0.12, -0.015, 0, slideMesh);
    if (P.optic === 'rds') {
      // 슬라이드에 직접 얹은 RMR (슬라이드와 함께 움직임)
      const rmr = buildRMR(0.78, darkMetal, matteMetal, glassMat);
      rmr.position.set(0, P.sightY, 0.034);
      slideMesh.add(rmr);
      const slideTop = 0.012 + P.h + (P.rib ? 0.008 : 0);
      const plateH = Math.max(0.002, P.sightY - 0.018 * 0.78 - slideTop);
      add(B(0.024, plateH, 0.034), darkMetal, 0, slideTop + plateH / 2, 0.034, 0, slideMesh);
      add(B(0.004, 0.006, 0.006), darkMetal, 0, 0.012 + P.h + 0.003, slideFront + 0.012, 0, slideMesh);
    } else {
      // Iron sights with tritium dots
      const top = 0.012 + P.h;
      add(B(0.004, P.sightY - top + 0.002, 0.006), darkMetal, 0, (P.sightY + top) / 2 - 0.002, slideFront + 0.012, 0, slideMesh);
      add(B(0.0025, 0.0025, 0.002), new THREE.MeshBasicMaterial({ color: 0x86efac }), 0, P.sightY - 0.002, slideFront + 0.0085, 0, slideMesh);
      add(B(0.006, P.sightY - top + 0.002, 0.008), darkMetal, -0.006, (P.sightY + top) / 2 - 0.002, 0.065, 0, slideMesh);
      add(B(0.006, P.sightY - top + 0.002, 0.008), darkMetal, 0.006, (P.sightY + top) / 2 - 0.002, 0.065, 0, slideMesh);
    }
    group.add(slideMesh);
    if (P.hammer) add(B(0.01, 0.018, 0.012), darkMetal, 0, 0.022, 0.085, -0.4);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.03, 10), matteMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, sy, slideFront - 0.005);
    group.add(barrel);
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 10), new THREE.MeshBasicMaterial({ color: 0x050607 }));
    bore.position.set(0, sy, slideFront - 0.021);
    bore.rotation.y = Math.PI;
    group.add(bore);
    muzzleY = sy;
    muzzleZ = slideFront - 0.03;
  } else if (id === 'uzi') {
    const u = buildUZI(group, darkMetal, matteMetal, polymer);
    magMesh = u.magMesh;
    magRestPos = u.magRestPos;
    chargingHandle = u.chargingHandle;
    handleRestZ = u.handleRestZ;
    muzzleY = u.muzzleY;
    muzzleZ = u.muzzleZ;
  } else if (id === 'm134') {
    const mg = buildMinigun(group, {
      dark: darkMetal, matte: matteMetal, steel: steelGray, black: polymer, olive: oliveMat
    });
    spinner = mg.spinner;
    muzzleZ = mg.muzzleZ;
    muzzleY = mg.muzzleY;
  } else {
    // Rifles / SMGs / Snipers / LMGs — each with a unique silhouette & colors
    const lgMats = {
      shellBrass: new THREE.MeshStandardMaterial({ color: 0xb08d3c, roughness: 0.35, metalness: 0.9 }),
      black: polymer, matte: matteMetal, steel: steelGray, dark: darkMetal, tan: tanPolymer, olive: oliveMat,
      wood: woodMat, glass: glassMat,
      gray: new THREE.MeshStandardMaterial({ color: 0x5b636e, roughness: 0.42, metalness: 0.7 }),
      sand: new THREE.MeshStandardMaterial({ color: 0xa8936a, roughness: 0.7, metalness: 0.1 }),
      woodRed: new THREE.MeshStandardMaterial({ color: 0x7a3a1c, roughness: 0.65 }),
      woodLight: new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.66 }),
      gunmetal: new THREE.MeshStandardMaterial({ color: 0x3d4654, roughness: 0.45, metalness: 0.6 }),
      bakelite: new THREE.MeshStandardMaterial({ color: 0x8a4a1f, roughness: 0.55, metalness: 0.1 }),
      port: new THREE.MeshBasicMaterial({ color: 0x050607 }),
      shell: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5, metalness: 0.2 })
    };
    const lg = buildLongGun(id, group, lgMats);
    magMesh = lg.magMesh;
    magRestPos = lg.magRestPos;
    chargingHandle = lg.chargingHandle;
    handleRestZ = lg.handleRestZ;
    muzzleZ = lg.muzzleZ;
    muzzleY = lg.muzzleY;
  }

  // 모든 총 두께(x) 3/4 · 지정사수(DMR) 총은 길이(z) 늘림
  //  부품을 body 그룹으로 옮겨 비율 조절 (탄창/장전손잡이 위치는 body 기준이라 그대로 유효)
  {
    const lenScale = window.UrbanFPS.DMR_LENGTH_SCALE[id] || 1;
    const body = new THREE.Group();
    while (group.children.length) body.add(group.children[0]);
    body.scale.set(0.75, 1, lenScale);
    group.add(body);
    muzzleZ *= lenScale;
    // 둥근 부품(총열 · 총구 · 링 · 드럼 등)과 조준경(레드닷 · 홀로 · 스코프)은 원래 굵기 유지:
    //  body 의 x 축 압축을 그 부품의 '월드 x 를 향한 로컬 축' 스케일로 되돌림
    const ROUND = ['CylinderGeometry', 'TorusGeometry', 'SphereGeometry', 'LatheGeometry', 'ConeGeometry', 'CircleGeometry', 'RingGeometry'];
    const targets = [];
    const visit = (o, insideOptic) => {
      for (const c of o.children) {
        if (insideOptic) continue;
        if (c.userData && c.userData.optic) { targets.push(c); continue; }
        if (c.isMesh && c.geometry && ROUND.includes(c.geometry.type)) targets.push(c);
        visit(c, false);
      }
    };
    visit(body, false);
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    for (const t of targets) {
      q.identity();
      for (let o = t; o && o !== body; o = o.parent) q.premultiply(o.quaternion);
      v.set(1, 0, 0).applyQuaternion(q.clone().invert());
      const ax = Math.abs(v.x) >= Math.abs(v.y) && Math.abs(v.x) >= Math.abs(v.z) ? 'x' : (Math.abs(v.y) >= Math.abs(v.z) ? 'y' : 'z');
      t.scale[ax] /= 0.75;
    }
  }

  // 환경 반사 맵으로 금속/폴리머 질감 향상
  const env = window.UrbanFPS.weaponEnvMap;
  if (env) {
    group.traverse((o) => {
      if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.material.envMap) {
        o.material.envMap = env;
        o.material.envMapIntensity = o.material.metalness > 0.5 ? 1.0 : 0.55;
        o.material.needsUpdate = true;
      }
    });
  }

  const muzzleFlash = window.UrbanFPS.createEnhancedMuzzleFlash(0, muzzleY, muzzleZ);
  group.add(muzzleFlash);

  return { group, slideMesh, magMesh, magRestPos, chargingHandle, handleRestZ, muzzleFlash, spinner, muzzleY, muzzleZ };
};

window.UrbanFPS.createSVDMesh = function createSVDMesh() {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.4, metalness: 0.8 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x734423, roughness: 0.7 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.082, 0.36), steelMat);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.09, 0.3), woodMat);
  stock.position.set(0, -0.015, 0.31);
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.056, 0.28), woodMat);
  handguard.position.set(0, 0.008, -0.31);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.62, 8), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.012, -0.58);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.07), steelMat);
  mag.position.set(0, -0.085, -0.04);
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 10), steelMat);
  scope.rotation.x = Math.PI / 2;
  scope.position.set(0, 0.082, -0.02);
  g.add(receiver, stock, handguard, barrel, mag, scope);
  return g;
};

// RPG-7D 대전차 로켓 발사기 (적 RPG 사수용)
window.UrbanFPS.createRPGMesh = function createRPGMesh() {
  const g = new THREE.Group();
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0x3a4030, roughness: 0.7, metalness: 0.4 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e21, roughness: 0.7 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.45, metalness: 0.75 });
  const warheadMat = new THREE.MeshStandardMaterial({ color: 0x55603f, roughness: 0.6, metalness: 0.3 });

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 12), tubeMat);
  tube.rotation.x = Math.PI / 2;
  const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 12), woodMat);
  heatShield.rotation.x = Math.PI / 2;
  heatShield.position.z = 0.02;
  const venturi = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.035, 0.14, 12, 1, true), steelMat);
  venturi.rotation.x = Math.PI / 2;
  venturi.position.z = 0.53;
  const grip1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.035), woodMat);
  grip1.position.set(0, -0.075, -0.05);
  const grip2 = grip1.clone();
  grip2.position.z = 0.1;
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.08), steelMat);
  sight.position.set(-0.045, 0.04, -0.08);

  const warhead = new THREE.Group();
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 10), warheadMat);
  neck.rotation.x = Math.PI / 2;
  neck.position.z = -0.55;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 12), warheadMat);
  body.rotation.x = Math.PI / 2;
  body.position.z = -0.68;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 12), warheadMat);
  cone.rotation.x = -Math.PI / 2;
  cone.position.z = -0.82;
  warhead.add(neck, body, cone);

  g.add(tube, heatShield, venturi, grip1, grip2, sight, warhead);
  g.userData.warhead = warhead;
  return g;
};

// 비행 중인 RPG 로켓
window.UrbanFPS.createRocketMesh = function createRocketMesh() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x55603f, roughness: 0.6, metalness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.3, 10), mat);
  body.rotation.x = Math.PI / 2;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 10), mat);
  cone.rotation.x = -Math.PI / 2;
  cone.position.z = -0.23;
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.45, 8),
    new THREE.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 0.9 })
  );
  flame.rotation.x = Math.PI / 2;
  flame.position.z = 0.38;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff4c2 }));
  core.position.z = 0.18;
  g.add(body, cone, flame, core);
  const light = new THREE.PointLight(0xff9a3a, 2.2, 10, 1.6);
  light.position.z = 0.3;
  g.add(light);
  return g;
};

window.UrbanFPS.createAKMMesh = function createAKMMesh() {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.45, metalness: 0.75 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e21, roughness: 0.72 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x3f2414, roughness: 0.8 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.085, 0.34), steelMat);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.095, 0.26), woodMat);
  stock.position.set(0, -0.015, 0.28);
  stock.rotation.x = 0.08;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.045), gripMat);
  grip.position.set(0, -0.085, 0.11);
  grip.rotation.x = -0.32;
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.062, 0.24), woodMat);
  handguard.position.set(0, 0.006, -0.28);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.48, 8), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.01, -0.44);
  const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.12, 0.068), steelMat);
  magTop.position.set(0, -0.09, -0.06);
  magTop.rotation.x = 0.18;
  const magBottom = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.12, 0.064), steelMat);
  magBottom.position.set(0, -0.19, -0.095);
  magBottom.rotation.x = 0.42;
  g.add(receiver, stock, grip, handguard, barrel, magTop, magBottom);
  return g;
};

window.UrbanFPS.createM2BrowningMesh = function createM2BrowningMesh() {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.4, metalness: 0.82 });
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3f4c38, roughness: 0.75 });

  // Tripod legs
  const legGeo = new THREE.CylinderGeometry(0.025, 0.02, 1.35, 8);
  const leg1 = new THREE.Mesh(legGeo, darkMetal);
  leg1.position.set(0, 0.55, -0.35);
  leg1.rotation.x = -0.45;
  const leg2 = new THREE.Mesh(legGeo, darkMetal);
  leg2.position.set(-0.35, 0.55, 0.28);
  leg2.rotation.x = 0.42;
  leg2.rotation.z = -0.35;
  const leg3 = new THREE.Mesh(legGeo, darkMetal);
  leg3.position.set(0.35, 0.55, 0.28);
  leg3.rotation.x = 0.42;
  leg3.rotation.z = 0.35;
  g.add(leg1, leg2, leg3);

  // Turret gun head group (rotates with player aim)
  const head = new THREE.Group();
  head.position.set(0, 1.15, 0);
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.62), darkMetal);
  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.36, 12), darkMetal);
  shroud.rotation.x = Math.PI / 2;
  shroud.position.set(0, 0.02, -0.46);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.88, 12), darkMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, -0.78);
  const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.24), oliveMat);
  ammoBox.position.set(-0.16, -0.02, -0.05);
  const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), darkMetal);
  gripL.position.set(-0.05, 0, 0.34);
  const gripR = gripL.clone();
  gripR.position.x = 0.05;
  const flash = window.UrbanFPS.createEnhancedMuzzleFlash(0, 0.02, -1.25);

  head.add(receiver, shroud, barrel, ammoBox, gripL, gripR, flash);
  g.add(head);
  return { group: g, head, flash };
};

window.UrbanFPS.WeaponController = class WeaponController {
  constructor(camera, audio) {
    this.camera = camera;
    this.audio = audio;

    this.weaponRoot = new THREE.Group();
    this.camera.add(this.weaponRoot);

    this.weapons = ['m4a1', 'ar15', 'p320'].map((id) => this.instantiateWeapon(id));
    this.currentIndex = 0;
    this.isAds = false;
    this.adsProgress = 0;

    this.reloading = false;
    this.reloadTimer = 0;
    this.reloadStageFired = { magOut: false, magIn: false, boltRack: false };

    this.fireCooldown = 0;
    this.burstRemaining = 0;
    this.swappingTimer = 0;

    this.recoilKickZ = 0;
    this.recoilRotX = 0;
    this.pistolSlideKick = 0;
    this.bobPhase = 0;
    this.bobOffsetX = 0; // bob 오프셋 (위치 직접 수정 금지)
    this.bobOffsetY = 0;
    this.muzzleFlashTimer = 0;
    this.ammoPool = null; // 가방 탄약 (game.js에서 연결)

    this.muzzleLight = new THREE.PointLight(0xffaa44, 0, 14);
    this.camera.add(this.muzzleLight);

    this._attachCurrentMesh();
  }

  instantiateWeapon(id, magOverride = null, reserveOverride = null) {
    const cfg = window.UrbanFPS.WEAPON_CATALOG[id];
    return {
      ...cfg,
      mag: magOverride !== null ? magOverride : cfg.magSize,
      reserve: reserveOverride !== null ? reserveOverride : cfg.reserveMax,
      fireMode: cfg.defaultFireMode,
      scopeZoom: cfg.defaultZoom || 1.0,
      meshData: window.UrbanFPS.buildWeaponMesh(cfg.id)
    };
  }

  // Swap currently held weapon with a dropped weapon on the ground!
  swapCurrentWeaponWith(newId, savedMag = null, savedReserve = null) {
    const oldW = this.getCurrentWeapon();
    const oldInfo = { id: oldW.id, mag: oldW.mag, reserve: oldW.reserve };

    const newW = this.instantiateWeapon(newId, savedMag, savedReserve);
    this.weapons[this.currentIndex] = newW;
    this.reloading = false;
    this.reloadTimer = 0;
    this.burstRemaining = 0;
    this.isAds = false;
    this.adsProgress = 0;
    this.swappingTimer = newW.drawTime;
    this._attachCurrentMesh();
    this.audio.playReloadStage('boltRack');
    return { newW, oldInfo };
  }

  // 슬롯 규칙: 1·2번 = 주무기, 3번 = 권총 전용 (최대 3정)
  slotFor(id) {
    if (window.UrbanFPS.isPistol(id)) return 2;
    return this.currentIndex < 2 ? this.currentIndex : 0;
  }

  equipIntoSlot(slot, id, savedMag = null, savedReserve = null) {
    const old = this.weapons[slot];
    const oldInfo = old ? { id: old.id, mag: old.mag, reserve: old.reserve } : null;
    const newW = this.instantiateWeapon(id, savedMag, savedReserve);
    this.weapons[slot] = newW;
    this.currentIndex = slot;
    this.reloading = false;
    this.reloadTimer = 0;
    this.burstRemaining = 0;
    this.isAds = false;
    this.adsProgress = 0;
    this.swappingTimer = newW.drawTime;
    this._attachCurrentMesh();
    this.audio.playReloadStage('boltRack');
    return { newW, oldInfo };
  }

  grantSupplyWeapon(id) {
    const newW = this.instantiateWeapon(id);
    if (this.weapons.length >= 4) {
      this.weapons[3] = newW;
    } else {
      this.weapons.push(newW);
    }
    this.switchWeapon(3);
    return newW;
  }

  addAmmoForType(ammoType, mags = 2) {
    let added = 0;
    for (const w of this.weapons) {
      if (!ammoType || w.ammoType === ammoType) {
        const amt = Math.ceil(w.magSize * mags);
        w.reserve = Math.min(w.reserveMax, w.reserve + amt);
        added += amt;
      }
    }
    return added;
  }

  adjustScopeZoom(delta) {
    const w = this.getCurrentWeapon();
    if (w.opticType !== 'scope' || !w.zoomAdjustable) return w.scopeZoom;
    w.scopeZoom = Math.max(w.minZoom, Math.min(w.maxZoom, w.scopeZoom + delta));
    return w.scopeZoom;
  }

  // 휠 1칸 = 현재 배율의 약 15% (고배율에서도 빠르게 조절)
  stepScopeZoom(dir) {
    const w = this.getCurrentWeapon();
    const step = Math.max(0.25, w.scopeZoom * 0.15);
    return this.adjustScopeZoom(dir * step);
  }

  getFireModeLabel(mode) {
    if (mode === 'AUTO') return '연발 AUTO';
    if (mode === 'BURST') return '점사 BURST';
    return '단발 SEMI';
  }

  _attachCurrentMesh() {
    while (this.weaponRoot.children.length > 0) {
      this.weaponRoot.remove(this.weaponRoot.children[0]);
    }
    const w = this.getCurrentWeapon();
    this.weaponRoot.add(w.meshData.group);
    w.meshData.muzzleFlash.visible = false;
    this.spin = 0;
    if (w.meshData.magMesh) {
      const r = w.meshData.magRestPos;
      w.meshData.magMesh.position.set(r.x, r.y, r.z);
    }
    if (w.meshData.chargingHandle) {
      w.meshData.chargingHandle.position.z = w.meshData.handleRestZ;
    }
  }

  getCurrentWeapon() {
    return this.weapons[this.currentIndex];
  }

  switchWeapon(index) {
    if (index < 0 || index >= this.weapons.length || index === this.currentIndex) return false;
    this.reloading = false;
    this.reloadTimer = 0;
    this.burstRemaining = 0;
    this.currentIndex = index;
    this.swappingTimer = this.getCurrentWeapon().drawTime;
    this.isAds = false;
    this.adsProgress = 0;
    this._attachCurrentMesh();
    return true;
  }

  toggleFireMode() {
    const w = this.getCurrentWeapon();
    if (w.fireModes.length <= 1) return w.fireMode;
    const idx = w.fireModes.indexOf(w.fireMode);
    w.fireMode = w.fireModes[(idx + 1) % w.fireModes.length];
    this.burstRemaining = 0;
    this.audio.playReloadStage('boltRack');
    return w.fireMode;
  }

  startReload() {
    const w = this.getCurrentWeapon();
    if (this.reloading || this.swappingTimer > 0) return false;
    const pool = this.ammoPool ? (this.ammoPool[w.ammoType] || 0) : 0;
    if (w.mag >= w.magSize || (w.reserve + pool) <= 0) return false;
    this.reloading = true;
    this.burstRemaining = 0;
    this.reloadTimer = w.reloadTime;
    this.reloadStageFired = { magOut: false, magIn: false, boltRack: false };
    this.isAds = false;
    return true;
  }

  tryShoot(isTriggerDown, justPressed) {
    const w = this.getCurrentWeapon();
    this.triggerHeld = isTriggerDown;
    if (this.reloading || this.swappingTimer > 0) return null;

    // 방아쇠를 놓으면 누적된 연사 타이밍은 버림 (고RPM 총기의 프레임 보정용 음수 쿨다운)
    if (!isTriggerDown && this.burstRemaining <= 0 && this.fireCooldown < 0) this.fireCooldown = 0;

    if (justPressed && w.fireMode === 'BURST' && this.burstRemaining <= 0) {
      this.burstRemaining = Math.min(3, w.mag);
    }

    let shouldFire = false;
    if (w.fireMode === 'AUTO') shouldFire = isTriggerDown;
    else if (w.fireMode === 'BURST') shouldFire = this.burstRemaining > 0;
    else shouldFire = justPressed;

    // 미니건: 총열이 완전히 회전해야 발사
    if (w.spinUp && this.spin < 1) return null;

    if (!shouldFire || this.fireCooldown > 0) return null;

    if (w.mag <= 0) {
      this.burstRemaining = 0;
      if (justPressed) {
        this.audio.playEmptyClick();
        this.startReload();
      }
      return null;
    }

    w.mag -= 1;
    this.shotCounter = (this.shotCounter || 0) + 1;
    if (w.fireMode === 'BURST') {
      this.burstRemaining = Math.max(0, this.burstRemaining - 1);
      this.fireCooldown = this.burstRemaining > 0 ? Math.min(0.07, 60 / w.rpm) : 0.22;
    } else if (w.fireMode === 'AUTO') {
      // 남은 음수 쿨다운을 이어받아 프레임레이트와 무관하게 정확한 RPM 유지
      this.fireCooldown = Math.max(-0.05, this.fireCooldown) + 60 / w.rpm;
    } else {
      this.fireCooldown = 60 / w.rpm;
    }

    // 총기 자체의 시각적 반동 (매 발 약간씩 다르게)
    const heavy = w.damage >= 80 ? 1.0 : w.damage >= 45 ? 0.7 : 0.45;
    const r = 0.85 + Math.random() * 0.3;
    this.recoilKickZ = Math.min(0.12, this.recoilKickZ * 0.4 + 0.085 * heavy * r);
    this.recoilRotX = Math.min(0.16, this.recoilRotX * 0.4 + 0.095 * heavy * r);
    this.recoilRoll = (Math.random() - 0.5) * 0.05 * heavy;
    if (w.meshData.slideMesh) this.pistolSlideKick = 0.045;

    const mf = w.meshData.muzzleFlash;
    const fs = this._flashScale(w);
    this.muzzleFlashTimer = this.muzzleFlashMax = 0.055 + Math.random() * 0.015;
    mf.visible = true;
    mf.rotation.z = Math.random() * Math.PI * 2;
    mf.scale.setScalar(fs * (0.8 + Math.random() * 0.45) * (w.spinUp ? 1.4 : 1));
    const U = mf.userData;
    if (U && U.starMat) {
      // 매 발 다른 모양: 텍스처 변형 · 길이 · 회전을 무작위로
      U.starMat.map = U.stars[(Math.random() * U.stars.length) | 0];
      U.star2Mat.map = U.stars[(Math.random() * U.stars.length) | 0];
      U.star2.rotation.z = Math.random() * Math.PI * 2;
      U.star.scale.setScalar(0.75 + Math.random() * 0.5);
      U.sideMats.forEach((m) => { m.map = U.sides[(Math.random() * U.sides.length) | 0]; });
      mf.children.forEach((ch) => { if (ch.isGroup) ch.scale.set(0.7 + Math.random() * 0.6, 0.8 + Math.random() * 0.5, 1); });
      U.glow.scale.setScalar(0.8 + Math.random() * 0.4);
      const supp = w.id === 'vss' || !!w.suppressed;
      U.supp = supp;
    }
    this.lastShotFlash = { strength: fs, suppressed: w.id === 'vss' || !!w.suppressed };
    this.muzzleLight.position.set(w.adsPos.x * (1 - this.adsProgress), 0, w.muzzleZ);
    this.muzzleLight.intensity = w.id === 'vss' ? 0.6 : 3.2;

    // 초고속 연사 총기는 소리를 한 발 걸러 재생 (오디오 과부하 방지)
    if (w.rpm < 1500 || this.shotCounter % 2 === 0) this.audio.playShot(w.id, 0);

    return {
      weapon: w,
      spread: THREE.MathUtils.lerp(w.hipSpread, w.adsSpread, this.adsProgress)
    };
  }

  // 총기별 화염 크기: 권총·기관단총은 작게, 저격총·산탄총·대구경은 크게, 소음기는 아주 작게
  _flashScale(w) {
    if (w.id === 'vss' || w.suppressed) return 0.3;
    const cat = w.category;
    let s = 0.75 + Math.min(1, (w.damage || 30) / 120) * 0.75;
    if (cat === 'PISTOL') s *= 0.7;
    else if (cat === 'SMG') s *= 0.8;
    else if (cat === 'SHOTGUN' || w.id === 'benelli') s *= 1.35;
    if (w.id === 'm82' || w.id === 'cheytac') s *= 1.25;
    return s;
  }

  // 마우스 이동에 따른 총기 관성 흔들림
  addLookDelta(dx, dy) {
    this.swayTargetX = Math.max(-0.06, Math.min(0.06, (this.swayTargetX || 0) - dx * 0.00028));
    this.swayTargetY = Math.max(-0.05, Math.min(0.05, (this.swayTargetY || 0) - dy * 0.00028));
  }

  update(dt, isMoving, isSprinting, stance, leanValue, mountedM2) {
    const w = this.getCurrentWeapon();
    this.fireCooldown = Math.max(-0.05, this.fireCooldown - dt);
    if (this.swappingTimer > 0) this.swappingTimer = Math.max(0, this.swappingTimer - dt);

    // 미니건 총열 회전 (방아쇠/우클릭 시 예열)
    if (w.spinUp) {
      const wantSpin = (this.triggerHeld || this.isAds) && !this.reloading && this.swappingTimer <= 0 && !mountedM2;
      this.spin = Math.max(0, Math.min(1, (this.spin || 0) + (wantSpin ? dt / w.spinUp : -dt / (w.spinUp * 1.8))));
      if (w.meshData.spinner) w.meshData.spinner.rotation.z += dt * this.spin * 55;
    } else {
      this.spin = 0;
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      const mf = w.meshData.muzzleFlash;
      if (this.muzzleFlashTimer <= 0) {
        mf.visible = false;
        this.muzzleLight.intensity = 0;
      } else if (mf.userData && mf.userData.starMat) {
        // 순간 최대 밝기 → 빠르게 사그라듦 (불꽃은 살짝 앞으로 늘어나며 꺼짐)
        const k = this.muzzleFlashTimer / (this.muzzleFlashMax || 0.06);
        const a = Math.pow(k, 0.6) * (mf.userData.supp ? 0.25 : 1);
        const U = mf.userData;
        U.starMat.opacity = a;
        U.star2Mat.opacity = a * 0.85;
        U.sideMats.forEach((m) => { m.opacity = a * 0.95; });
        U.glowMat.opacity = a * 0.55;
        this.muzzleLight.intensity = (w.id === 'vss' ? 0.5 : 3.4) * k * k;
      }
    }

    let reloadPosOffset = { x: 0, y: 0, z: 0 };
    let reloadRotOffset = { x: 0, y: 0, z: 0 };

    if (this.reloading) {
      this.reloadTimer -= dt;
      const progress = Math.min(1, Math.max(0, 1 - this.reloadTimer / w.reloadTime));

      if (progress >= 0.08 && !this.reloadStageFired.magOut) {
        this.reloadStageFired.magOut = true;
        this.audio.playReloadStage('magOut');
      }
      if (progress >= 0.56 && !this.reloadStageFired.magIn) {
        this.reloadStageFired.magIn = true;
        this.audio.playReloadStage('magIn');
      }
      if (progress >= 0.78 && !this.reloadStageFired.boltRack) {
        this.reloadStageFired.boltRack = true;
        this.audio.playReloadStage('boltRack');
      }

      const tiltEnvelope = Math.sin(progress * Math.PI);
      reloadRotOffset.z = 0.42 * tiltEnvelope;
      reloadRotOffset.y = 0.25 * tiltEnvelope;
      reloadRotOffset.x = 0.14 * tiltEnvelope;
      reloadPosOffset.x = -0.04 * tiltEnvelope;
      reloadPosOffset.y = -0.05 * tiltEnvelope;

      if (w.meshData.magMesh) {
        const rest = w.meshData.magRestPos;
        let dropAmt = 0;
        if (progress < 0.3) dropAmt = progress / 0.3;
        else if (progress < 0.4) dropAmt = 1.0;
        else if (progress < 0.62) dropAmt = 1.0 - (progress - 0.4) / 0.22;
        w.meshData.magMesh.position.y = rest.y - dropAmt * 0.24;
        if (progress >= 0.6 && progress <= 0.67) reloadPosOffset.y += 0.015;
      }

      if (progress >= 0.72 && progress <= 0.94) {
        const rackT = Math.sin(((progress - 0.72) / 0.22) * Math.PI);
        if (w.meshData.chargingHandle) w.meshData.chargingHandle.position.z = w.meshData.handleRestZ + rackT * 0.065;
        if (w.meshData.slideMesh) w.meshData.slideMesh.position.z = rackT * 0.05;
        reloadPosOffset.z += rackT * 0.025;
      } else if (w.meshData.chargingHandle) {
        w.meshData.chargingHandle.position.z = w.meshData.handleRestZ;
      }

      if (this.reloadTimer <= 0) {
        const needed = w.magSize - w.mag;
        const take = Math.min(needed, w.reserve);
        w.mag += take;
        w.reserve -= take;
        // 예비탄이 부족하면 가방(인벤토리) 탄약에서 자동 보충
        const still = needed - take;
        if (still > 0 && this.ammoPool && this.ammoPool[w.ammoType] > 0) {
          const fromBag = Math.min(still, this.ammoPool[w.ammoType]);
          this.ammoPool[w.ammoType] -= fromBag;
          w.mag += fromBag;
        }
        this.reloading = false;
        if (w.meshData.magMesh) {
          const rest = w.meshData.magRestPos;
          w.meshData.magMesh.position.set(rest.x, rest.y, rest.z);
        }
        if (w.meshData.chargingHandle) w.meshData.chargingHandle.position.z = w.meshData.handleRestZ;
      }
    }

    const targetAds = (!mountedM2 && this.isAds && !this.reloading && !isSprinting && this.swappingTimer <= 0) ? 1 : 0;
    const adsSpeed = w.opticType === 'scope' ? 9 : 12;
    this.adsProgress += (targetAds - this.adsProgress) * Math.min(1, dt * adsSpeed);

    let activeAdsFov = w.adsFov;
    if (w.opticType === 'scope') {
      const baseHalfRad = THREE.MathUtils.degToRad(75 / 2);
      activeAdsFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(baseHalfRad) / w.scopeZoom));
    }

    const targetFov = mountedM2 ? 62 : THREE.MathUtils.lerp(75, activeAdsFov, this.adsProgress);
    if (Math.abs(this.camera.fov - targetFov) > 0.04) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    const usingScopeOverlay = (!mountedM2 && w.opticType === 'scope' && this.adsProgress > 0.78);
    this.weaponRoot.visible = !usingScopeOverlay && !mountedM2;

    // bob 오프셋 먼저 계산 후 위치에 반영 (pos 직접 누산 금지 → 충돌 버그 방지)
    if (isMoving && !this.reloading) {
      this.bobPhase += dt * (isSprinting ? 13 : stance === 'prone' ? 4.5 : stance === 'crouch' ? 6 : 9.2);
      const bobScale = (1 - this.adsProgress * 0.85) * (isSprinting ? 1.5 : 1.0);
      this.bobOffsetX = Math.cos(this.bobPhase) * 0.008 * bobScale;
      this.bobOffsetY = Math.abs(Math.sin(this.bobPhase)) * 0.009 * bobScale;
    } else {
      this.bobOffsetX = THREE.MathUtils.lerp(this.bobOffsetX, 0, dt * 12);
      this.bobOffsetY = THREE.MathUtils.lerp(this.bobOffsetY, 0, dt * 12);
    }

    const pos = this.weaponRoot.position;
    pos.x = THREE.MathUtils.lerp(w.hipPos.x, w.adsPos.x, this.adsProgress) + reloadPosOffset.x + this.bobOffsetX;
    pos.y = THREE.MathUtils.lerp(w.hipPos.y, w.adsPos.y, this.adsProgress) + reloadPosOffset.y + this.bobOffsetY;
    pos.z = THREE.MathUtils.lerp(w.hipPos.z, w.adsPos.z, this.adsProgress) + reloadPosOffset.z;

    let rotX = reloadRotOffset.x;
    let rotY = reloadRotOffset.y;
    const rotZ = reloadRotOffset.z - leanValue * 0.12;

    if (isSprinting && this.adsProgress < 0.1 && !this.reloading) {
      pos.x -= 0.06;
      pos.y -= 0.05;
      rotY += 0.35;
      rotX -= 0.18;
    }

    if (this.swappingTimer > 0) {
      const p = this.swappingTimer / w.drawTime;
      pos.y -= p * 0.22;
      rotX -= p * 0.5;
    }

    this.recoilKickZ += (0 - this.recoilKickZ) * Math.min(1, dt * 16);
    this.recoilRotX += (0 - this.recoilRotX) * Math.min(1, dt * 14);
    this.recoilRoll = (this.recoilRoll || 0) * Math.max(0, 1 - dt * 12);
    pos.z += this.recoilKickZ;
    rotX += this.recoilRotX;

    // 관성 흔들림: 시선 이동의 반대 방향으로 총이 살짝 늦게 따라옴 (조준 시 감소)
    this.swayTargetX = (this.swayTargetX || 0) * Math.max(0, 1 - dt * 9);
    this.swayTargetY = (this.swayTargetY || 0) * Math.max(0, 1 - dt * 9);
    this.swayX = THREE.MathUtils.lerp(this.swayX || 0, this.swayTargetX, Math.min(1, dt * 10));
    this.swayY = THREE.MathUtils.lerp(this.swayY || 0, this.swayTargetY, Math.min(1, dt * 10));
    const swayScale = 1 - this.adsProgress * 0.8;
    rotY += this.swayX * swayScale;
    rotX += this.swayY * swayScale;
    pos.x += this.swayX * 0.25 * swayScale;

    // 숨쉬기 (정지 시 미세한 상하 움직임)
    this.breathPhase = (this.breathPhase || 0) + dt * 1.6;
    pos.y += Math.sin(this.breathPhase) * 0.0016 * (1 - this.adsProgress * 0.7);

    this.weaponRoot.rotation.set(rotX, rotY, rotZ + this.recoilRoll);

    if (w.meshData.slideMesh && !this.reloading) {
      this.pistolSlideKick += (0 - this.pistolSlideKick) * Math.min(1, dt * 24);
      w.meshData.slideMesh.position.z = this.pistolSlideKick;
    }

    return { usingScopeOverlay };
  }
};

// 총기 금속 반사용 간이 환경맵 (하늘/지면 그라데이션 + 소프트박스)
window.UrbanFPS.createWeaponEnvMap = function createWeaponEnvMap(renderer) {
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const colors = [];
  const pos = geo.attributes.position;
  const top = new THREE.Color(0xdfe6ee);
  const mid = new THREE.Color(0x8a919a);
  const bottom = new THREE.Color(0x2a2c30);
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / 10;
    const c = t > 0 ? mid.clone().lerp(top, t) : mid.clone().lerp(bottom, -t);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const light = new THREE.Mesh(new THREE.PlaneGeometry(6, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  light.position.set(3, 7, -4);
  light.lookAt(0, 0, 0);
  scene.add(light);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  return rt.texture;
};