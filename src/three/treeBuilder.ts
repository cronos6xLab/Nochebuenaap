import * as THREE from 'three';
import {
  getSwatchHex,
  LIGHT_OPTIONS,
  ORNAMENT_OPTIONS,
  TREE_COLORS,
  type BaseStyleId,
  type TopperId,
  type TreeConfig,
} from '../types/tree';
import {
  getContactShadowTexture,
  getMinecraftPixelTexture,
  getPedestalTexture,
} from './textures';

export interface BuiltTreeRig {
  group: THREE.Group;
  bulbMeshes: THREE.Mesh[];
  topperGroup: THREE.Group;
  pedestalTopY: number;
}

const PEDESTAL_HEIGHT = 0.24;

function buildTopperShapeMesh(
  topper: TopperId,
  isMinecraft: boolean,
  isSoftwareGl: boolean
): THREE.Group {
  const topperGroup = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D5A645'),
    roughness: isMinecraft ? 0.38 : 0.2,
    metalness: isMinecraft ? 0.45 : 0.82,
    clearcoat: isMinecraft ? 0.1 : 0.65,
    emissive: new THREE.Color('#422F0A'),
    emissiveIntensity: 0.25,
    envMapIntensity: 1.35,
  });

  // Tiny brass finial stem
  const stem = new THREE.Mesh(
    isMinecraft
      ? new THREE.BoxGeometry(0.08, 0.16, 0.08)
      : new THREE.CylinderGeometry(0.025, 0.032, 0.14, 12),
    goldMat
  );
  stem.position.y = 0.06;
  topperGroup.add(stem);

  if (isMinecraft) {
    const unit = 0.095;
    const voxelGeo = new THREE.BoxGeometry(unit, unit, unit);
    let coords: [number, number, number][] = [];

    if (topper === 'star') {
      coords = [
        [0, 2, 0],
        [0, 3, 0],
        [-1, 2, 0],
        [1, 2, 0],
        [-2, 2, 0],
        [2, 2, 0],
        [0, 1, 0],
        [-1, 1, 0],
        [1, 1, 0],
        [-1, 0, 0],
        [1, 0, 0],
        [0, 4, 0],
      ];
    } else if (topper === 'diamond') {
      coords = [
        [0, 0, 0],
        [0, 1, 0],
        [-1, 1, 0],
        [1, 1, 0],
        [0, 1, -1],
        [0, 1, 1],
        [0, 2, 0],
        [-1, 2, 0],
        [1, 2, 0],
        [0, 2, -1],
        [0, 2, 1],
        [0, 3, 0],
        [0, 4, 0],
      ];
    } else if (topper === 'heart') {
      coords = [
        [0, 0, 0],
        [-1, 1, 0],
        [0, 1, 0],
        [1, 1, 0],
        [-2, 2, 0],
        [-1, 2, 0],
        [0, 2, 0],
        [1, 2, 0],
        [2, 2, 0],
        [-1, 3, 0],
        [1, 3, 0],
      ];
    } else if (topper === 'moon') {
      coords = [
        [0, 0, 0],
        [1, 0, 0],
        [-1, 1, 0],
        [-1, 2, 0],
        [-1, 3, 0],
        [0, 4, 0],
        [1, 4, 0],
      ];
    } else {
      // flower
      coords = [
        [0, 2, 0],
        [0, 3, 0],
        [0, 1, 0],
        [-1, 2, 0],
        [1, 2, 0],
        [-1, 3, 0],
        [1, 3, 0],
        [-1, 1, 0],
        [1, 1, 0],
      ];
    }

    for (const [vx, vy, vz] of coords) {
      const m = new THREE.Mesh(voxelGeo, goldMat);
      m.position.set(vx * unit, 0.14 + vy * unit, vz * unit);
      m.castShadow = !isSoftwareGl;
      topperGroup.add(m);
    }
    return topperGroup;
  }

  // Smooth sculpted ceramic/brass toppers
  if (topper === 'diamond') {
    // Signature faceted diamond rombo matching the reference screenshots
    const geo = new THREE.OctahedronGeometry(0.195, 0);
    const mesh = new THREE.Mesh(geo, goldMat);
    mesh.scale.set(0.76, 1.4, 0.76);
    mesh.position.y = 0.29;
    mesh.castShadow = !isSoftwareGl;
    topperGroup.add(mesh);
  } else if (topper === 'star') {
    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.24;
    const innerR = 0.11;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.085,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.022,
      bevelSegments: 3,
    });
    geo.center();
    const mesh = new THREE.Mesh(geo, goldMat);
    mesh.position.y = 0.29;
    mesh.castShadow = !isSoftwareGl;
    topperGroup.add(mesh);
  } else if (topper === 'heart') {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.18);
    shape.bezierCurveTo(-0.24, -0.02, -0.26, 0.22, -0.11, 0.24);
    shape.bezierCurveTo(-0.02, 0.25, 0, 0.16, 0, 0.14);
    shape.bezierCurveTo(0, 0.16, 0.02, 0.25, 0.11, 0.24);
    shape.bezierCurveTo(0.26, 0.22, 0.24, -0.02, 0, -0.18);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.022,
      bevelSegments: 3,
    });
    geo.center();
    const mesh = new THREE.Mesh(geo, goldMat);
    mesh.position.y = 0.3;
    mesh.castShadow = !isSoftwareGl;
    topperGroup.add(mesh);
  } else if (topper === 'moon') {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 0.23, 0.55, Math.PI * 2 - 0.55, false);
    shape.absarc(0.11, 0.02, 0.18, Math.PI * 2 - 0.72, 0.72, true);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.018,
      bevelSegments: 3,
    });
    geo.center();
    const mesh = new THREE.Mesh(geo, goldMat);
    mesh.position.y = 0.32;
    mesh.rotation.z = 0.2;
    mesh.castShadow = !isSoftwareGl;
    topperGroup.add(mesh);
  } else {
    // 5-petal sculptural blossom
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 14), goldMat);
    center.position.y = 0.31;
    topperGroup.add(center);
    const petalGeo = new THREE.SphereGeometry(0.085, 14, 12);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, goldMat);
      petal.position.set(Math.cos(a) * 0.12, 0.31 + Math.sin(a) * 0.12, 0);
      petal.scale.set(1.15, 0.85, 0.55);
      petal.rotation.z = a;
      petal.castShadow = !isSoftwareGl;
      topperGroup.add(petal);
    }
  }

  return topperGroup;
}

