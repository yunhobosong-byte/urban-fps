// =====================================================================
// 스코프 레티클 (실제 광학 조준경을 참고한 3가지 형식)
//  · mil  : 저격 / 지정사수용 MIL 해시 레티클 (두꺼운 포스트 + 0.5MIL 눈금 + 플로팅 도트)
//  · tree : 대구경 장거리용 홀드오버 트리 (MIL 해시 + 하단 풍편 보정 도트 격자)
//  · acog : 저배율 프리즘용 BDC 쉐브론 (조명 쉐브론 + 거리별 스타디아)
//  · pso  : 러시아식 PSO-1 (쉐브론 3개 + 좌우 눈금 + 좌하단 거리측정 곡선)
//  SVG viewBox 400×400, 중심 (200,200). 선은 실제 레티클처럼 매우 가늘게.
// =====================================================================
window.UrbanFPS = window.UrbanFPS || {};

(function () {
  const C = 200;
  const INK = '#070808';
  const ink = (w, op = 0.95) => `stroke="${INK}" stroke-width="${w}" stroke-opacity="${op}" stroke-linecap="butt"`;
  const line = (x1, y1, x2, y2, w, op) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${ink(w, op)}/>`;
  const text = (x, y, s, size = 6, anchor = 'middle') =>
    `<text x="${x}" y="${y}" fill="${INK}" fill-opacity="0.9" font-size="${size}" font-family="Arial, sans-serif" text-anchor="${anchor}">${s}</text>`;

  const defs = (glow) => `
    <defs>
      <filter id="ret-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="${glow}" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <radialGradient id="lens-rim" cx="50%" cy="50%" r="50%">
        <stop offset="88%" stop-color="#000" stop-opacity="0"/>
        <stop offset="95%" stop-color="#14100a" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.95"/>
      </radialGradient>
    </defs>`;

  // 렌즈 가장자리: 미세한 색수차 띠 + 어두운 테두리
  const rim = () => `
    <circle cx="${C}" cy="${C}" r="199" fill="url(#lens-rim)"/>
    <circle cx="${C}" cy="${C}" r="191" fill="none" stroke="rgba(120,40,160,0.10)" stroke-width="3"/>
    <circle cx="${C}" cy="${C}" r="193.5" fill="none" stroke="rgba(30,120,90,0.08)" stroke-width="2"/>
    <circle cx="${C}" cy="${C}" r="197" fill="none" stroke="#000" stroke-width="6"/>`;

  // 두꺼운 외곽 포스트 (덕스 레티클)
  const posts = (inner, topToo = true, w = 5.2) => {
    let s = '';
    s += line(0, C, C - inner, C, w);
    s += line(C + inner, C, 400, C, w);
    s += line(C, C + inner, C, 400, w);
    if (topToo) s += line(C, 0, C, C - inner, w * 0.8);
    // 포스트 끝 뾰족하게 (실제 덕스 레티클의 테이퍼)
    s += `<polygon points="${C - inner},${C - w / 2} ${C - inner + 6},${C} ${C - inner},${C + w / 2}" fill="${INK}"/>`;
    s += `<polygon points="${C + inner},${C - w / 2} ${C + inner - 6},${C} ${C + inner},${C + w / 2}" fill="${INK}"/>`;
    s += `<polygon points="${C - w / 2},${C + inner} ${C},${C + inner - 6} ${C + w / 2},${C + inner}" fill="${INK}"/>`;
    return s;
  };

  // MIL 해시: 1 MIL = 12 단위
  const MIL = 12;
  function milHash(extent, numbered = true) {
    let s = '';
    s += line(C - extent, C, C - 3.2, C, 0.7);
    s += line(C + 3.2, C, C + extent, C, 0.7);
    s += line(C, C - extent, C, C - 3.2, 0.7);
    s += line(C, C + 3.2, C, C + extent, 0.7);
    const n = Math.floor(extent / (MIL / 2));
    for (let i = 1; i <= n; i++) {
      const d = i * (MIL / 2);
      const major = i % 2 === 0;
      const len = major ? 4.2 : 2.2;
      const w = major ? 0.75 : 0.6;
      s += line(C - d, C - len, C - d, C + len, w);
      s += line(C + d, C - len, C + d, C + len, w);
      s += line(C - len, C - d, C + len, C - d, w);
      s += line(C - len, C + d, C + len, C + d, w);
      if (numbered && major && (i / 2) % 2 === 0) {
        const v = i / 2;
        s += text(C + d, C - 6.5, v, 5);
        s += text(C - d, C - 6.5, v, 5);
        s += text(C + 9, C + d + 1.8, v, 5, 'start');
      }
    }
    return s;
  }

  function centerDot(color = '#ff2b1e', r = 0.95) {
    return `<g filter="url(#ret-glow)"><circle cx="${C}" cy="${C}" r="${r}" fill="${color}"/></g>`;
  }

  function buildMil() {
    return defs(0.8) + posts(108) + milHash(108) + centerDot() + rim();
  }

  function buildTree() {
    let s = defs(0.8) + posts(124, true) + milHash(124);
    // 홀드오버 트리: 1 MIL 간격 행, 아래로 갈수록 넓어지는 풍편 보정 도트
    for (let row = 1; row <= 8; row++) {
      const y = C + row * MIL;
      const span = Math.min(6, 1 + Math.floor(row * 0.75));
      for (let k = -span; k <= span; k++) {
        if (k === 0) continue;
        const x = C + k * MIL * 0.5;
        s += `<circle cx="${x}" cy="${y}" r="${k % 2 === 0 ? 0.75 : 0.55}" fill="${INK}" fill-opacity="0.9"/>`;
      }
    }
    // 거리측정 브래킷 (좌상단)
    s += line(C - 96, C - 60, C - 96, C - 36, 0.7);
    for (let i = 0; i <= 4; i++) s += line(C - 96, C - 60 + i * 6, C - (i % 2 ? 93 : 90), C - 60 + i * 6, 0.6);
    s += text(C - 86, C - 62, 'MIL', 4.5, 'start');
    return s + centerDot('#ff3a24', 0.85) + rim();
  }

  function buildAcog() {
    let s = defs(1.6);
    // 좌우 굵은 가로선 (시야 확보를 위해 중앙에서 멀리 끊김)
    s += line(0, C, C - 70, C, 3.4);
    s += line(C + 70, C, 400, C, 3.4);
    s += line(C - 70, C, C - 40, C, 0.8);
    s += line(C + 40, C, C + 70, C, 0.8);
    // BDC 스템 + 거리별 스타디아 (아래로 갈수록 좁아짐 = 사람 어깨너비 기준)
    s += line(C, C + 16, C, 360, 0.8);
    s += line(C, 360, C, 400, 3.2);
    const stad = [[30, 38, '4'], [52, 30, '5'], [74, 24, '6'], [96, 19, '7'], [118, 15, '8']];
    for (const [dy, half, lab] of stad) {
      s += line(C - half, C + dy, C + half, C + dy, 0.75);
      s += text(C + half + 5, C + dy + 2, lab, 6, 'start');
    }
    // 조명 쉐브론 (호박색 광섬유 느낌)
    const chev = `<polygon points="${C},${C} ${C - 11},${C + 13} ${C - 8.6},${C + 13} ${C},${C + 3.6} ${C + 8.6},${C + 13} ${C + 11},${C + 13}" fill="#ff5a1c"/>`;
    s += `<g filter="url(#ret-glow)">${chev}</g>`;
    s += `<polygon points="${C},${C} ${C - 11},${C + 13} ${C - 8.6},${C + 13} ${C},${C + 3.6} ${C + 8.6},${C + 13} ${C + 11},${C + 13}" fill="none" stroke="#2a0a00" stroke-width="0.35"/>`;
    s += text(C, 385, 'BDC 5.56', 5);
    return s + rim();
  }

  function buildPso() {
    let s = defs(1.0);
    const chevron = (y, size, filled) => {
      const pts = `${C},${y} ${C - size},${y + size * 1.25} ${C - size * 0.72},${y + size * 1.25} ${C},${y + size * 0.42} ${C + size * 0.72},${y + size * 1.25} ${C + size},${y + size * 1.25}`;
      return filled ? `<polygon points="${pts}" fill="#d9381e"/>` : `<polygon points="${pts}" fill="${INK}"/>`;
    };
    s += `<g filter="url(#ret-glow)">${chevron(C, 9, true)}</g>`;
    s += chevron(C + 36, 6.5, false) + chevron(C + 60, 6.5, false) + chevron(C + 84, 6.5, false);
    // 좌우 풍편 눈금 (1 천분의 = 10 단위)
    s += line(C - 120, C, C - 14, C, 0.75);
    s += line(C + 14, C, C + 120, C, 0.75);
    for (let i = 1; i <= 10; i++) {
      const d = 14 + i * 10;
      if (d > 120) break;
      const len = i % 2 === 0 ? 5 : 3;
      s += line(C - d, C, C - d, C - len, 0.7);
      s += line(C + d, C, C + d, C - len, 0.7);
      if (i % 2 === 0) { s += text(C - d, C - 7.5, i, 5); s += text(C + d, C - 7.5, i, 5); }
    }
    s += line(C, C + 104, C, 400, 2.6);
    // 좌하단 거리측정 스타디아 곡선 (1.7m 사람 키 기준, 200~1000m)
    const baseX = C - 112;
    const baseY = C + 110;
    s += line(baseX, baseY, baseX + 74, baseY, 0.8);
    let path = `M ${baseX + 2} ${baseY - 34}`;
    for (let k = 1; k <= 10; k++) {
      const x = baseX + 2 + k * 7.2;
      const y = baseY - 34 / (1 + k * 0.42);
      path += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    s += `<path d="${path}" fill="none" ${ink(0.7)}/>`;
    for (let k = 0; k <= 8; k += 2) {
      const x = baseX + 2 + k * 7.2;
      s += line(x, baseY, x, baseY + 3, 0.6);
      s += text(x, baseY + 9, k + 2, 4.5);
    }
    return s + rim();
  }

  const BUILDERS = { mil: buildMil, tree: buildTree, acog: buildAcog, pso: buildPso };
  const TYPE_BY_WEAPON = {
    m82: 'tree', cheytac: 'tree',
    m24: 'mil', psg1: 'mil', ar15: 'mil', mk14: 'mil',
    m16: 'acog', scar: 'acog', mpx: 'acog', m60: 'acog',
    vss: 'pso', sks: 'pso'
  };
  const cache = {};

  window.UrbanFPS.ScopeReticle = {
    typeFor(weaponId) { return TYPE_BY_WEAPON[weaponId] || 'mil'; },
    svg(type) {
      if (!cache[type]) cache[type] = (BUILDERS[type] || buildMil)();
      return cache[type];
    }
  };
})();
