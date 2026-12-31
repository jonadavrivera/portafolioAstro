// Motor CORE: Three + GSAP + Lenis
import "./motion-libs.js";
import "./three-lite.js";

const THREE = window.THREE;
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

  function initCoreHero(config = {}) {
  const {
    row1Techs,
    row2Techs,
  } = config;

// Utilidades matemáticas propias para total estabilidad
      function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
      }

      function lerp(a, b, t) {
        return a + (b - a) * t;
      }

      function smoothstep(edge0, edge1, x) {
        const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
        return t * t * (3 - 2 * t);
      }

      // Función matemática del embudo hiperbólico profundo
      function funnelZ(r) {
        return -18.0 / (r + 0.65) + 1.25;
      }

      const isMobile = window.innerWidth < 768;

      // ---------------------------------------------------------
      // A. ESCENA, CÁMARA Y RENDERER
      // ---------------------------------------------------------
      const container = document.getElementById('canvas-container');
      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#020204');

      const camera = new THREE.PerspectiveCamera(
        48,
        window.innerWidth / window.innerHeight,
        0.1,
        200
      );

      const renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
      });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      container.appendChild(renderer.domElement);

      const worldGroup = new THREE.Group();
      scene.add(worldGroup);

      // ---------------------------------------------------------
      // B. CAPA A: 34,000 PARTÍCULAS GPU EN EMBUDO HIPERBÓLICO
      // ---------------------------------------------------------
      const PARTICLE_COUNT = isMobile ? 10000 : 18000;
      const pPositions = new Float32Array(PARTICLE_COUNT * 3);
      const pRadius = new Float32Array(PARTICLE_COUNT);
      const pAngle = new Float32Array(PARTICLE_COUNT);
      const pSpeed = new Float32Array(PARTICLE_COUNT);
      const pSize = new Float32Array(PARTICLE_COUNT);
      const pBright = new Float32Array(PARTICLE_COUNT);
      const pZOffset = new Float32Array(PARTICLE_COUNT);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const t = Math.random();
        const r = 0.38 + Math.pow(t, 1.55) * 13.1;
        const angle = Math.random() * Math.PI * 2;

        pRadius[i] = r;
        pAngle[i] = angle;
        // Velocidad orbital diferencial suave
        pSpeed[i] = (0.85 / Math.pow(r + 0.85, 0.55)) * (0.82 + Math.random() * 0.36);
        pSize[i] = 0.7 + Math.random() * 1.75;
        pBright[i] = 0.35 + Math.random() * 0.65;
        pZOffset[i] = (Math.random() - 0.5) * (0.26 + t * 0.32);

        pPositions[i * 3]     = Math.cos(angle) * r;
        pPositions[i * 3 + 1] = Math.sin(angle) * r;
        pPositions[i * 3 + 2] = funnelZ(r) + pZOffset[i];
      }

      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      particleGeo.setAttribute('aRadius', new THREE.BufferAttribute(pRadius, 1));
      particleGeo.setAttribute('aAngle', new THREE.BufferAttribute(pAngle, 1));
      particleGeo.setAttribute('aSpeed', new THREE.BufferAttribute(pSpeed, 1));
      particleGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
      particleGeo.setAttribute('aBright', new THREE.BufferAttribute(pBright, 1));
      particleGeo.setAttribute('aZOffset', new THREE.BufferAttribute(pZOffset, 1));

      const particleUniforms = {
        uSpin: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uBrightness: { value: 0.72 },
      };

      const particleMat = new THREE.ShaderMaterial({
        uniforms: particleUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: [
          'uniform float uSpin;',
          'uniform float uPixelRatio;',
          'attribute float aRadius;',
          'attribute float aAngle;',
          'attribute float aSpeed;',
          'attribute float aSize;',
          'attribute float aBright;',
          'attribute float aZOffset;',
          'varying float vBright;',
          'varying float vCoreProximity;',
          'void main() {',
          '  float angle = aAngle - uSpin * aSpeed;',
          '  float z = -18.0 / (aRadius + 0.65) + 1.25 + aZOffset;',
          '  vec3 pos = vec3(cos(angle) * aRadius, sin(angle) * aRadius, z);',
          '  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
          '  gl_Position = projectionMatrix * mvPosition;',
          '  float dist = max(-mvPosition.z, 0.8);',
          '  gl_PointSize = clamp((13.0 * aSize * uPixelRatio) / dist, 1.0, 9.0);',
          '  vBright = aBright;',
          '  vCoreProximity = smoothstep(7.5, 0.4, aRadius);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uBrightness;',
          'varying float vBright;',
          'varying float vCoreProximity;',
          'void main() {',
          '  float d = length(gl_PointCoord - vec2(0.5));',
          '  if (d > 0.5) discard;',
          '  float soft = pow(1.0 - d * 2.0, 2.0);',
          '  float lum = mix(0.65, 1.35, vCoreProximity) * vBright * uBrightness;',
          '  gl_FragColor = vec4(vec3(lum), soft * clamp(lum, 0.0, 1.0));',
          '}'
        ].join('\n'),
      });

      const funnelParticles = new THREE.Points(particleGeo, particleMat);
      funnelParticles.frustumCulled = false;
      worldGroup.add(funnelParticles);

      // ---------------------------------------------------------
      // C. CAPA B: 380 ANILLOS CONCÉNTRICOS EN EMBUDO (1 DRAW CALL)
      // ---------------------------------------------------------
      const RING_COUNT = isMobile ? 120 : 220;
      const RING_SEGMENTS = 48;
      const totalRingVerts = RING_COUNT * RING_SEGMENTS * 2;

      const rPositions = new Float32Array(totalRingVerts * 3);
      const rRadius = new Float32Array(totalRingVerts);
      const rAngle = new Float32Array(totalRingVerts);
      const rSpeed = new Float32Array(totalRingVerts);
      const rSeed = new Float32Array(totalRingVerts);
      const rZOff = new Float32Array(totalRingVerts);

      let rPtr = 0;
      for (let i = 0; i < RING_COUNT; i++) {
        const t = i / (RING_COUNT - 1);
        const radius = 0.42 + Math.pow(t, 1.6) * 12.9;
        const speed = (0.85 / Math.pow(radius + 0.85, 0.55)) * (0.82 + Math.random() * 0.36);
        const seed = Math.random() * 100.0;
        const zOff = (Math.random() - 0.5) * 0.16;
        const z = funnelZ(radius) + zOff;

        for (let s = 0; s < RING_SEGMENTS; s++) {
          const a0 = (s / RING_SEGMENTS) * Math.PI * 2;
          const a1 = ((s + 1) / RING_SEGMENTS) * Math.PI * 2;

          rPositions[rPtr * 3]     = Math.cos(a0) * radius;
          rPositions[rPtr * 3 + 1] = Math.sin(a0) * radius;
          rPositions[rPtr * 3 + 2] = z;
          rRadius[rPtr] = radius;
          rAngle[rPtr]  = a0;
          rSpeed[rPtr]  = speed;
          rSeed[rPtr]   = seed;
          rZOff[rPtr]   = zOff;
          rPtr++;

          rPositions[rPtr * 3]     = Math.cos(a1) * radius;
          rPositions[rPtr * 3 + 1] = Math.sin(a1) * radius;
          rPositions[rPtr * 3 + 2] = z;
          rRadius[rPtr] = radius;
          rAngle[rPtr]  = a1;
          rSpeed[rPtr]  = speed;
          rSeed[rPtr]   = seed;
          rZOff[rPtr]   = zOff;
          rPtr++;
        }
      }

      const ringGeo = new THREE.BufferGeometry();
      ringGeo.setAttribute('position', new THREE.BufferAttribute(rPositions, 3));
      ringGeo.setAttribute('aRadius', new THREE.BufferAttribute(rRadius, 1));
      ringGeo.setAttribute('aAngle', new THREE.BufferAttribute(rAngle, 1));
      ringGeo.setAttribute('aSpeed', new THREE.BufferAttribute(rSpeed, 1));
      ringGeo.setAttribute('aSeed', new THREE.BufferAttribute(rSeed, 1));
      ringGeo.setAttribute('aZOff', new THREE.BufferAttribute(rZOff, 1));

      const ringUniforms = {
        uSpin: { value: 0 },
        uRingIntensity: { value: 0.28 },
      };

      const ringMat = new THREE.ShaderMaterial({
        uniforms: ringUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: [
          'uniform float uSpin;',
          'attribute float aRadius;',
          'attribute float aAngle;',
          'attribute float aSpeed;',
          'attribute float aSeed;',
          'attribute float aZOff;',
          'varying float vAngle;',
          'varying float vSeed;',
          'varying float vRadius;',
          'void main() {',
          '  float rotAngle = aAngle - uSpin * aSpeed;',
          '  float z = -18.0 / (aRadius + 0.65) + 1.25 + aZOff;',
          '  vec3 pos = vec3(cos(rotAngle) * aRadius, sin(rotAngle) * aRadius, z);',
          '  vAngle = aAngle;',
          '  vSeed = aSeed;',
          '  vRadius = aRadius;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uRingIntensity;',
          'varying float vAngle;',
          'varying float vSeed;',
          'varying float vRadius;',
          'void main() {',
          '  float w1 = 0.5 + 0.5 * sin(vAngle * 2.0 + vSeed);',
          '  float w2 = 0.5 + 0.5 * sin(vAngle * 5.0 - vSeed * 1.7);',
          '  float w3 = 0.5 + 0.5 * sin(vAngle * 11.0 + vSeed * 0.6);',
          '  float streak = pow(w1 * 0.55 + w2 * 0.35 + w3 * 0.1, 2.2);',
          '  float baseRing = 0.12;',
          '  float throatBoost = mix(1.0, 1.75, smoothstep(5.5, 0.45, vRadius));',
          '  float alpha = (baseRing + streak * 0.88) * uRingIntensity * throatBoost;',
          '  vec3 col = vec3(0.92 + streak * 0.25);',
          '  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));',
          '}'
        ].join('\n'),
      });

      const funnelRings = new THREE.LineSegments(ringGeo, ringMat);
      funnelRings.frustumCulled = false;
      worldGroup.add(funnelRings);

      // ---------------------------------------------------------
      // D. CAPA C: NÚCLEO INCANDESCENTE (z = -16.4)
      // ---------------------------------------------------------
      const coreGeo = new THREE.PlaneGeometry(14, 14);
      const coreUniforms = {
        uTime: { value: 0 },
        uIntensity: { value: 0.0 },
      };

      const coreMat = new THREE.ShaderMaterial({
        uniforms: coreUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: [
          'varying vec2 vUv;',
          'void main() {',
          '  vUv = uv;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime;',
          'uniform float uIntensity;',
          'varying vec2 vUv;',
          'void main() {',
          '  vec2 p = vUv - 0.5;',
          '  float r = length(p);',
          '  float angle = atan(p.y, p.x);',
          '  float core = exp(-r * r * 78.0);',
          '  float halo = exp(-r * 7.2) * 0.48;',
          '  float rays = (0.9 + 0.1 * sin(angle * 12.0 - uTime * 2.5)) * exp(-r * 9.0) * 0.28;',
          '  float lum = (core * 1.35 + halo + rays) * uIntensity;',
          '  float edgeFade = smoothstep(0.5, 0.28, r);',
          '  gl_FragColor = vec4(vec3(lum), clamp(lum * edgeFade, 0.0, 1.0));',
          '}'
        ].join('\n'),
      });

      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.set(0, 0, -16.4);
      coreMesh.visible = false;
      worldGroup.add(coreMesh);

      // ---------------------------------------------------------
      // E. 96 PISTAS DE CIRCUITO PCB (QUIEBRES A 45°) + NODOS
      // ---------------------------------------------------------
      const TRACE_COUNT = isMobile ? 54 : 96;
      const tracePosList = [];
      const traceProgList = [];
      const traceSpeedList = [];
      const tracePhaseList = [];

      const nodePositions = new Float32Array(TRACE_COUNT * 3);
      const nodeSpeeds = new Float32Array(TRACE_COUNT);
      const nodePhases = new Float32Array(TRACE_COUNT);
      const tracePaths = [];

      // Dos oleadas secuenciales de 14 tecnologías cada una (28 en total)
      const ROW_1_TECHS = row1Techs || [
        'UI', 'API', 'DB', 'REST', 'GraphQL',
        'AUTH', 'CI/CD', 'WEBGL', 'CLOUD', 'DOCKER',
        'TypeScript', 'React', 'Node.js', 'AWS'
      ];

      const ROW_2_TECHS = row2Techs || [
        'Next.js', 'Go', 'PostgreSQL', 'Redis', 'GLSL',
        'Three.js', 'gRPC', 'Kubernetes', 'Tailwind', 'WebSockets',
        'Terraform', 'SSR', 'Edge', 'Linux'
      ];

      const ALL_TECHS = ROW_1_TECHS.concat(ROW_2_TECHS);

      // Asignar 14 pistas espaciadas en 360° como rayos base para ambas filas
      const moduleTraceMap = new Map();
      for (let m = 0; m < ROW_1_TECHS.length; m++) {
        const idx = Math.round(((m + 0.5) / ROW_1_TECHS.length) * TRACE_COUNT) % TRACE_COUNT;
        moduleTraceMap.set(idx, m);
      }

      for (let i = 0; i < TRACE_COUNT; i++) {
        const sectorAngle = (i / TRACE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
        const cosA = Math.cos(sectorAngle);
        const sinA = Math.sin(sectorAngle);
        const perpX = -sinA;
        const perpY = cosA;

        const rOuter = 17.5 + Math.random() * 13.5;
        const rMid1  = 13.0 + Math.random() * 3.8;
        const rMid2  = 9.5 + Math.random() * 2.4;
        const rInner = 6.2 + Math.random() * 2.6;

        const lateralSign = Math.random() > 0.5 ? 1 : -1;
        const bendOffset = (rMid1 - rMid2) * lateralSign;
        const zPlane = (Math.random() - 0.5) * 1.3;

        const pts = [
          new THREE.Vector3(cosA * rOuter + perpX * bendOffset, sinA * rOuter + perpY * bendOffset, zPlane),
          new THREE.Vector3(cosA * rMid1  + perpX * bendOffset, sinA * rMid1  + perpY * bendOffset, zPlane),
          new THREE.Vector3(cosA * rMid2,                       sinA * rMid2,                       funnelZ(rMid2) * 0.35 + zPlane * 0.65),
          new THREE.Vector3(cosA * rInner,                      sinA * rInner,                      funnelZ(rInner)),
        ];

        const cumLen = [0];
        let totalLen = 0;
        for (let k = 1; k < pts.length; k++) {
          totalLen += pts[k].distanceTo(pts[k - 1]);
          cumLen.push(totalLen);
        }

        const speed = 0.28 + Math.random() * 0.42;
        const phase = Math.random() * 2.0;

        nodePositions[i * 3]     = pts[0].x;
        nodePositions[i * 3 + 1] = pts[0].y;
        nodePositions[i * 3 + 2] = pts[0].z;
        nodeSpeeds[i] = speed;
        nodePhases[i] = phase;

        tracePaths.push({
          entryAngle: Math.atan2(pts[3].y, pts[3].x),
        });

        for (let k = 0; k < pts.length - 1; k++) {
          const subSegs = 8;
          const pStart = pts[k];
          const pEnd   = pts[k + 1];
          const prStart = cumLen[k] / totalLen;
          const prEnd   = cumLen[k + 1] / totalLen;

          for (let s = 0; s < subSegs; s++) {
            const f0 = s / subSegs;
            const f1 = (s + 1) / subSegs;

            tracePosList.push(
              lerp(pStart.x, pEnd.x, f0),
              lerp(pStart.y, pEnd.y, f0),
              lerp(pStart.z, pEnd.z, f0),
              lerp(pStart.x, pEnd.x, f1),
              lerp(pStart.y, pEnd.y, f1),
              lerp(pStart.z, pEnd.z, f1)
            );
            traceProgList.push(
              lerp(prStart, prEnd, f0),
              lerp(prStart, prEnd, f1)
            );
            traceSpeedList.push(speed, speed);
            tracePhaseList.push(phase, phase);
          }
        }
      }

      const traceGeo = new THREE.BufferGeometry();
      traceGeo.setAttribute('position', new THREE.Float32BufferAttribute(tracePosList, 3));
      traceGeo.setAttribute('aProgress', new THREE.Float32BufferAttribute(traceProgList, 1));
      traceGeo.setAttribute('aSpeed', new THREE.Float32BufferAttribute(traceSpeedList, 1));
      traceGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(tracePhaseList, 1));

      const circuitUniforms = {
        uCircuitTime: { value: 0 },
        uOpacity: { value: 0.92 },
      };

      const traceMat = new THREE.ShaderMaterial({
        uniforms: circuitUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: [
          'attribute float aProgress;',
          'attribute float aSpeed;',
          'attribute float aPhase;',
          'varying float vProgress;',
          'varying float vSpeed;',
          'varying float vPhase;',
          'void main() {',
          '  vProgress = aProgress;',
          '  vSpeed = aSpeed;',
          '  vPhase = aPhase;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uCircuitTime;',
          'uniform float uOpacity;',
          'varying float vProgress;',
          'varying float vSpeed;',
          'varying float vPhase;',
          'void main() {',
          '  float wave = fract(uCircuitTime * vSpeed + vPhase);',
          '  float dist = abs(vProgress - wave);',
          '  float head = smoothstep(0.12, 0.0, dist);',
          '  float tail = smoothstep(0.28, 0.0, dist) * 0.55;',
          '  float pulse = max(head, tail);',
          '  float coreFlash = pow(head, 2.6);',
          '  float fadeOut = 1.0 - smoothstep(0.78, 1.0, wave);',
          '  float signal = pulse * fadeOut;',
          '  float alpha = (0.11 + signal * 0.7 + coreFlash * fadeOut * 0.55) * uOpacity;',
          '  vec3 col = vec3(0.52 + signal * 0.55 + coreFlash * 0.4);',
          '  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));',
          '}'
        ].join('\n'),
      });

      const circuitTraces = new THREE.LineSegments(traceGeo, traceMat);
      worldGroup.add(circuitTraces);

      // Nodos circulares PCB
      const nodeGeo = new THREE.BufferGeometry();
      nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
      nodeGeo.setAttribute('aSpeed', new THREE.BufferAttribute(nodeSpeeds, 1));
      nodeGeo.setAttribute('aPhase', new THREE.BufferAttribute(nodePhases, 1));

      const nodeUniforms = {
        uCircuitTime: circuitUniforms.uCircuitTime,
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uOpacity: circuitUniforms.uOpacity,
      };

      const nodeMat = new THREE.ShaderMaterial({
        uniforms: nodeUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: [
          'uniform float uCircuitTime;',
          'uniform float uPixelRatio;',
          'attribute float aSpeed;',
          'attribute float aPhase;',
          'varying float vBounceGlow;',
          'void main() {',
          '  float wave = fract(uCircuitTime * aSpeed + aPhase);',
          '  vBounceGlow = smoothstep(0.14, 0.0, wave);',
          '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
          '  gl_Position = projectionMatrix * mvPosition;',
          '  float dist = max(-mvPosition.z, 1.0);',
          '  float baseSize = 110.0 + vBounceGlow * 95.0;',
          '  gl_PointSize = clamp((baseSize * uPixelRatio) / dist, 3.5, 22.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uOpacity;',
          'varying float vBounceGlow;',
          'void main() {',
          '  float d = length(gl_PointCoord - vec2(0.5));',
          '  if (d > 0.5) discard;',
          '  float ring = smoothstep(0.42, 0.34, d) * smoothstep(0.18, 0.26, d);',
          '  float centerGlow = exp(-d * d * 24.0) * vBounceGlow;',
          '  float alpha = (ring * (0.28 + vBounceGlow * 0.72) + centerGlow * 0.95) * uOpacity;',
          '  vec3 col = vec3(0.75 + vBounceGlow * 0.45);',
          '  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));',
          '}'
        ].join('\n'),
      });

      const circuitNodes = new THREE.Points(nodeGeo, nodeMat);
      worldGroup.add(circuitNodes);

      // ---------------------------------------------------------
      // F. 2 FILAS DE ETIQUETAS 3D RADIALES SIN FONDO (28 EN TOTAL)
      // ---------------------------------------------------------
      const GUIDE_SEGS = 8;

      function createRadialTextMesh(labelText) {
        const fontSize = 46;
        const measure = document.createElement('canvas').getContext('2d');
        measure.font = '500 ' + fontSize + 'px "Fira", monospace';
        const textW = Math.ceil(measure.measureText(labelText).width);

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(160, textW + 24);
        canvas.height = 72;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.font = '500 ' + fontSize + 'px "Fira", monospace';
        ctx.fillStyle = 'rgba(235, 235, 240, 0.92)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, canvas.width / 2, canvas.height / 2 + 1);

        const texture = new THREE.CanvasTexture(canvas);
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;

        const aspect = canvas.width / canvas.height;
        const baseH = isMobile ? 0.33 : 0.41;
        const baseW = baseH * aspect;

        const geo = new THREE.PlaneGeometry(baseW, baseH);
        const mat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          opacity: 0.0,
        });

        const mesh = new THREE.Mesh(geo, mat);
        mesh.renderOrder = 14;
        return { mesh: mesh, baseW: baseW, baseH: baseH };
      }

      function createRadialGuideLine() {
        const positions = new Float32Array((GUIDE_SEGS + 1) * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.LineBasicMaterial({
          color: 0xe4e4e7,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const line = new THREE.Line(geo, mat);
        line.frustumCulled = false;
        line.renderOrder = 12;
        return line;
      }

      const radialModules = [];

      moduleTraceMap.forEach(function (slotIndex, traceIdx) {
        const pathData = tracePaths[traceIdx];
        if (!pathData) return;

        const tier = slotIndex % 3;
        const baseAngle = pathData.entryAngle;

        // --- FILA 1 (Delantera, visible desde scroll = 0) ---
        const label1 = ROW_1_TECHS[slotIndex];
        const m1 = createRadialTextMesh(label1);
        const g1 = createRadialGuideLine();
        worldGroup.add(m1.mesh);
        worldGroup.add(g1);

        let r1Start, r1End;
        if (tier === 0) {
          r1Start = 9.5 + Math.random() * 0.9;
          r1End = 0.68 + Math.random() * 0.08;
        } else if (tier === 1) {
          r1Start = 11.2 + Math.random() * 1.0;
          r1End = 0.84 + Math.random() * 0.10;
        } else {
          r1Start = 12.8 + Math.random() * 1.0;
          r1End = 1.00 + Math.random() * 0.10;
        }

        radialModules.push({
          row: 1,
          name: label1,
          mesh: m1.mesh,
          guideLine: g1,
          rayAngle: baseAngle,
          rStart: r1Start,
          rEnd: r1End,
          scrollStart: 0.0,
          scrollEnd: 0.76,
          breathSeed: Math.random() * Math.PI * 2,
          baseW: m1.baseW,
        });

        // --- FILA 2 (Trasera, persiguiendo a la Fila 1 hasta el final del túnel) ---
        const label2 = ROW_2_TECHS[slotIndex];
        const m2 = createRadialTextMesh(label2);
        const g2 = createRadialGuideLine();
        worldGroup.add(m2.mesh);
        worldGroup.add(g2);

        let r2Start, r2End;
        if (tier === 0) {
          r2Start = 15.8 + Math.random() * 1.0;
          r2End = 0.56 + Math.random() * 0.08;
        } else if (tier === 1) {
          r2Start = 17.6 + Math.random() * 1.1;
          r2End = 0.72 + Math.random() * 0.10;
        } else {
          r2Start = 19.3 + Math.random() * 1.2;
          r2End = 0.88 + Math.random() * 0.10;
        }

        radialModules.push({
          row: 2,
          name: label2,
          mesh: m2.mesh,
          guideLine: g2,
          rayAngle: baseAngle + 0.08, // Ligero desfase angular para lectura clara en 2 filas
          rStart: r2Start,
          rEnd: r2End,
          scrollStart: 0.07 + tier * 0.02,
          scrollEnd: 0.84,
          breathSeed: Math.random() * Math.PI * 2,
          baseW: m2.baseW,
        });
      });

      // Vectores y matriz reutilizables para orientación 3D ortonormal
      const posNow = new THREE.Vector3();
      const posIn = new THREE.Vector3();
      const tIn = new THREE.Vector3();
      const tTan = new THREE.Vector3();
      const xAxis = new THREE.Vector3();
      const yAxis = new THREE.Vector3();
      const zAxis = new THREE.Vector3();
      const basisMat = new THREE.Matrix4();

      // ---------------------------------------------------------
      // G. PROXY DE CÁMARA Y COREOGRAFÍA GSAP SCROLLTRIGGER (520vh)
      // ---------------------------------------------------------
      const camProxy = {
        x: -5.2,
        y: 4.1,
        z: 13.5,
        lookX: -2.4,
        lookY: 1.8,
        lookZ: -3.0,
        spinSpeed: 0.07,
        circuitSpeed: 0.36,
        ringIntensity: 0.28,
        particleBrightness: 0.72,
        coreIntensity: 0.0,
        coreScale: 0.55,
      };

      const lookTarget = new THREE.Vector3();
      const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
      let scrollProgress = 0;

      function onPointerMove(e) {
        mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      }
      window.addEventListener('pointermove', onPointerMove);

      gsap.registerPlugin(ScrollTrigger);

      const macWindow = document.getElementById('mac-window');
      const phaseLabel = document.getElementById('phase-label');
      const phaseIndicator = document.getElementById('phase-indicator');
      const devtoolsHud = document.getElementById('devtools-hud');
      const bundlerLog = document.getElementById('bundler-log');
      const logLine1 = document.getElementById('log-line-1');
      const logLine2 = document.getElementById('log-line-2');
      const logLine3 = document.getElementById('log-line-3');

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '#scroll-track',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.35,
          onUpdate: function (self) {
            const p = self.progress;
            scrollProgress = p;

            if (p < 0.20) {
              phaseLabel.textContent = '01 / 04 · GET /portfolio';
              logLine1.textContent = '> GET /portfolio HTTP/3';
              logLine2.textContent = '> waves: 2x14 (28 modules)';
              logLine3.textContent = '> status: waiting for scroll';
            } else if (p < 0.52) {
              const idx1 = Math.min(ROW_1_TECHS.length - 1, Math.floor(((p - 0.20) / 0.32) * ROW_1_TECHS.length));
              const idx2 = Math.min(ROW_2_TECHS.length - 1, Math.floor(((p - 0.20) / 0.32) * ROW_2_TECHS.length));
              phaseLabel.textContent = '02 / 04 · RESOLVING MODULES';
              logLine1.textContent = '> row1 [' + ROW_1_TECHS[idx1] + '] -> core';
              logLine2.textContent = '> row2 [' + ROW_2_TECHS[idx2] + '] queued';
              logLine3.textContent = '> streaming 28/28 modules...';
            } else if (p < 0.80) {
              const pct = Math.min(100, Math.max(0, Math.round(((p - 0.52) / 0.28) * 100)));
              const activeAll = ALL_TECHS[Math.min(ALL_TECHS.length - 1, Math.floor(((p - 0.52) / 0.28) * ALL_TECHS.length))];
              phaseLabel.textContent = '03 / 04 · BUNDLING_CORE';
              logLine1.textContent = '> bundling [' + activeAll + '] ' + pct + '%';
              logLine2.textContent = '> converging 2 waves into core';
              logLine3.textContent = '> emitting target: macOS_shell';
            } else {
              phaseLabel.textContent = '04 / 04 · 200 OK // RENDERED';
              logLine1.textContent = '> HTTP/3 200 OK (FCP)';
              logLine2.textContent = '> mounted ~/system/bio.md';
              logLine3.textContent = '> 28 modules ready.';
            }

            // Solo interactuar cuando la mac-window ya está a tamaño completo.
            // Si se habilita antes, el wheel cae en #mac-body y congela el scrub
            // a mitad de la animación de escala.
            const macScale = Number(gsap.getProperty('#mac-window', 'scale')) || 0;
            const macOpacity = Number(gsap.getProperty('#mac-window', 'opacity')) || 0;
            const macFullyGrown =
              p >= 0.97 && macScale >= 0.995 && macOpacity >= 0.99;

            if (macFullyGrown) {
              if (!macWindow.classList.contains('is-interactive')) {
                macWindow.classList.add('is-interactive');
                const macBody = document.getElementById('mac-body');
                if (macBody && !window.__restoringPortfolioSection) macBody.scrollTop = 0;
                requestAnimationFrame(() => ScrollTrigger.refresh());
              }
              pauseHeroLoop();
            } else if (macWindow.classList.contains('is-interactive')) {
              if (window.__restoringPortfolioSection) return;
              macWindow.classList.remove('is-interactive');
              const macBody = document.getElementById('mac-body');
              if (macBody) macBody.scrollTop = 0;
              resumeHeroLoop();
            } else {
              resumeHeroLoop();
            }
          },
        },
      });

      // Fase 1 (0% – 20%): Hero se desvanece suavemente
      tl.to('#hero-content', {
        opacity: 0,
        y: -36,
        ease: 'power2.inOut',
        duration: 0.18,
      }, 0.03);

      // Fase 2 (20% – 52%): Acercamiento en arco curvo orgánico
      tl.to(camProxy, {
        x: -2.2,
        y: 1.6,
        z: 8.2,
        lookX: 0.0,
        lookY: 0.05,
        lookZ: -14.5,
        spinSpeed: 0.26,
        circuitSpeed: 0.72,
        ringIntensity: 0.62,
        particleBrightness: 0.94,
        coreIntensity: 0.38,
        coreScale: 0.98,
        ease: 'power2.inOut',
        duration: 0.32,
      }, 0.20);

      // Fase 3 (52% – 80%): Inmersión directa y exactamente centrada en el núcleo
      tl.to(camProxy, {
        x: 0.0,
        y: 0.0,
        z: -9.8,
        lookX: 0.0,
        lookY: 0.0,
        lookZ: -20.0,
        spinSpeed: 1.15,
        circuitSpeed: 1.45,
        ringIntensity: 1.05,
        particleBrightness: 1.18,
        coreIntensity: 1.35,
        coreScale: 1.35,
        ease: 'power2.in',
        duration: 0.28,
      }, 0.52);

      tl.to(camera, {
        fov: 80,
        ease: 'power2.in',
        duration: 0.28,
        onUpdate: function () {
          camera.updateProjectionMatrix();
        },
      }, 0.52);

      // Fase 4 (76% – 100%): Anillo de luz -> mac-window crece directo a fullscreen
      tl.to('#core-flash-overlay', {
        opacity: 0.52,
        scale: 1.35,
        ease: 'power2.in',
        duration: 0.07,
      }, 0.76);

      tl.to('#core-flash-overlay', {
        opacity: 0,
        scale: 1.85,
        ease: 'power2.out',
        duration: 0.08,
      }, 0.83);

      // Crece de una vez a pantalla completa (sin quedarse a mitad de tamaño)
      tl.to('#mac-window', {
        opacity: 1,
        scale: 1,
        ease: 'power2.out',
        duration: 0.18,
      }, 0.80);

      tl.to('#canvas-container', {
        opacity: 0.24,
        ease: 'power2.inOut',
        duration: 0.14,
      }, 0.84);

      tl.to(phaseIndicator, {
        opacity: 0,
        ease: 'power2.inOut',
        duration: 0.08,
      }, 0.90);

      tl.to(devtoolsHud, {
        opacity: 0,
        ease: 'power2.inOut',
        duration: 0.08,
      }, 0.85);

      tl.to(bundlerLog, {
        opacity: 0,
        ease: 'power2.inOut',
        duration: 0.08,
      }, 0.88);

      // ---------------------------------------------------------
      // H. REINICIAR SECUENCIA (punto rojo del navegador)
      // ---------------------------------------------------------
      function scrollToTop() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      const browserRestartBtn = document.getElementById('browser-restart-btn');
      if (browserRestartBtn) browserRestartBtn.addEventListener('click', scrollToTop);

      // ---------------------------------------------------------
      // I. TELEMETRÍA REAL, RESIZE Y LOOP DE RENDERIZADO (60 FPS)
      // ---------------------------------------------------------
      const telemetryReadout = document.getElementById('telemetry-readout');
      const macFpsReadout = document.getElementById('mac-fps-readout');
      const isWebGL2 = renderer.capabilities && renderer.capabilities.isWebGL2;
      const glTag = isWebGL2 ? 'WEBGL2' : 'WEBGL';
      let currentFps = 60;
      let fpsFrames = 0;
      let fpsLastSample = performance.now();

      function updateTelemetryText() {
        telemetryReadout.textContent = currentFps + ' FPS · ' + window.innerWidth + '×' + window.innerHeight + ' · ' + glTag;
        if (macFpsReadout) macFpsReadout.textContent = currentFps + ' FPS';
      }
      updateTelemetryText();

      function handleResize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        const pr = Math.min(window.devicePixelRatio || 1, 1.5);
        renderer.setPixelRatio(pr);
        particleUniforms.uPixelRatio.value = pr;
        nodeUniforms.uPixelRatio.value = pr;
        updateTelemetryText();
      }
      window.addEventListener('resize', handleResize);

      let lastTime = performance.now();
      let spinAccum = 0;
      let circuitAccum = 0;
      let rafId = 0;
      let watchId = 0;
      let pageVisible = document.visibilityState !== 'hidden';

      function macCoversViewport() {
        if (!macWindow) return false;
        const scale = Number(gsap.getProperty(macWindow, 'scale')) || 0;
        const opacity = Number(gsap.getProperty(macWindow, 'opacity')) || 0;
        return scale >= 0.995 && opacity >= 0.99;
      }

      function heroShouldRun() {
        if (!pageVisible) return false;
        return !macCoversViewport();
      }

      function watchHeroResume() {
        watchId = 0;
        if (heroShouldRun()) {
          resumeHeroLoop();
          return;
        }
        watchId = requestAnimationFrame(watchHeroResume);
      }

      function pauseHeroLoop() {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (container) container.style.visibility = 'hidden';
        if (macWindow && macCoversViewport()) macWindow.classList.add('is-covered');
        if (!watchId) watchId = requestAnimationFrame(watchHeroResume);
      }

      function resumeHeroLoop() {
        if (!heroShouldRun()) return;
        if (watchId) {
          cancelAnimationFrame(watchId);
          watchId = 0;
        }
        if (container) container.style.visibility = '';
        if (macWindow) macWindow.classList.remove('is-covered');
        if (!rafId) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(animate);
        }
      }

      function onVisibilityChange() {
        pageVisible = document.visibilityState !== 'hidden';
        if (pageVisible) resumeHeroLoop();
        else pauseHeroLoop();
      }
      function onScrollResumeHero() {
        if (heroShouldRun()) resumeHeroLoop();
        else pauseHeroLoop();
      }
      document.addEventListener('visibilitychange', onVisibilityChange);
      window.addEventListener('scroll', onScrollResumeHero, { passive: true });

      function animate(now) {
        if (!heroShouldRun()) {
          rafId = 0;
          pauseHeroLoop();
          return;
        }
        rafId = requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        fpsFrames++;
        if (now - fpsLastSample >= 300) {
          currentFps = Math.round((fpsFrames * 1000) / (now - fpsLastSample));
          fpsFrames = 0;
          fpsLastSample = now;
          updateTelemetryText();
        }

        spinAccum += dt * camProxy.spinSpeed;
        circuitAccum += dt * camProxy.circuitSpeed;

        particleUniforms.uSpin.value = spinAccum;
        particleUniforms.uBrightness.value = camProxy.particleBrightness;

        ringUniforms.uSpin.value = spinAccum;
        ringUniforms.uRingIntensity.value = camProxy.ringIntensity;

        coreUniforms.uTime.value = now * 0.001;
        coreUniforms.uIntensity.value = camProxy.coreIntensity;
        coreMesh.scale.setScalar(camProxy.coreScale);
        coreMesh.visible = camProxy.coreIntensity > 0.02;

        circuitUniforms.uCircuitTime.value = circuitAccum;

        // Actualizar las 2 filas secuenciales de etiquetas 3D radiales (28 módulos)
        const timeSec = now * 0.001;

        for (let i = 0; i < radialModules.length; i++) {
          const m = radialModules[i];
          const localT = clamp(
            (scrollProgress - m.scrollStart) / Math.max(0.001, m.scrollEnd - m.scrollStart),
            0,
            1
          );

          // Calcular opacidad de entrada y salida según fila
          let alphaBase;
          if (m.row === 1) {
            // Fila 1 visible desde scroll = 0 (~0.42 -> ~0.82) y se desvanece al final
            const fadeIn = lerp(0.42, 0.82, smoothstep(0.0, 0.14, scrollProgress));
            const fadeOut = 1.0 - smoothstep(0.68, 0.78, scrollProgress);
            alphaBase = fadeIn * fadeOut;
          } else {
            // Fila 2 aparece suavemente desde ~0.06-0.12 y acompaña hasta ~0.84
            const fadeIn = smoothstep(0.06, 0.16, scrollProgress);
            const fadeOut = 1.0 - smoothstep(0.76, 0.86, scrollProgress);
            alphaBase = 0.78 * fadeIn * fadeOut;
          }

          if (alphaBase <= 0.01) {
            m.mesh.visible = false;
            m.guideLine.visible = false;
            continue;
          }

          // Avance exponencial en radio hacia el centro del embudo
          const radProg = Math.pow(localT, 1.08);
          const r = m.rStart * Math.pow(m.rEnd / m.rStart, radProg);
          const a = m.rayAngle;
          const cosA = Math.cos(a);
          const sinA = Math.sin(a);
          const radialJitter = Math.sin(timeSec * 1.1 + m.breathSeed) * 0.04 * (r / m.rStart);
          const rCur = Math.max(0.42, r + radialJitter);

          // Posición sobre la superficie curva del embudo
          posNow.set(cosA * rCur, sinA * rCur, funnelZ(rCur) + 0.12);

          // Vector tangente radial hacia adentro siguiendo la curvatura hiperbólica
          const rStep = Math.max(0.32, rCur * 0.94);
          posIn.set(cosA * rStep, sinA * rStep, funnelZ(rStep) + 0.12);
          tIn.subVectors(posIn, posNow).normalize();

          // Tangente horizontal perpendicular al radio
          tTan.set(-sinA, cosA, 0);

          // Normal a la superficie del embudo hacia el lado visible (+Z)
          zAxis.crossVectors(tTan, tIn).normalize();
          if (zAxis.z < 0) zAxis.negate();

          // Eje X radial (invertido en hemisferio derecho para legibilidad sin quedar de cabeza)
          xAxis.copy(tIn);
          if (cosA >= 0) xAxis.negate();

          // Completar base ortonormal derecha
          yAxis.crossVectors(zAxis, xAxis).normalize();
          zAxis.crossVectors(xAxis, yAxis).normalize();

          basisMat.makeBasis(xAxis, yAxis, zAxis);
          m.mesh.position.copy(posNow);
          m.mesh.quaternion.setFromRotationMatrix(basisMat);

          // Escala proporcional al radio + estiramiento radial sutil al acercarse al núcleo
          const radiusRatio = clamp((rCur - 0.45) / 11.5, 0, 1);
          const propScale = lerp(0.28, 1.0, Math.pow(radiusRatio, 0.78));
          const stretchX = propScale * lerp(1.0, 1.26, localT);
          const scaleY = propScale * lerp(1.0, 0.88, localT);
          m.mesh.scale.set(stretchX, scaleY, 1.0);

          const pulse = 0.92 + 0.08 * Math.sin(timeSec * 1.6 + m.breathSeed);
          const finalAlpha = alphaBase * pulse;

          m.mesh.material.opacity = finalAlpha;
          m.mesh.visible = finalAlpha > 0.015;

          // Actualizar fina línea guía radial apuntando hacia el centro
          const linePosAttr = m.guideLine.geometry.attributes.position;
          const rLineStart = Math.max(0.38, rCur - m.baseW * 0.55 * stretchX);
          const rLineEnd = Math.max(0.35, rLineStart * 0.74);

          for (let s = 0; s <= GUIDE_SEGS; s++) {
            const f = s / GUIDE_SEGS;
            const rs = lerp(rLineStart, rLineEnd, f);
            linePosAttr.setXYZ(s, cosA * rs, sinA * rs, funnelZ(rs) + 0.10);
          }
          linePosAttr.needsUpdate = true;
          m.guideLine.material.opacity = finalAlpha * 0.32;
          m.guideLine.visible = m.mesh.visible;
        }

        // Parallax sutil del ratón + arco sinusoidal que decaen a 0 antes del centro final
        mouse.x += (mouse.targetX - mouse.x) * 0.05;
        mouse.y += (mouse.targetY - mouse.y) * 0.05;

        const curveDecay = 1.0 - smoothstep(0.45, 0.70, scrollProgress);
        const parallaxWeight = 1.0 - smoothstep(0.55, 0.78, scrollProgress);

        const arcX = Math.sin(scrollProgress * Math.PI) * 0.9 * curveDecay;
        const arcY = -Math.sin(scrollProgress * Math.PI) * 0.45 * curveDecay;

        camera.position.set(
          camProxy.x + arcX + mouse.x * 0.35 * parallaxWeight,
          camProxy.y + arcY - mouse.y * 0.25 * parallaxWeight,
          camProxy.z
        );
        lookTarget.set(camProxy.lookX, camProxy.lookY, camProxy.lookZ);
        camera.lookAt(lookTarget);

        renderer.render(scene, camera);
      }

      function syncScrubEnd() {
        scrollProgress = 1;
        tl.progress(1);
        const st = tl.scrollTrigger;
        if (st) {
          st.update();
          const scrubTween = st.getTween?.();
          if (scrubTween) scrubTween.totalProgress(1);
        }
      }

      function jumpToMacWindow() {
        const pageEnd = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo(0, pageEnd);
        if (window.__portfolioLenis) {
          window.__portfolioLenis.scrollTo(pageEnd, { immediate: true, force: true });
        }
        syncScrubEnd();
        if (macWindow) {
          gsap.set(macWindow, { opacity: 1, scale: 1 });
          macWindow.classList.add('is-interactive', 'is-covered');
        }
        gsap.set('#hero-content', { opacity: 0, y: -36 });
        gsap.set('#core-flash-overlay', { opacity: 0 });
        if (phaseIndicator) gsap.set(phaseIndicator, { opacity: 0 });
        if (devtoolsHud) gsap.set(devtoolsHud, { opacity: 0 });
        if (bundlerLog) gsap.set(bundlerLog, { opacity: 0 });
        if (phaseLabel) phaseLabel.textContent = '04 / 04 · 200 OK // RENDERED';
        if (logLine1) logLine1.textContent = '> HTTP/3 200 OK (FCP)';
        if (logLine2) logLine2.textContent = '> mounted ~/system/bio.md';
        if (logLine3) logLine3.textContent = '> 28 modules ready.';
        pauseHeroLoop();
      }

      window.__coreHero = {
        jumpToMacWindow,
        syncScrubEnd,
      };

      requestAnimationFrame(animate);

  return function cleanupCoreHero() {
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(watchId);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('scroll', onScrollResumeHero);
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('pointermove', onPointerMove);
    try { tl.scrollTrigger?.kill(); tl.kill(); } catch { /* cleanup */ }
    try {
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose?.();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
          else obj.material.dispose?.();
        }
      });
    } catch { /* cleanup */ }
    try { renderer.dispose(); } catch { /* cleanup */ }
    if (container && renderer?.domElement && container.contains(renderer.domElement)) {
      container.removeChild(renderer.domElement);
    }
  };
}

  // Lenis + ScrollTrigger
  function initSmoothScroll() {
    if (!window.Lenis) return;
    const lenis = new window.Lenis({
      duration: 1.1,
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
    window.__portfolioLenis = lenis;
  }

export function bootCoreHero() {
  initSmoothScroll();
  initCoreHero({
    row1Techs: [
      "UI","API","DB","REST","Laravel","AUTH","CI/CD","Flutter","CLOUD","DOCKER","TypeScript","React","Livewire","AWS"
    ],
    row2Techs: [
      "PHP","MySQL","PostgreSQL","Firebase","Tailwind","Vite","GSAP","Three.js","Node.js","SQLite","Alpine.js","Eloquent","WebSockets","Linux"
    ],
  });
  [100, 600, 1400].forEach((ms) => setTimeout(() => ScrollTrigger.refresh(), ms));
}
