window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 인벤토리 이미지
//  · 무기 사진: 각 총기를 측면에서 렌더링해 이미지(dataURL)로 캐시
//  · 내 모습: 현재 장비(헬멧·조끼·손에 든 총)를 입은 대원 모델을 회전시키며 표시
//  메인 렌더러로 렌더 타깃에 그린 뒤 픽셀을 읽어 2D 캔버스로 복사 (WebGL 컨텍스트 1개만 사용)
// =====================================================================
window.UrbanFPS.Thumbnailer = class Thumbnailer {
  constructor(renderer, enemyManager) {
    this.renderer = renderer;
    this.rigBuilder = enemyManager; // _buildHumanoid / _reachArm 재사용
    this.cache = {};
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x334155, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(2, 3, 4);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x93c5fd, 0.6);
    rim.position.set(-3, 2, -3);
    this.scene.add(rim);
    this.camera = new THREE.PerspectiveCamera(22, 2.4, 0.05, 50);
    this.portrait = null;
    this.portraitWeapon = null;
    this.rtCache = {};
  }

  _renderToCanvas(w, h, scene, camera, canvas) {
    const key = `${w}x${h}`;
    const rt = this.rtCache[key] || (this.rtCache[key] = new THREE.WebGLRenderTarget(w, h, { format: THREE.RGBAFormat }));
    const r = this.renderer;
    const prevTarget = r.getRenderTarget();
    const prevColor = new THREE.Color();
    r.getClearColor(prevColor);
    const prevAlpha = r.getClearAlpha();
    r.setRenderTarget(rt);
    r.setClearColor(0x000000, 0);
    r.clear();
    r.render(scene, camera);
    const px = new Uint8Array(w * h * 4);
    r.readRenderTargetPixels(rt, 0, 0, w, h, px);
    r.setRenderTarget(prevTarget);
    r.setClearColor(prevColor, prevAlpha);
    const c = canvas || document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    // WebGL은 아래→위 순서이므로 세로 뒤집기
    for (let y = 0; y < h; y++) {
      img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  _fitCamera(obj, camera, pad = 1.15, dirVec = new THREE.Vector3(0, 0.08, 1)) {
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const fovV = THREE.MathUtils.degToRad(camera.fov);
    const fitH = (size.y / 2) / Math.tan(fovV / 2);
    const fitW = (Math.max(size.x, size.z) / 2) / (Math.tan(fovV / 2) * camera.aspect);
    const dist = Math.max(fitH, fitW) * pad + Math.min(size.x, size.z) * 0.5;
    camera.position.copy(center).addScaledVector(dirVec.clone().normalize(), dist);
    camera.lookAt(center);
  }

  // 무기 측면 사진 (캐시)
  weaponImage(id) {
    if (this.cache[id]) return this.cache[id];
    try {
      const md = window.UrbanFPS.buildWeaponMesh(id);
      md.muzzleFlash.visible = false;
      const g = md.group;
      g.rotation.y = -Math.PI / 2; // 총구가 왼쪽을 향하도록
      g.rotation.z = 0.04;
      const holder = new THREE.Group();
      holder.add(g);
      this.scene.add(holder);
      this.camera.aspect = 2.4;
      this.camera.updateProjectionMatrix();
      holder.updateMatrixWorld(true);
      this._fitCamera(holder, this.camera, 1.05, new THREE.Vector3(0.08, 0.12, 1));
      const c = this._renderToCanvas(360, 150, this.scene, this.camera);
      this.scene.remove(holder);
      this.cache[id] = c.toDataURL('image/png');
    } catch (err) {
      console.warn('무기 이미지 생성 실패', id, err);
      this.cache[id] = '';
    }
    return this.cache[id];
  }

  // 근접무기 사진 (날이 오른쪽을 향하도록 눕혀서 촬영, 캐시)
  meleeImage(id, model) {
    const key = `melee:${id}`;
    if (this.cache[key]) return this.cache[key];
    try {
      const g = model.clone(true);
      g.visible = true;
      g.traverse((o) => { o.visible = !o.userData.fpOnly; });
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, -Math.PI / 2);
      const holder = new THREE.Group();
      holder.add(g);
      this.scene.add(holder);
      this.camera.aspect = 2.4;
      this.camera.updateProjectionMatrix();
      holder.updateMatrixWorld(true);
      this._fitCamera(holder, this.camera, 1.1, new THREE.Vector3(0.05, 0.25, 1));
      const c = this._renderToCanvas(300, 125, this.scene, this.camera);
      this.scene.remove(holder);
      this.cache[key] = c.toDataURL('image/png');
    } catch (err) {
      console.warn('근접무기 이미지 생성 실패', id, err);
      this.cache[key] = '';
    }
    return this.cache[key];
  }

  // 플레이어 대원 모델 (미군 특수작전 복장)
  _buildOperator() {
    const b = this.rigBuilder;
    const M = (c, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const camo = M(0x6e6a52, 0.9);
    const rig = b._buildHumanoid({
      top: camo,
      sleeve: camo,
      vest: M(0x55583f, 0.85),
      pants: M(0x645f49, 0.92),
      boots: M(0x3b2f22, 0.8),
      skin: M(0xc8a07e, 0.7),
      skinHex: 0xc8a07e,
      face: 'human',
      hands: M(0x2b2a26, 0.85),
      helmet: M(0x4f5240, 0.6),
      handStyle: 'grip',
      armLen: 0.6
    });
    const U = rig.upper;
    const pouchMat = M(0x4a4d36, 0.9);
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.06), pouchMat);
      p.position.set(-0.13 + i * 0.13, 0.12, -0.18);
      U.add(p);
    }
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.05), M(0x22251c, 0.7));
    radio.position.set(-0.2, 0.42, -0.12);
    U.add(radio);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.16), M(0x5b5a44, 0.9));
    pack.position.set(0, 0.27, 0.2);
    U.add(pack);
    // 4안 야간투시경 (NVG 착용 시 내려옴) + 배터리팩 + 헤드셋
    const metal = M(0x2b3038, 0.4, 0.7);
    const nvg = window.UrbanFPS.buildQuadNVG();
    nvg.group.position.set(0, 0.255, -0.152);
    nvg.pivot.rotation.x = 1.35;
    for (const ep of nvg.eyepieces) ep.visible = false;
    rig.headGroup.add(nvg.group);
    rig.nvg = nvg;
    const battery = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.055, 0.04), metal);
    battery.position.set(0, 0.27, 0.155);
    rig.headGroup.add(battery);
    for (const sx of [-0.14, 0.14]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12).rotateZ(Math.PI / 2), M(0x2a2c24, 0.6));
      cup.position.set(sx, 0.15, 0);
      rig.headGroup.add(cup);
    }
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.05, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    flag.position.set(-0.27, 0.36, 0);
    U.add(flag);
    return rig;
  }

  _setPortraitWeapon(id) {
    const rig = this.portrait;
    if (rig.weaponGroup) rig.upper.remove(rig.weaponGroup);
    const md = window.UrbanFPS.buildWeaponMesh(id);
    md.muzzleFlash.visible = false;
    const g = md.group;
    const isPistol = window.UrbanFPS.isPistol(id);
    if (isPistol) {
      g.position.set(0.05, 0.3, -0.45);
      g.scale.setScalar(1.1);
      b2(this, rig, 1, new THREE.Vector3(0.05, 0.25, -0.43));
      b2(this, rig, -1, new THREE.Vector3(0.03, 0.24, -0.42));
    } else {
      g.position.set(0.12, 0.28, -0.32);
      b2(this, rig, 1, new THREE.Vector3(0.12, 0.2, -0.24));
      b2(this, rig, -1, new THREE.Vector3(0.11, 0.25, -0.56));
    }
    rig.upper.add(g);
    rig.weaponGroup = g;
    this.portraitWeapon = id;
    function b2(self, r, side, t) { self.rigBuilder._reachArm(r, side, t, side > 0 ? new THREE.Vector3(0.35, -1, 0.2) : new THREE.Vector3(-0.3, -1, 0.05)); }
  }

  // 인벤토리가 열려 있는 동안 호출: 내 모습을 회전시키며 캔버스에 그림
  renderPortrait(canvas, weaponId, t, nvgDown = false, ww2Cls = null) {
    // 노르망디: 고른 병과 복장의 1944년 미군 (팀원과 같은 모델) / 그 외: 현대 특수작전 대원
    const pkey = ww2Cls ? 'ww2:' + ww2Cls : 'op';
    if (this.portrait && this.portraitKey !== pkey) {
      this.portraitScene.remove(this.portrait.group);
      this.portrait = null;
      this.portraitWeapon = null;
    }
    if (!this.portraitScene) {
      this.portraitScene = new THREE.Scene();
      this.portraitScene.add(new THREE.HemisphereLight(0xe2e8f0, 0x1e293b, 0.95));
      const key = new THREE.DirectionalLight(0xffffff, 1.15);
      key.position.set(2, 4, 3);
      this.portraitScene.add(key);
      const rim = new THREE.DirectionalLight(0x7dd3fc, 0.7);
      rim.position.set(-3, 2, -4);
      this.portraitScene.add(rim);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.6 }));
      floor.rotation.x = -Math.PI / 2;
      this.portraitScene.add(floor);
      this.portraitCam = new THREE.PerspectiveCamera(26, 0.75, 0.05, 30);
      this.portraitCam.position.set(0, 1.05, 4.4);
      this.portraitCam.lookAt(0, 0.95, 0);
    }
    if (!this.portrait) {
      const am = window.UrbanFPS.game && window.UrbanFPS.game.allyManager;
      if (ww2Cls && am && am.buildSoldier) {
        const b = am.buildSoldier(1, ww2Cls);
        b.iffTag.visible = false;
        b.healCross.visible = false;
        this.portrait = { group: b.group, ww2: true, mount: b.weaponMount, body: b, am };
      } else {
        this.portrait = this._buildOperator();
      }
      this.portraitKey = pkey;
      this.portraitScene.add(this.portrait.group);
    }
    if (this.portraitWeapon !== weaponId) {
      if (this.portrait.ww2) {
        const m = this.portrait.mount;
        while (m.children.length) m.remove(m.children[0]);
        const md = window.UrbanFPS.buildWeaponMesh(weaponId);
        md.group.traverse((o) => { if (o.userData.fpOnly) o.visible = false; });
        this.portrait.am.holdWeapon(this.portrait.body, md, weaponId);
        this.portraitWeapon = weaponId;
      } else this._setPortraitWeapon(weaponId);
    }
    if (this.portrait.nvg) {
      this.portrait.nvg.pivot.rotation.x = nvgDown ? 0 : 1.35;
      for (const ep of this.portrait.nvg.eyepieces) ep.visible = nvgDown;
    }
    // 카메라를 향해 서서 좌우로 천천히 돌아봄 (3/4 측면 ↔ 정면)
    this.portrait.group.rotation.y = Math.PI - 0.5 + Math.sin(t * 0.55) * 0.55;
    this._renderToCanvas(canvas.width, canvas.height, this.portraitScene, this.portraitCam, canvas);
  }
};
