/**
 * headwear.js — 5 Ultra-Detailed 3D AR Christmas Headwear Modes + Rudolph Nose + Rosy Cheek Sparkles
 *  0. wreath:   👑 Vòng nguyệt quế sao vàng phát sáng đội đầu (giống hệt bản gốc video #2!)
 *  1. combo:    🎅🦌 Combo Mũ Noel + Sừng Tuần lộc
 *  2. santa:    🎅 Mũ Noel đỏ nhung quả bông lắc lư
 *  3. reindeer: 🦌 Sừng Tuần lộc + tai bông + chuông vàng
 *  4. earmuffs: 🎧 Chụp tai bông tuyết mùa đông
 *  5. off:      ✕ Tắt đội đầu
 */

import * as THREE from 'three';

export const HEADWEAR_MODES = [
  { id: 'wreath', label: '👑 Vòng sao Noel' },
  { id: 'combo', label: '🎅🦌 Mũ + Sừng' },
  { id: 'santa', label: '🎅 Mũ Noel' },
  { id: 'reindeer', label: '🦌 Sừng Tuần lộc' },
  { id: 'earmuffs', label: '🎧 Chụp tai tuyết' },
  { id: 'off', label: '✕ Tắt' },
];

function makeLimb(p0, p1, r0, r1, mat) {
  const a = new THREE.Vector3(...p0);
  const b = new THREE.Vector3(...p1);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r1, r0, len, 14, 1);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

