import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ENVIRONMENT_THEMES,
  type GiftDraft,
  type GiftRecord,
  type SocialPlatformId,
  type TreeConfig,
} from '../types/tree';
import { computeGiftPlacement, MAX_VISIBLE_3D_GIFTS } from '../utils/treeLogic';
import { buildGiftMesh } from './giftBuilder';
import { buildTreeAssembly, type BuiltTreeRig } from './treeBuilder';
import {
  disposeCachedTextures,
  getCabinWoodWallTexture,
  getSkyGradientTexture,
  getSnowflakeTexture,
  getStoneBrickTexture,
} from './textures';

export type CameraFramingMode = 'landing' | 'tree' | 'sheet';
export type EditorFocusArea = 'full' | 'topper' | 'lights' | 'base';

export interface TreeSceneCanvasProps {
  treeKey?: string;
  config: TreeConfig;
  gifts: GiftRecord[];
  previewGift?: GiftDraft | null;
  framingMode: CameraFramingMode;
  editorFocus?: EditorFocusArea;
  captureRef?: { current: (() => string | null) | null };
  onGiftClick?: (gift: GiftRecord) => void;
  onSocialClick?: (platform: SocialPlatformId, url: string) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (!m) continue;
        m.dispose();
      }
    }
  });
}

/** Realistic gravity + damped bounce curve (0 -> 1) for falling gifts & tree entrance */
function bounceOut(t: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) {
    return n1 * t * t;
  } else if (t < 2 / d1) {
    const u = t - 1.5 / d1;
    return n1 * u * u + 0.75;
  } else if (t < 2.5 / d1) {
    const u = t - 2.25 / d1;
    return n1 * u * u + 0.9375;
  }
  const u = t - 2.625 / d1;
  return n1 * u * u + 0.984375;
}

/** Helper to create a fluffy multi-sphere 3D cloud */
function createCloudGroup(colorHex: number, opacity: number, scale: number): THREE.Group {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.95,
    metalness: 0.0,
    transparent: opacity < 1,
    opacity,
    fog: false,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0.1, 0, 0.85],
    [-0.78, -0.05, 0.06, 0.68],
    [0.82, -0.04, -0.05, 0.72],
    [-0.36, 0.42, -0.08, 0.62],
    [0.38, 0.36, 0.08, 0.66],
    [1.38, -0.18, 0.02, 0.52],
    [-1.32, -0.16, 0.0, 0.5],
  ];
  const geo = new THREE.SphereGeometry(1, 14, 12);
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(r * 1.15, r * 0.78, r * 0.85);
    cloud.add(m);
  }
  cloud.scale.setScalar(scale);
  return cloud;
}

/** Helper to create a glowing radial halo disc for sun / sunset / fire */
function createGlowSpriteMat(innerHex: string, midHex: string): THREE.SpriteMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.38, midHex);
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
}

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _mouse = new THREE.Vector2();
const _targetCameraPos = new THREE.Vector3();
const _targetControlsTarget = new THREE.Vector3();

const AURORA_VERT = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uWaveOffset;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = sin(pos.x * 0.32 + uTime * 0.55 + uWaveOffset) * 1.15
               + cos(pos.x * 0.19 - uTime * 0.38 + uWaveOffset * 1.7) * 0.75;
    pos.z += sway;
    pos.y += sin(pos.x * 0.22 + uTime * 0.42 + uWaveOffset) * 0.35;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const AURORA_FRAG = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uWaveOffset;
  uniform vec3 uColorLow;
  uniform vec3 uColorMid;
  uniform vec3 uColorHigh;
  uniform float uIntensity;

  void main() {
    // Flowing vertical curtain rays
    float x = vUv.x;
    float y = vUv.y;
    float ray1 = sin(x * 28.0 + uTime * 0.85 + uWaveOffset) * 0.5 + 0.5;
    float ray2 = sin(x * 54.0 - uTime * 1.15 + uWaveOffset * 2.1) * 0.5 + 0.5;
    float ray3 = sin(x * 13.0 + uTime * 0.45 + sin(y * 3.0)) * 0.5 + 0.5;
    float rays = pow(ray1 * 0.52 + ray2 * 0.28 + ray3 * 0.2, 1.45);

    // Bright crisp lower curtain edge fading smoothly upward into polar sky
    float bottomEdge = smoothstep(0.0, 0.2, y);
    float topFade = 1.0 - smoothstep(0.28, 1.0, y);
    float sideFade = smoothstep(0.0, 0.18, x) * (1.0 - smoothstep(0.82, 1.0, x));

    vec3 col = mix(uColorLow, uColorMid, smoothstep(0.1, 0.5, y));
    col = mix(col, uColorHigh, smoothstep(0.42, 0.92, y));

    float shimmer = 0.78 + 0.22 * sin(uTime * 1.3 + x * 9.0 + uWaveOffset);
    float alpha = bottomEdge * topFade * sideFade * (0.34 + 0.66 * rays) * uIntensity * shimmer;
    gl_FragColor = vec4(col * (1.1 + rays * 0.65), alpha);
  }