function buildPedestal(
  baseStyle: BaseStyleId,
  isSoftwareGl: boolean,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();
  const enableShadows = !isSoftwareGl;

  if (baseStyle === 'minecraft') {
    // Multi-layered voxel island platform
    const topTex = getPedestalTexture('minecraft', maxAnisotropy).map;
    const sideTex = getMinecraftPixelTexture('snowGrassSide', '#5C963E');
    const dirtTex = getMinecraftPixelTexture('dirt', '#7A5437');

    const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.88, metalness: 0.02 });
    const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.9, metalness: 0.02 });
    const dirtMat = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.94, metalness: 0.0 });

    const blockSize = 0.56;
    const gridR = 4;
    const blockGeo = new THREE.BoxGeometry(blockSize, PEDESTAL_HEIGHT, blockSize);
    const mats = [sideMat, sideMat, topMat, dirtMat, sideMat, sideMat];

    for (let gx = -gridR; gx <= gridR; gx++) {
      for (let gz = -gridR; gz <= gridR; gz++) {
        // Rounded square silhouette (knock off extreme corners)
        if (Math.abs(gx) === gridR && Math.abs(gz) === gridR) continue;
        const block = new THREE.Mesh(blockGeo, mats);
        block.position.set(gx * blockSize, PEDESTAL_HEIGHT / 2, gz * blockSize);
        block.receiveShadow = enableShadows;
        block.castShadow = enableShadows;
        group.add(block);
      }
    }

    // Subtle second lower stone/dirt tier for floating-island depth
    const underGeo = new THREE.BoxGeometry(blockSize * 6.8, 0.14, blockSize * 6.8);
    const underMesh = new THREE.Mesh(underGeo, dirtMat);
    underMesh.position.y = -0.07;
    group.add(underMesh);
  } else {
    // Sculptural thick round studio turntable disc matching the reference screenshots
    const { map, bumpMap } = getPedestalTexture(baseStyle, maxAnisotropy);
    const isMarble = baseStyle === 'marble';
    const isSnow = baseStyle === 'snow';
    const isWood = baseStyle === 'wood';

    const discMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map,
      bumpMap,
      bumpScale: isSnow ? 0.02 : isWood ? 0.014 : 0.008,
      roughness: isMarble ? 0.24 : isSnow ? 0.72 : isWood ? 0.58 : 0.48,
      metalness: isMarble ? 0.12 : 0.02,
      clearcoat: isMarble ? 0.65 : isWood ? 0.2 : 0.12,
      clearcoatRoughness: 0.25,
    });

    const radius = 2.48;
    const discGeo = new THREE.CylinderGeometry(radius, radius * 0.992, PEDESTAL_HEIGHT, 64);
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.y = PEDESTAL_HEIGHT / 2;
    disc.receiveShadow = enableShadows;
    disc.castShadow = enableShadows;
    group.add(disc);

    // Subtle beveled rim ring around the top edge for tactile finish
    const rimGeo = new THREE.TorusGeometry(radius - 0.015, 0.018, 12, 64);
    const rim = new THREE.Mesh(rimGeo, discMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = PEDESTAL_HEIGHT - 0.012;
    group.add(rim);
  }

  // Soft studio ground shadow underneath the pedestal
  const floorShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 6.6),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.y = -0.02;
  group.add(floorShadow);

  return group;
}

