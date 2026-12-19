import * as THREE from 'three';
import {
  BOX_COLORS,
  getSwatchHex,
  RIBBON_COLORS,
  type BoxColorId,
  type GiftBowStyleId,
  type GiftFinishId,
  type GiftShapeId,
  type RibbonColorId,
  type TreeStyle,
} from '../types/tree';
import {
  getContactShadowTexture,
  getGiftPatternTexture,
  getGiftTagTexture,
  getMinecraftPixelTexture,
} from './textures';

export interface GiftVisualSpec {
  id: string;
  shape: GiftShapeId;
  finish: GiftFinishId;
  boxColor: BoxColorId;
  ribbonColor: RibbonColorId;
  bowStyle?: GiftBowStyleId;
}

/**
 * Scales BoxGeometry UVs proportionally to each face's physical world dimensions
 * so patterned wrapping papers (snowflakes, plaid, dots, stars, stripes, trees)
 * never stretch or squash on tall, flat, lid, or gift-bag faces.
 */
function applyUniformBoxUVs(
  geo: THREE.BoxGeometry,
  width: number,
  height: number,
  depth: number,
  tileWorldSize = 0.48
): void {
  const uv = geo.attributes.uv;
  if (!uv || uv.count !== 24) return;

  // BoxGeometry face order: +X (d×h), -X (d×h), +Y (w×d), -Y (w×d), +Z (w×h), -Z (w×h)
  const faceDims: [number, number][] = [
    [depth, height],
    [depth, height],
    [width, depth],
    [width, depth],
    [width, height],
    [width, height],
  ];

  for (let f = 0; f < 6; f++) {
    const [fw, fh] = faceDims[f];
    const scaleU = fw / tileWorldSize;
    const scaleV = fh / tileWorldSize;
    for (let k = 0; k < 4; k++) {
      const idx = f * 4 + k;
      const u = uv.getX(idx);
      const v = uv.getY(idx);
      uv.setXY(idx, 0.5 + (u - 0.5) * scaleU, 0.5 + (v - 0.5) * scaleV);
    }
  }
  uv.needsUpdate = true;
}

/**
 * Projects uniform world-scale UVs onto CylinderGeometry (hatbox & hexagonal prism)
 * so side wrapping matches physical circumference × height and top/bottom caps
 * map cleanly in planar (x, z) coordinates without radial stretching.
 */
function applyUniformCylinderUVs(
  geo: THREE.CylinderGeometry,
  radius: number,
  height: number,
  radialSegments: number,
  tileWorldSize = 0.48
): void {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return;

  const perimeter =
    radialSegments <= 8
      ? radialSegments * (2 * radius * Math.sin(Math.PI / radialSegments))
      : 2 * Math.PI * radius;

  const scaleU = perimeter / tileWorldSize;
  const scaleV = height / tileWorldSize;

  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    if (Math.abs(ny) < 0.5) {
      // Side wall vertex
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, u * scaleU, 0.5 + (v - 0.5) * scaleV);
    } else {
      // Top or bottom cap vertex: planar world projection
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      uv.setXY(i, px / tileWorldSize + 0.5, pz / tileWorldSize + 0.5);
    }
  }
  uv.needsUpdate = true;
}

