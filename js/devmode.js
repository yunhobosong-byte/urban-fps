// =====================================================================
// 개발자 모드 — 메뉴 화면 왼쪽 위 빈 곳을 클릭하고 "개발자"를 치면 켜짐/꺼짐
//  · 입력칸은 보이지 않음 (글자·커서·테두리 모두 투명)
//  · 영어 자판 상태로 쳐도 됨 (roqkfwk = 개발자)
//  · 켜지면 왼쪽 위에 "🛠 개발자 모드" 표시 (무적 · 무한 탄약 없음)
//  · 브라우저에 저장되어 새로고침해도 유지
// =====================================================================
(function () {
  'use strict';
  const NS = (window.UrbanFPS = window.UrbanFPS || {});
  const KEY = 'urbanops-dev';
  const CODES = ['개발자', '계발자', 'roqkfwk', 'rpqkfwk']; // 한글 · 영어 자판 그대로
  NS.dev = localStorage.getItem(KEY) === '1';

  function badge() {
    let b = document.getElementById('dev-badge');
    if (!b) {
      b = document.createElement('div');
      b.id = 'dev-badge';
      b.textContent = '🛠 개발자 모드';
      b.style.cssText = 'position:fixed;top:10px;left:12px;z-index:160;padding:4px 10px;border-radius:10px;background:rgba(234,88,12,.85);color:#fff;font:700 12px sans-serif;pointer-events:none;letter-spacing:.5px';
      document.body.appendChild(b);
    }
    b.style.display = NS.dev ? 'block' : 'none';
  }

  function toast(msg) {
    const t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;top:44px;left:12px;z-index:161;padding:8px 14px;border-radius:10px;background:rgba(17,24,39,.92);color:#fff;font:600 14px sans-serif;transition:opacity .4s';
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; }, 2200);
    setTimeout(() => t.remove(), 2700);
  }

  function setDev(on) {
    NS.dev = !!on;
    localStorage.setItem(KEY, NS.dev ? '1' : '0');
    badge();
    toast(NS.dev ? '🛠 개발자 모드 ON' : '개발자 모드 OFF');
  }

  // 왼쪽 위 보이지 않는 입력칸 (메뉴 화면에서만 클릭 가능)
  function makeInput() {
    const inp = document.createElement('input');
    inp.id = 'dev-code';
    inp.type = 'text';
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    inp.setAttribute('aria-label', '');
    inp.style.cssText = 'position:fixed;top:0;left:0;width:200px;height:56px;z-index:159;opacity:0;border:0;outline:0;background:transparent;color:transparent;caret-color:transparent;cursor:default;padding:0';
    const check = () => {
      const v = inp.value.replace(/\s/g, '').toLowerCase();
      if (CODES.some((c) => v.includes(c))) { inp.value = ''; inp.blur(); setDev(!NS.dev); return; }
      if (inp.value.length > 30) inp.value = '';
    };
    inp.addEventListener('input', check);
    inp.addEventListener('compositionend', () => setTimeout(check, 0));
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { check(); inp.value = ''; inp.blur(); } });
    inp.addEventListener('keyup', (e) => e.stopPropagation());
    inp.addEventListener('mousedown', (e) => e.stopPropagation());
    inp.addEventListener('click', (e) => e.stopPropagation());
    document.body.appendChild(inp);
    // 게임 중(메뉴가 닫혀 있을 때)에는 클릭을 막지 않도록 숨김
    const menu = document.getElementById('start-screen');
    const sync = () => { inp.style.display = menu && !menu.classList.contains('hidden') ? 'block' : 'none'; };
    if (menu) new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] });
    sync();
  }

  // 매 프레임 (game.js 의 _loop 에서 호출) — 지금은 개발자 모드 표시만 하고 게임 규칙은 바꾸지 않음
  NS.devTick = function () {};

  const init = () => { makeInput(); badge(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
