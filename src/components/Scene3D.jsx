import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { drawCardBack } from '../data/cards';
import { makeCardFace } from '../data/deck';

const CARD_W = 1.68;
const CARD_H = 2.52;
const ORBIT_R = 4.25;
const CARD_COUNT = 12;

function createBackTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 480;
  drawCardBack(canvas.getContext('2d'), canvas.width, canvas.height, 11, '紫晶谕示');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// ─── Crystal Orb Shader ───
const orbVertexShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const orbFragmentShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIntensity;

  // Simplex-like noise
  float hash(vec3 p) {
    float h = dot(p, vec3(127.1, 311.7, 74.7));
    return fract(sin(h) * 43758.5453);
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.0;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Fresnel
    vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));
    float fresnel = 1.0 - abs(dot(vNormal, viewDir));
    fresnel = pow(fresnel, 2.5);

    // Nebula pattern
    vec3 p = vPosition * 3.0 + uTime * 0.15;
    float nebula = fbm(p + vec3(0.0, uTime * 0.1, 0.0));
    float nebula2 = fbm(p * 1.5 + vec3(uTime * 0.08, 0.0, 0.0));

    // Colors
    vec3 deepPurple = vec3(0.18, 0.0, 0.31);   // #2E004F
    vec3 indigo = vec3(0.29, 0.0, 0.51);        // #4B0082
    vec3 violet = vec3(0.48, 0.24, 1.0);        // #7A3CFF
    vec3 lavender = vec3(0.72, 0.58, 0.96);     // #B794F4

    vec3 nebulaColor = mix(deepPurple, violet, nebula * 1.2);
    nebulaColor = mix(nebulaColor, lavender, nebula2 * 0.6);

    // Edge glow
    vec3 edgeColor = mix(violet, lavender, fresnel);
    vec3 finalColor = mix(nebulaColor, edgeColor, fresnel * 0.7 + 0.15);

    // Intensity pulse
    float pulse = uIntensity * (1.0 + 0.15 * sin(uTime * 2.0));
    finalColor *= 0.6 + pulse * 0.4;

    // Alpha — semi-transparent crystal
    float alpha = 0.55 + fresnel * 0.45;
    alpha *= 0.7 + pulse * 0.3;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;