function buildPaperMaterial(
  finish: GiftFinishId,
  boxHex: string,
  ribbonHex: string,
  treeStyle: TreeStyle,
  maxAnisotropy: number
): THREE.MeshPhysicalMaterial {
  if (treeStyle === 'minecraft') {
    const patternTex = getGiftPatternTexture(finish, boxHex, ribbonHex, 1);
    const tex = patternTex ?? getMinecraftPixelTexture('giftWrap', boxHex);
    if (finish === 'holographic') {
      return new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: 0.12,
        metalness: 0.55,
        iridescence: 1.0,
        iridescenceIOR: 1.38,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.75,
      });
    }
    if (finish === 'matte') {
      return new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: 0.98,
        metalness: 0.0,
        clearcoat: 0.0,
        envMapIntensity: 0.16,
      });
    }
    if (finish === 'glossy') {
      return new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.85,
      });
    }
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tex ?? undefined,
      roughness: finish === 'metallic' ? 0.2 : 0.62,
      metalness: finish === 'metallic' ? 0.72 : 0.05,
    });
  }

  const patternTex = getGiftPatternTexture(finish, boxHex, ribbonHex, maxAnisotropy);
  const baseColor = patternTex ? 0xffffff : new THREE.Color(boxHex);

  if (finish === 'matte') {
    const trueColor = new THREE.Color(boxHex);
    return new THREE.MeshPhysicalMaterial({
      color: trueColor,
      roughness: 0.99,
      metalness: 0.0,
      clearcoat: 0.0,
      reflectivity: 0.0,
      envMapIntensity: 0.06,
      sheen: 0.12,
      sheenRoughness: 0.95,
      sheenColor: trueColor.clone().multiplyScalar(0.75),
    });
  }
  if (finish === 'metallic') {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      roughness: 0.13,
      metalness: 0.92,
      clearcoat: 0.65,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.6,
    });
  }
  if (finish === 'holographic') {
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: patternTex ?? undefined,
      roughness: 0.1,
      metalness: 0.62,
      iridescence: 1.0,
      iridescenceIOR: 1.38,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.85,
    });
  }
  if (patternTex) {
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: patternTex,
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: 0.35,
      clearcoatRoughness: 0.24,
    });
  }

  return new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: 0.04,
    metalness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 2.5,
  });
}

function buildRibbonMaterial(ribbonHex: string, treeStyle: TreeStyle): THREE.MeshPhysicalMaterial {
  const lower = ribbonHex.toLowerCase();
  const isMetallicTone = lower === '#b99752' || lower === '#e5bd4c' || lower === '#c4c6c8';
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(ribbonHex),
    roughness: treeStyle === 'minecraft' ? 0.55 : isMetallicTone ? 0.24 : 0.42,
    metalness: isMetallicTone ? 0.72 : 0.14,
    clearcoat: treeStyle === 'minecraft' ? 0.1 : 0.3,
    envMapIntensity: 1.1,
  });
}

function createGiftTagMesh(
  ribbonHex: string,
  ribbonMat: THREE.Material,
  includeShortString = true,
  tagScale = 1.0
): THREE.Group {
  const tagGroup = new THREE.Group();
  const tagTex = getGiftTagTexture(ribbonHex);
  const cardEdgeMat = new THREE.MeshStandardMaterial({ color: 0xefe7d6, roughness: 0.78 });
  const cardFaceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tagTex,
    roughness: 0.58,
    metalness: 0.02,
  });

  const tagCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.135 * tagScale, 0.185 * tagScale, 0.016),
    [cardEdgeMat, cardEdgeMat, cardEdgeMat, cardEdgeMat, cardFaceMat, cardFaceMat]
  );
  tagGroup.add(tagCard);

  if (includeShortString) {
    const stringMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, 0.085 * tagScale, 6),
      ribbonMat
    );
    stringMesh.position.set(0, 0.115 * tagScale, 0);
    tagGroup.add(stringMesh);
  }

  return tagGroup;
}

function addCordSegment(
  parent: THREE.Group,
  from: THREE.Vector3,
  to: THREE.Vector3,
  mat: THREE.Material
): void {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = dir.length();
  if (len < 0.002) return;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, len, 6), mat);
  cord.position.copy(from).addScaledVector(dir, 0.5);
  cord.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(cord);
}