`;

export function TreeSceneCanvas({
  treeKey = 'landing',
  config,
  gifts,
  previewGift,
  framingMode,
  editorFocus = 'full',
  captureRef,
  onGiftClick,
  onSocialClick,
}: TreeSceneCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest React props in refs so WebGLRenderer mounts ONCE and never resets
  const configRef = useRef(config);
  const giftsRef = useRef(gifts);
  const previewGiftRef = useRef(previewGift);
  const framingModeRef = useRef<CameraFramingMode>(framingMode);
  const editorFocusRef = useRef<EditorFocusArea>(editorFocus);
  const capturePropRef = useRef(captureRef);
  const onGiftClickRef = useRef(onGiftClick);
  const onSocialClickRef = useRef(onSocialClick);

  configRef.current = config;
  giftsRef.current = gifts;
  previewGiftRef.current = previewGift;
  framingModeRef.current = framingMode;
  editorFocusRef.current = editorFocus;
  capturePropRef.current = captureRef;
  onGiftClickRef.current = onGiftClick;
  onSocialClickRef.current = onSocialClick;

  // Imperative rebuild hooks set by the single mount useEffect
  const rebuildTreeRef = useRef<(() => void) | null>(null);
  const rebuildGiftsRef = useRef<((forceDropAll?: boolean) => void) | null>(null);
  const rebuildPreviewRef = useRef<(() => void) | null>(null);
  const applyEnvironmentRef = useRef<(() => void) | null>(null);
  const applyWeatherRef = useRef<(() => void) | null>(null);
  const updateCameraFramingRef = useRef<(() => void) | null>(null);
  const triggerTreeEntranceRef = useRef<((animateDrop: boolean) => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.outline = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 2.55, 11.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.6;
    controls.maxDistance = 24.0;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 1.98, 0);
    controls.update();

    // 3-Point Studio Lighting Rig + Tree Fairy PointLight + Cabin Fireplace PointLight
    const hemiLight = new THREE.HemisphereLight(0xf3f6fa, 0xcfcbc0, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e8, 2.1);
    keyLight.position.set(4.5, 8.2, 5.6);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      const d = 4.4;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8e6f5, 0.75);
    rimLight.position.set(-5.2, 4.5, -5.5);
    scene.add(rimLight);

    // 3 evenly distributed spiral fairy glow lights (replaces single front hotspot light)
    // Positioned at generous radius around the tree so illumination wraps evenly and matches the lights
    const fairyLights: THREE.PointLight[] = [
      new THREE.PointLight(0xffd27d, 0.55, 8.5, 1.65),
      new THREE.PointLight(0xffd27d, 0.55, 8.5, 1.65),
      new THREE.PointLight(0xffd27d, 0.55, 8.5, 1.65),
    ];
    fairyLights[0].position.set(1.85, 1.3, 1.05);
    fairyLights[1].position.set(-1.75, 2.3, 1.1);
    fairyLights[2].position.set(0.05, 3.2, -1.75);
    for (const fl of fairyLights) {
      scene.add(fl);
    }

    // =========================================================================
    // ENVIRONMENT BACKDROPS (Sky Dome, Day Clouds & Sun, Sunset, Aurora, Cabin)
    // =========================================================================
    const skyDomeMat = new THREE.MeshBasicMaterial({
      map: getSkyGradientTexture('studio'),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(38, 24, 16), skyDomeMat);
    scene.add(skyDome);

    // 1. Night Sky Starfield Dome (visible in night & aurora)
    const starCount = 320;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.12 + Math.random() * 0.88);
      const r = 20 + Math.random() * 10;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) + 1.2;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff8e7,
      size: 0.16,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
      depthWrite: false,
      fog: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // 2. Day Studio: Blue Sky + Radiant Sun + Fluffy 3D Clouds
    const studioProps = new THREE.Group();
    const daySun = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xffdf59, fog: false, toneMapped: false })
    );
    daySun.position.set(5.6, 5.8, -14.5);
    studioProps.add(daySun);

    const daySunHalo = new THREE.Sprite(
      createGlowSpriteMat('rgba(255, 248, 200, 0.9)', 'rgba(255, 224, 130, 0.35)')
    );
    daySunHalo.position.copy(daySun.position);
    daySunHalo.scale.set(6.8, 6.8, 1);
    studioProps.add(daySunHalo);

    const dayClouds: { group: THREE.Group; baseX: number; speed: number; range: number }[] = [];
    const dayCloudSpecs: [number, number, number, number, number][] = [
      [-6.5, 5.4, -14.0, 1.05, 0.22],
      [-1.4, 6.2, -16.5, 0.9, 0.16],
      [3.4, 4.9, -15.5, 0.82, 0.19],
      [-9.5, 3.8, -15.0, 0.78, 0.15],
      [8.2, 4.4, -16.0, 0.95, 0.18],
    ];
    for (const [cx, cy, cz, sc, sp] of dayCloudSpecs) {
      const c = createCloudGroup(0xffffff, 0.95, sc);
      c.position.set(cx, cy, cz);
      studioProps.add(c);
      dayClouds.push({ group: c, baseX: cx, speed: sp, range: 13 });
    }
    scene.add(studioProps);

    // 3. Sunset: Glowing Orange Setting Sun + Warm Horizon Clouds
    const sunsetProps = new THREE.Group();
    const settingSun = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 28, 20),
      new THREE.MeshBasicMaterial({ color: 0xff8229, fog: false, toneMapped: false })
    );
    settingSun.position.set(3.8, 2.55, -15.0);
    sunsetProps.add(settingSun);

    const sunsetHalo = new THREE.Sprite(
      createGlowSpriteMat('rgba(255, 198, 112, 0.95)', 'rgba(255, 110, 48, 0.45)')
    );
    sunsetHalo.position.copy(settingSun.position);
    sunsetHalo.scale.set(10.5, 10.5, 1);
    sunsetProps.add(sunsetHalo);

    const sunsetClouds: { group: THREE.Group; baseX: number; speed: number }[] = [];
    const sunsetCloudSpecs: [number, number, number, number, number][] = [
      [-6.2, 4.8, -14.5, 1.1, 0.14],
      [0.4, 5.6, -16.0, 0.92, 0.11],
      [6.8, 4.2, -14.2, 0.95, 0.15],
      [-2.8, 3.1, -15.5, 0.85, 0.12],
    ];
    for (const [cx, cy, cz, sc, sp] of sunsetCloudSpecs) {
      const c = createCloudGroup(0xffc99e, 0.86, sc);
      c.position.set(cx, cy, cz);
      sunsetProps.add(c);
      sunsetClouds.push({ group: c, baseX: cx, speed: sp });
    }
    scene.add(sunsetProps);

    // 4. Aurora Boreal: Realistic Multi-Layered Animated Shader Curtains
    const auroraProps = new THREE.Group();
    const auroraMaterials: THREE.ShaderMaterial[] = [];
    const auroraSpecs = [
      {
        y: 5.1,
        z: -11.5,
        rotY: 0.08,
        w: 24,
        h: 7.2,
        offset: 0.0,
        low: new THREE.Color('#2CF5B3'),
        mid: new THREE.Color('#22D3EE'),
        high: new THREE.Color('#9333EA'),
        intensity: 0.86,
      },
      {
        y: 5.9,
        z: -14.2,
        rotY: -0.14,
        w: 28,
        h: 8.2,
        offset: 2.3,
        low: new THREE.Color('#4ADE80'),
        mid: new THREE.Color('#14B8A6'),
        high: new THREE.Color('#C026D3'),
        intensity: 0.72,
      },
      {
        y: 4.5,
        z: -16.5,
        rotY: 0.22,
        w: 30,
        h: 6.5,
        offset: 4.7,
        low: new THREE.Color('#38BDF8'),
        mid: new THREE.Color('#34D399'),
        high: new THREE.Color('#818CF8'),
        intensity: 0.58,
      },
    ];
    for (const spec of auroraSpecs) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: AURORA_VERT,
        fragmentShader: AURORA_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uWaveOffset: { value: spec.offset },
          uColorLow: { value: spec.low },
          uColorMid: { value: spec.mid },
          uColorHigh: { value: spec.high },
          uIntensity: { value: spec.intensity },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      auroraMaterials.push(mat);
      const geo = new THREE.PlaneGeometry(spec.w, spec.h, 48, 8);
      // Gently bend plane into a sweeping polar sky arc
      const posAttr = geo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const px = posAttr.getX(i);
        posAttr.setZ(i, -Math.pow(px * 0.14, 2) * 0.9);
      }
      const curtain = new THREE.Mesh(geo, mat);
      curtain.position.set(0, spec.y, spec.z);
      curtain.rotation.y = spec.rotY;
      auroraProps.add(curtain);
    }
    scene.add(auroraProps);

    // 5. Cozy Cabin: Warm Timber Log Walls + Sculpted Stone Fireplace & Animated Fire
    const cabinProps = new THREE.Group();
    const woodWallTex = getCabinWoodWallTexture();
    woodWallTex.repeat.set(3.2, 2.2);
    const woodWallMat = new THREE.MeshStandardMaterial({
      map: woodWallTex,
      color: 0xe6ba93,
      roughness: 0.78,
      metalness: 0.02,
      emissive: new THREE.Color(0x361b0c),
      emissiveMap: woodWallTex,
      emissiveIntensity: 0.48,
    });
    const darkBeamMat = new THREE.MeshStandardMaterial({
      color: 0x4b2a17,
      roughness: 0.82,
      metalness: 0.04,
      emissive: new THREE.Color(0x1f0e05),
      emissiveIntensity: 0.35,
    });

    // Properly oriented (+Z normals) gently curved rustic timber log wall enclosing the cabin
    const cabinWallGeo = new THREE.PlaneGeometry(24, 13.5, 28, 1);
    const cwPos = cabinWallGeo.attributes.position;
    for (let i = 0; i < cwPos.count; i++) {
      const px = cwPos.getX(i);
      cwPos.setZ(i, Math.pow(px * 0.1, 2) * 1.45);
    }
    cabinWallGeo.computeVertexNormals();
    const cabinWall = new THREE.Mesh(cabinWallGeo, woodWallMat);
    cabinWall.position.set(0, 4.6, -8.5);
    cabinProps.add(cabinWall);

    // Warm rustic timber vertical posts & horizontal wainscot beams
    for (const bx of [-5.8, 0.2, 5.8]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 12.2, 0.42), darkBeamMat);
      const bendZ = Math.pow(bx * 0.1, 2) * 1.45;
      post.position.set(bx, 4.5, -8.25 + bendZ);
      cabinProps.add(post);
    }
    const wainscotBeam = new THREE.Mesh(new THREE.BoxGeometry(22, 0.26, 0.35), darkBeamMat);
    wainscotBeam.position.set(0, 1.35, -8.1);
    cabinProps.add(wainscotBeam);
    const ceilingBeam = new THREE.Mesh(new THREE.BoxGeometry(22, 0.36, 0.4), darkBeamMat);
    ceilingBeam.position.set(0, 7.6, -7.8);
    cabinProps.add(ceilingBeam);

    // Rustic Stone Fireplace (Chimenea) positioned clearly to the rear-left of the tree
    const fireplace = new THREE.Group();
    fireplace.position.set(-3.45, 0.0, -4.35);
    fireplace.rotation.y = 0.42;

    const stoneMat = new THREE.MeshStandardMaterial({
      map: getStoneBrickTexture(),
      roughness: 0.92,
      metalness: 0.02,
    });

    // Hearth base slab
    const hearthSlab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.28, 1.55), stoneMat);
    hearthSlab.position.set(0, 0.14, 0.1);
    fireplace.add(hearthSlab);

    // Left & right stone fireplace pillars + lintel + tapered stone chimney flue
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 1.15), stoneMat);
    leftPillar.position.set(-0.92, 1.2, 0);
    fireplace.add(leftPillar);

    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 1.15), stoneMat);
    rightPillar.position.set(0.92, 1.2, 0);
    fireplace.add(rightPillar);

    const topLintel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 1.18), stoneMat);
    topLintel.position.set(0, 2.35, 0);
    fireplace.add(topLintel);

    const chimneyStack = new THREE.Mesh(new THREE.BoxGeometry(1.75, 4.8, 0.95), stoneMat);
    chimneyStack.position.set(0, 5.0, -0.08);
    fireplace.add(chimneyStack);

    // Dark recessed firebox back wall
    const fireboxBack = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 1.8, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x160f0c, roughness: 1.0 })
    );
    fireboxBack.position.set(0, 1.12, -0.4);
    fireplace.add(fireboxBack);

    // Heavy timber mantel beam + warm festive candles on the mantel
    const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.22, 1.38), darkBeamMat);
    mantel.position.set(0, 2.74, 0.1);
    fireplace.add(mantel);

    const candleMat = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.6 });
    const candleFlameMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    for (const [cx, ch] of [
      [-0.85, 0.34],
      [-0.55, 0.24],
      [0.82, 0.3],
    ]) {
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, ch, 10), candleMat);
      candle.position.set(cx, 2.85 + ch / 2, 0.42);
      fireplace.add(candle);
      const cf = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), candleFlameMat);
      cf.position.set(cx, 2.88 + ch, 0.42);
      cf.scale.set(0.7, 1.5, 0.7);
      fireplace.add(cf);
    }

    // Crossed firewood logs inside hearth
    const logGeo = new THREE.CylinderGeometry(0.11, 0.12, 1.05, 10);
    const logMat = new THREE.MeshStandardMaterial({ color: 0x422515, roughness: 0.95 });
    const logA = new THREE.Mesh(logGeo, logMat);
    logA.position.set(-0.08, 0.42, 0.05);
    logA.rotation.set(0.15, 0.35, Math.PI / 2 - 0.18);
    fireplace.add(logA);

    const logB = new THREE.Mesh(logGeo, logMat);
    logB.position.set(0.08, 0.46, 0.02);
    logB.rotation.set(-0.1, -0.45, Math.PI / 2 + 0.22);
    fireplace.add(logB);

    // Glowing red ember coal bed
    const coalBed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.56, 0.14, 14),
      new THREE.MeshBasicMaterial({ color: 0xd93814 })
    );
    coalBed.position.set(0, 0.33, 0.04);
    fireplace.add(coalBed);

    // Animated multi-layered 3D fireplace flames (Fogata)
    const flameMeshes: { mesh: THREE.Mesh; baseH: number; phase: number; speed: number }[] = [];
    const flameSpecs: [number, number, number, number, number, number][] = [
      [0.0, 0.86, 0.06, 0.26, 0.86, 0xff5a12],
      [-0.24, 0.72, 0.08, 0.18, 0.64, 0xff6e1a],
      [0.24, 0.74, 0.04, 0.19, 0.68, 0xff7b1f],
      [0.0, 0.76, 0.1, 0.17, 0.62, 0xffb703],
      [0.04, 0.64, 0.12, 0.11, 0.42, 0xfff3b0],
    ];
    for (let i = 0; i < flameSpecs.length; i++) {
      const [fx, fy, fz, fr, fh, fcol] = flameSpecs[i];
      const fMesh = new THREE.Mesh(
        new THREE.ConeGeometry(fr, fh, 10),
        new THREE.MeshBasicMaterial({
          color: fcol,
          transparent: true,
          opacity: i >= 3 ? 0.95 : 0.85,
        })
      );
      fMesh.position.set(fx, fy, fz);
      fireplace.add(fMesh);
      flameMeshes.push({ mesh: fMesh, baseH: fh, phase: i * 1.4, speed: 6.5 + i * 1.8 });
    }

    // Soft additive fire glow halo inside the hearth
    const fireHalo = new THREE.Sprite(
      createGlowSpriteMat('rgba(255, 220, 120, 0.9)', 'rgba(255, 102, 24, 0.45)')
    );
    fireHalo.position.set(0, 0.92, 0.22);
    fireHalo.scale.set(2.4, 2.2, 1);
    fireplace.add(fireHalo);

    // Dedicated flickering warm orange fireplace light
    const cabinFireLight = new THREE.PointLight(0xff7b29, 3.2, 14, 1.5);
    cabinFireLight.position.set(0, 1.15, 0.9);
    fireplace.add(cabinFireLight);

    cabinProps.add(fireplace);
    scene.add(cabinProps);

    // =========================================================================
    // TREE, GIFTS, PREVIEW & WEATHER HOLDERS
    // =========================================================================
    const treeHolder = new THREE.Group();
    scene.add(treeHolder);

    const giftsHolder = new THREE.Group();
    scene.add(giftsHolder);

    const previewHolder = new THREE.Group();
    scene.add(previewHolder);

    // Weather Particle System (Snow / Blizzard / Gold Sparkles)
    const maxParticles = 420;
    const particlePositions = new Float32Array(maxParticles * 3);
    const particleSpeeds = new Float32Array(maxParticles);
    const particleDrift = new Float32Array(maxParticles);
    for (let i = 0; i < maxParticles; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 11;
      particlePositions[i * 3 + 1] = Math.random() * 8;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 11;
      particleSpeeds[i] = 0.55 + Math.random() * 0.85;
      particleDrift[i] = Math.random() * Math.PI * 2;
    }
    const weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const weatherMat = new THREE.PointsMaterial({
      map: getSnowflakeTexture(),
      color: 0xffffff,
      size: 0.13,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.frustumCulled = false;
    scene.add(weatherPoints);

    let currentTreeRig: BuiltTreeRig | null = null;
    let giftGroups: THREE.Group[] = [];
    let knownGiftIds = new Set<string>();
    let hoveredGiftId: string | null = null;
    let hoveredSocialPlatform: SocialPlatformId | null = null;
    let userControllingCamera = false;
    let cameraLerpActive = false;

    // Entrance Drop Animation State
    let treeDropStart = -1;
    const treeDropDuration = 0.72;
    let pendingGiftDrop = false;
    let clockTime = 0;

    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverRaycast = 0;

    let frameId = 0;
    let disposed = false;

    const syncCameraTargets = () => {
      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;
      const aspect = cw / Math.max(1, ch);
      const isNarrow = cw < 768;
      const isShortViewport = ch < 760;
      const mode = framingModeRef.current;
      const focus = editorFocusRef.current;
      const hasPreview = Boolean(previewGiftRef.current);

      if (mode === 'sheet') {
        if (hasPreview) {
          _targetControlsTarget.set(0, isNarrow ? 0.12 : 0.3, 0);
          _targetCameraPos.set(0, 2.35, isNarrow ? 14.4 : 13.4);
        } else if (focus === 'topper') {
          _targetControlsTarget.set(0, isNarrow ? 2.25 : 2.55, 0);
          _targetCameraPos.set(0, isNarrow ? 3.25 : 3.4, isNarrow ? 8.8 : 7.6);
        } else if (focus === 'lights') {
          _targetControlsTarget.set(0, isNarrow ? 0.95 : 1.25, 0);
          _targetCameraPos.set(0, isNarrow ? 2.25 : 2.35, isNarrow ? 10.8 : 9.6);
        } else if (focus === 'base') {
          _targetControlsTarget.set(0, isNarrow ? -0.68 : -0.4, 0);
          _targetCameraPos.set(0, isNarrow ? 1.7 : 1.85, isNarrow ? 11.4 : 10.0);
        } else {
          _targetControlsTarget.set(0, isNarrow ? -0.18 : 0.05, 0);
          _targetCameraPos.set(0, 2.45, isNarrow ? 17.6 : 16.4);
        }
      } else if (mode === 'tree') {
        // Dynamically elevate tree + ALL front/side gifts clearly ABOVE the bottom info card
        // across small phones (375x667), tall phones (390x844), short laptops (1280x720), and desktops (1440x900)
        if (aspect < 0.85) {
          const dist = Math.min(19.2, Math.max(15.6, 8.2 / Math.max(aspect, 0.44)));
          const targetY = ch < 720 ? 0.38 : 0.58;
          _targetControlsTarget.set(0, targetY, 0);
          _targetCameraPos.set(0, 3.15, dist);
        } else {
          const dist = isShortViewport ? 14.6 : 13.8;
          const targetY = isShortViewport ? 0.72 : 0.92;
          _targetControlsTarget.set(0, targetY, 0);
          _targetCameraPos.set(0, 2.95, dist);
        }
      } else {
        // Landing hero framing
        _targetControlsTarget.set(0, isNarrow ? 1.96 : 1.92, 0);
        _targetCameraPos.set(0, isNarrow ? 2.5 : 2.55, isNarrow ? 13.0 : 12.2);
      }
      cameraLerpActive = true;
    };

    const applyEnvironment = () => {
      const envId = configRef.current.environment;
      const theme = ENVIRONMENT_THEMES[envId] ?? ENVIRONMENT_THEMES.studio;
      const bgColor = new THREE.Color(theme.bgHex);
      scene.background = bgColor;
      scene.fog = new THREE.FogExp2(
        theme.horizonHex,
        envId === 'cabin' ? 0.014 : theme.isDark ? 0.018 : 0.009
      );

      if (envId === 'cabin') {
        skyDome.visible = false;
      } else {
        skyDome.visible = true;
        skyDomeMat.map = getSkyGradientTexture(envId);
        skyDomeMat.needsUpdate = true;
      }

      hemiLight.color.set(theme.hemiSkyHex);
      hemiLight.groundColor.set(theme.hemiGroundHex);
      hemiLight.intensity = theme.hemiIntensity;

      keyLight.color.set(theme.keyHex);
      keyLight.intensity = theme.keyIntensity;

      rimLight.color.set(theme.rimHex);
      rimLight.intensity = theme.rimIntensity;

      scene.environmentIntensity = theme.envIntensity;

      starField.visible = theme.showStars;
      studioProps.visible = envId === 'studio';
      sunsetProps.visible = envId === 'sunset';
      auroraProps.visible = envId === 'aurora';
      cabinProps.visible = envId === 'cabin';

      const lightPreset = configRef.current.lights;
      if (lightPreset === 'none') {
        for (const fl of fairyLights) {
          fl.intensity = 0;
        }
      } else {
        const presetColors =
          lightPreset === 'ice'
            ? [0x93c5fd, 0xbae6fd, 0x7dd3fc]
            : lightPreset === 'multicolor'
              ? [0xff6b6b, 0xffd166, 0x4ea8de]
              : [0xffd27d, 0xffe4a0, 0xffc456];
        const baseIntensity = theme.isDark ? 1.15 : 0.38;
        fairyLights.forEach((fl, idx) => {
          fl.color.setHex(presetColors[idx % presetColors.length]);
          fl.intensity = baseIntensity;
        });
      }
    };

    const applyWeather = () => {
      const w = configRef.current.weather;
      weatherPoints.visible = w !== 'none';
      if (w === 'sparkles') {
        weatherMat.color.set(0xffe08a);
        weatherMat.size = 0.16;
        weatherMat.opacity = 0.92;
        weatherGeo.setDrawRange(0, 140);
      } else if (w === 'blizzard') {
        weatherMat.color.set(0xffffff);
        weatherMat.size = 0.15;
        weatherMat.opacity = 0.9;
        weatherGeo.setDrawRange(0, maxParticles);
      } else if (w === 'snow') {
        weatherMat.color.set(0xffffff);
        weatherMat.size = 0.125;
        weatherMat.opacity = 0.82;
        weatherGeo.setDrawRange(0, 210);
      }
    };

    const rebuildTree = () => {
      while (treeHolder.children.length > 0) {
        const child = treeHolder.children[0];
        treeHolder.remove(child);
        disposeObject3D(child);
      }
      currentTreeRig = buildTreeAssembly(configRef.current, isSoftwareGl, maxAnisotropy);
      treeHolder.add(currentTreeRig.group);
      applyEnvironment();
      rebuildGifts(false);
      rebuildPreview();
    };

    const rebuildGifts = (forceDropAll = false) => {
      // Preserve in-progress falling state across async tree config rebuilds
      const activeDropStates = new Map<
        string,
        { dropStart: number; dropDuration: number; dropFromY: number; tiltX: number; tiltZ: number }
      >();
      if (!forceDropAll) {
        for (const existingGroup of giftGroups) {
          const gid = String(existingGroup.userData.giftId ?? '');
          const ds = (existingGroup.userData.dropStart as number) ?? -1;
          if (gid && ds >= 0) {
            activeDropStates.set(gid, {
              dropStart: ds,
              dropDuration: (existingGroup.userData.dropDuration as number) || 0.92,
              dropFromY: (existingGroup.userData.dropFromY as number) || 5.8,
              tiltX: (existingGroup.userData.tiltX as number) || 0,
              tiltZ: (existingGroup.userData.tiltZ as number) || 0,
            });
          }
        }
      }

      while (giftsHolder.children.length > 0) {
        const child = giftsHolder.children[0];
        giftsHolder.remove(child);
        disposeObject3D(child);
      }
      giftGroups = [];

      const pedestalY = currentTreeRig?.pedestalTopY ?? 0.24;
      // Hard cap on 3D rendered & animated gift boxes so thousands of gifts never lag the browser
      const list = giftsRef.current.slice(0, MAX_VISIBLE_3D_GIFTS);
      const inTreeView = framingModeRef.current === 'tree';
      const nextKnown = new Set<string>();
      const triggerCascade = inTreeView && list.length > 0 && (forceDropAll || pendingGiftDrop);
      if (triggerCascade) {
        pendingGiftDrop = false;
      }

      // Keep full drop-in waterfall snappy (<= 1.65s total stagger) even at the 60-gift cap
      const cascadeSpan = Math.min(1.65, Math.max(0.1, (list.length - 1) * 0.085));

      list.forEach((gift, index) => {
        nextKnown.add(gift.id);
        const placement = computeGiftPlacement(index, list.length, configRef.current.style);
        // Disable shadow casting on outer-ring boxes beyond 24 to keep 60fps smooth on mobile GPUs
        const lightWeightShadow = isSoftwareGl || index >= 24;
        const meshGroup = buildGiftMesh(
          gift,
          configRef.current.style,
          lightWeightShadow,
          maxAnisotropy,
          placement.yOffset === 0
        );
        const landedY = pedestalY + 0.004 + placement.yOffset;
        meshGroup.position.set(placement.x, landedY, placement.z);
        meshGroup.rotation.y = placement.rotationY;
        meshGroup.scale.setScalar(placement.scale);
        meshGroup.userData.baseY = landedY;
        meshGroup.userData.baseScale = placement.scale;
        meshGroup.userData.baseRotY = placement.rotationY;

        const preserved = activeDropStates.get(gift.id);
        const isBrandNew = !knownGiftIds.has(gift.id) && knownGiftIds.size > 0;
        const shouldDrop = (triggerCascade || isBrandNew) && inTreeView;
        if (preserved && !triggerCascade) {
          meshGroup.userData.dropStart = preserved.dropStart;
          meshGroup.userData.dropDuration = preserved.dropDuration;
          meshGroup.userData.dropFromY = preserved.dropFromY;
          meshGroup.userData.tiltX = preserved.tiltX;
          meshGroup.userData.tiltZ = preserved.tiltZ;
          meshGroup.position.y = preserved.dropFromY;
        } else if (shouldDrop) {
          const staggerDelay = triggerCascade
            ? 0.1 + (list.length > 1 ? (index / (list.length - 1)) * cascadeSpan : 0)
            : 0.04;
          const dropFromY = landedY + 5.4 + (index % 3) * 0.42;
          const tiltSign = index % 2 === 0 ? 1 : -1;
          meshGroup.userData.dropStart = clockTime + staggerDelay;
          meshGroup.userData.dropDuration = list.length > 24 ? 0.82 : 0.92;
          meshGroup.userData.dropFromY = dropFromY;
          meshGroup.userData.tiltX = tiltSign * 0.24;
          meshGroup.userData.tiltZ = -tiltSign * 0.18;
          meshGroup.position.y = dropFromY;
          meshGroup.scale.setScalar(placement.scale * 0.01);
          const shadow = meshGroup.userData.shadowMesh as THREE.Mesh | undefined;
          if (shadow) {
            shadow.scale.setScalar(0.3);
            (shadow.material as THREE.MeshBasicMaterial).opacity = 0.06;
          }
        } else {
          meshGroup.userData.dropStart = -1;
        }

        giftsHolder.add(meshGroup);
        giftGroups.push(meshGroup);
      });

      knownGiftIds = nextKnown;
    };

    const rebuildPreview = () => {
      while (previewHolder.children.length > 0) {
        const child = previewHolder.children[0];
        previewHolder.remove(child);
        disposeObject3D(child);
      }
      const draft = previewGiftRef.current;
      if (!draft) return;

      const previewMesh = buildGiftMesh(
        {
          id: 'preview_floating',
          shape: draft.shape,
          finish: draft.finish,
          boxColor: draft.boxColor,
          ribbonColor: draft.ribbonColor,
          bowStyle: draft.bowStyle,
        },
        configRef.current.style,
        isSoftwareGl,
        maxAnisotropy,
        false
      );
      previewMesh.scale.setScalar(1.75);
      previewMesh.position.set(0, 1.68, 2.65);
      previewHolder.add(previewMesh);
    };

    rebuildTreeRef.current = rebuildTree;
    rebuildGiftsRef.current = rebuildGifts;
    rebuildPreviewRef.current = rebuildPreview;
    applyEnvironmentRef.current = applyEnvironment;
    applyWeatherRef.current = applyWeather;
    updateCameraFramingRef.current = syncCameraTargets;
    triggerTreeEntranceRef.current = (animateDrop: boolean) => {
      treeHolder.rotation.y = 0;
      giftsHolder.rotation.y = 0;
      knownGiftIds = new Set<string>();
      syncCameraTargets();
      if (animateDrop) {
        treeDropStart = clockTime;
        pendingGiftDrop = true;
        if (currentTreeRig) {
          currentTreeRig.treeContentGroup.position.y = 2.4;
        }
        if (giftsRef.current.length > 0) {
          rebuildGifts(true);
        }
      } else {
        treeDropStart = -1;
        pendingGiftDrop = false;
        if (currentTreeRig) {
          currentTreeRig.treeContentGroup.position.y = 0;
        }
      }
    };

    const captureSnapshot = (): string | null => {
      if (disposed) return null;
      const savedPos = camera.position.clone();
      const savedTarget = controls.target.clone();
      const savedTreeRot = treeHolder.rotation.y;
      const savedGiftsRot = giftsHolder.rotation.y;
      const savedTreeContentY = currentTreeRig?.treeContentGroup.position.y ?? 0;
      const savedGiftStates = giftGroups.map((g) => ({
        y: g.position.y,
        sx: g.scale.x,
        sy: g.scale.y,
        sz: g.scale.z,
      }));
      try {
        treeHolder.rotation.y = 0;
        giftsHolder.rotation.y = 0;
        if (currentTreeRig) currentTreeRig.treeContentGroup.position.y = 0;
        giftGroups.forEach((g) => {
          g.position.y = (g.userData.baseY as number) || 0.244;
          const bs = (g.userData.baseScale as number) || 1;
          g.scale.set(bs, bs, bs);
        });
        const aspect = camera.aspect || 1;
        const snapZ = aspect < 1 ? Math.min(20.5, 11.2 / Math.max(aspect, 0.52)) : 11.4;
        camera.position.set(0, 2.7, snapZ);
        controls.target.set(0, 1.92, 0);
        camera.lookAt(0, 1.92, 0);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      } finally {
        treeHolder.rotation.y = savedTreeRot;
        giftsHolder.rotation.y = savedGiftsRot;
        if (currentTreeRig) currentTreeRig.treeContentGroup.position.y = savedTreeContentY;
        giftGroups.forEach((g, idx) => {
          g.position.y = savedGiftStates[idx].y;
          g.scale.set(savedGiftStates[idx].sx, savedGiftStates[idx].sy, savedGiftStates[idx].sz);
        });
        camera.position.copy(savedPos);
        controls.target.copy(savedTarget);
        controls.update();
        renderer.render(scene, camera);
      }
    };
    if (capturePropRef.current) {
      capturePropRef.current.current = captureSnapshot;
    }

    // Initial build
    rebuildTree();
    applyWeather();
    syncCameraTargets();
    camera.position.copy(_targetCameraPos);
    controls.target.copy(_targetControlsTarget);
    controls.update();
    cameraLerpActive = false;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Orbit control listeners
    const onControlStart = () => {
      userControllingCamera = true;
      cameraLerpActive = false;
    };
    const onControlEnd = () => {
      userControllingCamera = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // Raycasting for gift boxes AND 3D social media medallion ornaments
    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (previewGiftRef.current) {
        hoveredGiftId = null;
        hoveredSocialPlatform = null;
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      const now = performance.now();
      if (now - lastHoverRaycast < 65) return;
      lastHoverRaycast = now;

      updatePointer(e);
      raycaster.setFromCamera(_mouse, camera);

      const socialTargets = currentTreeRig?.socialMeshes ?? [];
      if (socialTargets.length > 0) {
        const socialHits = raycaster.intersectObjects(socialTargets, true);
        if (socialHits.length > 0 && socialHits[0].object.userData.socialPlatform) {
          hoveredSocialPlatform = socialHits[0].object.userData.socialPlatform as SocialPlatformId;
          hoveredGiftId = null;
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
      }
      hoveredSocialPlatform = null;

      if (giftGroups.length > 0) {
        const hits = raycaster.intersectObjects(giftGroups, true);
        if (hits.length > 0 && hits[0].object.userData.giftId) {
          hoveredGiftId = String(hits[0].object.userData.giftId);
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
      }

      hoveredGiftId = null;
      renderer.domElement.style.cursor = 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 7) return; // User orbited camera rather than clicking
      if (previewGiftRef.current) return;

      updatePointer(e);
      raycaster.setFromCamera(_mouse, camera);

      // Check 3D social media ornaments first
      const socialTargets = currentTreeRig?.socialMeshes ?? [];
      if (socialTargets.length > 0 && onSocialClickRef.current) {
        const socialHits = raycaster.intersectObjects(socialTargets, true);
        if (socialHits.length > 0 && socialHits[0].object.userData.socialPlatform) {
          const plat = socialHits[0].object.userData.socialPlatform as SocialPlatformId;
          const url = String(socialHits[0].object.userData.socialUrl ?? '');
          if (url) {
            onSocialClickRef.current(plat, url);
            return;
          }
        }
      }

      // Check gift boxes
      if (onGiftClickRef.current && giftGroups.length > 0) {
        const hits = raycaster.intersectObjects(giftGroups, true);
        if (hits.length > 0 && hits[0].object.userData.giftId) {
          const clickedId = String(hits[0].object.userData.giftId);
          const found = giftsRef.current.find((g) => g.id === clickedId);
          if (found) {
            onGiftClickRef.current(found);
          }
        }
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      syncCameraTargets();
    };
    window.addEventListener('resize', onResize);

    // Software-WebGL-safe afterDraw pacing
    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 95);
      }
    }

    let lastTime = performance.now();

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      clockTime += dt;

      // Smooth damped camera transition when sheets open/close
      if (cameraLerpActive && !userControllingCamera) {
        const alpha = 1 - Math.exp(-6.5 * dt);
        camera.position.lerp(_targetCameraPos, alpha);
        controls.target.lerp(_targetControlsTarget, alpha);
        if (
          camera.position.distanceTo(_targetCameraPos) < 0.01 &&
          controls.target.distanceTo(_targetControlsTarget) < 0.01
        ) {
          cameraLerpActive = false;
        }
      }

      // Gentle ambient rotation of tree + gifts turntable when not dragging
      if (!userControllingCamera && !previewGiftRef.current) {
        const rotSpeed = 0.08 * dt;
        treeHolder.rotation.y += rotSpeed;
        giftsHolder.rotation.y += rotSpeed;
      }

      // Tree drop-in settle + real blinking Christmas lights + social medallion hover/sway
      if (currentTreeRig) {
        if (treeDropStart >= 0) {
          const p = Math.min(1, (clockTime - treeDropStart) / treeDropDuration);
          const eased = bounceOut(p);
          currentTreeRig.treeContentGroup.position.y = (1 - eased) * 2.4;
          if (p >= 1) {
            currentTreeRig.treeContentGroup.position.y = 0;
            treeDropStart = -1;
          }
        }

        currentTreeRig.topperGroup.rotation.y = Math.sin(clockTime * 0.7) * 0.16;

        // Genuine ON/OFF blinking Christmas lights + per-bulb glow halo + 3 synced distributed fairy lights
        const bulbs = currentTreeRig.bulbMeshes;
        const channelOnSums = [0, 0, 0];
        const channelCounts = [0, 0, 0];
        for (let i = 0; i < bulbs.length; i++) {
          const mat = bulbs[i].material as THREE.MeshStandardMaterial;
          const base = (bulbs[i].userData.baseEmissive as number) || 1.65;
          const ch = i % 3;
          const groupPhase = ch * 2.094;
          const rawWave = Math.sin(clockTime * 3.8 + groupPhase + (i % 5) * 0.25);
          const onFactor = THREE.MathUtils.smoothstep(rawWave, -0.32, 0.36);
          mat.emissiveIntensity = 0.05 + base * 1.55 * onFactor;
          const bulbScale = 0.85 + 0.26 * onFactor;
          bulbs[i].scale.setScalar(bulbScale);
          const haloMat = bulbs[i].userData.haloMat as THREE.MeshBasicMaterial | undefined;
          if (haloMat) {
            haloMat.opacity = 0.02 + 0.34 * onFactor;
          }
          channelOnSums[ch] += onFactor;
          channelCounts[ch] += 1;
        }

        // Sync the 3 distributed spiral fairy lights directly to the 3 blinking bulb channels
        if (configRef.current.lights !== 'none') {
          const theme = ENVIRONMENT_THEMES[configRef.current.environment] ?? ENVIRONMENT_THEMES.studio;
          const baseGlow = theme.isDark ? 1.45 : 0.55;
          const rot = treeHolder.rotation.y;
          const baseAngles = [0.52, 2.58, -1.52];
          const baseRadii = [2.1, 2.05, 1.8];
          const baseHeights = [1.3, 2.3, 3.2];
          for (let ch = 0; ch < fairyLights.length; ch++) {
            const avgOn = channelCounts[ch] > 0 ? channelOnSums[ch] / channelCounts[ch] : 0.5;
            fairyLights[ch].intensity = baseGlow * (0.35 + 1.05 * avgOn);
            const ang = baseAngles[ch] + rot;
            fairyLights[ch].position.set(
              Math.cos(ang) * baseRadii[ch],
              baseHeights[ch],
              Math.sin(ang) * baseRadii[ch]
            );
          }
        }

        // Gentle sway & hover pop on 3D social media ornament medallions
        const socials = currentTreeRig.socialMeshes;
        for (let i = 0; i < socials.length; i++) {
          const med = socials[i];
          const isHov = med.userData.socialPlatform === hoveredSocialPlatform;
          const targetScale = isHov ? 1.24 : 1.0;
          const nextS = THREE.MathUtils.damp(med.scale.x, targetScale, 12, dt);
          med.scale.setScalar(nextS);
          const phase = (med.userData.phase as number) || 0;
          med.rotation.z = Math.sin(clockTime * 1.9 + phase) * 0.065;
        }
      }

      // Gift boxes: polished staggered drop-in physics from above (tilt, bounce, squash, ground-pinned shadow)
      for (let i = 0; i < giftGroups.length; i++) {
        const g = giftGroups[i];
        const baseY = (g.userData.baseY as number) || 0.244;
        const baseScale = (g.userData.baseScale as number) || 1.0;
        const baseRotY = (g.userData.baseRotY as number) ?? g.rotation.y;
        const dropStart = (g.userData.dropStart as number) ?? -1;
        const shadow = g.userData.shadowMesh as THREE.Mesh | undefined;

        if (dropStart >= 0) {
          const elapsedDrop = clockTime - dropStart;
          const dropFromY = (g.userData.dropFromY as number) || baseY + 5.6;
          const duration = (g.userData.dropDuration as number) || 0.92;

          if (elapsedDrop <= 0) {
            g.position.y = dropFromY;
            g.scale.setScalar(baseScale * 0.01);
            if (shadow) {
              shadow.visible = false;
            }
          } else {
            const p = Math.min(1, elapsedDrop / duration);
            const eased = bounceOut(p);
            const curY = THREE.MathUtils.lerp(dropFromY, baseY, eased);
            g.position.y = curY;

            // Smooth pop-in scale + crisp squash-and-stretch on first & second landing impact
            const popIn = Math.min(1, p * 5.2);
            const impact1 = Math.exp(-Math.pow((p - 0.365) * 16, 2)) * 0.16;
            const impact2 = Math.exp(-Math.pow((p - 0.725) * 18, 2)) * 0.06;
            const squash = impact1 + impact2;
            const sx = baseScale * popIn * (1 + squash);
            const sy = baseScale * popIn * (1 - squash);
            g.scale.set(sx, sy, sx);

            // Playful airborne tilt & tiny spin that straightens smoothly as the gift lands
            const airFactor = Math.max(0, 1 - p * 2.4);
            g.rotation.x = ((g.userData.tiltX as number) || 0) * airFactor;
            g.rotation.z = ((g.userData.tiltZ as number) || 0) * airFactor;
            g.rotation.y = baseRotY + airFactor * 0.55;

            // Ground-pinned dynamic contact shadow growing darker & wider as the gift approaches the pedestal
            if (shadow) {
              shadow.visible = true;
              const heightRatio = Math.max(0, Math.min(1, (curY - baseY) / (dropFromY - baseY)));
              const sScale = 0.38 + (1 - heightRatio) * 0.62;
              shadow.scale.setScalar(sScale);
              shadow.position.y = 0.008 - (curY - baseY) / Math.max(0.05, sy);
              (shadow.material as THREE.MeshBasicMaterial).opacity = 0.08 + (1 - heightRatio) * 0.37;
            }

            if (p >= 1) {
              g.position.y = baseY;
              g.rotation.set(0, baseRotY, 0);
              g.scale.setScalar(baseScale);
              if (shadow) {
                shadow.visible = true;
                shadow.position.y = 0.008;
                shadow.scale.setScalar(1);
                (shadow.material as THREE.MeshBasicMaterial).opacity = 0.45;
              }
              g.userData.dropStart = -1;
            }
          }
        } else {
          const isHovered = g.userData.giftId === hoveredGiftId;
          const targetY = isHovered ? baseY + 0.09 : baseY;
          g.position.y = THREE.MathUtils.damp(g.position.y, targetY, 10, dt);
        }
      }

      // Live floating preview gift animation
      if (previewHolder.children.length > 0) {
        const previewObj = previewHolder.children[0];
        previewObj.rotation.y = 0.42 + clockTime * 0.65;
        previewObj.rotation.x = 0.16;
        previewObj.rotation.z = -0.05;
        previewObj.position.y = 1.68 + Math.sin(clockTime * 2.1) * 0.065;
      }

      // Environment ambient animations
      if (studioProps.visible) {
        for (const c of dayClouds) {
          c.group.position.x = c.baseX + Math.sin(clockTime * c.speed) * 1.4;
        }
        daySunHalo.scale.setScalar(6.8 + Math.sin(clockTime * 1.2) * 0.35);
      }
      if (sunsetProps.visible) {
        for (const c of sunsetClouds) {
          c.group.position.x = c.baseX + Math.sin(clockTime * c.speed) * 1.1;
        }
        sunsetHalo.scale.setScalar(10.5 + Math.sin(clockTime * 1.1) * 0.45);
      }
      if (auroraProps.visible) {
        for (const mat of auroraMaterials) {
          mat.uniforms.uTime.value = clockTime;
        }
      }
      if (cabinProps.visible) {
        // Animated flickering 3D fireplace flames & warm cabin firelight
        for (const f of flameMeshes) {
          const flicker = 0.8 + 0.32 * Math.sin(clockTime * f.speed + f.phase)
            + 0.14 * Math.cos(clockTime * (f.speed * 1.7) + f.phase);
          f.mesh.scale.set(0.9 + 0.14 * Math.sin(clockTime * f.speed * 0.8), flicker, 0.9);
          f.mesh.rotation.z = Math.sin(clockTime * (f.speed * 0.65) + f.phase) * 0.14;
        }
        const firePulse = 0.85 + 0.25 * Math.sin(clockTime * 9.5) + 0.12 * Math.sin(clockTime * 17.3);
        cabinFireLight.intensity = 3.2 * firePulse;
        fireHalo.scale.set(2.3 * firePulse, 2.1 * firePulse, 1);
      }

      // Weather particle animation (snow / blizzard / gold sparkles)
      const w = configRef.current.weather;
      if (w !== 'none') {
        const posAttr = weatherGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const activeCount = w === 'blizzard' ? maxParticles : w === 'snow' ? 210 : 140;
        const speedMult = w === 'blizzard' ? 1.65 : w === 'sparkles' ? -0.35 : 0.85;
        for (let i = 0; i < activeCount; i++) {
          const idx = i * 3;
          arr[idx + 1] -= particleSpeeds[i] * speedMult * dt;
          arr[idx] += Math.sin(clockTime * 0.9 + particleDrift[i]) * (w === 'blizzard' ? 0.65 : 0.22) * dt;
          if (w === 'sparkles') {
            if (arr[idx + 1] > 7.5) arr[idx + 1] = 0.2;
          } else {
            if (arr[idx + 1] < -0.4) {
              arr[idx + 1] = 7.4;
              arr[idx] = (Math.random() - 0.5) * 11;
            }
          }
        }
        posAttr.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      if (capturePropRef.current) {
        capturePropRef.current.current = null;
      }
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      disposeObject3D(scene);
      envTex.dispose();
      disposeCachedTextures();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const socialKey = JSON.stringify(config.socialLinks ?? {});

  // Reactive partial updates without remounting WebGLRenderer
  useEffect(() => {
    rebuildTreeRef.current?.();
  }, [
    config.style,
    config.treeColor,
    config.topper,
    config.lights,
    config.ornaments,
    config.baseStyle,
    socialKey,
  ]);

  useEffect(() => {
    applyEnvironmentRef.current?.();
  }, [config.environment, config.lights]);

  useEffect(() => {
    applyWeatherRef.current?.();
  }, [config.weather]);

  useEffect(() => {
    rebuildGiftsRef.current?.(false);
  }, [gifts]);

  useEffect(() => {
    rebuildPreviewRef.current?.();
    updateCameraFramingRef.current?.();
  }, [previewGift, framingMode, editorFocus]);

  // Trigger dramatic drop-in cascade whenever entering any friend's or user's tree
  useEffect(() => {
    const isEnteringTree = treeKey.startsWith('tree:');
    triggerTreeEntranceRef.current?.(isEnteringTree);
  }, [treeKey]);

  const theme = ENVIRONMENT_THEMES[config.environment] ?? ENVIRONMENT_THEMES.studio;

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden"
      style={{ backgroundColor: theme.bgHex }}
      data-testid="tree-canvas-container"
      data-style={config.style}
      data-topper={config.topper}
      data-focus={editorFocus}
      data-environment={config.environment}
      data-weather={config.weather}
      data-gifts-count={gifts.length}
      data-visible-3d-gifts={Math.min(gifts.length, MAX_VISIBLE_3D_GIFTS)}
      data-social-count={Object.keys(config.socialLinks ?? {}).length}
    >
      <div ref={mountRef} className="h-full w-full" />
      {contextLost && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center bg-[#ECECE7]/90 text-sm text-[#17211B]">
          Restaurando escena 3D...
        </div>
      )}
    </div>
  );
}