/**
 * Builds the glazed ceramic lathe-turned tiered tree matching the Abeto reference screenshots.
 */
function buildCeramicTree(
  config: TreeConfig,
  isSoftwareGl: boolean
): { treeGroup: THREE.Group; bulbMeshes: THREE.Mesh[]; topY: number } {
  const treeGroup = new THREE.Group();
  const bulbMeshes: THREE.Mesh[] = [];
  const enableShadows = !isSoftwareGl;

  const glazeHex = getSwatchHex(TREE_COLORS, config.treeColor, '#284A3A');
  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(glazeHex),
    roughness: 0.17,
    metalness: 0.03,
    clearcoat: 0.92,
    clearcoatRoughness: 0.11,
    envMapIntensity: 1.15,
  });

  // Turned dark walnut trunk
  const trunkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3B261C'),
    roughness: 0.72,
    metalness: 0.02,
  });
  const trunkH = 0.58;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.185, trunkH, 20), trunkMat);
  trunk.position.y = trunkH / 2;
  trunk.castShadow = enableShadows;
  trunk.receiveShadow = enableShadows;
  treeGroup.add(trunk);

  // Soft contact shadow directly beneath the trunk on the pedestal
  const trunkShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  trunkShadow.rotation.x = -Math.PI / 2;
  trunkShadow.position.y = 0.012;
  treeGroup.add(trunkShadow);

  // 8 concentric glazed ceramic skirts (LatheGeometry with plump rounded bottom lip)
  const tierCount = 8;
  const baseY = 0.36;
  const tierStepY = 0.345;
  const tierSpecs: { y: number; bottomR: number; topR: number; h: number }[] = [];

  for (let i = 0; i < tierCount; i++) {
    const t = i / (tierCount - 1);
    const bottomR = THREE.MathUtils.lerp(1.22, 0.3, Math.pow(t, 0.92));
    const topR = i === tierCount - 1 ? 0.14 : bottomR * 0.74;
    const h = i === tierCount - 1 ? 0.36 : 0.44;
    const y = baseY + i * tierStepY;

    tierSpecs.push({ y, bottomR, topR, h });

    // Smooth sculptural ceramic bell-skirt cross-section (strictly bottom-to-top for outward CCW normals)
    const points: THREE.Vector2[] = [
      new THREE.Vector2(0.02, 0.025),
      new THREE.Vector2(bottomR * 0.72, 0.02),
      new THREE.Vector2(bottomR * 0.94, 0.0),
      new THREE.Vector2(bottomR, h * 0.075),
      new THREE.Vector2(bottomR * 0.985, h * 0.17),
      new THREE.Vector2(THREE.MathUtils.lerp(bottomR, topR, 0.45), h * 0.54),
      new THREE.Vector2(topR, h * 0.96),
      new THREE.Vector2(Math.max(0.03, topR * 0.72), h),
      new THREE.Vector2(0.02, h),
    ];

    const latheGeo = new THREE.LatheGeometry(points, isSoftwareGl ? 32 : 48);
    latheGeo.computeVertexNormals();
    const tierMesh = new THREE.Mesh(latheGeo, ceramicMat);
    tierMesh.position.y = y;
    tierMesh.castShadow = enableShadows;
    tierMesh.receiveShadow = enableShadows;
    treeGroup.add(tierMesh);
  }

  // Smooth rounded cap at the very top tier
  const topTier = tierSpecs[tierSpecs.length - 1];
  const topY = topTier.y + topTier.h;
  const capMesh = new THREE.Mesh(
    new THREE.SphereGeometry(topTier.topR * 1.12, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    ceramicMat
  );
  capMesh.position.y = topY - 0.04;
  treeGroup.add(capMesh);

  // Spiral fairy light garland + glowing bulbs
  const lightOption = LIGHT_OPTIONS.find((l) => l.id === config.lights);
  if (lightOption && lightOption.colors.length > 0) {
    const spiralPoints: THREE.Vector3[] = [];
    const totalTurns = 4.65;
    const samples = 130;
    for (let s = 0; s <= samples; s++) {
      const u = s / samples;
      const angle = u * Math.PI * 2 * totalTurns;
      const y = THREE.MathUtils.lerp(baseY + 0.06, topY - 0.12, u);
      const r = THREE.MathUtils.lerp(1.24, 0.25, Math.pow(u, 0.92));
      spiralPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }

    const curve = new THREE.CatmullRomCurve3(spiralPoints);
    const wireGeo = new THREE.TubeGeometry(curve, isSoftwareGl ? 72 : 110, 0.011, 6, false);
    const wireMat = new THREE.MeshStandardMaterial({
      color: 0x262925,
      roughness: 0.7,
      metalness: 0.2,
    });
    treeGroup.add(new THREE.Mesh(wireGeo, wireMat));

    const bulbGeo = new THREE.SphereGeometry(0.036, 10, 8);
    const bulbCount = 54;
    for (let b = 0; b < bulbCount; b++) {
      const u = (b + 0.5) / bulbCount;
      const pos = curve.getPointAt(u);
      const cHex = lightOption.colors[b % lightOption.colors.length];
      const bulbMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(cHex),
        emissive: new THREE.Color(cHex),
        emissiveIntensity: 1.55,
        roughness: 0.18,
      });
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.copy(pos);
      bulb.userData.phase = b * 0.67;
      bulb.userData.baseEmissive = 1.55;
      treeGroup.add(bulb);
      bulbMeshes.push(bulb);
    }
  }

  // Glossy ceramic spherical ornaments hanging from tier lips
  const ornOption = ORNAMENT_OPTIONS.find((o) => o.id === config.ornaments);
  if (ornOption && ornOption.palette.length > 0) {
    const ornGeo = new THREE.SphereGeometry(0.088, 16, 14);
    const capGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.03, 10);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xc9a14a,
      roughness: 0.25,
      metalness: 0.85,
    });

    const ornamentMatCache = ornOption.palette.map(
      (hex) =>
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(hex),
          roughness: 0.14,
          metalness: config.ornaments === 'gold' ? 0.65 : 0.08,
          clearcoat: 0.95,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.25,
        })
    );

    let ornIdx = 0;
    for (let i = 0; i < tierCount - 1; i++) {
      const tier = tierSpecs[i];
      const countOnTier = Math.max(3, Math.round(7 - i * 0.72));
      for (let k = 0; k < countOnTier; k++) {
        const angle = (k / countOnTier) * Math.PI * 2 + i * 0.78;
        const r = tier.bottomR + 0.018;
        const ox = Math.cos(angle) * r;
        const oz = Math.sin(angle) * r;
        const oy = tier.y + 0.015;

        const orb = new THREE.Mesh(ornGeo, ornamentMatCache[ornIdx % ornamentMatCache.length]);
        orb.position.set(ox, oy, oz);
        orb.scale.setScalar(i >= 5 ? 0.84 : 1.0);
        orb.castShadow = enableShadows;
        treeGroup.add(orb);

        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(ox, oy + 0.088 * (i >= 5 ? 0.84 : 1.0), oz);
        treeGroup.add(cap);

        ornIdx++;
      }
    }
  }

  return { treeGroup, bulbMeshes, topY };
}