function buildSilkBow(
  bowStyle: GiftBowStyleId,
  ribbonMat: THREE.Material,
  treeStyle: TreeStyle,
  scaleFactor = 1.0
): THREE.Group {
  const bowGroup = new THREE.Group();

  if (treeStyle === 'minecraft') {
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.11), ribbonMat);
    knot.position.y = 0.04;
    bowGroup.add(knot);

    const earGeo = new THREE.BoxGeometry(0.13, 0.09, 0.09);
    const earL = new THREE.Mesh(earGeo, ribbonMat);
    earL.position.set(-0.11, 0.06, 0);
    earL.rotation.z = 0.22;
    bowGroup.add(earL);

    const earR = new THREE.Mesh(earGeo, ribbonMat);
    earR.position.set(0.11, 0.06, 0);
    earR.rotation.z = -0.22;
    bowGroup.add(earR);

    if (bowStyle === 'double') {
      const earF = new THREE.Mesh(earGeo, ribbonMat);
      earF.position.set(0, 0.07, 0.1);
      earF.rotation.y = Math.PI / 2;
      earF.rotation.z = -0.24;
      bowGroup.add(earF);

      const earB = new THREE.Mesh(earGeo, ribbonMat);
      earB.position.set(0, 0.07, -0.1);
      earB.rotation.y = Math.PI / 2;
      earB.rotation.z = 0.24;
      bowGroup.add(earB);
    }

    bowGroup.scale.setScalar(scaleFactor);
    return bowGroup;
  }

  // Smooth sculpted silk bow
  const knot = new THREE.Mesh(
    new THREE.SphereGeometry(bowStyle === 'double' ? 0.048 : 0.04, 14, 10),
    ribbonMat
  );
  knot.position.y = 0.032;
  knot.scale.set(1.12, 0.85, 1.12);
  bowGroup.add(knot);

  const loopGeo = new THREE.TorusGeometry(0.068, 0.022, 10, 22);
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.position.set(side * 0.068, 0.056, 0);
    loop.rotation.y = side * 0.26;
    loop.rotation.z = side * -0.34;
    loop.scale.set(1.16, 0.78, 0.9);
    bowGroup.add(loop);
  }

  if (bowStyle === 'double') {
    // Luxury multi-tier 4-loop bow + draped silk tails
    const upperLoopGeo = new THREE.TorusGeometry(0.058, 0.019, 10, 20);
    for (const [ang, lift] of [
      [Math.PI * 0.28, 0.078],
      [Math.PI * 0.72, 0.078],
      [Math.PI * 1.28, 0.078],
      [Math.PI * 1.72, 0.078],
    ]) {
      const lx = Math.cos(ang) * 0.058;
      const lz = Math.sin(ang) * 0.058;
      const innerLoop = new THREE.Mesh(upperLoopGeo, ribbonMat);
      innerLoop.position.set(lx, lift, lz);
      innerLoop.rotation.y = -ang;
      innerLoop.rotation.z = -0.52;
      innerLoop.scale.set(1.02, 0.74, 0.85);
      bowGroup.add(innerLoop);
    }

    // Two graceful draped ribbon tails across the lid
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.18), ribbonMat);
      tail.position.set(side * 0.062, 0.008, 0.095);
      tail.rotation.y = side * 0.42;
      bowGroup.add(tail);
    }
  } else {
    // Subtle cross-loops for classic fullness
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.009, 0.13), ribbonMat);
      tail.position.set(side * 0.045, 0.007, 0.068);
      tail.rotation.y = side * 0.36;
      bowGroup.add(tail);
    }
  }

  bowGroup.scale.setScalar(scaleFactor);
  return bowGroup;
}

/**
 * Builds a rich multi-part 3D gift box (cube, tall, flat, hatbox, hexagonal, or gift bag)
 * with undistorted world-scale wrapping paper UVs, sculpted bow styles (classic, double, tag),
 * and contact shadow pivoted at bottom-center (y = 0).
 */
