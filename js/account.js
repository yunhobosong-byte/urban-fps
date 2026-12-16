window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 계정 (게스트 / 로그인) — 게임 진행 저장용
//  · 서버 없이 이 브라우저(localStorage)에 계정과 저장 데이터를 보관
//  · 비밀번호는 소금(salt)을 섞은 SHA-256 해시로만 저장
//  · 게스트는 저장하지 않음
// =====================================================================
(function () {
  const K_USERS = 'urbanops-accounts';
  const K_SESSION = 'urbanops-session';
  const saveKey = (user, slot) => `urbanops-save:${user}:${slot}`;

  const readJSON = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  async function hash(text) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // 보안 컨텍스트가 아닐 때의 대체 해시 (FNV 변형 여러 번)
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let r = 0; r < 64; r++) for (let i = 0; i < text.length; i++) { h1 = Math.imul(h1 ^ text.charCodeAt(i), 16777619) >>> 0; h2 = Math.imul(h2 ^ (h1 >>> 7), 2246822519) >>> 0; }
    return h1.toString(16) + h2.toString(16);
  }
  const salt = () => Array.from(crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(12)) : new Array(12).fill(0).map(() => Math.random() * 256 | 0)).map((b) => b.toString(16).padStart(2, '0')).join('');

  const Account = {
    user: null,
    guest: true,

    init() {
      const s = readJSON(K_SESSION, null);
      if (s && (s.guest || (s.user && readJSON(K_USERS, {})[s.user]))) { this.user = s.guest ? null : s.user; this.guest = !!s.guest; }
      this._buildDom();
      if (!s) this.showGate();
      this._renderBadge();
    },

    async register(name, pw) {
      name = (name || '').trim();
      if (!/^[A-Za-z0-9가-힣_]{2,16}$/.test(name)) return '아이디는 2~16자 (한글 · 영문 · 숫자 · _)';
      if ((pw || '').length < 4) return '비밀번호는 4자 이상';
      const users = readJSON(K_USERS, {});
      if (users[name]) return '이미 있는 아이디입니다';
      const s = salt();
      users[name] = { salt: s, hash: await hash(s + ':' + pw), created: Date.now() };
      if (!writeJSON(K_USERS, users)) return '저장 공간이 부족합니다';
      this._setSession(name);
      return null;
    },

    async login(name, pw) {
      name = (name || '').trim();
      const u = readJSON(K_USERS, {})[name];
      if (!u) return '없는 아이디입니다';
      if ((await hash(u.salt + ':' + pw)) !== u.hash) return '비밀번호가 틀렸습니다';
      this._setSession(name);
      return null;
    },

    playGuest() {
      this.user = null;
      this.guest = true;
      writeJSON(K_SESSION, { guest: true });
      this._renderBadge();
    },

    logout() {
      this.user = null;
      this.guest = true;
      try { localStorage.removeItem(K_SESSION); } catch (e) { /* */ }
      this._renderBadge();
      this.showGate();
    },

    _setSession(name) {
      this.user = name;
      this.guest = false;
      writeJSON(K_SESSION, { user: name });
      this._renderBadge();
    },

    // ---------- 저장 데이터 ----------
    save(slot, data) { if (!this.user || this.guest) return false; return writeJSON(saveKey(this.user, slot), data); },
    load(slot) { if (!this.user || this.guest) return null; return readJSON(saveKey(this.user, slot), null); },
    clear(slot) { if (!this.user) return; try { localStorage.removeItem(saveKey(this.user, slot)); } catch (e) { /* */ } },

    // ---------- 화면 ----------
    _buildDom() {
      const gate = document.createElement('div');
      gate.id = 'acct-gate';
      gate.className = 'hidden';
      gate.innerHTML = `<div class="ag-card">
        <div class="ag-logo">URBAN OPS</div>
        <div class="ag-sub">로그인하면 좀비 아포칼립스 생존 기록이 저장됩니다</div>
        <div class="ag-tabs"><button data-t="login" class="on">로그인</button><button data-t="register">회원가입</button></div>
        <form class="ag-form" autocomplete="off">
          <input name="u" maxlength="16" placeholder="아이디" autocomplete="username">
          <input name="p" type="password" maxlength="64" placeholder="비밀번호" autocomplete="current-password">
          <div class="ag-err"></div>
          <button type="submit" class="ag-go">로그인</button>
        </form>
        <button class="ag-guest">게스트로 플레이 (저장 안 됨)</button>
        <div class="ag-note">계정과 저장 데이터는 이 브라우저에만 보관됩니다. 브라우저 데이터를 지우면 사라집니다.</div>
      </div>`;
      document.body.appendChild(gate);
      const badge = document.createElement('div');
      badge.id = 'acct-badge';
      document.body.appendChild(badge);
      let mode = 'login';
      const form = gate.querySelector('form');
      const err = gate.querySelector('.ag-err');
      const go = gate.querySelector('.ag-go');
      gate.querySelectorAll('.ag-tabs button').forEach((b) => b.addEventListener('click', () => {
        mode = b.dataset.t;
        gate.querySelectorAll('.ag-tabs button').forEach((x) => x.classList.toggle('on', x === b));
        go.textContent = mode === 'login' ? '로그인' : '가입하고 시작';
        err.textContent = '';
      }));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const u = form.u.value, p = form.p.value;
        go.disabled = true;
        const msg = mode === 'login' ? await this.login(u, p) : await this.register(u, p);
        go.disabled = false;
        if (msg) { err.textContent = msg; return; }
        form.p.value = '';
        this.hideGate();
      });
      gate.querySelector('.ag-guest').addEventListener('click', () => { this.playGuest(); this.hideGate(); });
      // 입력 중 게임 단축키가 눌리지 않게
      gate.addEventListener('keydown', (e) => e.stopPropagation());
      gate.addEventListener('keyup', (e) => e.stopPropagation());
      badge.addEventListener('click', (e) => {
        const b = e.target.closest('[data-a]');
        if (!b) return;
        if (b.dataset.a === 'out') this.logout(); else this.showGate();
      });
      this.dom = { gate, badge };
      // 메인 메뉴가 보일 때만 계정 표시
      setInterval(() => {
        const ss = document.getElementById('start-screen');
        const show = !!ss && !ss.classList.contains('hidden') && ss.offsetParent !== null;
        badge.style.display = show ? '' : 'none';
        if (!show && !gate.classList.contains('hidden') && this._sessionChosen()) gate.classList.add('hidden');
      }, 400);
    },
    _sessionChosen() { return !!readJSON(K_SESSION, null); },

    showGate() { this.dom.gate.classList.remove('hidden'); setTimeout(() => { const i = this.dom.gate.querySelector('input'); if (i) i.focus(); }, 50); },
    hideGate() { this.dom.gate.classList.add('hidden'); },

    _renderBadge() {
      if (!this.dom) return;
      this.dom.badge.innerHTML = this.user && !this.guest
        ? `<span>👤 <b>${this.user}</b></span><button data-a="out">로그아웃</button>`
        : '<span>👤 게스트</span><button data-a="in">로그인</button>';
    }
  };
  window.UrbanFPS.Account = Account;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Account.init());
  else Account.init();
})();
