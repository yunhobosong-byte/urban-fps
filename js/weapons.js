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
    hipPos: { x: 0.24, y: -0.22, z: -0.44 }, adsPos: { x: 0, y: -0.092, z: -0.30 }, muzzleZ: -0.78
  },
  ar15: {
    id: 'ar15', name: 'AR-15 DMR', shortName: 'AR-15', ammoType: '5.56mm',
    opticName: '6x Variable Scope (1.5-8x)', opticType: 'scope',
    defaultZoom: 6.0, minZoom: 1.5, maxZoom: 8.0, zoomAdjustable: true,
    fireModes: ['SEMI', 'BURST', 'AUTO'], defaultFireMode: 'SEMI',
    rpm: 520, damage: 55, headMultiplier: 2.5, magSize: 20, reserveMax: 120,
    reloadTime: 2.2, adsFov: 14.6, hipSpread: 0.025, adsSpread: 0.0003,
    recoilPitch: 0.038, recoilYaw: 0.012, drawTime: 0.42,
    hipPos: { x: 0.25, y: -0.23, z: -0.48 }, adsPos: { x: 0, y: -0.098, z: -0.28 }, muzzleZ: -0.95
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
    opticName: '4x Variable Scope (1-4x)', opticType: 'scope',
    defaultZoom: 4.0, minZoom: 1.0, maxZoom: 4.0, zoomAdjustable: true,
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 625, damage: 45, headMultiplier: 2.35, magSize: 20, reserveMax: 140,
    reloadTime: 2.15, adsFov: 21.0, hipSpread: 0.018, adsSpread: 0.001,
    recoilPitch: 0.027, recoilYaw: 0.011, drawTime: 0.36,
    hipPos: { x: 0.24, y: -0.22, z: -0.45 }, adsPos: { x: 0, y: -0.095, z: -0.30 }, muzzleZ: -0.82
  },
  psg1: {
    id: 'psg1', name: 'HK PSG-1', shortName: 'PSG-1', ammoType: '7.62x51mm',
    opticName: '8x Variable Scope (3-12x)', opticType: 'scope',
    defaultZoom: 8.0, minZoom: 3.0, maxZoom: 12.0, zoomAdjustable: true,
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 240, damage: 85, headMultiplier: 2.6, magSize: 10, reserveMax: 60,
    reloadTime: 2.45, adsFov: 11.0, hipSpread: 0.032, adsSpread: 0.00018,
    recoilPitch: 0.048, recoilYaw: 0.01, drawTime: 0.48,
    hipPos: { x: 0.25, y: -0.23, z: -0.49 }, adsPos: { x: 0, y: -0.098, z: -0.28 }, muzzleZ: -1.0
  },
  m24: {
    id: 'm24', name: 'M24 SWS', shortName: 'M24', ammoType: '7.62x51mm',
    opticName: '8x Variable Sniper Scope (4-14x)', opticType: 'scope',
    defaultZoom: 8.0, minZoom: 4.0, maxZoom: 14.0, zoomAdjustable: true,
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 58, damage: 108, headMultiplier: 2.8, magSize: 5, reserveMax: 45,
    reloadTime: 2.6, adsFov: 11.0, hipSpread: 0.036, adsSpread: 0.00012,
    recoilPitch: 0.062, recoilYaw: 0.012, drawTime: 0.48,
    hipPos: { x: 0.25, y: -0.23, z: -0.48 }, adsPos: { x: 0, y: -0.096, z: -0.28 }, muzzleZ: -1.02
  },
  cheytac: {
    id: 'cheytac', name: 'CheyTac M200', shortName: 'CheyTac', ammoType: '.408',
    opticName: '15x Long-Range Scope (5-25x)', opticType: 'scope',
    defaultZoom: 15.0, minZoom: 5.0, maxZoom: 25.0, zoomAdjustable: true,
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 46, damage: 155, headMultiplier: 3.0, magSize: 7, reserveMax: 35,
    reloadTime: 2.9, adsFov: 5.8, hipSpread: 0.042, adsSpread: 0.00008,
    recoilPitch: 0.08, recoilYaw: 0.015, drawTime: 0.56,
    hipPos: { x: 0.26, y: -0.24, z: -0.5 }, adsPos: { x: 0, y: -0.102, z: -0.28 }, muzzleZ: -1.12
  },
  ump45: {
    id: 'ump45', name: 'HK UMP45', shortName: 'UMP45', ammoType: '.45ACP',
    opticName: 'Green Circle-Dot Sight', opticType: 'greencircle',
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 620, damage: 31, headMultiplier: 2.0, magSize: 25, reserveMax: 175,
    reloadTime: 1.85, adsFov: 58, hipSpread: 0.014, adsSpread: 0.002,
    recoilPitch: 0.018, recoilYaw: 0.01, drawTime: 0.28,
    hipPos: { x: 0.23, y: -0.21, z: -0.42 }, adsPos: { x: 0, y: -0.09, z: -0.29 }, muzzleZ: -0.66
  },
  m16: {
    id: 'm16', name: 'M16A4', shortName: 'M16', ammoType: '5.56mm',
    opticName: '3x Variable Scope (1-4x)', opticType: 'scope',
    defaultZoom: 3.0, minZoom: 1.0, maxZoom: 4.0, zoomAdjustable: true,
    fireModes: ['BURST', 'SEMI'], defaultFireMode: 'BURST',
    rpm: 800, damage: 33, headMultiplier: 2.3, magSize: 30, reserveMax: 180,
    reloadTime: 2.05, adsFov: 27.5, hipSpread: 0.019, adsSpread: 0.001,
    recoilPitch: 0.022, recoilYaw: 0.009, drawTime: 0.36,
    hipPos: { x: 0.24, y: -0.22, z: -0.46 }, adsPos: { x: 0, y: -0.095, z: -0.29 }, muzzleZ: -0.88
  },
  uzi: {
    id: 'uzi', name: 'IMI UZI', shortName: 'UZI', ammoType: '9mm',
    opticName: 'Iron Sight (기계식 조준기)', opticType: 'ironsight',
    fireModes: ['AUTO', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 900, damage: 22, headMultiplier: 1.9, magSize: 32, reserveMax: 224,
    reloadTime: 1.7, adsFov: 61, hipSpread: 0.016, adsSpread: 0.0032,
    recoilPitch: 0.016, recoilYaw: 0.013, drawTime: 0.24,
    hipPos: { x: 0.22, y: -0.21, z: -0.39 }, adsPos: { x: 0, y: -0.068, z: -0.30 }, muzzleZ: -0.56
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
    hipPos: { x: 0.24, y: -0.22, z: -0.47 }, adsPos: { x: 0, y: -0.092, z: -0.29 }, muzzleZ: -0.9
  },
  vss: {
    id: 'vss', name: 'VSS VINTOREZ', shortName: 'VSS', ammoType: '9x39mm',
    opticName: '3x PSO Variable Scope (1-4x, 소음기)', opticType: 'scope',
    defaultZoom: 3.0, minZoom: 1.0, maxZoom: 4.0, zoomAdjustable: true,
    fireModes: ['SEMI', 'AUTO'], defaultFireMode: 'SEMI',
    rpm: 680, damage: 46, headMultiplier: 2.4, magSize: 20, reserveMax: 120,
    reloadTime: 2.1, adsFov: 27.5, hipSpread: 0.018, adsSpread: 0.0008,
    recoilPitch: 0.024, recoilYaw: 0.009, drawTime: 0.36,
    hipPos: { x: 0.24, y: -0.22, z: -0.46 }, adsPos: { x: 0, y: -0.094, z: -0.29 }, muzzleZ: -0.84
  },
  akm: {
    id: 'akm', name: 'AKM 7.62', shortName: 'AKM', ammoType: '7.62x39mm',
    opticName: 'Iron Sight (기계식 조준기)', opticType: 'ironsight',
    fireModes: ['AUTO', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 600, damage: 38, headMultiplier: 2.25, magSize: 30, reserveMax: 180,
    reloadTime: 2.25, adsFov: 58, hipSpread: 0.02, adsSpread: 0.0024,
    recoilPitch: 0.029, recoilYaw: 0.014, drawTime: 0.36,
    hipPos: { x: 0.24, y: -0.22, z: -0.45 }, adsPos: { x: 0, y: -0.068, z: -0.30 }, muzzleZ: -0.84
  },
  mpx: {
    id: 'mpx', name: 'SIG MPX', shortName: 'MPX', ammoType: '9mm',
    opticName: '2x Variable Scope (1-3x)', opticType: 'scope',
    defaultZoom: 2.0, minZoom: 1.0, maxZoom: 3.0, zoomAdjustable: true,
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 850, damage: 25, headMultiplier: 2.05, magSize: 30, reserveMax: 210,
    reloadTime: 1.75, adsFov: 40.0, hipSpread: 0.013, adsSpread: 0.0014,
    recoilPitch: 0.015, recoilYaw: 0.008, drawTime: 0.26,
    hipPos: { x: 0.23, y: -0.21, z: -0.41 }, adsPos: { x: 0, y: -0.092, z: -0.29 }, muzzleZ: -0.64
  },
  m249: {
    id: 'm249', name: 'M249 SAW', shortName: 'M249', ammoType: '5.56mm',
    opticName: 'Iron Sight (기계식 조준기)', opticType: 'ironsight',
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 800, damage: 32, headMultiplier: 2.1, magSize: 100, reserveMax: 300,
    reloadTime: 3.1, adsFov: 58, hipSpread: 0.026, adsSpread: 0.0036,
    recoilPitch: 0.021, recoilYaw: 0.015, drawTime: 0.52,
    hipPos: { x: 0.25, y: -0.24, z: -0.48 }, adsPos: { x: 0, y: -0.072, z: -0.32 }, muzzleZ: -0.86
  },
  // ---------- 신규 총기 ----------
  hk416: {
    id: 'hk416', name: 'HK416 A5', shortName: 'HK416', ammoType: '5.56mm',
    opticName: '1x Holographic Red Dot', opticType: 'reddot',
    fireModes: ['AUTO', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 850, damage: 31, headMultiplier: 2.2, magSize: 30, reserveMax: 180,
    reloadTime: 2.0, adsFov: 55, hipSpread: 0.016, adsSpread: 0.0017,
    recoilPitch: 0.019, recoilYaw: 0.0095, drawTime: 0.34,
    hipPos: { x: 0.24, y: -0.22, z: -0.44 }, adsPos: { x: 0, y: -0.092, z: -0.30 }, muzzleZ: -0.8
  },
  mk14: {
    id: 'mk14', name: 'Mk 14 EBR', shortName: 'Mk14', ammoType: '7.62x51mm',
    opticName: '4x Variable Scope (2-9x)', opticType: 'scope',
    defaultZoom: 4.0, minZoom: 2.0, maxZoom: 9.0, zoomAdjustable: true,
    fireModes: ['SEMI', 'AUTO'], defaultFireMode: 'SEMI',
    rpm: 600, damage: 58, headMultiplier: 2.45, magSize: 20, reserveMax: 120,
    reloadTime: 2.4, adsFov: 21, hipSpread: 0.022, adsSpread: 0.0006,
    recoilPitch: 0.04, recoilYaw: 0.013, drawTime: 0.44,
    hipPos: { x: 0.25, y: -0.23, z: -0.48 }, adsPos: { x: 0, y: -0.098, z: -0.28 }, muzzleZ: -0.98
  },
  m82: {
    id: 'm82', name: 'Barrett M82A1', shortName: 'M82', ammoType: '.50BMG',
    opticName: '10x Anti-Materiel Scope (6-20x)', opticType: 'scope',
    defaultZoom: 10.0, minZoom: 6.0, maxZoom: 20.0, zoomAdjustable: true,
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 105, damage: 190, headMultiplier: 2.6, magSize: 10, reserveMax: 30,
    reloadTime: 3.4, adsFov: 7.5, hipSpread: 0.05, adsSpread: 0.0001,
    recoilPitch: 0.1, recoilYaw: 0.02, drawTime: 0.7,
    hipPos: { x: 0.27, y: -0.25, z: -0.52 }, adsPos: { x: 0, y: -0.104, z: -0.28 }, muzzleZ: -1.25
  },
  benelli: {
    id: 'benelli', name: 'Benelli M4 Super 90', shortName: 'M4 SG', ammoType: '12ga',
    opticName: 'Ghost Ring Iron Sight', opticType: 'ironsight',
    fireModes: ['SEMI'], defaultFireMode: 'SEMI',
    rpm: 260, damage: 17, pellets: 9, headMultiplier: 1.6, magSize: 7, reserveMax: 42,
    reloadTime: 2.8, adsFov: 60, hipSpread: 0.05, adsSpread: 0.032,
    recoilPitch: 0.065, recoilYaw: 0.02, drawTime: 0.45,
    hipPos: { x: 0.24, y: -0.22, z: -0.46 }, adsPos: { x: 0, y: -0.068, z: -0.31 }, muzzleZ: -0.95
  },
  mp5: {
    id: 'mp5', name: 'HK MP5A3', shortName: 'MP5', ammoType: '9mm',
    opticName: 'Diopter Iron Sight', opticType: 'ironsight',
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 800, damage: 24, headMultiplier: 2.0, magSize: 30, reserveMax: 210,
    reloadTime: 1.9, adsFov: 60, hipSpread: 0.014, adsSpread: 0.0022,
    recoilPitch: 0.014, recoilYaw: 0.008, drawTime: 0.28,
    hipPos: { x: 0.23, y: -0.21, z: -0.41 }, adsPos: { x: 0, y: -0.068, z: -0.30 }, muzzleZ: -0.62
  },
  vector: {
    id: 'vector', name: 'KRISS Vector', shortName: 'Vector', ammoType: '.45ACP',
    opticName: 'Compact Red Dot', opticType: 'reddot',
    fireModes: ['AUTO', 'BURST', 'SEMI'], defaultFireMode: 'AUTO',
    rpm: 1100, damage: 27, headMultiplier: 2.0, magSize: 25, reserveMax: 175,
    reloadTime: 1.9, adsFov: 58, hipSpread: 0.015, adsSpread: 0.002,
    recoilPitch: 0.012, recoilYaw: 0.009, drawTime: 0.26,
    hipPos: { x: 0.23, y: -0.21, z: -0.41 }, adsPos: { x: 0, y: -0.092, z: -0.29 }, muzzleZ: -0.6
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
    hipPos: { x: 0.24, y: -0.23, z: -0.47 }, adsPos: { x: 0, y: -0.068, z: -0.31 }, muzzleZ: -1.0
  },
  pkm: {
    id: 'pkm', name: 'PKM 다목적기관총', shortName: 'PKM', ammoType: '7.62x54R',
    opticName: 'Iron Sight · 100발 탄통', opticType: 'ironsight',
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 650, damage: 47, headMultiplier: 2.3, magSize: 100, reserveMax: 300,
    reloadTime: 4.4, adsFov: 56, hipSpread: 0.032, adsSpread: 0.0032,
    recoilPitch: 0.029, recoilYaw: 0.02, drawTime: 0.68, moveMul: 0.8,
    hipPos: { x: 0.25, y: -0.25, z: -0.5 }, adsPos: { x: 0, y: -0.068, z: -0.33 }, muzzleZ: -1.05
  },
  m240: {
    id: 'm240', name: 'M240B 다목적기관총', shortName: 'M240B', ammoType: '7.62x51mm',
    opticName: '1x Holographic Sight · 100발 벨트', opticType: 'reddot',
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 700, damage: 46, headMultiplier: 2.3, magSize: 100, reserveMax: 300,
    reloadTime: 4.7, adsFov: 55, hipSpread: 0.034, adsSpread: 0.003,
    recoilPitch: 0.03, recoilYaw: 0.019, drawTime: 0.72, moveMul: 0.77,
    hipPos: { x: 0.25, y: -0.25, z: -0.5 }, adsPos: { x: 0, y: -0.092, z: -0.32 }, muzzleZ: -1.08
  },
  m60: {
    id: 'm60', name: 'M60E4 기관총', shortName: 'M60', ammoType: '7.62x51mm',
    opticName: '2x Variable Scope (1-4x) · 100발 벨트', opticType: 'scope',
    defaultZoom: 2.0, minZoom: 1.0, maxZoom: 4.0, zoomAdjustable: true,
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 600, damage: 45, headMultiplier: 2.3, magSize: 100, reserveMax: 300,
    reloadTime: 4.6, adsFov: 40, hipSpread: 0.033, adsSpread: 0.0026,
    recoilPitch: 0.028, recoilYaw: 0.018, drawTime: 0.7, moveMul: 0.79,
    hipPos: { x: 0.25, y: -0.25, z: -0.5 }, adsPos: { x: 0, y: -0.096, z: -0.3 }, muzzleZ: -1.02
  },
  mg3: {
    id: 'mg3', name: 'MG3 기관총', shortName: 'MG3', ammoType: '7.62x51mm',
    opticName: 'Iron Sight · 1200RPM · 100발 벨트', opticType: 'ironsight',
    fireModes: ['AUTO'], defaultFireMode: 'AUTO',
    rpm: 1150, damage: 42, headMultiplier: 2.25, magSize: 100, reserveMax: 300,
    reloadTime: 4.5, adsFov: 56, hipSpread: 0.036, adsSpread: 0.0036,
    recoilPitch: 0.022, recoilYaw: 0.021, drawTime: 0.72, moveMul: 0.77,
    hipPos: { x: 0.25, y: -0.25, z: -0.5 }, adsPos: { x: 0, y: -0.068, z: -0.33 }, muzzleZ: -1.1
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
  m16: { rec: 'black', recLen: 0.28, hg: 'round', hgLen: 0.3, hgMat: 'black', barrel: 0.3, muzzle: 'birdcage', stock: 'fixed', stockMat: 'black', mag: 'stanag', carryHandle: 'top', frontPost: true },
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

function buildLongGun(id, group, mats) {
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
  if (cfg.opticType !== 'ironsight') {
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
  if (cfg.opticType !== 'ironsight') {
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
    addRoundRedDotOptic(group, 0.092, -0.02, cfg.opticType === 'greencircle', darkMetal, mats.glass);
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

// Round tube / circular optic helper
function addRoundRedDotOptic(group, yCenter, zPos, isGreenCircle, darkMetal, glassMat) {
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
      add(B(0.026, 0.008, 0.032), darkMetal, 0, 0.012 + P.h + (P.rib ? 0.008 : 0) + 0.004, 0.03, 0, slideMesh);
      const rdsRing = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 8, 16), darkMetal);
      rdsRing.position.set(0, P.sightY, 0.03);
      const rdsLens = new THREE.Mesh(new THREE.CircleGeometry(0.013, 14), glassMat);
      rdsLens.position.set(0, P.sightY, 0.03);
      const rdsDot = new THREE.Mesh(new THREE.CircleGeometry(0.00052, 12), new THREE.MeshBasicMaterial({ color: 0xff1e1e }));
      rdsDot.position.set(0, P.sightY, 0.032);
      slideMesh.add(rdsRing, rdsLens, rdsDot);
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
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.072, 0.28), darkMetal);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.11, 0.046), polymer);
    grip.position.set(0, -0.078, 0.01);
    const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.04, 0.12), polymer);
    foregrip.position.set(0, -0.02, -0.12);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.18), matteMetal);
    stock.position.set(0, -0.005, 0.22);
    group.add(body, grip, foregrip, stock);

    magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.16, 0.036), matteMetal);
    magRestPos = { x: 0, y: -0.12, z: 0.01 };
    magMesh.position.set(magRestPos.x, magRestPos.y, magRestPos.z);
    group.add(magMesh);

    chargingHandle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.02, 0.026), matteMetal);
    handleRestZ = -0.02;
    chargingHandle.position.set(0, 0.046, handleRestZ);
    group.add(chargingHandle);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 10), matteMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.01, -0.2);
    group.add(barrel);

    addIronSights(group, 0.068, 0.1, -0.12, darkMetal);
    muzzleY = 0.01;
    muzzleZ = -0.28;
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
      const supp = w.id === 'vss';
      U.supp = supp;
    }
    this.lastShotFlash = { strength: fs, suppressed: w.id === 'vss' };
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
    if (w.id === 'vss') return 0.3;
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