export default function Scene3D({ spinning, drawnCard, onRevealDone }) {
  const containerRef = useRef(null);
  const spinningRef = useRef(false);
  const revealRef = useRef(null);

  useEffect(() => { spinningRef.current = spinning; }, [spinning]);

  useEffect(() => {
    revealRef.current = drawnCard ? { card: drawnCard, elapsed: 0 } : null;
    if (!drawnCard || containerRef.current.dataset.fallback !== 'true') return;
    const timer = setTimeout(onRevealDone, 300);
    return () => clearTimeout(timer);
  }, [drawnCard, onRevealDone]);

  // ─── Init Scene ───
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    scene.fog = new THREE.FogExp2('#050010', 0.00025);

    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.3, 30);
    camera.position.set(0, 2.0, 12);
    camera.lookAt(0, 0, 0);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      container.dataset.fallback = 'true';
      return;
    }
    delete container.dataset.fallback;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    // ─── Lighting ───
    const ambient = new THREE.AmbientLight('#3a1a5e', 1.8);
    scene.add(ambient);
    const point1 = new THREE.PointLight('#c9a0ff', 15, 10);
    point1.position.set(0, 3, 3);
    scene.add(point1);
    const point2 = new THREE.PointLight('#7b4fbf', 8, 8);
    point2.position.set(3, 0, -2);
    scene.add(point2);

    // ─── Starfield ───
    const starCount = 600;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 30;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
      const c = new THREE.Color().setHSL(0.75 + Math.random() * 0.15, 0.6, 0.5 + Math.random() * 0.5);
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({ size: 0.025, vertexColors: true, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // ─── Crystal Orb ───
    const orbGeo = new THREE.SphereGeometry(0.55, 64, 64);
    const orbMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.5 } },
      vertexShader: orbVertexShader,
      fragmentShader: orbFragmentShader,
      transparent: true,
      depthWrite: false,
    });
    const orb = new THREE.Mesh(orbGeo, orbMat);
    orb.position.y = 0.1;
    scene.add(orb);

    // Orb outer glow (additive sphere)
    const orbGlowGeo = new THREE.SphereGeometry(0.7, 32, 32);
    const orbGlowMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.5 } },
      vertexShader: `varying vec3 vNormal; varying vec3 vPosition; void main() { vNormal = normalize(normalMatrix * normal); vPosition = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vNormal; varying vec3 vPosition; uniform float uTime; uniform float uIntensity;
        void main() {
          vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));
          float f = 1.0 - abs(dot(vNormal, viewDir));
          f = pow(f, 3.5);
          float pulse = uIntensity * (1.0 + 0.2 * sin(uTime * 2.5));
          gl_FragColor = vec4(0.48, 0.24, 1.0, f * 0.35 * pulse);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const orbGlow = new THREE.Mesh(orbGlowGeo, orbGlowMat);
    orbGlow.position.copy(orb.position);
    scene.add(orbGlow);

    // ─── Orb floating particles ───
    const orbPartCount = 80;
    const orbPartGeo = new THREE.BufferGeometry();
    const orbPartPositions = new Float32Array(orbPartCount * 3);
    const orbPartData = [];
    for (let i = 0; i < orbPartCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const r = 0.6 + Math.random() * 0.5;
      orbPartPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      orbPartPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) + 0.1;
      orbPartPositions[i * 3 + 2] = r * Math.cos(phi);
      orbPartData.push({ baseR: r, theta, phi, speed: 0.3 + Math.random() * 0.7 });
    }
    orbPartGeo.setAttribute('position', new THREE.BufferAttribute(orbPartPositions, 3));
    const orbPartMat = new THREE.PointsMaterial({ color: '#c9a0ff', size: 0.025, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    const orbParticles = new THREE.Points(orbPartGeo, orbPartMat);
    orbParticles.position.copy(orb.position);
    scene.add(orbParticles);

    // ─── Ground glow ───
    const groundGeo = new THREE.PlaneGeometry(14, 14);
    const groundMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.5 } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uIntensity;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.15, d) * 0.12 * uIntensity;
          a *= 0.7 + 0.3 * sin(uTime * 0.8);
          gl_FragColor = vec4(0.35, 0.12, 0.65, a);
        }`,
      transparent: true,
      depthWrite: false,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -3.2;
    scene.add(ground);

    // ─── Light pillar ───
    const pillarGeo = new THREE.CylinderGeometry(0.04, 0.04, 5, 16, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({ color: '#c9a0ff', transparent: true, opacity: 0.1, depthWrite: false });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 2.5;
    scene.add(pillar);

    // ─── 12 Orbiting Cards ───
    const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H);
    const cards = [];
    const backTexture = createBackTexture();

    for (let i = 0; i < CARD_COUNT; i++) {
      const baseAngle = (i / CARD_COUNT) * Math.PI * 2;
      const yOffset = Math.sin(baseAngle * 2) * 0.32;

      // MeshBasicMaterial — 纹理不受场景灯光影响，画什么显示什么
      const mat = new THREE.MeshBasicMaterial({
        map: backTexture,
        side: THREE.DoubleSide,
        toneMapped: false,
      });

      const card = new THREE.Mesh(cardGeo, mat);
      card.position.x = Math.cos(baseAngle) * ORBIT_R;
      card.position.y = yOffset;
      card.position.z = Math.sin(baseAngle) * ORBIT_R;
      card.lookAt(0, yOffset, 0);
      card.userData = {
        baseAngle,
        baseY: yOffset,
        floatOffset: Math.random() * Math.PI * 2,
      };
      scene.add(card);
      cards.push(card);
    }

    // ─── Particle rings (3 rings at different heights) ───
    const rings = [];
    for (let ringIdx = 0; ringIdx < 3; ringIdx++) {
      const ringGeo = new THREE.BufferGeometry();
      const ringCount = 180;
      const ringPos = new Float32Array(ringCount * 3);
      const r = ORBIT_R + 0.4 + ringIdx * 0.3;
      for (let j = 0; j < ringCount; j++) {
        const a = (j / ringCount) * Math.PI * 2;
        ringPos[j * 3] = Math.cos(a) * (r + (Math.random() - 0.5) * 0.3);
        ringPos[j * 3 + 1] = (Math.random() - 0.5) * (4.5 - ringIdx);
        ringPos[j * 3 + 2] = Math.sin(a) * (r + (Math.random() - 0.5) * 0.3);
      }
      ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPos, 3));
      const ringMat = new THREE.PointsMaterial({
        color: new THREE.Color().setHSL(0.7 + ringIdx * 0.06, 0.6, 0.5 + ringIdx * 0.15),
        size: 0.03 + ringIdx * 0.01,
        transparent: true,
        opacity: 0.35 - ringIdx * 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Points(ringGeo, ringMat);
      ring.userData = { rotSpeed: 0.001 + ringIdx * 0.0005, tilt: ringIdx * 0.08 };
      ring.rotation.x = ring.userData.tilt;
      scene.add(ring);
      rings.push(ring);
    }

    const refs = { scene, camera, renderer, stars, orbMat, orbGlowMat, groundMat, rings, pillar, orb, orbGlow, orbParticles };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const target = new THREE.Vector3();
    const targetRotation = new THREE.Quaternion();
    const turn = new THREE.Quaternion();
    const vertical = new THREE.Vector3(0, 1, 0);
    let orbit = Math.PI / 2;
    let speed = 0;
    let frame;
    let previousTime;
    let selected;

    function animate(now) {
      frame = requestAnimationFrame(animate);
      const dt = previousTime === undefined ? 0 : Math.min((now - previousTime) / 1000, 0.05);
      previousTime = now;
      const time = now / 1000;
      const ref = refs;
      const active = spinningRef.current && !revealRef.current;
      speed = active && !reducedMotion.matches ? THREE.MathUtils.lerp(speed, 2.2, 1 - Math.exp(-8 * dt)) : 0;
      orbit = (orbit + speed * dt) % (Math.PI * 2);
      const orbIntensity = active ? 1.5 : 0.7;
      // Update uniforms
      ref.orbMat.uniforms.uTime.value = time;
      ref.orbMat.uniforms.uIntensity.value = orbIntensity;
      ref.orbGlowMat.uniforms.uTime.value = time;
      ref.orbGlowMat.uniforms.uIntensity.value = orbIntensity;
      ref.groundMat.uniforms.uTime.value = time;
      ref.groundMat.uniforms.uIntensity.value = orbIntensity;

      // Stars rotation
      ref.stars.rotation.y += 0.00025 * speed;
      ref.stars.rotation.x += 0.00012 * speed;

      // Crystal orb float
      const orbFloat = Math.sin(time * 1.2) * 0.1;
      ref.orb.position.y = 0.1 + orbFloat;
      ref.orbGlow.position.y = 0.1 + orbFloat;
      ref.orbParticles.position.y = 0.1 + orbFloat;

      // Orb spin
      ref.orb.rotation.y += 0.003 * speed;
      ref.orb.rotation.x += 0.001 * speed;

      // Orb floating particles
      const opData = orbPartData;
      if (opData.length > 0) {
        const posArr = ref.orbParticles.geometry.attributes.position.array;
        for (let i = 0; i < opData.length; i++) {
          const pd = opData[i];
          const r = pd.baseR + Math.sin(time * pd.speed * 2) * 0.08;
          posArr[i * 3] = r * Math.sin(pd.phi) * Math.cos(pd.theta + time * 0.3);
          posArr[i * 3 + 1] = r * Math.sin(pd.phi) * Math.sin(pd.theta + time * 0.2);
          posArr[i * 3 + 2] = r * Math.cos(pd.phi);
        }
        ref.orbParticles.geometry.attributes.position.needsUpdate = true;
      }

      // Ground glow pulse
      ref.pillar.material.opacity = 0.08 + orbIntensity * 0.12;

      // Rings
      ref.rings.forEach(r => {
        r.rotation.y += r.userData.rotSpeed * speed;
      });

      const rv = revealRef.current;
      if (selected && !rv) {
        selected.card.material.map = backTexture;
        selected.card.scale.setScalar(1);
        selected.front.dispose();
        selected = null;
      }

      let closest = cards[0];
      let closestZ = -Infinity;
      for (const card of cards) {
        if (selected?.card === card) continue;
        const { baseAngle, baseY, floatOffset } = card.userData;
        const angle = baseAngle + orbit;
        card.position.x = Math.cos(angle) * ORBIT_R;
        card.position.z = Math.sin(angle) * ORBIT_R;
        card.position.y = baseY + (active && !reducedMotion.matches ? Math.sin(orbit + floatOffset) * 0.10 : 0);
        card.rotation.set(0, Math.PI / 2 - angle, 0);
        if (card.position.z > closestZ) {
          closest = card;
          closestZ = card.position.z;
        }
      }

      if (rv && !selected) {
        const front = new THREE.CanvasTexture(makeCardFace(rv.card));
        front.colorSpace = THREE.SRGBColorSpace;
        selected = { card: closest, front, start: closest.position.clone(), rotation: closest.quaternion.clone() };
      }

      if (rv && selected) {
        const duration = reducedMotion.matches ? 0.12 : 0.86;
        rv.elapsed = Math.min(duration, rv.elapsed + dt);
        const progress = rv.elapsed / duration;
        const fly = easeOutCubic(Math.min(1, progress * 1.75));
        const flip = easeInOutCubic(Math.max(0, (progress - 0.39) / 0.61));
        ref.camera.getWorldDirection(target).multiplyScalar(7).add(ref.camera.position);
        targetRotation.copy(ref.camera.quaternion);
        turn.setFromAxisAngle(vertical, (flip <= 0.5 ? flip : flip - 1) * Math.PI);
        selected.card.position.lerpVectors(selected.start, target, fly);
        selected.card.quaternion.slerpQuaternions(selected.rotation, targetRotation, fly).multiply(turn);
        selected.card.scale.setScalar(1 + fly * 0.18);
        if (flip > 0.5) selected.card.material.map = selected.front;
        if (progress === 1 && !rv.done) {
          rv.done = true;
          onRevealDone();
        }
      }

      ref.renderer.render(ref.scene, ref.camera);
    }

    function onResize() {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      camera.aspect = width / height;
      camera.fov = 55 - 13 * THREE.MathUtils.clamp(camera.aspect - 1, 0, 1);
      camera.position.set(0, 2, Math.max(12, 10 / camera.aspect));
      camera.lookAt(0, 0.15, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
    onResize();
    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      renderer.domElement.remove();
      selected?.front.dispose();
      backTexture.dispose();
      renderer.dispose();
      scene.traverse(obj => {
        obj.geometry?.dispose();
        obj.material?.dispose();
      });
    };
  }, [onRevealDone]);

  return (
    <div ref={containerRef} className="scene-container" aria-hidden="true">
      <div className={'fallback-orbit' + (spinning ? ' spinning' : '')}>
        {Array.from({ length: 8 }, (_, i) => <span key={i} style={{ '--angle': i * 45 + 'deg' }}>✧</span>)}
      </div>
    </div>
  );
}

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
