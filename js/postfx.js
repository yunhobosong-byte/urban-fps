window.UrbanFPS = window.UrbanFPS || {};

// =====================================================================
// 후처리 (현실감 그래픽)
//  · 블룸 (총구 화염 · 가로등 · 폭발 · 플라즈마 발광)
//  · 필름 컬러 그레이딩 (S커브 대비 · 그림자/하이라이트 분리 톤 · 채도)
//  · 비네팅 · 필름 그레인 · 미세 색수차 · 하이라이트 소프트 숄더
//  · 저체력 탈색 + 붉은 맥동 · 사망 시 흐려지며 암전
//  CDN 스크립트를 불러오지 못하면 자동으로 기본 렌더링으로 대체
// =====================================================================
(function () {
  const GradeShader = {
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uVignette: { value: 0.32 },
      uGrain: { value: 0.035 },
      uContrast: { value: 0.22 },
      uSaturation: { value: 0.92 },
      uShadowTint: { value: new THREE.Vector3(0.0, 0.012, 0.03) },
      uHighTint: { value: new THREE.Vector3(0.03, 0.015, -0.01) },
      uLowHp: { value: 0 },
      uDeath: { value: 0 },
      uSuppress: { value: 0 },
      uAberration: { value: 0.0012 },
      uResolution: { value: new THREE.Vector2(1, 1) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uTime, uVignette, uGrain, uContrast, uSaturation, uLowHp, uDeath, uAberration, uSuppress;
      uniform vec3 uShadowTint, uHighTint;
      uniform vec2 uResolution;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 uv = vUv;
        vec2 dc = uv - 0.5;
        float r2 = dot(dc, dc);
        // 사망 시 화면 흔들림 없이 서서히 흐려짐 (간이 블러)
        float ab = uAberration * (1.0 + r2 * 6.0) + uLowHp * 0.002 + uDeath * 0.004;
        vec3 c;
        c.r = texture2D(tDiffuse, uv + dc * ab).r;
        c.g = texture2D(tDiffuse, uv).g;
        c.b = texture2D(tDiffuse, uv - dc * ab).b;
        if (uDeath > 0.01) {
          vec2 px = 1.0 / uResolution * (1.0 + uDeath * 6.0);
          vec3 blur = texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(px.x, 0.0)).rgb
                    + texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb + texture2D(tDiffuse, uv - vec2(0.0, px.y)).rgb;
          c = mix(c, blur * 0.25, clamp(uDeath * 1.4, 0.0, 1.0));
        }
        // 저체력 · 총알 스침: 가장자리가 흐려지는 터널 시야
        float tun = max(uLowHp * 0.8, uSuppress);
        if (tun > 0.01) {
          vec2 px = dc * (0.012 + tun * 0.02);
          vec3 eb = (texture2D(tDiffuse, uv - px).rgb + texture2D(tDiffuse, uv - px * 2.0).rgb + texture2D(tDiffuse, uv + px).rgb + c) * 0.25;
          c = mix(c, eb, clamp(tun * smoothstep(0.03, 0.3, r2) * 1.3, 0.0, 1.0));
        }
        // 하이라이트 소프트 숄더 (블룸이 하얗게 날아가지 않도록)
        vec3 over = max(c - 0.82, 0.0);
        c = min(c, 0.82) + over / (1.0 + over * 2.2);
        // S커브 대비
        vec3 sc = c * c * (3.0 - 2.0 * c);
        c = mix(c, sc, uContrast);
        // 분리 톤 (그림자 청록 / 하이라이트 따뜻하게)
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c += uShadowTint * (1.0 - smoothstep(0.0, 0.5, l));
        c += uHighTint * smoothstep(0.45, 1.0, l);
        // 채도 (저체력 시 탈색)
        float sat = uSaturation * (1.0 - uLowHp * 0.85) * (1.0 - uDeath * 0.8);
        c = mix(vec3(l), c, sat);
        // 저체력 붉은 맥동 (가장자리)
        float pulse = 0.5 + 0.5 * sin(uTime * 5.0);
        c = mix(c, vec3(0.45, 0.02, 0.02), uLowHp * smoothstep(0.08, 0.5, r2) * (0.35 + pulse * 0.25));
        // 비네팅
        float vig = smoothstep(0.85, 0.18, sqrt(r2) * (1.0 + uDeath * 0.8));
        c *= mix(1.0 - uVignette, 1.0, vig);
        // 필름 그레인 (중간 톤에서 가장 강함)
        float n = hash(uv * uResolution + fract(uTime * 13.7) * 100.0) - 0.5;
        c += n * uGrain * (1.0 - abs(l - 0.5) * 1.2);
        // 사망 암전
        c *= 1.0 - smoothstep(0.35, 1.0, uDeath) * 0.92;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }
    `
  };

  window.UrbanFPS.PostFX = class PostFX {
    constructor(renderer, scene, camera) {
      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.enabled = false;
      this.available = !!(THREE.EffectComposer && THREE.RenderPass && THREE.ShaderPass && THREE.UnrealBloomPass);
      this.time = 0;
      if (!this.available) return;
      try {
        const size = renderer.getDrawingBufferSize(new THREE.Vector2());
        let rt = null;
        if (renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget) {
          rt = new THREE.WebGLMultisampleRenderTarget(size.x, size.y, { format: THREE.RGBAFormat });
          rt.samples = 4;
        }
        this.composer = rt ? new THREE.EffectComposer(renderer, rt) : new THREE.EffectComposer(renderer);
        this.composer.setPixelRatio(renderer.getPixelRatio());
        this.composer.setSize(window.innerWidth, window.innerHeight);
        this.renderPass = new THREE.RenderPass(scene, camera);
        this.composer.addPass(this.renderPass);
        this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.55, 0.45, 0.8);
        this.composer.addPass(this.bloom);
        this.grade = new THREE.ShaderPass(GradeShader);
        this.grade.uniforms.uResolution.value.set(size.x, size.y);
        this.composer.addPass(this.grade);
        this.enabled = true;
      } catch (err) {
        console.warn('PostFX 초기화 실패 — 기본 렌더링 사용', err);
        this.available = false;
        this.enabled = false;
      }
    }

    setEnabled(on) {
      this.enabled = on && this.available;
    }

    setSize(w, h) {
      if (!this.available) return;
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w, h);
      const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.grade.uniforms.uResolution.value.set(size.x, size.y);
    }

    // 모드별 색감
    setLook(look) {
      if (!this.available) return;
      const u = this.grade.uniforms;
      const L = {
        ops: { contrast: 0.22, sat: 0.9, sh: [0.0, 0.012, 0.03], hi: [0.03, 0.015, -0.01], vig: 0.32, bloom: 0.55 },
        zombie: { contrast: 0.3, sat: 0.62, sh: [0.0, 0.03, 0.012], hi: [0.02, 0.025, -0.02], vig: 0.48, bloom: 0.5 },
        alien: { contrast: 0.26, sat: 1.0, sh: [0.03, 0.0, 0.06], hi: [0.0, 0.03, 0.02], vig: 0.38, bloom: 0.85 },
        range: { contrast: 0.18, sat: 1.0, sh: [0.0, 0.008, 0.02], hi: [0.03, 0.02, 0.0], vig: 0.22, bloom: 0.45 },
        // 좀비 아포칼립스: 깨끗하고 선명한 화면 (필름 그레인 · 색수차 없음 → 픽셀처럼 지글거리지 않게)
        outpost: { contrast: 0.26, sat: 0.6, sh: [0.02, 0.012, 0.0], hi: [0.035, 0.02, -0.015], vig: 0.42, bloom: 0.5 },
        zapoc: { contrast: 0.2, sat: 0.86, sh: [0.0, 0.01, 0.025], hi: [0.025, 0.015, -0.01], vig: 0.3, bloom: 0.42, grain: 0, ab: 0 }
      }[look] || null;
      if (!L) return;
      u.uGrain.value = L.grain != null ? L.grain : 0.035;
      this.baseAb = L.ab != null ? L.ab : 0.0012;
      u.uContrast.value = L.contrast;
      u.uSaturation.value = L.sat;
      u.uShadowTint.value.set(...L.sh);
      u.uHighTint.value.set(...L.hi);
      u.uVignette.value = L.vig;
      this.bloom.strength = L.bloom;
    }

    render(dt, state) {
      if (!this.enabled) {
        this.renderer.render(this.scene, this.camera);
        return;
      }
      this.time += dt;
      const u = this.grade.uniforms;
      u.uTime.value = this.time;
      u.uLowHp.value += ((state.lowHp || 0) - u.uLowHp.value) * Math.min(1, dt * 4);
      u.uDeath.value = state.death || 0;
      u.uSuppress.value = state.suppress || 0;
      u.uAberration.value = (this.baseAb != null ? this.baseAb : 0.0012) + (state.hitPulse || 0) * 0.006;
      this.composer.render(dt);
    }
  };
})();