/** Build a crisp radial rosy winter blush texture via offscreen Canvas */
function createBlushTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0.0, 'rgba(255, 92, 128, 0.55)');
  grad.addColorStop(0.55, 'rgba(255, 110, 145, 0.24)');
  grad.addColorStop(1.0, 'rgba(255, 110, 145, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHeadwearRig(sparkleTexture, snowTexture, starTexture) {
  const root = new THREE.Group();

  // Soft holiday studio lighting
  root.add(new THREE.HemisphereLight(0xfff5e8, 0x223656, 1.35));
  const keyLight = new THREE.DirectionalLight(0xfff3dd, 1.7);
  keyLight.position.set(1.6, 2.5, 3.2);
  root.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x7beeff, 0.95);
  rimLight.position.set(-2.2, 1.4, -1.6);
  root.add(rimLight);

  // Materials
  const velvetRed = new THREE.MeshStandardMaterial({ color: 0xd9142b, emissive: 0x3b040c, roughness: 0.52, metalness: 0.08 });
  const snowFur = new THREE.MeshStandardMaterial({ color: 0xf8fbff, emissive: 0x263242, roughness: 0.80, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd147, emissive: 0x5c3c05, roughness: 0.20, metalness: 0.80 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0x8f5228, emissive: 0x261206, roughness: 0.48, metalness: 0.12 });
  const antlerTipMat = new THREE.MeshStandardMaterial({ color: 0xdfb16f, emissive: 0x332008, roughness: 0.36, metalness: 0.25 });
  const earPinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a4b0, emissive: 0x381218, roughness: 0.65 });
  const hollyMat = new THREE.MeshStandardMaterial({ color: 0x169c49, emissive: 0x062b14, roughness: 0.38, metalness: 0.1 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xff1e38, emissive: 0x6e0814, roughness: 0.18, metalness: 0.2 });

  // =========================================================================
  // 0. BOLD ULTRA-DENSE SPARKLING CHRISTMAS WREATH CROWN (5,500 CRISP PARTICLES!)
  // =========================================================================
  const wreathCrownGroup = new THREE.Group();
  root.add(wreathCrownGroup);

  const WC_COUNT = 5500;
  const wcPos = new Float32Array(WC_COUNT * 3);
  const wcCol = new Float32Array(WC_COUNT * 3);
  for (let i = 0; i < WC_COUNT; i++) {
    const k = i * 3;
    const p = Math.random();
    if (p < 0.30) {
      // Dense solid-glitter golden 5-pointed star right at front-top of the crown!
      const ptIdx = Math.floor(Math.random() * 10);
      const a0 = Math.PI * 0.5 + (ptIdx * Math.PI) / 5;
      const a1 = Math.PI * 0.5 + (((ptIdx + 1) % 10) * Math.PI) / 5;
      const r0 = ptIdx % 2 === 0 ? 0.29 : 0.118;
      const r1 = (ptIdx + 1) % 2 === 0 ? 0.29 : 0.118;
      const t = Math.random();
      const fill = Math.random() < 0.45 ? 0.85 + 0.15 * Math.random() : Math.sqrt(Math.random());
      const sx = (r0 * Math.cos(a0) * (1 - t) + r1 * Math.cos(a1) * t) * fill;
      const sy = (r0 * Math.sin(a0) * (1 - t) + r1 * Math.sin(a1) * t) * fill;
      wcPos[k] = sx;
      wcPos[k + 1] = 0.27 + sy;
      wcPos[k + 2] = 0.47 + (Math.random() - 0.5) * 0.04;
      const isEdge = fill > 0.85;
      wcCol[k] = 1.0;
      wcCol[k + 1] = isEdge ? 0.94 : 0.78;
      wcCol[k + 2] = isEdge ? 0.48 : 0.14;
    } else if (p < 0.46) {
      // Bold glossy crimson berries & gold baubles along front crown arc
      const idx = Math.floor(Math.random() * 12);
      const ang = -Math.PI * 0.10 + (idx / 11) * Math.PI * 1.20;
      const cx = 0.53 * Math.cos(ang);
      const cz = 0.53 * Math.sin(ang);
      const u = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * 0.056;
      wcPos[k] = cx + rad * Math.cos(u);
      wcPos[k + 1] = 0.03 + rad * Math.sin(u);
      wcPos[k + 2] = cz + (Math.random() - 0.5) * 0.05;
      if (idx % 2 === 0) {
        wcCol[k] = 0.96; wcCol[k + 1] = 0.08; wcCol[k + 2] = 0.16; // Bold ruby berry
      } else {
        wcCol[k] = 1.0; wcCol[k + 1] = 0.82; wcCol[k + 2] = 0.18; // Metallic gold ornament
      }
    } else {
      // Lush dark-pine + emerald + frosted white snow-tipped foliage crown
      const u = Math.random() * Math.PI * 2;
      const v = Math.random() * Math.PI * 2;
      const tuft = 1.0 + 0.28 * Math.sin(u * 20.0);
      const mr = (0.04 + 0.080 * Math.sqrt(Math.random())) * tuft;
      const R = 0.52;
      wcPos[k] = (R + mr * Math.cos(v)) * Math.cos(u);
      wcPos[k + 1] = 0.02 + mr * Math.sin(v) * 0.88;
      wcPos[k + 2] = (R + mr * Math.cos(v)) * Math.sin(u);
      const roll = Math.random();
      if (roll < 0.30) {
        wcCol[k] = 0.96; wcCol[k + 1] = 0.99; wcCol[k + 2] = 1.0; // Frost snow tips
      } else if (roll < 0.62) {
        wcCol[k] = 0.04; wcCol[k + 1] = 0.44; wcCol[k + 2] = 0.18; // Deep evergreen depth
      } else if (roll < 0.90) {
        wcCol[k] = 0.10; wcCol[k + 1] = 0.78; wcCol[k + 2] = 0.32; // Rich pine green
      } else {
        wcCol[k] = 1.0; wcCol[k + 1] = 0.88; wcCol[k + 2] = 0.28; // Gold fairy glint
      }
    }
  }
  const wcGeo = new THREE.BufferGeometry();
  wcGeo.setAttribute('position', new THREE.BufferAttribute(wcPos, 3));
  wcGeo.setAttribute('color', new THREE.BufferAttribute(wcCol, 3));
  const wcMat = new THREE.PointsMaterial({
    map: sparkleTexture,
    size: 0.068,
    vertexColors: true,
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const wcPoints = new THREE.Points(wcGeo, wcMat);
  wreathCrownGroup.add(wcPoints);

  const crownStarGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: starTexture,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  crownStarGlow.position.set(0, 0.27, 0.48);
  crownStarGlow.scale.set(0.56, 0.56, 1);
  wreathCrownGroup.add(crownStarGlow);

  // =========================================================================
  // 1. PLUSH CURVED 3D SANTA HAT
  // =========================================================================
  const santaGroup = new THREE.Group();
  root.add(santaGroup);

  const brimTorus = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.105, 16, 36), snowFur);
  brimTorus.rotation.x = Math.PI * 0.5;
  santaGroup.add(brimTorus);

  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), snowFur);
    puff.position.set(Math.cos(a) * 0.43, i % 2 === 0 ? 0.015 : -0.01, Math.sin(a) * 0.43);
    puff.scale.set(1.05, 0.92, 1.05);
    santaGroup.add(puff);
  }

  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.03, 0.0),
    new THREE.Vector3(0.06, 0.36, -0.02),
    new THREE.Vector3(0.24, 0.64, -0.04),
    new THREE.Vector3(0.50, 0.66, -0.03),
    new THREE.Vector3(0.68, 0.44, 0.02),
  ]);
  const segs = 28, radSegs = 22;
  const frames = hatCurve.computeFrenetFrames(segs, false);
  const positions = [], indices = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = hatCurve.getPointAt(t);
    const radius = Math.max(0.02, 0.41 * Math.pow(1.0 - t, 1.18));
    const N = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j <= radSegs; j++) {
      const ang = (j / radSegs) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      positions.push(pt.x + radius * (ca * N.x + sa * B.x), pt.y + radius * (ca * N.y + sa * B.y), pt.z + radius * (ca * N.z + sa * B.z));
    }
  }
  const stride = radSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * stride + j, b = a + 1, c = a + stride, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const coneGeo = new THREE.BufferGeometry();
  coneGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  coneGeo.setIndex(indices);
  coneGeo.computeVertexNormals();
  santaGroup.add(new THREE.Mesh(coneGeo, velvetRed));

  const pomPivot = new THREE.Group();
  pomPivot.position.set(0.66, 0.46, 0.02);
  const pomMesh = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 16), snowFur);
  pomMesh.position.set(0.03, -0.06, 0.0);
  pomPivot.add(pomMesh);
  santaGroup.add(pomPivot);

  for (const [sx, sy, sz, sc] of [[-0.18, 0.14, 0.41, 0.042], [0.08, 0.22, 0.39, 0.034], [0.24, 0.14, 0.36, 0.030]]) {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(sc, 0), goldMat);
    gem.position.set(sx, sy, sz);
    santaGroup.add(gem);
  }

  // =========================================================================
  // 2. REINDEER ANTLERS HEADBAND + EARS + SWINGING GOLDEN JINGLE BELLS
  // =========================================================================
  const antlersGroup = new THREE.Group();
  root.add(antlersGroup);

  const headbandMesh = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.044, 12, 30, Math.PI), velvetRed);
  headbandMesh.position.set(0, -0.05, 0);
  antlersGroup.add(headbandMesh);

  const bellPivots = [];
  for (const side of [-1, 1]) {
    const antlerSide = new THREE.Group();
    antlersGroup.add(antlerSide);
    const p0 = [side * 0.24, 0.26, 0.02], p1 = [side * 0.35, 0.54, 0.04], p2 = [side * 0.48, 0.80, 0.02], p3 = [side * 0.55, 1.04, -0.02];
    const t1 = [side * 0.21, 0.78, 0.09], t2 = [side * 0.68, 0.88, 0.04], t3 = [side * 0.36, 1.00, 0.05];
    antlerSide.add(makeLimb(p0, p1, 0.050, 0.040, antlerMat));
    antlerSide.add(makeLimb(p1, p2, 0.040, 0.030, antlerMat));
    antlerSide.add(makeLimb(p2, p3, 0.030, 0.015, antlerTipMat));
    antlerSide.add(makeLimb(p1, t1, 0.030, 0.015, antlerTipMat));
    antlerSide.add(makeLimb(p2, t2, 0.026, 0.014, antlerTipMat));
    antlerSide.add(makeLimb(p2, t3, 0.022, 0.012, antlerTipMat));
    for (const tip of [p3, t1, t2, t3]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), antlerTipMat);
      cap.position.set(...tip);
      antlerSide.add(cap);
    }

    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), antlerMat);
    earOuter.scale.set(1.35, 0.62, 0.45);
    earOuter.position.set(side * 0.45, 0.26, -0.01);
    earOuter.rotation.z = side * 0.32;
    antlerSide.add(earOuter);

    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), earPinkMat);
    earInner.scale.set(1.25, 0.52, 0.30);
    earInner.position.set(side * 0.45, 0.26, 0.032);
    earInner.rotation.z = side * 0.32;
    antlerSide.add(earInner);

    const bellPivot = new THREE.Group();
    bellPivot.position.set(...t1);
    bellPivot.add(makeLimb([0, 0, 0], [0, -0.10, 0], 0.007, 0.007, goldMat));
    const bellBall = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), goldMat);
    bellBall.position.set(0, -0.13, 0);
    bellPivot.add(bellBall);
    antlerSide.add(bellPivot);
    bellPivots.push(bellPivot);
  }

  const hollyCluster = new THREE.Group();
  hollyCluster.position.set(0, 0.34, 0.09);
  for (const side of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), hollyMat);
    leaf.scale.set(1.35, 0.55, 0.35);
    leaf.position.set(side * 0.11, 0, 0);
    leaf.rotation.z = side * -0.25;
    hollyCluster.add(leaf);
  }
  for (const [bx, by, bz] of [[-0.04, 0.0, 0.04], [0.04, 0.0, 0.04], [0, 0.05, 0.045]]) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), berryMat);
    berry.position.set(bx, by, bz);
    hollyCluster.add(berry);
  }
  antlersGroup.add(hollyCluster);

  // =========================================================================
  // 3. COZY PLUSH SNOW-WHITE WINTER EARMUFFS (NEW!)
  // =========================================================================
  const earmuffsGroup = new THREE.Group();
  root.add(earmuffsGroup);

  const emBand = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.052, 14, 34, Math.PI), velvetRed);
  emBand.position.set(0, -0.22, 0);
  earmuffsGroup.add(emBand);

  for (const side of [-1, 1]) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 16), snowFur);
    puff.scale.set(0.78, 1.08, 1.05);
    puff.position.set(side * 0.54, -0.26, 0.02);
    earmuffsGroup.add(puff);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 14), velvetRed);
    cap.scale.set(0.55, 1.0, 1.0);
    cap.position.set(side * 0.64, -0.26, 0.02);
    earmuffsGroup.add(cap);

    const snowCharm = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: snowTexture, color: 0xffeaa0, transparent: true, opacity: 0.95, depthWrite: false })
    );
    snowCharm.position.set(side * 0.72, -0.26, 0.05);
    snowCharm.scale.set(0.22, 0.22, 1);
    earmuffsGroup.add(snowCharm);
  }
  const emHolly = hollyCluster.clone();
  emHolly.position.set(0, 0.31, 0.06);
  earmuffsGroup.add(emHolly);

  // =========================================================================
  // 4. HEADWEAR AMBIENT GLITTER SPARKLES
  // =========================================================================
  const spCount = 95;
  const spPos = new Float32Array(spCount * 3);
  for (let i = 0; i < spCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.24 + Math.random() * 0.52;
    spPos[i * 3] = Math.cos(a) * r;
    spPos[i * 3 + 1] = -0.10 + Math.random() * 1.05;
    spPos[i * 3 + 2] = Math.sin(a) * 0.34 + 0.14;
  }
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const spMat = new THREE.PointsMaterial({
    map: sparkleTexture,
    size: 0.11,
    color: 0xffe8a3,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  root.add(new THREE.Points(spGeo, spMat));

  // =========================================================================
  // 5. GLOSSY GLOWING RUDOLPH RED NOSE + ROSY CHEEK BLUSH & SNOW SPARKLES!
  // =========================================================================
  const rudolphNoseGroup = new THREE.Group();
  rudolphNoseGroup.add(new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 18, 18),
    new THREE.MeshStandardMaterial({ color: 0xff192c, emissive: 0xcc0a1c, emissiveIntensity: 0.88, roughness: 0.14, metalness: 0.15 })
  ));
  const noseHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: sparkleTexture, color: 0xff4d64, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  noseHalo.scale.set(0.46, 0.46, 1);
  rudolphNoseGroup.add(noseHalo);
  rudolphNoseGroup.visible = false;

  // Left & right winter rosy blush + twinkling snowflake cheek stickers
  const blushTex = createBlushTexture();
  function makeCheekGroup() {
    const g = new THREE.Group();
    const blush = new THREE.Sprite(new THREE.SpriteMaterial({ map: blushTex, transparent: true, depthWrite: false, opacity: 0.85 }));
    blush.scale.set(0.42, 0.34, 1);
    g.add(blush);
    const flake = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: snowTexture, color: 0xfff8dc, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    flake.position.set(0.05, 0.03, 0.04);
    flake.scale.set(0.13, 0.13, 1);
    g.add(flake);
    const microStar = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: sparkleTexture, color: 0xffe484, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    microStar.position.set(-0.07, -0.02, 0.04);
    microStar.scale.set(0.11, 0.11, 1);
    g.add(microStar);
    g.visible = false;
    return g;
  }
  const leftCheekGroup = makeCheekGroup();
  const rightCheekGroup = makeCheekGroup();

  function setMode(modeId) {
    const isWreath = modeId === 'wreath';
    const isCombo = modeId === 'combo';
    const isSanta = modeId === 'santa';
    const isReindeer = modeId === 'reindeer';
    const isEarmuffs = modeId === 'earmuffs';

    root.visible = modeId !== 'off';
    wreathCrownGroup.visible = isWreath;
    santaGroup.visible = isCombo || isSanta;
    antlersGroup.visible = isCombo || isReindeer;
    earmuffsGroup.visible = isEarmuffs;

    headbandMesh.visible = isReindeer;
    hollyCluster.position.set(0, isCombo ? 0.08 : 0.34, isCombo ? 0.43 : 0.09);
    antlersGroup.position.set(0, isCombo ? 0.06 : 0.0, isCombo ? -0.08 : 0.0);
    antlersGroup.scale.setScalar(isCombo ? 0.94 : 1.0);
  }

  function animateProps(elapsed, rollVelocity = 0) {
    const sway = Math.sin(elapsed * 3.4) * 0.12 + THREE.MathUtils.clamp(rollVelocity * 0.4, -0.35, 0.35);
    pomPivot.rotation.z = sway;
    pomPivot.position.y = 0.46 + Math.abs(Math.sin(elapsed * 3.4)) * 0.025;
    bellPivots.forEach((bp, idx) => {
      bp.rotation.z = Math.sin(elapsed * 4.6 + idx * 1.4) * 0.24 + sway * 0.8;
    });
    crownStarGlow.scale.setScalar(0.50 + 0.07 * Math.sin(elapsed * 4.8));
    wcMat.size = 0.074 + 0.010 * Math.sin(elapsed * 5.2);
    spMat.opacity = 0.56 + 0.34 * Math.sin(elapsed * 4.0);
    noseHalo.scale.setScalar(0.42 + 0.08 * Math.sin(elapsed * 5.2));
  }

  setMode('wreath');

  return {
    root,
    rudolphNoseGroup,
    leftCheekGroup,
    rightCheekGroup,
    setMode,
    animateProps,
  };
}