export function buildGiftMesh(
  spec: GiftVisualSpec,
  treeStyle: TreeStyle,
  isSoftwareGl: boolean,
  maxAnisotropy = 4,
  includeShadow = true
): THREE.Group {
  const group = new THREE.Group();
  group.name = `gift_${spec.id}`;
  group.userData = { giftId: spec.id };

  const boxHex = getSwatchHex(BOX_COLORS, spec.boxColor, '#A42E22');
  const ribbonHex = getSwatchHex(RIBBON_COLORS, spec.ribbonColor, '#B99752');
  const bowStyle: GiftBowStyleId = spec.bowStyle ?? 'classic';

  const paperMat = buildPaperMaterial(spec.finish, boxHex, ribbonHex, treeStyle, maxAnisotropy);
  const ribbonMat = buildRibbonMaterial(ribbonHex, treeStyle);

  let width = 0.5;
  let height = 0.42;
  let depth = 0.5;
  let lidH = 0.1;

  if (spec.shape === 'tall') {
    width = 0.4;
    height = 0.64;
    depth = 0.4;
    lidH = 0.11;
  } else if (spec.shape === 'flat') {
    width = 0.64;
    height = 0.24;
    depth = 0.48;
    lidH = 0.08;
  } else if (spec.shape === 'hatbox') {
    width = 0.54;
    height = 0.36;
    depth = 0.54;
    lidH = 0.1;
  } else if (spec.shape === 'hexagonal') {
    width = 0.58;
    height = 0.38;
    depth = 0.58;
    lidH = 0.1;
  } else if (spec.shape === 'bag') {
    width = 0.48;
    height = 0.58;
    depth = 0.26;
    lidH = 0.06;
  }

  const bodyH = height - lidH * 0.5;
  const ribbonW = treeStyle === 'minecraft' ? 0.095 : 0.082;
  const ribbonThick = 0.014;
  const enableShadows = !isSoftwareGl;

  if (spec.shape === 'bag') {
    // Sculpted boutique Christmas gift bag with tissue paper, handles, and bow/tag styles
    const bagBodyGeo = new THREE.BoxGeometry(width, height, depth);
    applyUniformBoxUVs(bagBodyGeo, width, height, depth);
    if (treeStyle !== 'minecraft') {
      const posAttr = bagBodyGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        if (posAttr.getY(i) > 0) {
          posAttr.setX(i, posAttr.getX(i) * 1.05);
          posAttr.setZ(i, posAttr.getZ(i) * 0.84);
        }
      }
      bagBodyGeo.computeVertexNormals();
    }
    const bagMesh = new THREE.Mesh(bagBodyGeo, paperMat);
    bagMesh.position.y = height / 2;
    bagMesh.castShadow = enableShadows;
    bagMesh.receiveShadow = enableShadows;
    group.add(bagMesh);

    const cuffW = width * (treeStyle === 'minecraft' ? 1.03 : 1.07);
    const cuffD = depth * (treeStyle === 'minecraft' ? 1.03 : 0.88);
    const cuffGeo = new THREE.BoxGeometry(cuffW, 0.065, cuffD);
    applyUniformBoxUVs(cuffGeo, cuffW, 0.065, cuffD);
    const cuffMesh = new THREE.Mesh(cuffGeo, paperMat);
    cuffMesh.position.y = height - 0.032;
    cuffMesh.castShadow = enableShadows;
    group.add(cuffMesh);

    const frontBand = new THREE.Mesh(
      new THREE.BoxGeometry(width * (treeStyle === 'minecraft' ? 1.04 : 1.08), 0.048, depth * 0.91),
      ribbonMat
    );
    frontBand.position.y = height - 0.085;
    group.add(frontBand);

    // Fluffy cream tissue paper fanning out of the top opening
    const tissueMat = new THREE.MeshStandardMaterial({
      color: 0xf8f4ec,
      roughness: 0.82,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    if (treeStyle === 'minecraft') {
      const tuftCoords: [number, number, number, number][] = [
        [-0.1, height + 0.06, 0, 0.14],
        [0.02, height + 0.08, 0.02, 0.16],
        [0.12, height + 0.05, -0.02, 0.13],
      ];
      for (const [tx, ty, tz, sz] of tuftCoords) {
        const tuft = new THREE.Mesh(new THREE.BoxGeometry(sz, sz * 1.05, sz * 0.7), tissueMat);
        tuft.position.set(tx, ty, tz);
        group.add(tuft);
      }
    } else {
      const puffSpecs: [number, number, number, number, number][] = [
        [-0.11, height + 0.055, 0.01, -0.28, 0.18],
        [0.0, height + 0.085, -0.015, 0.06, 0.21],
        [0.11, height + 0.06, 0.015, 0.3, 0.18],
      ];
      for (const [tx, ty, tz, rotZ, scale] of puffSpecs) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(scale * 0.75, scale * 1.15, 5), tissueMat);
        leaf.position.set(tx, ty, tz);
        leaf.rotation.z = rotZ;
        leaf.rotation.y = tx * 4;
        leaf.scale.set(1.0, 1.0, 0.45);
        group.add(leaf);
      }
    }

    // Twin arched carrying handles (front and back)
    for (const side of [-1, 1]) {
      const zOff = side * (depth * 0.38);
      if (treeStyle === 'minecraft') {
        const barH = 0.16;
        const barW = 0.22;
        const thick = 0.036;
        const leftPost = new THREE.Mesh(new THREE.BoxGeometry(thick, barH, thick), ribbonMat);
        leftPost.position.set(-barW / 2, height + barH / 2 - 0.02, zOff);
        group.add(leftPost);
        const rightPost = new THREE.Mesh(new THREE.BoxGeometry(thick, barH, thick), ribbonMat);
        rightPost.position.set(barW / 2, height + barH / 2 - 0.02, zOff);
        group.add(rightPost);
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(barW + thick, thick, thick), ribbonMat);
        topBar.position.set(0, height + barH - 0.02, zOff);
        group.add(topBar);
      } else {
        const handleGeo = new THREE.TorusGeometry(0.115, 0.016, 10, 22, Math.PI);
        const handle = new THREE.Mesh(handleGeo, ribbonMat);
        handle.position.set(0, height - 0.01, zOff);
        handle.rotation.x = side * 0.12;
        handle.castShadow = enableShadows;
        group.add(handle);

        for (const hx of [-0.115, 0.115]) {
          const eyelet = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), ribbonMat);
          eyelet.position.set(hx, height - 0.032, zOff + side * 0.012);
          group.add(eyelet);
        }
      }
    }

    // Bow & Tag styles on Gift Bag
    if (bowStyle === 'double') {
      const frontBow = buildSilkBow('double', ribbonMat, treeStyle, 0.78);
      frontBow.position.set(0, height - 0.085, depth * 0.48);
      frontBow.rotation.x = Math.PI / 2;
      group.add(frontBow);
    } else if (bowStyle === 'tag') {
      const frontBow = buildSilkBow('classic', ribbonMat, treeStyle, 0.65);
      frontBow.position.set(0, height - 0.085, depth * 0.48);
      frontBow.rotation.x = Math.PI / 2;
      group.add(frontBow);

      const tag = createGiftTagMesh(ribbonHex, ribbonMat);
      tag.position.set(0.145, height - 0.18, depth * 0.49);
      tag.rotation.z = -0.2;
      group.add(tag);
    } else {
      const miniTag = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.01), ribbonMat);
      miniTag.position.set(0.14, height - 0.14, depth * 0.46);
      miniTag.rotation.z = -0.18;
      group.add(miniTag);
    }
  } else if (spec.shape === 'hexagonal') {
    const r = width * 0.5;
    if (treeStyle === 'minecraft') {
      // Voxelized hexagonal prism silhouette (layered intersecting blocks)
      const bodyA = new THREE.BoxGeometry(width * 0.92, bodyH, depth * 0.58);
      applyUniformBoxUVs(bodyA, width * 0.92, bodyH, depth * 0.58);
      const bodyB = new THREE.BoxGeometry(width * 0.58, bodyH, depth * 0.96);
      applyUniformBoxUVs(bodyB, width * 0.58, bodyH, depth * 0.96);
      for (const geo of [bodyA, bodyB]) {
        const m = new THREE.Mesh(geo, paperMat);
        m.position.y = bodyH / 2;
        m.castShadow = enableShadows;
        m.receiveShadow = enableShadows;
        group.add(m);
      }

      const lidA = new THREE.BoxGeometry(width * 0.98, lidH, depth * 0.64);
      applyUniformBoxUVs(lidA, width * 0.98, lidH, depth * 0.64);
      const lidB = new THREE.BoxGeometry(width * 0.64, lidH, depth * 1.02);
      applyUniformBoxUVs(lidB, width * 0.64, lidH, depth * 1.02);
      for (const geo of [lidA, lidB]) {
        const m = new THREE.Mesh(geo, paperMat);
        m.position.y = height - lidH / 2;
        m.castShadow = enableShadows;
        m.receiveShadow = enableShadows;
        group.add(m);
      }

      const ribX = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.02, height + 0.014, ribbonW),
        ribbonMat
      );
      ribX.position.y = height / 2 + 0.005;
      group.add(ribX);

      const ribZ = new THREE.Mesh(
        new THREE.BoxGeometry(ribbonW, height + 0.014, depth + 0.06),
        ribbonMat
      );
      ribZ.position.y = height / 2 + 0.005;
      group.add(ribZ);
    } else {
      // Crisp 6-faceted luxury hexagonal gift box with flat normals & undistorted UVs
      const rawBodyGeo = new THREE.CylinderGeometry(r, r, bodyH, 6);
      applyUniformCylinderUVs(rawBodyGeo, r, bodyH, 6);
      const bodyGeo = rawBodyGeo.toNonIndexed();
      bodyGeo.computeVertexNormals();
      rawBodyGeo.dispose();

      const bodyMesh = new THREE.Mesh(bodyGeo, paperMat);
      bodyMesh.position.y = bodyH / 2;
      bodyMesh.castShadow = enableShadows;
      bodyMesh.receiveShadow = enableShadows;
      group.add(bodyMesh);

      const lidR = r + 0.022;
      const rawLidGeo = new THREE.CylinderGeometry(lidR, lidR, lidH, 6);
      applyUniformCylinderUVs(rawLidGeo, lidR, lidH, 6);
      const lidGeo = rawLidGeo.toNonIndexed();
      lidGeo.computeVertexNormals();
      rawLidGeo.dispose();

      const lidMesh = new THREE.Mesh(lidGeo, paperMat);
      lidMesh.position.y = height - lidH / 2;
      lidMesh.castShadow = enableShadows;
      lidMesh.receiveShadow = enableShadows;
      group.add(lidMesh);

      // 3 symmetric hexagonal satin ribbon bands crossing all 6 flat faces (0°, 60°, 120°)
      const flatToFlat = lidR * Math.sqrt(3) + 0.014;
      for (let k = 0; k < 3; k++) {
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(flatToFlat, height + 0.014, ribbonW * 0.88),
          ribbonMat
        );
        band.position.y = height / 2 + 0.004;
        band.rotation.y = (k * Math.PI) / 3;
        group.add(band);
      }
    }
  } else if (spec.shape === 'hatbox' && treeStyle !== 'minecraft') {
    const r = width * 0.5;
    const bodyGeo = new THREE.CylinderGeometry(r, r, bodyH, 32);
    applyUniformCylinderUVs(bodyGeo, r, bodyH, 32);
    const bodyMesh = new THREE.Mesh(bodyGeo, paperMat);
    bodyMesh.position.y = bodyH / 2;
    bodyMesh.castShadow = enableShadows;
    bodyMesh.receiveShadow = enableShadows;
    group.add(bodyMesh);

    const lidR = r + 0.022;
    const lidGeo = new THREE.CylinderGeometry(lidR, lidR, lidH, 32);
    applyUniformCylinderUVs(lidGeo, lidR, lidH, 32);
    const lidMesh = new THREE.Mesh(lidGeo, paperMat);
    lidMesh.position.y = height - lidH / 2;
    lidMesh.castShadow = enableShadows;
    lidMesh.receiveShadow = enableShadows;
    group.add(lidMesh);

    const ribA = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.056, height + 0.012, ribbonW),
      ribbonMat
    );
    ribA.position.y = height / 2 + 0.004;
    group.add(ribA);

    const ribB = new THREE.Mesh(
      new THREE.BoxGeometry(ribbonW, height + 0.012, depth + 0.056),
      ribbonMat
    );
    ribB.position.y = height / 2 + 0.004;
    group.add(ribB);
  } else {
    // Rectangular or Voxel box (cube, tall, flat, or voxel hatbox) with uniform undistorted UVs
    const bodyGeo = new THREE.BoxGeometry(width, bodyH, depth);
    applyUniformBoxUVs(bodyGeo, width, bodyH, depth);
    const bodyMesh = new THREE.Mesh(bodyGeo, paperMat);
    bodyMesh.position.y = bodyH / 2;
    bodyMesh.castShadow = enableShadows;
    bodyMesh.receiveShadow = enableShadows;
    group.add(bodyMesh);

    const overhang = treeStyle === 'minecraft' ? 0.04 : 0.032;
    const lidGeo = new THREE.BoxGeometry(width + overhang, lidH, depth + overhang);
    applyUniformBoxUVs(lidGeo, width + overhang, lidH, depth + overhang);
    const lidMesh = new THREE.Mesh(lidGeo, paperMat);
    lidMesh.position.y = height - lidH / 2;
    lidMesh.castShadow = enableShadows;
    lidMesh.receiveShadow = enableShadows;
    group.add(lidMesh);

    const ribX = new THREE.Mesh(
      new THREE.BoxGeometry(width + overhang + ribbonThick, height + 0.014, ribbonW),
      ribbonMat
    );
    ribX.position.y = height / 2 + 0.005;
    group.add(ribX);

    const ribZ = new THREE.Mesh(
      new THREE.BoxGeometry(ribbonW, height + 0.014, depth + overhang + ribbonThick),
      ribbonMat
    );
    ribZ.position.y = height / 2 + 0.005;
    group.add(ribZ);
  }

  // Sculpted Bow on top + prominent front-draped gift tag when bowStyle === 'tag'
  if (spec.shape !== 'bag') {
    const bowGroup = buildSilkBow(bowStyle, ribbonMat, treeStyle, 1.0);
    bowGroup.position.y = height + 0.01;
    group.add(bowGroup);

    if (bowStyle === 'tag') {
      const isFlat = spec.shape === 'flat';
      const tagScale = isFlat ? 0.82 : 1.02;
      const tag = createGiftTagMesh(ribbonHex, ribbonMat, false, tagScale);
      const tagY = Math.max(0.11 * tagScale, height - (isFlat ? 0.115 : 0.165));

      let tagX = width * 0.22;
      let tagZ = depth * 0.5 + 0.044;
      let rotY = 0.08;
      let rimX = width * 0.2;
      let rimZ = depth * 0.5 + 0.022;

      if (spec.shape === 'hexagonal' && treeStyle !== 'minecraft') {
        const lidR = width * 0.5 + 0.022;
        tagX = lidR * 0.45;
        tagZ = lidR * 0.8 + 0.036;
        rotY = Math.PI / 6;
        rimX = lidR * 0.44;
        rimZ = lidR * 0.77 + 0.014;
      } else if (spec.shape === 'hatbox' && treeStyle !== 'minecraft') {
        const lidR = width * 0.5 + 0.022;
        const ang = 0.44;
        tagX = (lidR + 0.034) * Math.sin(ang);
        tagZ = (lidR + 0.034) * Math.cos(ang);
        rotY = ang;
        rimX = (lidR + 0.01) * Math.sin(ang);
        rimZ = (lidR + 0.01) * Math.cos(ang);
      }

      tag.position.set(tagX, tagY, tagZ);
      tag.rotation.set(-0.14, rotY, -0.16);
      group.add(tag);

      // Gold cord running cleanly from the bow knot across the lid rim down to the tag eyelet
      const knotPt = new THREE.Vector3(0, height + 0.038, 0);
      const rimPt = new THREE.Vector3(rimX, height + 0.014, rimZ);
      const eyeletPt = new THREE.Vector3(tagX, tagY + 0.088 * tagScale, tagZ - 0.008);
      addCordSegment(group, knotPt, rimPt, ribbonMat);
      addCordSegment(group, rimPt, eyeletPt, ribbonMat);
    }
  }

  // Soft contact shadow disc grounding the box (referenced for dynamic drop shadow scaling)
  if (includeShadow) {
    const shadowSize = Math.max(width, depth) * 1.48;
    const shadowMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(shadowSize, shadowSize), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.008;
    group.add(shadowPlane);
    group.userData.shadowMesh = shadowPlane;
  }

  // Tag every child mesh with giftId for instant raycast identification
  group.traverse((child) => {
    child.userData.giftId = spec.id;
  });

  return group;
}