/**
 * Builds an authentic voxel Minecraft-style Christmas tree with crisp pixel-art cubes,
 * oak bark trunk, glowing voxel light blocks, and blocky ornaments.
 */
function buildMinecraftTree(
  config: TreeConfig,
  isSoftwareGl: boolean
): { treeGroup: THREE.Group; bulbMeshes: THREE.Mesh[]; topY: number } {
  const treeGroup = new THREE.Group();
  const bulbMeshes: THREE.Mesh[] = [];
  const enableShadows = !isSoftwareGl;

  const v = 0.25; // Voxel cube unit
  const glazeHex = getSwatchHex(TREE_COLORS, config.treeColor, '#284A3A');

  const leafTex = getMinecraftPixelTexture('leaves', glazeHex);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leafTex,
    roughness: 0.88,
    metalness: 0.02,
  });

  const barkTex = getMinecraftPixelTexture('bark', '#593E27');
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: barkTex,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Oak log trunk (2x2 voxels, 3 layers tall)
  const cubeGeo = new THREE.BoxGeometry(v, v, v);
  for (let y = 0; y < 3; y++) {
    for (const dx of [-0.5, 0.5]) {
      for (const dz of [-0.5, 0.5]) {
        const log = new THREE.Mesh(cubeGeo, barkMat);
        log.position.set(dx * v, (y + 0.5) * v, dz * v);
        log.castShadow = enableShadows;
        log.receiveShadow = enableShadows;
        treeGroup.add(log);
      }
    }
  }

  // Stepped voxel foliage layers (11 crisp voxel rows tapering from radius 5 to tip)
  const layerRadii = [5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 0];
  const startLayerY = 2;

  const lightOption = LIGHT_OPTIONS.find((l) => l.id === config.lights);
  const ornOption = ORNAMENT_OPTIONS.find((o) => o.id === config.ornaments);

  const leafPositions: THREE.Vector3[] = [];
  const edgePositions: { x: number; y: number; z: number; layer: number }[] = [];

  for (let li = 0; li < layerRadii.length; li++) {
    const rad = layerRadii[li];
    const vy = (startLayerY + li + 0.5) * v;

    for (let gx = -rad; gx <= rad; gx++) {
      for (let gz = -rad; gz <= rad; gz++) {
        const dist = Math.abs(gx) + Math.abs(gz);
        // Classic Minecraft spruce corner cut-offs for recognizable pine silhouette
        const maxManhattan = rad === 0 ? 0 : rad * 2 - (rad >= 3 ? 2 : 1);
        if (dist > maxManhattan) continue;

        // Skip hollow interior blocks on wide layers for lower triangle count
        const isEdge =
          Math.abs(gx) === rad ||
          Math.abs(gz) === rad ||
          dist >= maxManhattan - 1 ||
          li === layerRadii.length - 1;
        if (!isEdge && li > 0 && li < layerRadii.length - 1) continue;

        leafPositions.push(new THREE.Vector3(gx * v, vy, gz * v));
        if (isEdge && rad >= 1 && li < layerRadii.length - 1) {
          edgePositions.push({ x: gx, y: li, z: gz, layer: li });
        }
      }
    }
  }

  // Use InstancedMesh for all foliage voxels with subtle per-block shade variation
  const leafInstanced = new THREE.InstancedMesh(cubeGeo, leafMat, leafPositions.length);
  leafInstanced.castShadow = enableShadows;
  leafInstanced.receiveShadow = enableShadows;
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  leafPositions.forEach((pos, idx) => {
    dummy.position.copy(pos);
    dummy.updateMatrix();
    leafInstanced.setMatrixAt(idx, dummy.matrix);
    const shade = 0.9 + ((idx * 17) % 10) * 0.02;
    tintColor.setRGB(shade, shade, shade);
    leafInstanced.setColorAt(idx, tintColor);
  });
  leafInstanced.instanceMatrix.needsUpdate = true;
  if (leafInstanced.instanceColor) leafInstanced.instanceColor.needsUpdate = true;
  leafInstanced.computeBoundingSphere();
  treeGroup.add(leafInstanced);

  // Voxel glowing fairy lights (small bright cubes tucked along outer edges)
  if (lightOption && lightOption.colors.length > 0) {
    const miniLightGeo = new THREE.BoxGeometry(v * 0.34, v * 0.34, v * 0.34);
    let lightIdx = 0;
    for (let i = 0; i < edgePositions.length; i += 4) {
      const ep = edgePositions[i];
      const cHex = lightOption.colors[lightIdx % lightOption.colors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(cHex),
        emissive: new THREE.Color(cHex),
        emissiveIntensity: 1.7,
        roughness: 0.25,
      });
      const bulb = new THREE.Mesh(miniLightGeo, mat);
      const outX = ep.x === 0 ? 0 : Math.sign(ep.x) * v * 0.52;
      const outZ = ep.z === 0 ? 0 : Math.sign(ep.z) * v * 0.52;
      bulb.position.set(ep.x * v + outX, (startLayerY + ep.y + 0.5) * v, ep.z * v + outZ);
      bulb.userData.phase = lightIdx * 0.8;
      bulb.userData.baseEmissive = 1.7;
      treeGroup.add(bulb);
      bulbMeshes.push(bulb);
      lightIdx++;
    }
  }

  // Voxel ornaments (crisp hanging blocks along tier rims)
  if (ornOption && ornOption.palette.length > 0) {
    const ornGeo = new THREE.BoxGeometry(v * 0.52, v * 0.52, v * 0.52);
    const mats = ornOption.palette.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(hex),
          roughness: 0.32,
          metalness: config.ornaments === 'gold' ? 0.55 : 0.12,
        })
    );
    let oIdx = 0;
    for (let i = 2; i < edgePositions.length; i += 6) {
      const ep = edgePositions[i];
      if (ep.layer % 2 !== 0) continue;
      const orn = new THREE.Mesh(ornGeo, mats[oIdx % mats.length]);
      const outX = ep.x === 0 ? 0 : Math.sign(ep.x) * v * 0.56;
      const outZ = ep.z === 0 ? 0 : Math.sign(ep.z) * v * 0.56;
      orn.position.set(ep.x * v + outX, (startLayerY + ep.y + 0.35) * v, ep.z * v + outZ);
      orn.castShadow = enableShadows;
      treeGroup.add(orn);
      oIdx++;
    }
  }

  const topY = (startLayerY + layerRadii.length) * v;
  return { treeGroup, bulbMeshes, topY };
}

export function buildTreeAssembly(
  config: TreeConfig,
  isSoftwareGl: boolean,
  maxAnisotropy = 4
): BuiltTreeRig {
  const root = new THREE.Group();
  root.name = 'nochebuena_tree_root';

  const pedestal = buildPedestal(config.baseStyle, isSoftwareGl, maxAnisotropy);
  root.add(pedestal);

  const isMinecraft = config.style === 'minecraft';
  const built = isMinecraft
    ? buildMinecraftTree(config, isSoftwareGl)
    : buildCeramicTree(config, isSoftwareGl);

  built.treeGroup.position.y = PEDESTAL_HEIGHT;
  root.add(built.treeGroup);

  const topperGroup = buildTopperShapeMesh(config.topper, isMinecraft, isSoftwareGl);
  topperGroup.position.y = PEDESTAL_HEIGHT + built.topY - 0.04;
  root.add(topperGroup);

  return {
    group: root,
    bulbMeshes: built.bulbMeshes,
    topperGroup,
    pedestalTopY: PEDESTAL_HEIGHT,
  };
}
