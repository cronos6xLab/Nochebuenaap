import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ENVIRONMENT_THEMES,
  type GiftDraft,
  type GiftRecord,
  type TreeConfig,
} from '../types/tree';
import { computeGiftPlacement } from '../utils/treeLogic';
import { buildGiftMesh } from './giftBuilder';
import { buildTreeAssembly, type BuiltTreeRig } from './treeBuilder';
import { disposeCachedTextures, getSnowflakeTexture } from './textures';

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
        // Cached textures are managed centrally; dispose material only
        m.dispose();
      }
    }
  });
}

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _mouse = new THREE.Vector2();
const _targetCameraPos = new THREE.Vector3();
const _targetControlsTarget = new THREE.Vector3();

export function TreeSceneCanvas({
  treeKey = 'landing',
  config,
  gifts,
  previewGift,
  framingMode,
  editorFocus = 'full',
  captureRef,
  onGiftClick,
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

  configRef.current = config;
  giftsRef.current = gifts;
  previewGiftRef.current = previewGift;
  framingModeRef.current = framingMode;
  editorFocusRef.current = editorFocus;
  capturePropRef.current = captureRef;
  onGiftClickRef.current = onGiftClick;

  // Imperative rebuild hooks set by the single mount useEffect
  const rebuildTreeRef = useRef<(() => void) | null>(null);
  const rebuildGiftsRef = useRef<(() => void) | null>(null);
  const rebuildPreviewRef = useRef<(() => void) | null>(null);
  const applyEnvironmentRef = useRef<(() => void) | null>(null);
  const applyWeatherRef = useRef<(() => void) | null>(null);
  const updateCameraFramingRef = useRef<(() => void) | null>(null);
  const resetTurntableRef = useRef<(() => void) | null>(null);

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

    // Procedural Studio Environment Reflection (mandatory on all devices)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80);
    camera.position.set(0, 2.55, 11.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.6;
    controls.maxDistance = 22.0;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 1.98, 0);
    controls.update();

    // 3-Point Studio Lighting Rig + Tree Fairy PointLight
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

    const treeGlowLight = new THREE.PointLight(0xffd27d, 0.9, 8.5, 1.7);
    treeGlowLight.position.set(0, 2.2, 0.8);
    scene.add(treeGlowLight);

    // Night Sky Starfield Dome (visible in night & aurora themes)
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.15 + Math.random() * 0.85);
      const r = 18 + Math.random() * 10;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) + 1.5;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff8e7,
      size: 0.14,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Aurora decorative glow ribbons (visible in aurora theme)
    const auroraMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const auroraArc = new THREE.Mesh(
      new THREE.CylinderGeometry(14, 15, 5.5, 40, 1, true, Math.PI * 0.72, Math.PI * 0.56),
      auroraMat
    );
    auroraArc.position.set(0, 5.6, -2);
    scene.add(auroraArc);

    // Groups for dynamic scene sections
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
    let hoveredGiftId: string | null = null;
    let userControllingCamera = false;
    let cameraLerpActive = false;

    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverRaycast = 0;

    let frameId = 0;
    let disposed = false;

    const syncCameraTargets = () => {
      const isNarrow = (container.clientWidth || window.innerWidth) < 768;
      const mode = framingModeRef.current;
      const focus = editorFocusRef.current;
      const hasPreview = Boolean(previewGiftRef.current);

      if (mode === 'sheet') {
        if (hasPreview) {
          // Focus prominently on the floating gift preview above the gift composer sheet
          _targetControlsTarget.set(0, isNarrow ? 0.12 : 0.3, 0);
          _targetCameraPos.set(0, 2.35, isNarrow ? 14.4 : 13.4);
        } else if (focus === 'topper') {
          // Zoom smoothly onto the sculpted topper crown
          _targetControlsTarget.set(0, isNarrow ? 2.25 : 2.55, 0);
          _targetCameraPos.set(0, isNarrow ? 3.25 : 3.4, isNarrow ? 8.8 : 7.6);
        } else if (focus === 'lights') {
          // Zoom smoothly onto the mid-body foliage, glowing lights, and ornaments
          _targetControlsTarget.set(0, isNarrow ? 0.95 : 1.25, 0);
          _targetCameraPos.set(0, isNarrow ? 2.25 : 2.35, isNarrow ? 10.8 : 9.6);
        } else if (focus === 'base') {
          // Zoom smoothly down onto the pedestal texture and trunk base
          _targetControlsTarget.set(0, isNarrow ? -0.68 : -0.4, 0);
          _targetCameraPos.set(0, isNarrow ? 1.7 : 1.85, isNarrow ? 11.4 : 10.0);
        } else {
          // Pulled slightly further back so the full tree, pedestal, gifts, and weather shine cleanly above the drawer
          _targetControlsTarget.set(0, isNarrow ? -0.18 : 0.05, 0);
          _targetCameraPos.set(0, 2.45, isNarrow ? 17.6 : 16.4);
        }
      } else if (mode === 'tree') {
        // Elevate tree & front pedestal clearly above the bottom tree info card on both desktop and mobile
        _targetControlsTarget.set(0, isNarrow ? 0.12 : 0.42, 0);
        _targetCameraPos.set(0, isNarrow ? 2.75 : 2.85, isNarrow ? 15.6 : 13.6);
      } else {
        // Landing hero framing: full tree + pedestal centered between headline and CTA cluster
        _targetControlsTarget.set(0, isNarrow ? 1.96 : 1.92, 0);
        _targetCameraPos.set(0, isNarrow ? 2.5 : 2.55, isNarrow ? 13.0 : 12.2);
      }
      cameraLerpActive = true;
    };

    const applyEnvironment = () => {
      const theme = ENVIRONMENT_THEMES[configRef.current.environment] ?? ENVIRONMENT_THEMES.studio;
      const bgColor = new THREE.Color(theme.bgHex);
      scene.background = bgColor;
      scene.fog = new THREE.FogExp2(theme.horizonHex, theme.isDark ? 0.022 : 0.015);

      hemiLight.color.set(theme.hemiSkyHex);
      hemiLight.groundColor.set(theme.hemiGroundHex);
      hemiLight.intensity = theme.hemiIntensity;

      keyLight.color.set(theme.keyHex);
      keyLight.intensity = theme.keyIntensity;

      rimLight.color.set(theme.rimHex);
      rimLight.intensity = theme.rimIntensity;

      scene.environmentIntensity = theme.envIntensity;

      starField.visible = theme.showStars;
      auroraArc.visible = configRef.current.environment === 'aurora';

      // Boost warm tree fairy glow at night / aurora / cabin
      const hasLights = configRef.current.lights !== 'none';
      if (!hasLights) {
        treeGlowLight.intensity = 0;
      } else {
        const lightColor =
          configRef.current.lights === 'ice'
            ? 0x93c5fd
            : configRef.current.lights === 'multicolor'
              ? 0xffd6a5
              : 0xffcf77;
        treeGlowLight.color.set(lightColor);
        treeGlowLight.intensity = theme.isDark ? 2.6 : 0.75;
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
      rebuildGifts();
      rebuildPreview();
    };

    const rebuildGifts = () => {
      while (giftsHolder.children.length > 0) {
        const child = giftsHolder.children[0];
        giftsHolder.remove(child);
        disposeObject3D(child);
      }
      giftGroups = [];

      const pedestalY = currentTreeRig?.pedestalTopY ?? 0.24;
      const list = giftsRef.current;
      list.forEach((gift, index) => {
        const placement = computeGiftPlacement(index, list.length, configRef.current.style);
        const meshGroup = buildGiftMesh(
          gift,
          configRef.current.style,
          isSoftwareGl,
          maxAnisotropy,
          true
        );
        meshGroup.position.set(placement.x, pedestalY + 0.004, placement.z);
        meshGroup.rotation.y = placement.rotationY;
        meshGroup.scale.setScalar(placement.scale);
        meshGroup.userData.baseY = pedestalY + 0.004;
        meshGroup.userData.baseScale = placement.scale;
        giftsHolder.add(meshGroup);
        giftGroups.push(meshGroup);
      });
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
    resetTurntableRef.current = () => {
      treeHolder.rotation.y = 0;
      giftsHolder.rotation.y = 0;
      syncCameraTargets();
    };

    const captureSnapshot = (): string | null => {
      if (disposed) return null;
      const savedPos = camera.position.clone();
      const savedTarget = controls.target.clone();
      const savedTreeRot = treeHolder.rotation.y;
      const savedGiftsRot = giftsHolder.rotation.y;
      try {
        treeHolder.rotation.y = 0;
        giftsHolder.rotation.y = 0;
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
    // Snap initial camera cleanly on mount without abrupt jump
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

    // Raycasting for gift inspection / unwrapping
    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (previewGiftRef.current || giftGroups.length === 0) {
        if (hoveredGiftId) {
          hoveredGiftId = null;
          renderer.domElement.style.cursor = 'grab';
        }
        return;
      }
      const now = performance.now();
      if (now - lastHoverRaycast < 65) return;
      lastHoverRaycast = now;

      updatePointer(e);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(giftGroups, true);
      if (hits.length > 0 && hits[0].object.userData.giftId) {
        hoveredGiftId = String(hits[0].object.userData.giftId);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        hoveredGiftId = null;
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 7) return; // User orbited camera rather than clicking
      if (previewGiftRef.current || !onGiftClickRef.current || giftGroups.length === 0) return;

      updatePointer(e);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(giftGroups, true);
      if (hits.length > 0 && hits[0].object.userData.giftId) {
        const clickedId = String(hits[0].object.userData.giftId);
        const found = giftsRef.current.find((g) => g.id === clickedId);
        if (found) {
          onGiftClickRef.current(found);
        }
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // WebGL Context Loss safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Resize observer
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

    // Software-WebGL-safe afterDraw pacing (never starves CPU / headless screenshots)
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
    let elapsed = 0;

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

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
        const rotSpeed = 0.085 * dt;
        treeHolder.rotation.y += rotSpeed;
        giftsHolder.rotation.y += rotSpeed;
      }

      // Subtle topper shimmer rotation & fairy light twinkle
      if (currentTreeRig) {
        currentTreeRig.topperGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.16;
        const bulbs = currentTreeRig.bulbMeshes;
        for (let i = 0; i < bulbs.length; i++) {
          const mat = bulbs[i].material as THREE.MeshStandardMaterial;
          const phase = (bulbs[i].userData.phase as number) || 0;
          const base = (bulbs[i].userData.baseEmissive as number) || 1.5;
          mat.emissiveIntensity = base * (0.78 + 0.28 * Math.sin(elapsed * 2.4 + phase));
        }
      }

      // Hover lift feedback on gift boxes
      for (let i = 0; i < giftGroups.length; i++) {
        const g = giftGroups[i];
        const isHovered = g.userData.giftId === hoveredGiftId;
        const baseY = (g.userData.baseY as number) || 0.244;
        const targetY = isHovered ? baseY + 0.09 : baseY;
        g.position.y = THREE.MathUtils.damp(g.position.y, targetY, 10, dt);
      }

      // Live floating preview gift animation (slight tilt catches glossy specular sheen clearly)
      if (previewHolder.children.length > 0) {
        const previewObj = previewHolder.children[0];
        previewObj.rotation.y = 0.42 + elapsed * 0.65;
        previewObj.rotation.x = 0.16;
        previewObj.rotation.z = -0.05;
        previewObj.position.y = 1.68 + Math.sin(elapsed * 2.1) * 0.065;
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
          arr[idx] += Math.sin(elapsed * 0.9 + particleDrift[i]) * (w === 'blizzard' ? 0.65 : 0.22) * dt;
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

      // Subtle aurora wave shimmer
      if (auroraArc.visible) {
        auroraMat.opacity = 0.11 + Math.sin(elapsed * 0.8) * 0.04;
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
  ]);

  useEffect(() => {
    applyEnvironmentRef.current?.();
  }, [config.environment, config.lights]);

  useEffect(() => {
    applyWeatherRef.current?.();
  }, [config.weather]);

  useEffect(() => {
    rebuildGiftsRef.current?.();
  }, [gifts]);

  useEffect(() => {
    rebuildPreviewRef.current?.();
    updateCameraFramingRef.current?.();
  }, [previewGift, framingMode, editorFocus]);

  useEffect(() => {
    resetTurntableRef.current?.();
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
