window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 온라인 협동 (방 코드 호스팅 · 채팅)
//  · WebRTC P2P (PeerJS) — 처음 연결 중계만 공개 PeerJS 서버를 사용, 게임 데이터는 브라우저끼리 직접 전송
//  · 방장(호스트)이 적 AI·웨이브·구조물 내구도를 계산하고, 참가자는 결과를 받아 표시
//  · 방장 = 별 모양 중심: 참가자 → 방장 → 다른 참가자로 메시지 중계
// =====================================================================
(function () {
  const V3 = THREE.Vector3;
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const ID_PREFIX = 'urbanops-room-';
  // 방 목록 (서버 없이): 방장은 'urbanops-pub-0..39' 중 빈 번호 하나를 더 잡아 두고,
  // 누가 그 번호로 연결해 오면 방 정보(코드 · 방장 · 모드 · 인원)를 알려 줌.
  // 개발자 모드 로비는 40개 번호에 모두 연결해 보고 답이 온 방들을 목록으로 보여 줌.
  const PUB_PREFIX = 'urbanops-pub-';
  const PUB_SLOTS = 40;
  const MODE_KO = { ops: '시가전 작전', iraq: '이라크 전쟁', normandy: '노르망디', zombie: '좀비 생존', zapoc: '좀비 아포칼립스', alien: '외계인 침공', story: '스토리', range: '사격장' };
  // 연결 경로 찾기: 여러 STUN 서버로 공유기 바깥 주소를 확인 (하나가 막혀도 다른 것으로)
  // 기본 설정은 구글 STUN 하나뿐이라 서로 다른 인터넷(집 ↔ 친구 집, 와이파이 ↔ 휴대폰 데이터)끼리 연결이 자주 실패했다
  const PEER_OPTS = {
    debug: 0,
    config: {
      iceServers: [
        { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
        { urls: 'stun:stun.cloudflare.com:3478' },
        { urls: 'stun:global.stun.twilio.com:3478' }
        // TURN 중계 서버를 쓰려면 여기에 { urls, username, credential } 를 추가 (무료 공개 TURN 은 2026년 현재 응답 없음)
      ],
      sdpSemantics: 'unified-plan'
    }
  };
  // TURN 중계 서버 (와이파이만 되면 어디서든 연결): js/netconfig.js 의 TURN_URL 에서 임시 자격 증명을 받아 옴
  //  · TURN_URL 이 비어 있으면 지금처럼 STUN 만 사용
  const ICE_BASE = PEER_OPTS.config.iceServers.slice();
  let iceExp = 0, icePending = null;
  function refreshIce() {
    const url = window.UrbanFPS.TURN_URL;
    if (!url || Date.now() < iceExp) return Promise.resolve();
    if (icePending) return icePending;
    icePending = fetch(url, { cache: 'no-store' }).then((r) => r.json()).then((j) => {
      let list = j && j.iceServers;
      if (!Array.isArray(list)) list = list ? [list] : [];
      // 53번 포트는 브라우저가 막아서 시간만 끎 → 뺌
      list = list.map((sv) => ({ ...sv, urls: [].concat(sv.urls || []).filter((u) => !/:53(\?|$)/.test(u)) })).filter((sv) => sv.urls.length);
      PEER_OPTS.config.iceServers = ICE_BASE.concat(list);
      window.UrbanFPS.turnOn = list.some((sv) => sv.urls.some((u) => /^turns?:/.test(u)));
      iceExp = Date.now() + 6 * 3600 * 1000;
    }).catch(() => { iceExp = Date.now() + 60 * 1000; }).then(() => { icePending = null; });
    return icePending;
  }
  const withIce = (fn) => {
    if (!window.UrbanFPS.TURN_URL) { fn(); return; }
    let ran = false; const go = () => { if (!ran) { ran = true; fn(); } };
    refreshIce().then(go); setTimeout(go, 2500); // 중계 서버가 늦으면 기다리지 않고 진행
  };
  // 자주 보내는 상태 정보는 "늦으면 버리는" 빠른 통로로 (순서가 밀려 멈칫하는 현상 방지)
  const FAST = new Set(['ps', 'es', 'clk']);
  const COLORS = ['#38bdf8', '#f472b6', '#a3e635', '#fbbf24', '#c084fc', '#fb923c', '#2dd4bf', '#f87171'];
  const v3a = (v) => [Math.round(v.x * 100) / 100, Math.round(v.y * 100) / 100, Math.round(v.z * 100) / 100];
  const a3v = (a) => new V3(a[0], a[1], a[2]);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.UrbanFPS.NetManager = class NetManager {
    constructor(game) {
      this.game = game;
      this.role = null; // 'host' | 'client'
      this.peer = null;
      this.conns = new Map(); // 방장: 참가자 peerId → 연결
      this.hostConn = null; // 참가자: 방장 연결
      this.myId = null;
      this.name = '';
      this.players = new Map(); // id → { id, name, color, ready, state, avatar, proxy }
      this.lobby = { mode: 'zombie', difficulty: 'normal' };
      this.inGame = false;
      this.sendT = 0;
      this.snapT = 0;
      this.lastShotSent = 0;
      this.chatLog = [];
      this.fastConns = new Map(); // 방장: 참가자 id → 빠른 통로
      this.hostFast = null;       // 참가자: 방장 빠른 통로
      this._seq = 0;
      this._lastQ = new Map();
      refreshIce();
      this.dom = {};
      ['lobby-screen', 'lobby-step1', 'lobby-step2', 'lobby-name', 'lobby-code-input', 'lobby-status', 'lobby-code', 'lobby-players',
        'lobby-mode', 'lobby-diff', 'lobby-chat-log', 'lobby-chat-input', 'btn-lobby-start', 'lobby-wait', 'chat-box', 'chat-log', 'chat-input'
      ].forEach((id) => { this.dom[id] = document.getElementById(id); });
      try { this.dom['lobby-name'].value = localStorage.getItem('urbanops-name') || ''; } catch (e) { /* 무시 */ }
      // 모드마다 필요한 맵: 이라크 전쟁 = 이라크 맵, 나머지 = 도시 맵
      this.mapTheme = window.UrbanFPS.MAP_THEME || 'city';
      if (this.mapTheme !== 'city') this.lobby.mode = this.mapTheme;
    }

    _mapFor(mode) { return mode === 'iraq' || mode === 'normandy' ? mode : 'city'; }

    // 맵을 바꾸려면 새로고침이 필요 → 방장은 같은 코드로 방을 다시 열고, 참가자는 자동 재참가
    _remap(map, lobby) {
      const code = this.code;
      this.broadcast({ t: 'remap', map });
      try {
        localStorage.setItem('urbanops-map', map);
        localStorage.setItem('urbanops-mode', 'online');
        localStorage.setItem('urbanops-autohost', JSON.stringify({ code, mode: lobby.mode, difficulty: lobby.difficulty }));
      } catch (e) { /* 무시 */ }
      this._sys(`${({ iraq: '이라크', normandy: '노르망디' })[map] || '도시'} 맵을 불러오는 중… 잠시 후 같은 방 코드로 다시 모입니다.`);
      setTimeout(() => location.reload(), 600);
    }

    _rejoinAfterReload(map) {
      const code = this.code;
      this.leave(true);
      try {
        localStorage.setItem('urbanops-map', map);
        localStorage.setItem('urbanops-mode', 'online');
        localStorage.setItem('urbanops-autojoin', code);
      } catch (e) { /* 무시 */ }
      this._status(`${({ iraq: '이라크', normandy: '노르망디' })[map] || '도시'} 맵을 불러오는 중… 곧 같은 방에 다시 참가합니다.`);
      setTimeout(() => location.reload(), 400);
    }

    // 맵 전환 새로고침 후: 방장은 방을 다시 열고, 참가자는 다시 참가
    resumeAutoJoin() {
      let hostInfo = null;
      let code = null;
      try {
        hostInfo = JSON.parse(localStorage.getItem('urbanops-autohost') || 'null');
        code = localStorage.getItem('urbanops-autojoin');
        localStorage.removeItem('urbanops-autohost');
        localStorage.removeItem('urbanops-autojoin');
      } catch (e) { /* 무시 */ }
      if (hostInfo && hostInfo.code) {
        this.openLobby();
        this.lobby = { mode: hostInfo.mode, difficulty: hostInfo.difficulty };
        this._hostRetries = 10;
        this.host(hostInfo.code);
      } else if (code) {
        this.openLobby();
        this.dom['lobby-code-input'].value = code;
        this._joinRetries = 12; // 방장이 방을 다시 여는 동안 몇 번 재시도
        this.join(code);
      }
    }

    get online() { return !!this.role; }
    get isHost() { return this.role === 'host'; }

    // -----------------------------------------------------------------
    // 방 만들기 / 참가 / 나가기
    // -----------------------------------------------------------------
    _ensureLib() {
      if (typeof window.Peer === 'undefined') {
        this._status('온라인 라이브러리(PeerJS)를 불러오지 못했습니다. 인터넷 연결을 확인하세요.', true);
        return false;
      }
      return true;
    }

    _myName() {
      const acct = window.UrbanFPS.Account && !window.UrbanFPS.Account.guest && window.UrbanFPS.Account.user;
      const n = (this.dom['lobby-name'].value || '').trim().slice(0, 14) || (acct ? String(acct).slice(0, 14) : '') || `대원${Math.floor(Math.random() * 900 + 100)}`;
      try { localStorage.setItem('urbanops-name', n); } catch (e) { /* 무시 */ }
      return n;
    }

    host(forcedCode = null) {
      if (!this._ensureLib()) return;
      withIce(() => this._hostNow(forcedCode));
    }
    _hostNow(forcedCode = null) {
      this.leave(true);
      this.name = this._myName();
      const code = forcedCode || Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
      this._status('방을 만드는 중…');
      clearTimeout(this._hostTimer);
      this._hostTimer = setTimeout(() => { if (this.role !== 'host' && this.peer && !this.peer.open) this._status('온라인 서버에 연결하지 못했습니다. 인터넷 연결이나 방화벽(학교·회사망)을 확인한 뒤 다시 시도하세요.', true); }, 12000);
      const peer = new window.Peer(ID_PREFIX + code, PEER_OPTS);
      this.peer = peer;
      peer.on('open', () => {
        this.role = 'host';
        this.code = code;
        this.myId = 'H';
        this.players.clear();
        this.players.set(this.myId, { id: this.myId, name: this.name, color: COLORS[0], state: null });
        this._sys(`방이 만들어졌습니다. 친구에게 코드 ${code} 를 알려주세요.`);
        this._showLobby2();
        this._publish();
      });
      peer.on('connection', (conn) => this._onHostConnection(conn));
      peer.on('error', (err) => {
        if (err.type === 'unavailable-id') {
          this.peer.destroy();
          // 맵 전환 직후: 이전 연결이 정리될 때까지 같은 코드로 재시도
          if (forcedCode && this._hostRetries > 0) { this._hostRetries--; setTimeout(() => this.host(forcedCode), 1500); return; }
          this.host(); // 코드 중복 → 새 코드
          return;
        }
        this._status(`연결 오류: ${err.type || err.message}`, true);
      });
      peer.on('disconnected', () => { if (this.peer && !this.peer.destroyed) this.peer.reconnect(); });
    }

    join(codeRaw) {
      if (!this._ensureLib()) return;
      withIce(() => this._joinNow(codeRaw));
    }
    _joinNow(codeRaw) {
      const code = String(codeRaw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length !== 6) { this._status('방 코드 6자리를 입력하세요.', true); return; }
      this.leave(true);
      this.name = this._myName();
      this._status(`방 ${code} 에 연결하는 중…`);
      // ID를 직접 지정 (지정하지 않으면 서버에 HTTP로 ID를 요청하는데, 파일로 연 페이지에서는 막힘)
      const myPeerId = `${ID_PREFIX}c-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      const peer = new window.Peer(myPeerId, PEER_OPTS);
      this.peer = peer;
      clearTimeout(this._joinTimer);
      // 서버 접속 · 방장 연결이 오래 걸리면 멈춘 것처럼 보이지 않게 이유를 알려 줌
      this._joinTimer = setTimeout(() => {
        if (this.peer !== peer || (this.hostConn && this.hostConn.open)) return;
        if (!peer.open) this._status('온라인 서버에 연결하지 못했습니다. 인터넷 연결이나 방화벽(학교·회사망)을 확인한 뒤 다시 시도하세요.', true);
        else this._status('방장과 직접 연결이 되지 않습니다. 같은 와이파이에서 하거나, 방장이 방을 새로 만든 뒤 다시 참가해 보세요. (학교·회사망은 막혀 있을 수 있어요)', true);
      }, 15000);
      peer.on('open', () => {
        const conn = peer.connect(ID_PREFIX + code, { reliable: true, serialization: 'json' });
        this.hostConn = conn;
        conn.on('open', () => { clearTimeout(this._joinTimer); conn.send({ t: 'hello', name: this.name }); });
        conn.on('data', (m) => this._onMessage(m, conn));
        conn.on('close', () => this._hostDropped(conn));
        conn.on('error', () => this._hostDropped(conn));
      });
      peer.on('error', (err) => {
        if (err.type === 'peer-unavailable' && this._joinRetries > 0) {
          this._joinRetries--;
          this._status(`방장이 방을 다시 여는 중… (${code})`);
          setTimeout(() => this.join(code), 2000);
        } else if (err.type === 'peer-unavailable') this._status('방을 찾을 수 없습니다. 코드를 확인하세요.', true);
        else this._status(`연결 오류: ${err.type || err.message}`, true);
      });
      this.code = code;
    }

    // ---- 혼자 하는 게임도 방으로 열어 둠 (아무도 안 들어오면 평소와 똑같이 혼자 플레이) ----
    hostSolo(mode) {
      if (this.inGame || (this.role && !this.solo) || typeof window.Peer === 'undefined') return;
      if (mode === 'story') { if (this.solo) this.leave(true); return; } // 스토리는 혼자만
      this.lobby = { mode, difficulty: this.game.difficulty || 'normal' };
      if (this.solo && (this.role === 'host' || this.peer)) return; // 이미 열려 있음
      this.solo = true;
      this.host();
      this.solo = true; // host() 안의 leave() 가 지운 표시를 다시 켬
    }
    // ---- 방 목록에 내 방 올리기 (방장) ----
    _roomInfo() {
      const live = this.inGame || this.solo;
      const mode = live ? this.game.mode : this.lobby.mode;
      return { t: 'roominfo', code: this.code, host: this.name, mode, modeName: MODE_KO[mode] || mode, diff: live ? this.game.difficulty : this.lobby.difficulty,
        players: [...this.players.values()].map((p) => p.name), inGame: !!live, solo: !!this.solo && !this.inGame, map: this.mapTheme };
    }
    _publish() {
      this._unpublish();
      if (typeof window.Peer === 'undefined') return;
      const order = Array.from({ length: PUB_SLOTS }, (_, i) => i).sort(() => Math.random() - 0.5);
      const tryNext = () => {
        if (this.role !== 'host' || !order.length) return;
        const slot = order.shift();
        const pp = new window.Peer(PUB_PREFIX + slot, PEER_OPTS);
        this.pubPeer = pp;
        pp.on('open', () => { this.pubSlot = slot; });
        pp.on('connection', (c) => {
          c.on('open', () => { try { c.send(this._roomInfo()); } catch (e) { /* 무시 */ } setTimeout(() => { try { c.close(); } catch (e) { /* 무시 */ } }, 3000); });
        });
        pp.on('error', (err) => {
          if (err.type === 'unavailable-id') { try { pp.destroy(); } catch (e) { /* 무시 */ } if (this.pubPeer === pp) { this.pubPeer = null; tryNext(); } }
        });
        pp.on('disconnected', () => { if (this.pubPeer === pp && !pp.destroyed) pp.reconnect(); });
      };
      tryNext();
    }
    _unpublish() {
      if (this.pubPeer) { try { this.pubPeer.destroy(); } catch (e) { /* 무시 */ } }
      this.pubPeer = null; this.pubSlot = null;
    }
    // ---- 전 세계 방 목록 찾기 (개발자 모드) ----
    scanRooms(done) {
      if (typeof window.Peer === 'undefined') { done(null, '온라인 라이브러리(PeerJS)를 불러오지 못했습니다'); return; }
      if (this._scanPeer) { try { this._scanPeer.destroy(); } catch (e) { /* 무시 */ } }
      const rooms = new Map();
      const sp = new window.Peer(`urbanops-scan-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, PEER_OPTS);
      this._scanPeer = sp;
      let finished = false;
      const finish = (err) => {
        if (finished) return; finished = true;
        try { sp.destroy(); } catch (e) { /* 무시 */ }
        if (this._scanPeer === sp) this._scanPeer = null;
        done([...rooms.values()].sort((a, b) => (a.inGame - b.inGame) || b.players.length - a.players.length), err);
      };
      sp.on('open', () => {
        for (let i = 0; i < PUB_SLOTS; i++) {
          const c = sp.connect(PUB_PREFIX + i, { reliable: true, serialization: 'json' });
          c.on('data', (m) => { if (m && m.t === 'roominfo' && m.code) rooms.set(m.code, m); try { c.close(); } catch (e) { /* 무시 */ } });
        }
        setTimeout(() => finish(null), 7000);
      });
      sp.on('error', (err) => { if (err.type !== 'peer-unavailable') { if (!sp.open) finish('온라인 서버에 연결하지 못했습니다'); } });
      setTimeout(() => finish(sp.open ? null : '온라인 서버에 연결하지 못했습니다'), 12000);
    }
    renderRoomList() {
      const box = document.getElementById('lobby-rooms');
      if (!box) return;
      const dev = !!window.UrbanFPS.dev;
      box.classList.toggle('hidden', !dev);
      if (!dev) return;
      box.innerHTML = '<div class="lr-head"><h3>🌍 지금 열린 방 (개발자 모드)</h3><button class="secondary-btn" id="btn-lobby-scan">🔄 새로고침</button></div><div class="lr-list"><p class="lr-empty">방을 찾는 중… (약 7초)</p></div>';
      const list = box.querySelector('.lr-list');
      box.querySelector('#btn-lobby-scan').onclick = () => this.renderRoomList();
      this.scanRooms((rooms, err) => {
        if (!document.body.contains(list)) return;
        if (!rooms) { list.innerHTML = `<p class="lr-empty bad">${esc(err || '찾지 못했습니다')}</p>`; return; }
        if (!rooms.length) { list.innerHTML = `<p class="lr-empty">지금 열린 방이 없습니다${err ? ' · ' + esc(err) : ''}</p>`; return; }
        list.innerHTML = '';
        for (const r of rooms) {
          const row = document.createElement('div');
          row.className = 'lr-row';
          const mine = this.code === r.code && this.role;
          row.innerHTML = `<div class="lr-main"><b>${esc(r.host || '방장')}</b> 님의 방 <code>${esc(r.code)}</code> <span class="lr-tag ${r.inGame ? 'on' : ''}">${r.solo ? '혼자 플레이 중' : r.inGame ? '게임 중' : '대기 중'}</span><br><small>${esc(r.modeName || r.mode || '')} · ${esc({ easy: '쉬움', normal: '보통', hard: '어려움', real: '현실' }[r.diff] || r.diff || '')} · ${r.players.length}/8명 — ${r.players.map(esc).join(', ')}</small></div>`;
          const b = document.createElement('button');
          b.className = 'primary-btn lr-join';
          b.textContent = mine ? '내 방' : r.players.length >= 8 ? '가득 참' : '들어가기';
          b.disabled = !!mine || r.players.length >= 8;
          b.onclick = () => { this.game.audio.init(); document.getElementById('lobby-code-input').value = r.code; this.join(r.code); };
          row.appendChild(b);
          list.appendChild(row);
        }
      });
    }

    leave(silent = false) {
      this._unpublish();
      this.solo = false;
      this._resumeUntil = 0;
      if (this.role === 'client' && this.hostConn) { try { this.hostConn.send({ t: 'bye' }); } catch (e) { /* 무시 */ } }
      if (this.role === 'host') for (const c of this.conns.values()) { try { if (c.open) c.send({ t: 'hostbye' }); } catch (e) { /* 무시 */ } } // 방장이 나감 → 참가자는 기다리지 않고 바로 메뉴로
      for (const c of this.conns.values()) { try { c.close(); } catch (e) { /* 무시 */ } }
      for (const c of this.fastConns.values()) { try { c.close(); } catch (e) { /* 무시 */ } }
      if (this.hostFast) { try { this.hostFast.close(); } catch (e) { /* 무시 */ } }
      this.fastConns.clear(); this.hostFast = null; this._lastQ.clear();
      if (this.peer) { try { this.peer.destroy(); } catch (e) { /* 무시 */ } }
      this._clearAvatars();
      this.peer = null;
      this.conns.clear();
      this.hostConn = null;
      this.role = null;
      this.inGame = false;
      this.players.clear();
      this.game.enemyManager.puppet = false;
      if (!silent) {
        this.dom['lobby-step1'].classList.remove('hidden');
        this.dom['lobby-step2'].classList.add('hidden');
        this._status('');
      }
    }

    _onHostLost() {
      if (this.role !== 'client') return;
      const wasInGame = this.inGame;
      this.leave(true);
      this._status('방장과의 연결이 끊어졌습니다.', true);
      if (wasInGame) {
        this.game._addKillfeed('[온라인] 방장과 연결이 끊어졌습니다', 'headshot');
        this.game.returnToMenu();
      }
      this.dom['lobby-step1'].classList.remove('hidden');
      this.dom['lobby-step2'].classList.add('hidden');
    }

    // 참가자: 방장 연결이 끊김 → 게임 중이면 15초 동안 자동으로 다시 연결
    _hostDropped(conn) {
      if (conn !== this.hostConn || this.role !== 'client') return;
      if (!this.inGame) { this._onHostLost(); return; }
      this._tryResume();
    }
    _tryResume() {
      if (this._resumeUntil) return;
      this._resumeUntil = Date.now() + 15000;
      this.hostConn = null;
      this.game._addKillfeed('[온라인] 연결이 잠깐 끊겼습니다 — 다시 연결하는 중…', 'supply');
      const attempt = () => {
        if (this.role !== 'client' || !this._resumeUntil) { this._resumeUntil = 0; return; }
        if (Date.now() > this._resumeUntil) { this._resumeUntil = 0; this._onHostLost(); return; }
        const peer = this.peer;
        if (!peer || peer.destroyed) { this._resumeUntil = 0; this._onHostLost(); return; }
        if (peer.disconnected) { try { peer.reconnect(); } catch (e) { /* 무시 */ } setTimeout(attempt, 1500); return; }
        const c = peer.connect(ID_PREFIX + this.code, { reliable: true, serialization: 'json' });
        let done = false;
        c.on('open', () => c.send({ t: 'hello', name: this.name, resume: this.myId }));
        c.on('data', (m) => {
          if (!done && m && m.t === 'welcome') {
            done = true;
            this.hostConn = c;
            c.on('close', () => this._hostDropped(c));
            c.on('error', () => this._hostDropped(c));
            this._resumeUntil = 0;
            this._openFast();
            this.game._addKillfeed('[온라인] 다시 연결됐습니다', 'supply');
          }
          this._onMessage(m, c);
        });
        setTimeout(() => { if (!done) { try { c.close(); } catch (e) { /* 무시 */ } attempt(); } }, 3500);
      };
      attempt();
    }
    // 참가자: 방장에게 빠른 통로를 하나 더 엶 (순서 보장 없음 · 늦은 건 버림)
    _openFast() {
      if (this.role !== 'client' || !this.peer || this.peer.destroyed) return;
      if (this.hostFast) { try { this.hostFast.close(); } catch (e) { /* 무시 */ } }
      const f = this.peer.connect(ID_PREFIX + this.code, { reliable: false, serialization: 'json', metadata: { fast: 1, uid: this.myId } });
      this.hostFast = f;
      f.on('data', (m) => this._onMessage(m, f));
      f.on('close', () => { if (this.hostFast === f) this.hostFast = null; });
      f.on('error', () => { if (this.hostFast === f) this.hostFast = null; });
    }

    _onHostConnection(conn) {
      if (conn.metadata && conn.metadata.fast) {
        // 참가자의 빠른 통로
        conn._uid = conn.metadata.uid; conn._fast = true;
        conn.on('open', () => { const old = this.fastConns.get(conn._uid); if (old && old !== conn) { try { old.close(); } catch (e) { /* 무시 */ } } this.fastConns.set(conn._uid, conn); });
        conn.on('data', (m) => { if (this.conns.has(conn._uid)) this._onMessage(m, conn); });
        const gone = () => { if (this.fastConns.get(conn._uid) === conn) this.fastConns.delete(conn._uid); };
        conn.on('close', gone); conn.on('error', gone);
        return;
      }
      conn.on('data', (m) => this._onMessage(m, conn));
      conn.on('close', () => this._dropPeer(conn));
      conn.on('error', () => this._dropPeer(conn));
    }

    _dropPeer(conn) {
      const id = conn._uid;
      if (!id || this.conns.get(id) !== conn) return; // 이미 새 연결로 바뀜
      // 게임 중에 갑자기 끊긴 거면 15초 동안 자리를 남겨 둠 (다시 연결되면 그대로 이어서)
      if (this.inGame && !conn._bye && !conn._grace) {
        conn._grace = true;
        setTimeout(() => { if (this.conns.get(id) === conn) this._dropPeer(conn); }, 15000);
        return;
      }
      this.conns.delete(id);
      const fc = this.fastConns.get(id); if (fc) { try { fc.close(); } catch (e) { /* 무시 */ } this.fastConns.delete(id); }
      const p = this.players.get(id);
      if (p) {
        this._removeAvatar(p);
        this.players.delete(id);
        this._sys(`${p.name} 님이 나갔습니다.`);
        this.broadcast({ t: 'pleave', id });
      }
      this._renderPlayers();
    }

    // -----------------------------------------------------------------
    // 전송
    // -----------------------------------------------------------------
    // 방장: 모두에게 (except 제외) / 참가자: 방장에게 (방장이 중계)
    broadcast(m, except = null) {
      const fast = FAST.has(m.t);
      if (fast && m.q == null) m.q = ++this._seq;
      if (this.isHost) {
        for (const [id, c] of this.conns) {
          if (id === except) continue;
          const f = fast && this.fastConns.get(id);
          if (f && f.open) f.send(m); else if (c.open) c.send(m);
        }
      } else {
        const f = fast && this.hostFast;
        if (f && f.open) f.send(m); else if (this.hostConn && this.hostConn.open) this.hostConn.send(m);
      }
    }

    sendTo(id, m) {
      if (this.isHost) {
        if (id === this.myId) this._onMessage(m, null);
        else { const c = this.conns.get(id); if (c && c.open) c.send(m); }
      } else if (this.hostConn && this.hostConn.open) {
        this.hostConn.send({ ...m, to: id });
      }
    }

    // -----------------------------------------------------------------
    // 수신
    // -----------------------------------------------------------------
    _onMessage(m, conn) {
      if (!m || typeof m !== 'object') return;
      const g = this.game;
      if (FAST.has(m.t) && m.q != null) {
        // 빠른 통로는 순서가 바뀔 수 있음 → 이미 더 새 것을 받았으면 버림
        const key = ((conn && conn._uid) || m.id || m.from || 'H') + ':' + m.t;
        const last = this._lastQ.get(key) || 0;
        if (m.q <= last) return;
        this._lastQ.set(key, m.q);
      }
      // 방장: 참가자 메시지 중계
      if (this.isHost && conn) {
        if (m.t === 'hello') return this._hostHello(m, conn);
        if (m.t === 'bye') { conn._bye = true; this._dropPeer(conn); return; }
        m.from = conn._uid;
        if (m.to && m.to !== this.myId) { const c = this.conns.get(m.to); if (c && c.open) c.send(m); return; }
        if (!m.to && ['chat', 'ps', 'shot', 'revive', 'build', 'unbuild'].includes(m.t)) this.broadcast(m, conn._uid);
      }
      switch (m.t) {
        case 'welcome':
          if (m.resume) {
            // 끊겼다가 다시 연결됨: 게임은 그대로 이어서
            for (const p of m.players) if (!this.players.has(p.id)) { this.players.set(p.id, { ...p, state: null }); if (this.inGame && p.id !== this.myId) this._ensureAvatar(this.players.get(p.id)); }
            break;
          }
          if (m.map && m.map !== this.mapTheme) { this._rejoinAfterReload(m.map); break; } // 방장과 맵이 다름
          this._joinRetries = 0;
          this.role = 'client';
          this.myId = m.id;
          this.players.clear();
          for (const p of m.players) this.players.set(p.id, { ...p, state: null });
          this.lobby = m.lobby;
          g.builder.sidPrefix = this.myId;
          this._sys(`방 ${this.code} 에 참가했습니다.`);
          this._showLobby2();
          this._openFast();
          break;
        case 'hostbye':
          if (!this.isHost) { this._resumeUntil = 0; const hc = this.hostConn; this.hostConn = null; this._onHostLost(); if (hc) { try { hc.close(); } catch (e) { /* 무시 */ } } }
          break;
        case 'pjoin':
          if (!this.players.has(m.p.id)) this.players.set(m.p.id, { ...m.p, state: null });
          this._sys(`${m.p.name} 님이 들어왔습니다.`);
          this._renderPlayers();
          if (this.inGame) this._ensureAvatar(this.players.get(m.p.id));
          break;
        case 'pleave': {
          const p = this.players.get(m.id);
          if (p) { this._removeAvatar(p); this.players.delete(m.id); this._sys(`${p.name} 님이 나갔습니다.`); }
          this._renderPlayers();
          break;
        }
        case 'chat': {
          const p = this.players.get(m.from || m.id);
          this._chatLine(p ? p.name : '?', m.text, p ? p.color : '#e2e8f0');
          break;
        }
        case 'remap':
          this._rejoinAfterReload(m.map);
          break;
        case 'lobby':
          this.lobby = m.lobby;
          this._renderLobby();
          break;
        case 'start':
          if (m.map && m.map !== (window.UrbanFPS.MAP_THEME || 'city')) {
            this._sys(`⚠ 방장은 ${({ iraq: '이라크', normandy: '노르망디' })[m.map] || '도시'} 맵을 사용 중입니다. 시작 화면에서 같은 맵을 고른 뒤 다시 참가하세요.`);
          }
          this._startGame(m.mode, m.difficulty);
          break;
        case 'ps': {
          const p = this.players.get(m.from || m.id);
          if (!p || p.id === this.myId) break;
          p.state = m;
          if (this.inGame) this._ensureAvatar(p);
          break;
        }
        case 'shot': {
          const p = this.players.get(m.from || m.id);
          if (!p || p.id === this.myId || !this.inGame) break;
          this._remoteShot(p, m);
          break;
        }
        case 'clk': // 방장의 시간 (낮/밤 · 보급 · 웨이브)
          if (!this.isHost && this.inGame) g.applyRoomClock(m);
          break;
        case 'dd': // 노르망디 스토리 동기화 (방장 ↔ 참가자)
          if (this.inGame && g.dday) g.dday.onNet(m);
          break;
        case 'es': // 적 스냅샷 (방장 → 참가자)
          if (!this.isHost && this.inGame) {
            g.enemyManager.applySnapshot(m.l);
            g.wave = m.w;
          }
          break;
        case 'edie': {
          if (!this.inGame) break;
          if (!this.isHost) {
            const e = g.enemyManager.findById(m.id);
            if (e && e.alive) {
              g.enemyManager.damageEnemy(e, 1e9, { fromNet: true, dir: m.dir ? a3v(m.dir) : null, zone: m.zone, explosive: !!m.ex, origin: m.o ? a3v(m.o) : null });
            }
            g.kills += 1;
          }
          const killer = this.players.get(m.by);
          if (m.by === this.myId) {
            g._creditPlayerKill(m.zone === 'head');
            g.score += m.zone === 'head' ? 160 : 100;
          }
          if (killer && m.by !== this.myId) g._addKillfeed(`[${killer.name}] ${m.tag || '적'} 사살`, 'ally');
          break;
        }
        case 'hit': // 참가자의 명중 → 방장이 적용
          if (this.isHost && this.inGame) {
            const e = g.enemyManager.findById(m.id);
            if (e && e.alive) g.enemyManager.damageEnemy(e, m.dmg, { fromNet: true, by: m.from, zone: m.zone, dir: m.dir ? a3v(m.dir) : null, explosive: !!m.ex, origin: m.o ? a3v(m.o) : null });
          }
          break;
        case 'fx':
          if (!this.isHost && this.inGame) this._playFx(m);
          break;
        case 'pdmg': // 방장이 계산한 나에 대한 적 피해
          if (this.inGame && (m.to === this.myId || !m.to)) g._onPlayerHit(m.dmg, m.o ? a3v(m.o) : g.playerPos.clone().add(new V3(1, 0, 0)));
          break;
        case 'revive':
          if (this.inGame && m.target === this.myId && g.playerDowned) {
            const by = this.players.get(m.from || m.by);
            g._reviveSelf(by ? by.name : '팀원');
          }
          break;
        case 'wave':
          if (!this.isHost && this.inGame) { g.wave = m.n; g._showBanner(m.text, 2.8); }
          break;
        case 'over':
          if (this.inGame && !this.isHost) g.triggerGameOver(!!m.win);
          break;
        case 'build':
          if (this.inGame) g.builder.placeRemote(m.sid, m.ti, m.pl);
          break;
        case 'unbuild':
          if (this.inGame) g.builder.removeRemote(m.sid, false);
          break;
        case 'drum':
          // 다른 플레이어가 터뜨린 드럼통 (같은 맵이므로 번호로 식별)
          if (this.inGame && g.map.explosiveDrums && g.map.explosiveDrums[m.i]) g._explodeDrum(g.map.explosiveDrums[m.i], false, true);
          break;
        case 'sdmg':
          if (this.inGame && !this.isHost) g.builder.setHpRemote(m.sid, m.hp);
          break;
        default:
          break;
      }
    }

    _hostHello(m, conn) {
      if (m.resume && this.players.has(m.resume) && m.resume !== this.myId) {
        // 잠깐 끊겼던 참가자가 다시 연결: 같은 자리 · 같은 색으로 이어서
        const id = m.resume, old = this.conns.get(id);
        conn._uid = id;
        this.conns.set(id, conn);
        if (old && old !== conn) { try { old.close(); } catch (e) { /* 무시 */ } }
        for (const k of [...this._lastQ.keys()]) if (k.startsWith(id + ':')) this._lastQ.delete(k);
        conn.send({ t: 'welcome', id, resume: true, players: [...this.players.values()].map((q) => ({ id: q.id, name: q.name, color: q.color })), lobby: this.lobby, map: this.mapTheme });
        if (this.inGame) conn.send(this._clockMsg());
        this._sys(`${this.players.get(id).name} 님이 다시 연결됐습니다.`);
        return;
      }
      const n = this.players.size;
      if (n >= 8) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 200); return; }
      const id = `P${Math.random().toString(36).slice(2, 7)}`;
      conn._uid = id;
      this.conns.set(id, conn);
      const p = { id, name: String(m.name || '대원').slice(0, 14), color: COLORS[n % COLORS.length] };
      this.players.set(id, { ...p, state: null });
      conn.send({ t: 'welcome', id, players: [...this.players.values()].map((q) => ({ id: q.id, name: q.name, color: q.color })), lobby: this.lobby, map: this.mapTheme });
      this.broadcast({ t: 'pjoin', p }, id);
      this._sys(`${p.name} 님이 들어왔습니다.`);
      this._renderPlayers();
      if (this.solo && !this.inGame && this.game.state !== 'menu') {
        // 혼자 하던 게임에 누가 들어옴 → 지금 게임 그대로 온라인 방이 됨
        this.inGame = true;
        this.game.enemyManager.puppet = false;
        this.game.builder.sidPrefix = this.myId;
        this.lobby = { mode: this.game.mode, difficulty: this.game.difficulty };
        this.dom['chat-box'].classList.remove('hidden');
        this.game._addKillfeed(`[온라인] ${p.name} 님이 내 게임에 들어왔습니다 (Enter 채팅)`, 'supply');
        if (this.game._renderSquadUI) this.game._renderSquadUI();
      }
      if (this.inGame) {
        // 게임 중 입장: 같은 모드로 바로 합류
        conn.send({ t: 'start', mode: this.game.mode, difficulty: this.game.difficulty, map: window.UrbanFPS.MAP_THEME || 'city' });
        conn.send(this._clockMsg()); // 들어오자마자 방의 현재 시간으로 맞춤
        this._ensureAvatar(this.players.get(id));
      }
    }

    // -----------------------------------------------------------------
    // 로비 UI
    // -----------------------------------------------------------------
    openLobby() {
      this.dom['lobby-screen'].classList.remove('hidden');
      if (this.online) this._showLobby2();
      else {
        this.dom['lobby-step1'].classList.remove('hidden');
        this.dom['lobby-step2'].classList.add('hidden');
      }
      this.renderRoomList();
    }

    closeLobby() {
      this.dom['lobby-screen'].classList.add('hidden');
    }

    _status(text, bad = false) {
      const s = this.dom['lobby-status'];
      if (!s) return;
      s.textContent = text;
      s.classList.toggle('bad', !!bad);
    }

    _showLobby2() {
      this.dom['lobby-step1'].classList.add('hidden');
      this.dom['lobby-step2'].classList.remove('hidden');
      this.dom['lobby-code'].textContent = this.code || '------';
      this._renderPlayers();
      this._renderLobby();
      this._renderChat();
    }

    _renderPlayers() {
      const el = this.dom['lobby-players'];
      if (!el) return;
      el.innerHTML = [...this.players.values()].map((p) => `<div class="lp-row"><i style="background:${p.color}"></i><span>${esc(p.name)}</span>${p.id === 'H' ? '<em>방장</em>' : ''}${p.id === this.myId ? '<em class="me">나</em>' : ''}</div>`).join('');
      if (this.game.state === 'playing' && this.online && this.inGame) this.game._renderSquadUI();
    }

    _renderLobby() {
      const host = this.isHost;
      this.dom['lobby-mode'].value = this.lobby.mode;
      this.dom['lobby-diff'].value = this.lobby.difficulty;
      this.dom['lobby-mode'].disabled = !host;
      this.dom['lobby-diff'].disabled = !host;
      this.dom['btn-lobby-start'].classList.toggle('hidden', !host);
      this.dom['lobby-wait'].classList.toggle('hidden', host);
    }

    setLobby(mode, difficulty) {
      if (!this.isHost) return;
      this.lobby = { mode, difficulty };
      if (this._mapFor(mode) !== this.mapTheme) { this._remap(this._mapFor(mode), this.lobby); return; }
      this.broadcast({ t: 'lobby', lobby: this.lobby });
    }

    // -----------------------------------------------------------------
    // 채팅
    // -----------------------------------------------------------------
    sendChat(text) {
      text = String(text || '').trim().slice(0, 160);
      if (!text || !this.online) return;
      const me = this.players.get(this.myId);
      this._chatLine(this.name, text, me ? me.color : '#e2e8f0');
      this.broadcast({ t: 'chat', id: this.myId, text });
    }

    _sys(text) {
      this._chatLine('시스템', text, '#94a3b8', true);
    }

    _chatLine(who, text, color, sys = false) {
      this.chatLog.push({ who, text, color, sys, t: performance.now() });
      if (this.chatLog.length > 60) this.chatLog.shift();
      this._renderChat();
      if (this.game.audio && !sys) this.game.audio.playHitmarker(false);
    }

    _renderChat() {
      const html = this.chatLog.slice(-30).map((c) => `<div class="cl${c.sys ? ' sys' : ''}"><b style="color:${c.color}">${esc(c.who)}</b> ${esc(c.text)}</div>`).join('');
      for (const id of ['lobby-chat-log', 'chat-log']) {
        const el = this.dom[id];
        if (!el) continue;
        el.innerHTML = html;
        el.scrollTop = el.scrollHeight;
      }
      const box = this.dom['chat-box'];
      if (box) {
        box.classList.add('recent');
        clearTimeout(this._chatFade);
        this._chatFade = setTimeout(() => box.classList.remove('recent'), 8000);
      }
    }

    // -----------------------------------------------------------------
    // 게임 시작 / 진행
    // -----------------------------------------------------------------
    requestStart() {
      if (!this.isHost) return;
      const { mode, difficulty } = this.lobby;
      this.broadcast({ t: 'start', mode, difficulty, map: window.UrbanFPS.MAP_THEME || 'city' });
      this._startGame(mode, difficulty);
    }

    _startGame(mode, difficulty) {
      const g = this.game;
      this.closeLobby();
      this.inGame = true;
      g.enemyManager.puppet = !this.isHost;
      g.builder.sidPrefix = this.myId;
      g.difficulty = difficulty;
      g.startNewGame(mode);
      // 플레이어끼리 겹치지 않게 스폰 위치를 약간 분산
      const idx = [...this.players.keys()].indexOf(this.myId);
      if ((window.UrbanFPS.MAP_THEME || 'city') === 'normandy') {
        // 노르망디: 모두 같은 상륙정 안 (폭이 좁아 3열로)
        g.playerPos.x += (idx % 3) * 0.95 - 0.95;
        g.playerPos.z += Math.floor(idx / 3) * 1.3;
      } else {
        g.playerPos.x += (idx % 4) * 2.2 - 3.3;
        g.playerPos.z += Math.floor(idx / 4) * 2.2;
      }
      for (const p of this.players.values()) if (p.id !== this.myId) this._ensureAvatar(p);
      this.dom['chat-box'].classList.remove('hidden');
      this._sys(`작전 시작 — ${({ ops: ({ iraq: '이라크 전쟁', normandy: '노르망디 상륙작전' })[this.mapTheme] || '시가전', iraq: '이라크 전쟁', normandy: '노르망디 상륙작전', zombie: '좀비', alien: '외계인' })[mode] || mode} · [Enter] 채팅`);
    }

    // 매 프레임 (게임 루프에서 호출)
    _clockMsg() {
      const g = this.game;
      return {
        t: 'clk',
        dn: Math.round(g.dayNightTimer * 100) / 100,
        nt: g.map.isNight ? 1 : 0,
        sp: Math.round(g.supplyManager.timer * 100) / 100,
        w: g.wave,
        wp: Math.round((g.wavePauseTimer || 0) * 100) / 100,
        el: Math.round(g.elapsedTime * 10) / 10
      };
    }

    update(dt) {
      if (!this.online || !this.inGame) return;
      const g = this.game;
      // 내 상태 15Hz 전송
      this.sendT -= dt;
      if (this.sendT <= 0) {
        this.sendT = 1 / 15;
        const w = g.builder.active ? 'hammer' : g.weapons.getCurrentWeapon().id;
        this.broadcast({
          t: 'ps', id: this.myId,
          p: [Math.round(g.playerPos.x * 100) / 100, Math.round((g.playerPos.y - g.eyeCur) * 100) / 100, Math.round(g.playerPos.z * 100) / 100],
          y: Math.round(g.yaw * 100) / 100, pi: Math.round(g.pitch * 100) / 100,
          st: g.stance, w, hp: Math.ceil(g.hp), dn: g.playerDowned ? 1 : 0
        });
      }
      // 방장: 적 스냅샷 10Hz + 전원 쓰러짐 판정
      if (this.isHost) {
        this.snapT -= dt;
        if (this.snapT <= 0) {
          this.snapT = 0.1;
          this.broadcast({ t: 'es', w: g.wave, l: g.enemyManager.snapshot() });
        }
        // 방 시간 동기화 (1초마다): 낮/밤 타이머 · 보급 타이머 · 웨이브 휴식 · 경과 시간
        this.clkT = (this.clkT || 0) - dt;
        if (this.clkT <= 0) {
          this.clkT = 1;
          this.broadcast(this._clockMsg());
        }
        const allDown = g.playerDowned && [...this.players.values()].every((p) => p.id === this.myId || !p.state || p.state.dn);
        this.allDownT = allDown ? (this.allDownT || 0) + dt : 0;
        if (this.allDownT > 1.5 && g.state === 'playing') {
          this.allDownT = 0;
          this.broadcast({ t: 'over' });
          g.triggerGameOver();
        }
      }
      // 다른 플레이어 모습 갱신
      for (const p of this.players.values()) if (p.avatar) this._updateAvatar(p, dt);
    }

    // 방장 AI가 겨냥할 원격 플레이어 대리 객체 (아군 형태: alive/downed/group.position)
    proxies() {
      const out = [];
      for (const p of this.players.values()) {
        if (p.id === this.myId || !p.proxy || !p.state) continue;
        p.proxy.downed = !!p.state.dn;
        out.push(p.proxy);
      }
      return out;
    }

    // 방장: 적이 원격 플레이어를 공격 → 해당 플레이어에게 피해 전달
    damageRemote(proxy, dmg) {
      const from = proxy.lastAttacker || null;
      this.sendTo(proxy.peerId, { t: 'pdmg', dmg, o: from, to: proxy.peerId });
    }

    // 내 사격 시각 효과 (초당 최대 ~16회)
    sendShot(from, to, wpn) {
      if (!this.online || !this.inGame) return;
      const now = performance.now();
      if (now - this.lastShotSent < 60) return;
      this.lastShotSent = now;
      this.broadcast({ t: 'shot', id: this.myId, a: v3a(from), b: v3a(to), w: wpn });
    }

    // 참가자: 적 명중을 방장에게
    sendHit(enemy, dmg, hit) {
      this.broadcast({ t: 'hit', id: enemy.id, dmg: Math.round(dmg), zone: hit.zone, dir: hit.dir ? v3a(hit.dir) : null, ex: hit.explosive ? 1 : 0, o: hit.origin ? v3a(hit.origin) : null });
    }

    // 방장: 적 사망 알림
    sendKill(enemy, hit) {
      this.broadcast({ t: 'edie', id: enemy.id, by: hit.by || this.myId, zone: hit.zone, tag: enemy.tag, dir: hit.dir ? v3a(hit.dir) : null, ex: hit.explosive ? 1 : 0, o: hit.origin ? v3a(hit.origin) : null });
      // 방장 자신이 잡은 것이 아닐 때 킬피드 (방장 처치는 game.js가 처리)
      if (hit.by && hit.by !== this.myId) {
        const k = this.players.get(hit.by);
        if (k) this.game._addKillfeed(`[${k.name}] ${enemy.tag} 사살`, 'ally');
        this.game.kills += 1;
      }
    }

    // 방장: 적 사격/로켓/플라즈마 시각 효과 전달
    sendFx(fx) {
      if (!this.isHost || !this.inGame) return;
      const m = { t: 'fx', k: fx.k };
      if (fx.k === 'tr') { m.a = v3a(fx.a); m.b = v3a(fx.b); m.s = fx.s; m.e = fx.e; }
      else if (fx.k === 'rk') { m.o = v3a(fx.o); m.d = [fx.d.x, fx.d.y, fx.d.z]; }
      else if (fx.k === 'bo') { m.o = v3a(fx.o); m.d = [fx.d.x, fx.d.y, fx.d.z]; m.c = fx.c; m.sp = fx.sp; m.big = fx.big; m.sl = fx.sl; }
      else if (fx.k === 'rl') { m.a = v3a(fx.a); m.b = v3a(fx.b); m.c = fx.c; m.big = fx.big; }
      this.broadcast(m);
    }

    _playFx(m) {
      const g = this.game;
      const em = g.enemyManager;
      if (m.k === 'tr') {
        const a = a3v(m.a);
        em.tracers.push({ line: (() => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, a3v(m.b)]), new THREE.LineBasicMaterial({ color: m.s ? 0xff6b4a : 0xffcc66, transparent: true, opacity: 0.78 })); g.scene.add(l); return l; })(), life: m.s ? 0.12 : 0.08 });
        g.audio.playShot(m.s ? 'svd' : 'akm', a.distanceTo(g.playerPos), a);
        const e = m.e ? em.findById(m.e) : null;
        if (e && e.flash) { e.flash.visible = true; e.flash.rotation.z = Math.random() * Math.PI; e.flashTimer = 0.06; }
      } else if (m.k === 'rk') {
        const o = a3v(m.o);
        em._spawnRocketVisual(o, new V3(m.d[0], m.d[1], m.d[2]).normalize(), o);
        g.audio.playShot('rpg', o.distanceTo(g.playerPos), o);
      } else if (m.k === 'rl') {
        // 외계인 레일건 광선
        const a = a3v(m.a);
        em._spawnRailBeam(a, a3v(m.b), m.c, !!m.big);
        if (g.audio.playRailFire) g.audio.playRailFire(a.distanceTo(g.playerPos), a, !!m.big);
      } else if (m.k === 'bo') {
        const o = a3v(m.o);
        em._spawnBoltVisual(o, new V3(m.d[0], m.d[1], m.d[2]).normalize(), { color: m.c, speed: m.sp, big: !!m.big, splash: m.sl, damage: 0, shooterPos: o });
        g.audio.playShot('plasma', o.distanceTo(g.playerPos), o);
      }
    }

    sendRevive(targetId) {
      this.sendTo(targetId, { t: 'revive', target: targetId, by: this.myId });
    }

    sendWave(n, text) {
      if (this.isHost) this.broadcast({ t: 'wave', n, text });
    }

    // -----------------------------------------------------------------
    // 다른 플레이어 모습 (아바타)
    // -----------------------------------------------------------------
    _ensureAvatar(p) {
      if (!p || p.id === this.myId || p.avatar) return;
      const em = this.game.enemyManager;
      const M = (c, r = 0.85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      const col = new THREE.Color(p.color);
      const rig = em._buildHumanoid({
        top: M(0x5c5a46), sleeve: M(0x5c5a46), vest: M(col.clone().multiplyScalar(0.55).getHex(), 0.7),
        pants: M(0x55533f), boots: M(0x2b2620), skin: M(0xc8a07e, 0.7), skinHex: 0xc8a07e, face: 'human',
        hands: M(0x2b2a26), helmet: M(0x4f5240, 0.6), handStyle: 'grip', armLen: 0.6
      });
      // 팀 색 띠 + 이름표
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.3), new THREE.MeshBasicMaterial({ color: col }));
      band.position.y = 0.42;
      rig.upper.add(band);
      const c = document.createElement('canvas');
      c.width = 256; c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'rgba(8,12,18,0.7)';
      ctx.fillRect(0, 8, 256, 48);
      ctx.fillStyle = p.color;
      ctx.font = 'bold 30px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.name, 128, 33);
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
      tag.scale.set(1.4, 0.35, 1);
      tag.position.y = 2.25;
      rig.group.add(tag);
      // 쓰러짐 표시
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.9, 24), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      ring.visible = false;
      rig.group.add(ring);
      this.game.scene.add(rig.group);
      p.avatar = { ...rig, tag, ring, walkPhase: 0, attackT: -1, limp: 1, wpn: null, flashT: 0, tagMat: tag.material };
      p.proxy = { alive: true, downed: false, isRemote: true, peerId: p.id, name: p.name, group: rig.group };
    }

    _setAvatarWeapon(av, id) {
      if (av.wpn === id) return;
      if (av.weapon) av.upper.remove(av.weapon);
      av.wpn = id;
      av.weapon = null;
      av.flash = null;
      if (id === 'hammer' || !window.UrbanFPS.WEAPON_CATALOG[id]) return;
      const md = window.UrbanFPS.buildWeaponMesh(id);
      md.group.position.set(0.12, 0.28, -0.32);
      md.muzzleFlash.visible = false;
      av.upper.add(md.group);
      av.weapon = md.group;
      av.flash = md.muzzleFlash;
      const em = this.game.enemyManager;
      em._reachArm(av, 1, new V3(0.12, 0.2, -0.24), new V3(0.35, -1, 0.2));
      em._reachArm(av, -1, new V3(0.11, 0.25, -0.56), new V3(-0.3, -1, 0.05));
    }

    _updateAvatar(p, dt) {
      const av = p.avatar;
      const s = p.state;
      if (!s) { av.group.visible = false; return; }
      av.group.visible = true;
      const gpos = av.group.position;
      const bx = gpos.x;
      const bz = gpos.z;
      const k = Math.min(1, dt * 12);
      gpos.x += (s.p[0] - gpos.x) * k;
      gpos.y += (s.p[1] - gpos.y) * k;
      gpos.z += (s.p[2] - gpos.z) * k;
      let dr = s.y - av.group.rotation.y;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      av.group.rotation.y += dr * Math.min(1, dt * 14);
      this._setAvatarWeapon(av, s.w);
      const sp = Math.hypot(gpos.x - bx, gpos.z - bz) / Math.max(dt, 1e-4);
      // 자세: 쓰러짐(등을 대고 누움) / 엎드림 / 앉음 / 서기
      const tgtRotX = s.dn ? 1.45 : s.st === 'prone' ? -1.4 : 0;
      av.body.rotation.x += (tgtRotX - av.body.rotation.x) * Math.min(1, dt * 6);
      const tgtY = s.dn || s.st === 'prone' ? 0.15 : s.st === 'crouch' ? -0.35 : 0;
      av.body.position.y += (tgtY - av.body.position.y) * Math.min(1, dt * 8);
      if (s.st === 'crouch' && !s.dn) {
        av.legL.rotation.x = 1.1; av.legR.rotation.x = 0.9; av.kneeL.rotation.x = -1.6; av.kneeR.rotation.x = -1.3;
      } else {
        this.game.enemyManager._animateWalk(av, sp > 0.4 && !s.dn, sp, dt, 'soldier');
      }
      av.upper.rotation.x = s.dn ? 0 : Math.max(-0.6, Math.min(0.6, s.pi * 0.6));
      av.ring.visible = !!s.dn;
      if (av.flashT > 0) {
        av.flashT -= dt;
        if (av.flashT <= 0 && av.flash) av.flash.visible = false;
      }
    }

    _remoteShot(p, m) {
      const g = this.game;
      const a = a3v(m.a);
      const b = a3v(m.b);
      if (m.w === 'm2flame') { if (g.flame) g.flame.remoteStream(a, b); return; }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.6 }));
      g.scene.add(line);
      g.playerTracers.push({ line, life: 0.05 });
      g.audio.playShot(m.w, a.distanceTo(g.playerPos), a);
      const av = p.avatar;
      if (av && av.flash) { av.flash.visible = true; av.flash.rotation.z = Math.random() * Math.PI; av.flashT = 0.05; }
    }

    _removeAvatar(p) {
      if (p.avatar) this.game.scene.remove(p.avatar.group);
      p.avatar = null;
      p.proxy = null;
    }

    _clearAvatars() {
      for (const p of this.players.values()) this._removeAvatar(p);
    }

    // 쓰러진 원격 플레이어 (소생 대상)
    nearestDowned(pos, maxDist = 2.6) {
      let best = null;
      let bestD = maxDist;
      for (const p of this.players.values()) {
        if (p.id === this.myId || !p.state || !p.state.dn || !p.avatar) continue;
        const d = Math.hypot(p.avatar.group.position.x - pos.x, p.avatar.group.position.z - pos.z);
        if (d < bestD) { bestD = d; best = p; }
      }
      return best;
    }

    anyOtherAlive() {
      return [...this.players.values()].some((p) => p.id !== this.myId && p.state && !p.state.dn);
    }
  };
})();
