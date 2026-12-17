import * as THREE from 'three';
import {
  BOX_COLORS,
  getSwatchHex,
  RIBBON_COLORS,
  type BoxColorId,
  type GiftFinishId,
  type GiftShapeId,
  type RibbonColorId,
  type TreeStyle,
} from '../types/tree';
import {
  getContactShadowTexture,
  getGiftPatternTexture,
  getMinecraftPixelTexture,
} from './textures';

export interface GiftVisualSpec {
  id: string;
  shape: GiftShapeId;
  finish: GiftFinishId;
  boxColor: BoxColorId;
  ribbonColor: RibbonColorId;
}

function buildPaperMaterial(
  finish: GiftFinishId,
  boxHex: string,
  ribbonHex: string,
  treeStyle: TreeStyle,
  maxAnisotropy: number
): THREE.MeshPhysicalMaterial {
  if (treeStyle === 'minecraft') {
    const tex =
      finish === 'dots' || finish === 'stripes' || finish === 'stars'
        ? getGiftPatternTexture(finish, boxHex, ribbonHex, 1)
        : getMinecraftPixelTexture('giftWrap', boxHex);
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tex ?? undefined,
      roughness: finish === 'metallic' ? 0.25 : 0.72,
      metalness: finish === 'metallic' ? 0.65 : 0.05,
    });
  }

  const patternTex = getGiftPatternTexture(finish, boxHex, ribbonHex, maxAnisotropy);
  const baseColor = patternTex ? 0xffffff : new THREE.Color(boxHex);

  if (finish === 'matte') {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.35,
      sheenRoughness: 0.7,
    });
  }
  if (finish === 'metallic') {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      roughness: 0.16,
      metalness: 0.88,
      clearcoat: 0.45,
      envMapIntensity: 1.25,
    });
  }
  if (finish === 'holographic') {
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: patternTex ?? undefined,
      roughness: 0.14,
      metalness: 0.52,
      iridescence: 1.0,
      iridescenceIOR: 1.4,
      clearcoat: 0.9,
      envMapIntensity: 1.3,
    });
  }
  if (patternTex) {
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: patternTex,
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    });
  }

  // Default glossy couché paper
  return new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: 0.26,
    metalness: 0.04,
    clearcoat: 0.75,
    clearcoatRoughness: 0.16,
  });
}

function buildRibbonMaterial(ribbonHex: string, treeStyle: TreeStyle): THREE.MeshPhysicalMaterial {
  const isMetallicTone = ribbonHex.toLowerCase() === '#b99752' || ribbonHex.toLowerCase() === '#c4c6c8';
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(ribbonHex),
    roughness: treeStyle === 'minecraft' ? 0.55 : isMetallicTone ? 0.24 : 0.42,
    metalness: isMetallicTone ? 0.72 : 0.14,
    clearcoat: treeStyle === 'minecraft' ? 0.1 : 0.3,
    envMapIntensity: 1.1,
  });
}

/**
 * Builds a rich multi-part 3D gift box (body, overhanging lid, cross ribbons,
 * sculpted 3D double bow + knot, and contact shadow) pivoted at bottom-center (y = 0).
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
  }

  const bodyH = height - lidH * 0.5;
  const ribbonW = treeStyle === 'minecraft' ? 0.095 : 0.085;
  const ribbonThick = 0.014;

  const enableShadows = !isSoftwareGl;

  if (spec.shape === 'hatbox' && treeStyle !== 'minecraft') {
    const r = width * 0.5;
    const bodyGeo = new THREE.CylinderGeometry(r, r, bodyH, 28);
    const bodyMesh = new THREE.Mesh(bodyGeo, paperMat);
    bodyMesh.position.y = bodyH / 2;
    bodyMesh.castShadow = enableShadows;
    bodyMesh.receiveShadow = enableShadows;
    group.add(bodyMesh);

    const lidGeo = new THREE.CylinderGeometry(r + 0.022, r + 0.022, lidH, 28);
    const lidMesh = new THREE.Mesh(lidGeo, paperMat);
    lidMesh.position.y = height - lidH / 2;
    lidMesh.castShadow = enableShadows;
    lidMesh.receiveShadow = enableShadows;
    group.add(lidMesh);

    // Cross ribbons on cylindrical hatbox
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
    // Rectangular or Voxel box
    const bodyGeo = new THREE.BoxGeometry(width, bodyH, depth);
    const bodyMesh = new THREE.Mesh(bodyGeo, paperMat);
    bodyMesh.position.y = bodyH / 2;
    bodyMesh.castShadow = enableShadows;
    bodyMesh.receiveShadow = enableShadows;
    group.add(bodyMesh);

    const overhang = treeStyle === 'minecraft' ? 0.04 : 0.032;
    const lidGeo = new THREE.BoxGeometry(width + overhang, lidH, depth + overhang);
    const lidMesh = new THREE.Mesh(lidGeo, paperMat);
    lidMesh.position.y = height - lidH / 2;
    lidMesh.castShadow = enableShadows;
    lidMesh.receiveShadow = enableShadows;
    group.add(lidMesh);

    // Cross ribbons wrapping box & lid cleanly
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

  // Sculpted Bow on top
  const bowGroup = new THREE.Group();
  bowGroup.position.y = height + 0.01;

  if (treeStyle === 'minecraft') {
    // Blocky voxel bow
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
  } else {
    // Smooth double-loop silk bow matching the reference screenshots
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), ribbonMat);
    knot.position.y = 0.032;
    knot.scale.set(1.1, 0.85, 1.1);
    bowGroup.add(knot);

    const loopGeo = new THREE.TorusGeometry(0.068, 0.022, 10, 20);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const loop = new THREE.Mesh(loopGeo, ribbonMat);
      loop.position.set(side * 0.065, 0.058, 0);
      loop.rotation.y = side * 0.28;
      loop.rotation.z = side * -0.35;
      loop.scale.set(1.15, 0.78, 0.9);
      bowGroup.add(loop);
    }

    // Subtle secondary cross loops for plush fullness
    const loopBackA = new THREE.Mesh(loopGeo, ribbonMat);
    loopBackA.position.set(0, 0.048, -0.052);
    loopBackA.rotation.x = 0.55;
    loopBackA.rotation.y = Math.PI / 2;
    loopBackA.scale.set(0.85, 0.68, 0.75);
    bowGroup.add(loopBackA);

    const loopBackB = new THREE.Mesh(loopGeo, ribbonMat);
    loopBackB.position.set(0, 0.048, 0.052);
    loopBackB.rotation.x = -0.55;
    loopBackB.rotation.y = Math.PI / 2;
    loopBackB.scale.set(0.85, 0.68, 0.75);
    bowGroup.add(loopBackB);
  }
  group.add(bowGroup);

  // Soft contact shadow disc grounding the box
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
  }

  // Tag every child mesh with giftId for instant raycast identification
  group.traverse((child) => {
    child.userData.giftId = spec.id;
  });

  return group;
}
