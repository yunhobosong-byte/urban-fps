window.UrbanFPS = window.UrbanFPS || {};

window.UrbanFPS.AudioEngine = class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.7;
    this.noiseBuffer = null;
    this.longNoiseBuffer = null;
    // 주변 전투음 타이머
    this.ambientTimer = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);

    // 짧은 노이즈 버퍼 (총기 사운드용)
    const len = Math.floor(this.ctx.sampleRate * 2.0);
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // 긴 노이즈 버퍼 (장전음, 발자국 레이어용)
    const llen = Math.floor(this.ctx.sampleRate * 4.0);
    this.longNoiseBuffer = this.ctx.createBuffer(1, llen, this.ctx.sampleRate);
    const ld = this.longNoiseBuffer.getChannelData(0);
    for (let i = 0; i < llen; i++) ld[i] = Math.random() * 2 - 1;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  // 짧은 노이즈 소스 생성 헬퍼
  _noise(buf) {
    const src = this.ctx.createBufferSource();
    src.buffer = buf || this.noiseBuffer;
    return src;
  }

  playShot(weaponId, distance = 0) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const distAtten = distance > 0 ? Math.max(0.04, 1 / (1 + distance * 0.032)) : 1.0;

    if (weaponId === 'rpg') {
      this._playRpgLaunch(now, distAtten);
      return;
    }
    // 신규 총기는 비슷한 계열의 사운드 프로파일을 사용
    if (weaponId === 'plasma' || weaponId === 'spit') {
      this.playPlasma(distance, weaponId === 'spit');
      return;
    }
    const SOUND_ALIAS = {
      m82: 'cheytac', benelli: 'cheytac', deagle: 'psg1', mk14: 'scar',
      m1911: 'p320', mp5: 'mpx', vector: 'ump45', hk416: 'm4a1',
      rpk: 'akm', pkm: 'scar', m240: 'scar', m60: 'scar', mg3: 'scar', m134: 'm4a1'
    };
    weaponId = SOUND_ALIAS[weaponId] || weaponId;

    const noise = this._noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const gain = this.ctx.createGain();
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();

    // 고음 크랙 레이어 (사격 순간 날카로운 소리)
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'highpass';
    const crackGain = this.ctx.createGain();
    const crackNoise = this._noise();

    if (weaponId === 'vss') {
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.09);
      filter.Q.value = 1.2;
      gain.gain.setValueAtTime(0.32 * distAtten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.05);
      oscGain.gain.setValueAtTime(0.28 * distAtten, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      crackFilter.frequency.value = 3200;
      crackGain.gain.setValueAtTime(0.08 * distAtten, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    } else if (weaponId === 'cheytac' || weaponId === 'm2browning') {
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 0.42);
      filter.Q.value = 0.5;
      gain.gain.setValueAtTime(0.95 * distAtten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(26, now + 0.2);
      oscGain.gain.setValueAtTime(0.85 * distAtten, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      crackFilter.frequency.value = 4800;
      crackGain.gain.setValueAtTime(0.35 * distAtten, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    } else if (weaponId === 'psg1' || weaponId === 'm24' || weaponId === 'svd' || weaponId === 'scar') {
      filter.frequency.setValueAtTime(1950, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.28);
      filter.Q.value = 0.58;
      gain.gain.setValueAtTime(0.82 * distAtten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
      oscGain.gain.setValueAtTime(0.7 * distAtten, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      crackFilter.frequency.value = 4200;
      crackGain.gain.setValueAtTime(0.28 * distAtten, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    } else if (weaponId === 'p320' || weaponId === 'glock19' || weaponId === 'uzi' || weaponId === 'ump45' || weaponId === 'mpx') {
      filter.frequency.setValueAtTime(weaponId === 'ump45' ? 1600 : 2300, now);
      filter.frequency.exponentialRampToValueAtTime(550, now + 0.1);
      filter.Q.value = 0.85;
      gain.gain.setValueAtTime(0.5 * distAtten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(weaponId === 'ump45' ? 185 : 225, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.06);
      oscGain.gain.setValueAtTime(0.45 * distAtten, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      crackFilter.frequency.value = 3600;
      crackGain.gain.setValueAtTime(0.18 * distAtten, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    } else if (weaponId === 'akm' || weaponId === 'sks') {
      filter.frequency.setValueAtTime(distance > 20 ? 950 : 1280, now);
      filter.frequency.exponentialRampToValueAtTime(230, now + 0.22);
      filter.Q.value = 0.6;
      gain.gain.setValueAtTime(0.68 * distAtten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(132, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);
      oscGain.gain.setValueAtTime(0.58 * distAtten, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      crackFilter.frequency.value = 3800;
      crackGain.gain.setValueAtTime(0.22 * distAtten, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    } else {
      // M4A1, AR-15, M16, M249 (5.56mm)
      filter.frequency.setValueAtTime(1750, now);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.17);
      filter.Q.value = 0.68;
      gain.gain.setValueAtTime(0.68 * distAtten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(168, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.09);
      oscGain.gain.setValueAtTime(0.56 * distAtten, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      crackFilter.frequency.value = 4000;
      crackGain.gain.setValueAtTime(0.24 * distAtten, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    }

    noise.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
    osc.connect(oscGain); oscGain.connect(this.masterGain);
    crackNoise.connect(crackFilter); crackFilter.connect(crackGain); crackGain.connect(this.masterGain);

    noise.start(now); noise.stop(now + 0.48);
    osc.start(now); osc.stop(now + 0.24);
    crackNoise.start(now); crackNoise.stop(now + 0.08);
  }

  // RPG-7 발사음: 둔탁한 발사 + 로켓 모터 쉬익 소리
  _playRpgLaunch(now, distAtten) {
    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(95, now);
    thump.frequency.exponentialRampToValueAtTime(30, now + 0.25);
    thumpGain.gain.setValueAtTime(0.9 * distAtten, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    thump.connect(thumpGain); thumpGain.connect(this.masterGain);
    thump.start(now); thump.stop(now + 0.32);

    const hiss = this._noise();
    const hf = this.ctx.createBiquadFilter();
    hf.type = 'bandpass';
    hf.frequency.setValueAtTime(2600, now);
    hf.frequency.exponentialRampToValueAtTime(700, now + 1.1);
    hf.Q.value = 0.7;
    const hg = this.ctx.createGain();
    hg.gain.setValueAtTime(0.001, now);
    hg.gain.exponentialRampToValueAtTime(0.5 * distAtten, now + 0.06);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    hiss.connect(hf); hf.connect(hg); hg.connect(this.masterGain);
    hiss.start(now); hiss.stop(now + 1.25);
  }

  playExplosion(distance = 0) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const distAtten = Math.max(0.1, 1 / (1 + distance * 0.025));

    const noise = this._noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 1.1);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(1.0 * distAtten, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(85, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + 0.45);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.9 * distAtten, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    // 충격파 타격음
    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(55, now);
    thump.frequency.exponentialRampToValueAtTime(18, now + 0.3);
    const thumpGain = this.ctx.createGain();
    thumpGain.gain.setValueAtTime(1.2 * distAtten, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    thump.connect(thumpGain); thumpGain.connect(this.masterGain);
    thump.start(now); thump.stop(now + 0.38);

    noise.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
    osc.connect(oscGain); oscGain.connect(this.masterGain);
    noise.start(now); noise.stop(now + 1.3);
    osc.start(now); osc.stop(now + 0.55);
  }

  playSmokeHiss(distance = 0) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const distAtten = Math.max(0.1, 1 / (1 + distance * 0.03));
    const noise = this._noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28 * distAtten, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    noise.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
    noise.start(now); noise.stop(now + 1.15);
  }

  playNvgToggle(on) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // 클릭음
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(on ? 1200 : 2800, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 3200 : 700, now + 0.16);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.19);
    // 기계 클릭 노이즈
    if (this.noiseBuffer) {
      const n = this._noise();
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'bandpass'; nf.frequency.value = 2500; nf.Q.value = 2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.12, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      n.connect(nf); nf.connect(ng); ng.connect(this.masterGain);
      n.start(now); n.stop(now + 0.05);
    }
  }

  playHitmarker(isHeadshot) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isHeadshot ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(isHeadshot ? 1650 : 920, now);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 2350 : 540, now + 0.06);
    gain.gain.setValueAtTime(isHeadshot ? 0.32 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.08);
  }

  // 현실적인 다층 장전음
  playReloadStage(stage) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    if (stage === 'magOut') {
      // 탄창 뺄 때: 플라스틱/메탈 슬라이드음
      this._playMechClick(now, 420, 180, 0.09, 0.22);
      // 탄창 슬라이드 노이즈
      this._playFilteredNoise(now, 'bandpass', 1800, 1.5, 0.18, 0.12);
    } else if (stage === 'magIn') {
      // 탄창 넣을 때: 클릭+딱 맞는 소리
      this._playFilteredNoise(now, 'bandpass', 1400, 2.0, 0.21, 0.08);
      // 탄창 잠금 클릭
      setTimeout(() => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this._playMechClick(t, 580, 1200, 0.07, 0.19);
      }, 55);
    } else {
      // 볼트 당기기: 금속 슬라이딩 + 스프링
      this._playFilteredNoise(now, 'bandpass', 2200, 1.2, 0.16, 0.14);
      // 볼트 복귀 충격음
      setTimeout(() => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this._playMechClick(t, 650, 220, 0.09, 0.14);
        this._playFilteredNoise(t, 'lowpass', 1200, 0.6, 0.12, 0.06);
      }, 65);
    }
  }

  _playMechClick(time, freq1, freq2, vol, dur) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq1, time);
    osc.frequency.exponentialRampToValueAtTime(freq2, time + dur * 0.5);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(time); osc.stop(time + dur + 0.01);
  }

  _playFilteredNoise(time, filterType, freq, Q, vol, dur) {
    const noise = this._noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = Q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    noise.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
    noise.start(time); noise.stop(time + dur + 0.01);
  }

  playEmptyClick() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(950, now);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.035);
  }

  // 현실적인 발자국 소리 (다층 레이어)
  playFootstep(sprinting = false) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // 발바닥 충격 저주파
    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(sprinting ? 95 : 72, now);
    thump.frequency.exponentialRampToValueAtTime(sprinting ? 38 : 28, now + 0.055);
    thumpGain.gain.setValueAtTime(sprinting ? 0.22 : 0.13, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    thump.connect(thumpGain); thumpGain.connect(this.masterGain);
    thump.start(now); thump.stop(now + 0.065);

    // 콘크리트 마찰음 고주파
    const noise = this._noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = sprinting ? 820 : 560;
    filter.Q.value = 0.9;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(sprinting ? 0.14 : 0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (sprinting ? 0.065 : 0.055));
    noise.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
    noise.start(now); noise.stop(now + 0.07);
  }

  // 현실적인 점프 사운드 (공중 뜰 때)
  playJump() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // 발 굴러차는 충격음
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.12);

    // 장비 흔들림 노이즈
    const noise = this._noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    filter.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.12, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    noise.connect(filter); filter.connect(ng); ng.connect(this.masterGain);
    noise.start(now); noise.stop(now + 0.16);
  }

  // 착지 사운드
  playLand(hardLanding = false) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const vol = hardLanding ? 0.45 : 0.28;
    const dur = hardLanding ? 0.14 : 0.09;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hardLanding ? 95 : 72, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + dur + 0.03);

    const noise = this._noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = hardLanding ? 650 : 400;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.7, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.7);
    noise.connect(filter); filter.connect(ng); ng.connect(this.masterGain);
    noise.start(now); noise.stop(now + dur + 0.01);
  }

  // 피격음: 둔탁한 몸통 타격 + 살 맞는 짧은 파열음 (+ 방탄판이면 금속성 울림)
  playPlayerHit(sev = 0.5, armor = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    gain.gain.setValueAtTime(0.5 + sev * 0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.21);
    if (this.noiseBuffer) {
      const n = this._noise();
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(380, now + 0.08);
      bp.Q.value = 1.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.55 + sev * 0.25, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      n.connect(bp); bp.connect(g); g.connect(this.masterGain);
      n.start(now); n.stop(now + 0.1);
    }
    if (armor) {
      [2350, 3420].forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.07 / (i + 1), now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.25);
        o.connect(g); g.connect(this.masterGain);
        o.start(now); o.stop(now + 0.26);
      });
    }
  }

  // 숨 들이쉬기 / 내쉬기 / 헐떡임 (필터 노이즈)
  playBreath(kind = 'in') {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const seq = kind === 'gasp'
      ? [[0, 0.32, 1500, 0.2], [0.42, 0.28, 1100, 0.16], [0.82, 0.3, 1400, 0.14], [1.24, 0.34, 1000, 0.1]]
      : kind === 'in' ? [[0, 0.42, 1700, 0.11]] : [[0, 0.55, 900, 0.09]];
    for (const [t0, dur, freq, vol] of seq) {
      const n = this._noise(this.longNoiseBuffer || this.noiseBuffer);
      n.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.9;
      bp.frequency.setValueAtTime(freq, now + t0);
      bp.frequency.linearRampToValueAtTime(kind === 'in' ? freq * 1.35 : freq * 0.7, now + t0 + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + t0);
      g.gain.linearRampToValueAtTime(vol, now + t0 + dur * (kind === 'in' ? 0.7 : 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
      n.connect(bp); bp.connect(g); g.connect(this.masterGain);
      n.start(now + t0); n.stop(now + t0 + dur + 0.02);
    }
  }

  // 저체력 심장 박동 (두 번 쿵-쿵)
  playHeartbeat(intensity = 1) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.17].forEach((t, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 62 : 54, now + t);
      osc.frequency.exponentialRampToValueAtTime(34, now + t + 0.13);
      const v = (i === 0 ? 0.32 : 0.22) * intensity;
      g.gain.setValueAtTime(0.0001, now + t);
      g.gain.linearRampToValueAtTime(v, now + t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.16);
      osc.connect(g); g.connect(this.masterGain);
      osc.start(now + t); osc.stop(now + t + 0.18);
    });
  }

  playPickupChime() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523, 659, 784].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.16, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
      osc.connect(gain); gain.connect(this.masterGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.2);
    });
  }

  // 주변 원거리 전투음 (박진감 증대)
  playDistantCombat() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const delay = Math.random() * 0.3;
    const vol = 0.04 + Math.random() * 0.06;

    // 먼 거리 소총음
    const noise = this._noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600 + Math.random() * 400, now + delay);
    filter.frequency.exponentialRampToValueAtTime(180, now + delay + 0.18);
    filter.Q.value = 0.5;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.2);
    noise.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
    noise.start(now + delay); noise.stop(now + delay + 0.22);
  }

  // ---------- 모드별 효과음 ----------
  _att(distance) {
    return distance > 0 ? Math.max(0.0, 1 / (1 + distance * 0.06)) : 1;
  }

  // 좀비 신음 (포먼트 필터를 통과한 톱니파 + 숨소리)
  playGroan(distance = 0, deep = false) {
    if (!this.ctx) return;
    const a = this._att(distance);
    if (a < 0.03) return;
    const now = this.ctx.currentTime;
    const dur = 0.7 + Math.random() * 0.6;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const base = (deep ? 55 : 85) + Math.random() * 30;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * (0.7 + Math.random() * 0.2), now + dur);
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 6 + Math.random() * 5;
    lfoGain.gain.value = base * 0.08;
    lfo.connect(lfoGain); lfoGain.connect(osc.frequency);
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = deep ? 380 : 520 + Math.random() * 200;
    f1.Q.value = 4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.32 * a, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(f1); f1.connect(g); g.connect(this.masterGain);
    osc.start(now); osc.stop(now + dur + 0.05);
    lfo.start(now); lfo.stop(now + dur + 0.05);
    this._playFilteredNoise(now, 'bandpass', 900, 1.2, 0.06 * a, dur * 0.8);
  }

  // 근접 공격 (할퀴기/물기)
  playMelee(distance = 0) {
    if (!this.ctx) return;
    const a = this._att(distance);
    const now = this.ctx.currentTime;
    this._playFilteredNoise(now, 'highpass', 2200, 0.7, 0.22 * a, 0.12);
    this._playFilteredNoise(now + 0.04, 'lowpass', 300, 0.8, 0.3 * a, 0.14);
  }

  // 외계인 플라즈마 발사 (하강 사인 스윕) / 산성 침
  playPlasma(distance = 0, spit = false) {
    if (!this.ctx) return;
    const a = this._att(distance * 0.6);
    if (a < 0.02) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = spit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(spit ? 420 : 1700, now);
    osc.frequency.exponentialRampToValueAtTime(spit ? 120 : 180, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24 * a, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g); g.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.27);
    this._playFilteredNoise(now, 'bandpass', spit ? 700 : 2600, 2, 0.12 * a, 0.18);
  }

  // 외계인 비명 / 사망
  playScreech(distance = 0) {
    if (!this.ctx) return;
    const a = this._att(distance);
    if (a < 0.03) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(900 + Math.random() * 300, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.45);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16 * a, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(f); f.connect(g); g.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.52);
  }

  // 시신이 바닥에 쓰러지는 둔탁한 소리
  playBodyFall(distance = 0) {
    if (!this.ctx) return;
    const a = this._att(distance);
    if (a < 0.04) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.15);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.35 * a, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g); g.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.2);
    this._playFilteredNoise(now, 'lowpass', 700, 0.7, 0.18 * a, 0.16);
  }

  // 사격장 강철 표적 피격음 (금속 '팅')
  playSteelPing(distance = 0) {
    if (!this.ctx) return;
    const a = Math.max(0.15, 1 / (1 + distance * 0.012));
    const now = this.ctx.currentTime + Math.min(0.9, distance / 340); // 소리 도달 지연
    [1180, 1730, 2650].forEach((fq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = fq * (0.97 + Math.random() * 0.06);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16 * a / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.6 - i * 0.12);
      osc.connect(g); g.connect(this.masterGain);
      osc.start(now); osc.stop(now + 0.62);
    });
  }

  // 무전 송수신음 (짧은 잡음 + 삑)
  playRadio() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this._playFilteredNoise(now, 'bandpass', 2400, 1.5, 0.08, 0.12);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1350, now + 0.1);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.setValueAtTime(0.09, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g); g.connect(this.masterGain);
    osc.start(now + 0.1); osc.stop(now + 0.2);
  }

  // 헬기 로터음 (지속시간 동안)
  playHelicopter(duration = 6) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const noise = this._noise(this.longNoiseBuffer);
    noise.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 300;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 11;
    const lfoG = this.ctx.createGain();
    lfoG.gain.value = 0.12;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 1.5);
    g.gain.setValueAtTime(0.18, now + Math.max(1.6, duration - 1.5));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    lfo.connect(lfoG); lfoG.connect(g.gain);
    noise.connect(f); f.connect(g); g.connect(this.masterGain);
    noise.start(now); noise.stop(now + duration);
    lfo.start(now); lfo.stop(now + duration);
  }

  // 수송기 비행음
  playAircraft(duration = 7) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const noise = this._noise(this.longNoiseBuffer);
    noise.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.7;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth'; osc.frequency.value = 62;
    const og = this.ctx.createGain(); og.gain.value = 0.05;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.22, now + duration * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(f); f.connect(g);
    osc.connect(og); og.connect(g);
    g.connect(this.masterGain);
    noise.start(now); noise.stop(now + duration);
    osc.start(now); osc.stop(now + duration);
  }

  // 주변 전투음 업데이트 (매 프레임 호출)
  updateAmbient(dt) {
    if (!this.ctx) return;
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 2.5 + Math.random() * 4.0;
      // 연속 사격음 2~5발
      const count = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < count; i++) {
        setTimeout(() => this.playDistantCombat(), i * (80 + Math.random() * 120));
      }
    }
  }
};
