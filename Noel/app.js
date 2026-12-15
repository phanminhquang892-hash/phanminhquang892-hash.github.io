/**
 * app.js — Aurora Noel Magic Studio
 *  - 18,000 GPU-accelerated morphing particles across 12 hyper-detailed Christmas 3D shapes
 *  - REAL-TIME HINGED GIFT BOX OPENING ANIMATION (closed -> lid hinges open 84° -> golden fountain!)
 *  - 5 Real-Time 3D AR Headwear Modes (Sparkling Wreath Crown like original, Combo Hat+Antlers,
 *    Santa Hat, Reindeer Antlers, Cozy Winter Earmuffs) + Rudolph Red Nose + Rosy Cheek Sparkles
 *  - Live MediaPipe HandLandmarker + FaceLandmarker + Built-in 15s 9:16 Demo Video Recorder
 */

import * as THREE from 'three';
import { PARTICLE_COUNT, SHAPE_META, buildAllShapes } from './shapes.js';
import { HEADWEAR_MODES, createHeadwearRig } from './headwear.js';

// === DOM REFS ===
const canvas = document.getElementById('renderCanvas');
const stageContainer = document.getElementById('stageContainer');
const webcamVideo = document.getElementById('webcamVideo');
const btnWebcam = document.getElementById('btnWebcam');
const btnRecord = document.getElementById('btnRecord');
const btnGiftOpen = document.getElementById('btnGiftOpen');
const btnFistSim = document.getElementById('btnFistSim');
const shapeButtonsRoot = document.getElementById('shapeButtons');
const headwearButtonsRoot = document.getElementById('headwearButtons');
const rngHeadOffset = document.getElementById('rngHeadOffset');
const rngBoldness = document.getElementById('rngBoldness');
const boldnessVal = document.getElementById('boldnessVal');
const chkAutoCycle = document.getElementById('chkAutoCycle');
const chkPalmRing = document.getElementById('chkPalmRing');
const chkRudolph = document.getElementById('chkRudolph');
const chkBlush = document.getElementById('chkBlush');
const chkSnowBeauty = document.getElementById('chkSnowBeauty');
const gestureStatus = document.getElementById('gestureStatus');
const statusDot = document.getElementById('statusDot');
const shapeHint = document.getElementById('shapeHint');
const trackingTelemetry = document.getElementById('trackingTelemetry');
const fpsCounter = document.getElementById('fpsCounter');
const recTimerPill = document.getElementById('recTimerPill');
const recTimerText = document.getElementById('recTimerText');

// === RENDERER & 9:16 STAGE SETUP ===
const STAGE_W = 540;
const STAGE_H = 960;
const ASPECT = STAGE_W / STAGE_H;
const GIFT_INDEX = 1;
const SLEIGH_INDEX = 3;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(STAGE_W, STAGE_H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, ASPECT, 0.1, 40);
camera.position.set(0, 0, 5.2);

const WORLD_HALF_H = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
const WORLD_HALF_W = WORLD_HALF_H * ASPECT;

// Background scene (mirrored webcam w/ beauty filter OR animated midnight aurora studio)
const bgScene = new THREE.Scene();
const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const bgUniforms = {
  uTime: { value: 0 },
  uHasVideo: { value: 0 },
  uVideoTex: { value: null },
  uVideoAspect: { value: 16 / 9 },
  uStageAspect: { value: ASPECT },
  uBeauty: { value: 1.0 },
};

const bgMaterial = new THREE.ShaderMaterial({
  depthWrite: false,
  depthTest: false,
  uniforms: bgUniforms,
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uHasVideo;
    uniform sampler2D uVideoTex;
    uniform float uVideoAspect;
    uniform float uStageAspect;
    uniform float uBeauty;
    varying vec2 vUv;

    void main() {
      if (uHasVideo > 0.5) {
        vec2 uv = vec2(1.0 - vUv.x, vUv.y);
        float ratio = uVideoAspect / uStageAspect;
        if (ratio > 1.0) {
          uv.x = (uv.x - 0.5) / ratio + 0.5;
        } else {
          uv.y = (uv.y - 0.5) * ratio + 0.5;
        }
        vec3 col = texture2D(uVideoTex, uv).rgb;
        if (uBeauty > 0.5) {
          vec2 px = vec2(1.0 / 540.0, 1.0 / 960.0) * 2.2;
          vec3 blur = (
            texture2D(uVideoTex, uv + vec2(px.x, 0.0)).rgb +
            texture2D(uVideoTex, uv - vec2(px.x, 0.0)).rgb +
            texture2D(uVideoTex, uv + vec2(0.0, px.y)).rgb +
            texture2D(uVideoTex, uv - vec2(0.0, px.y)).rgb
          ) * 0.25;
          col = mix(col, blur, 0.32);
          col = pow(col, vec3(0.95));
          col += vec3(0.03, 0.02, 0.015);
        }
        float vig = smoothstep(1.15, 0.30, length(vUv - 0.5));
        col *= mix(0.86, 1.0, vig);
        gl_FragColor = vec4(col, 1.0);
      } else {
        vec2 p = vUv;
        vec3 bottom = vec3(0.03, 0.05, 0.11);
        vec3 mid = vec3(0.06, 0.14, 0.24);
        vec3 top = vec3(0.03, 0.06, 0.15);
        vec3 col = mix(bottom, mid, smoothstep(0.0, 0.55, p.y));
        col = mix(col, top, smoothstep(0.55, 1.0, p.y));

        float wave = sin(p.x * 4.2 + uTime * 0.65) * 0.11 + cos(p.x * 2.1 - uTime * 0.4) * 0.07;
        float aurora = exp(-pow((p.y - (0.72 + wave)) * 5.2, 2.0));
        col += vec3(0.08, 0.34, 0.38) * aurora * 0.62;
        float warmGlow = exp(-pow(length((p - vec2(0.50, 0.42)) * vec2(1.1, 1.5)), 2.0) * 4.0);
        col += vec3(0.24, 0.16, 0.06) * warmGlow * 0.38;

        float vig = smoothstep(1.2, 0.25, length(p - 0.5));
        col *= mix(0.68, 1.05, vig);
        gl_FragColor = vec4(col, 1.0);
      }
    }
  `,
});
bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMaterial));

// === LOAD SHARED TEXTURES ===
const texLoader = new THREE.TextureLoader();
const texPalmRing = texLoader.load('/kit/textures/palm_magic_ring.png');
const texSparkle = texLoader.load('/kit/textures/sparkle_particle.png');
const texSnow = texLoader.load('/kit/textures/snow_particle.png');
const texCandyCane = texLoader.load('/kit/textures/ornament_candy_cane.png');
const texMiniGift = texLoader.load('/kit/textures/ornament_mini_gift.png');
const texGoldBell = texLoader.load('/kit/textures/ornament_gold_bell.png');
const texStar = texLoader.load('/kit/textures/ornament_star.png');
[texPalmRing, texSparkle, texSnow, texCandyCane, texMiniGift, texGoldBell, texStar].forEach((t) => {
  t.colorSpace = THREE.SRGBColorSpace;
});

// === 3D AR HEADWEAR & FACE MAKEUP RIG ===
const headwearRig = createHeadwearRig(texSparkle, texSnow, texStar);
scene.add(headwearRig.root);
scene.add(headwearRig.rudolphNoseGroup);
scene.add(headwearRig.leftCheekGroup);
scene.add(headwearRig.rightCheekGroup);

// === BUILD ALL 12 ULTRA-DETAILED POINT-CLOUD SHAPES ===
const allShapes = buildAllShapes(PARTICLE_COUNT);

const randomAttr = new Float32Array(PARTICLE_COUNT * 3);
for (let i = 0; i < PARTICLE_COUNT; i++) {
  randomAttr[i * 3] = Math.random();
  randomAttr[i * 3 + 1] = Math.random();
  randomAttr[i * 3 + 2] = Math.random();
}

// Start on Shape 1 (Gift Box Opening) or Shape 0 (Tree) — start on Shape 1 so user immediately sees the upgraded Opening Gift Box!
const INITIAL_SHAPE = 1;
const morphGeo = new THREE.BufferGeometry();
morphGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(allShapes[INITIAL_SHAPE].pos), 3));
morphGeo.setAttribute('aTarget', new THREE.BufferAttribute(new Float32Array(allShapes[INITIAL_SHAPE].pos), 3));
morphGeo.setAttribute('aColorA', new THREE.BufferAttribute(new Float32Array(allShapes[INITIAL_SHAPE].col), 3));
morphGeo.setAttribute('aColorB', new THREE.BufferAttribute(new Float32Array(allShapes[INITIAL_SHAPE].col), 3));
morphGeo.setAttribute('aPartB', new THREE.BufferAttribute(new Float32Array(allShapes[INITIAL_SHAPE].part), 1));
morphGeo.setAttribute('aRandom', new THREE.BufferAttribute(randomAttr, 3));

const morphUniforms = {
  uMorph: { value: 1.0 },
  uScatter: { value: 0.0 },
  uDissolveUp: { value: 0.0 },
  uBoxOpen: { value: 0.0 }, // 0.0 = closed lid -> 1.0 = 84° hinged open lid + fountain erupting!
  uTime: { value: 0.0 },
  uPointScale: { value: renderer.getPixelRatio() * 3.15 },
  uSpinY: { value: -0.35 },
  uTiltX: { value: 0.16 },
};

// Rich jewel-toned NormalBlending + depthTest + 3D directional lighting + selective star-glint!
// This eliminates pale-white additive washout and makes dark/deep colors (evergreen, crimson, black hat, cookie brown) POP!
const morphMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: true,
  depthTest: true,
  blending: THREE.NormalBlending,
  uniforms: morphUniforms,
  vertexShader: `
    attribute vec3 aTarget;
    attribute vec3 aColorA;
    attribute vec3 aColorB;
    attribute float aPartB;
    attribute vec3 aRandom;

    uniform float uMorph;
    uniform float uScatter;
    uniform float uDissolveUp;
    uniform float uBoxOpen;
    uniform float uTime;
    uniform float uPointScale;
    uniform float uSpinY;
    uniform float uTiltX;

    varying vec3 vColor;
    varying float vAlpha;
    varying float vGlint;

    vec3 magicSwirl(vec3 p, vec3 rnd, float t) {
      float a = rnd.z * 6.28318 + t * 2.5;
      float r = 0.42 + rnd.y * 0.92;
      return vec3(
        cos(a) * r + sin(p.y * 4.2 + t * 3.1) * 0.22,
        sin(a * 1.3 + rnd.x * 6.28) * r * 0.85 + 0.16,
        sin(a) * r + cos(p.x * 4.0 - t * 2.6) * 0.22
      );
    }

    void main() {
      float localMorph = clamp((uMorph - aRandom.x * 0.20) / 0.80, 0.0, 1.0);
      localMorph = localMorph * localMorph * (3.0 - 2.0 * localMorph);

      vec3 targetPos = aTarget;
      float fountainFade = 1.0;

      if (aPartB > 0.5 && aPartB < 1.5) {
        // PART 1.0: Hinged Gift Box Lid + Bow — rotates backward around back-top hinge (0, +0.16, -0.50)
        float openAngle = uBoxOpen * 1.466; // 0° -> 84° wide open!
        vec3 hinge = vec3(0.0, 0.16, -0.50);
        vec3 rel = targetPos - hinge;
        float ca = cos(openAngle);
        float sa = sin(openAngle);
        float ny = rel.y * ca + rel.z * sa;
        float nz = -rel.y * sa + rel.z * ca;
        targetPos = hinge + vec3(rel.x, ny, nz);
      } else if (aPartB > 1.5) {
        // PART 2.0: Inner Golden-White Stardust Fountain erupting out of the opened box!
        float openVis = smoothstep(0.10, 0.34, uBoxOpen);
        float life = fract(uTime * (0.46 + aRandom.y * 0.36) + aRandom.x);
        float spread = 0.55 + life * 1.45;
        float swirlA = aRandom.z * 6.28318 + life * 3.2;
        targetPos.x = targetPos.x * spread + cos(swirlA) * life * 0.28;
        targetPos.z = targetPos.z * spread + sin(swirlA) * life * 0.24;
        targetPos.y = mix(-0.08, 0.16 + life * 1.42 * uBoxOpen, openVis);
        fountainFade = openVis * sin(life * 3.14159) * 1.25;
      }

      float arc = sin(localMorph * 3.14159265);
      vec3 basePos = mix(position, targetPos, localMorph);
      vec3 swirl = magicSwirl(basePos, aRandom, uTime);

      float explode = max(uScatter, arc * 0.60);
      vec3 finalPos = basePos + swirl * explode;

      if (uDissolveUp > 0.001) {
        finalPos.y += uDissolveUp * (0.45 + aRandom.y * 1.25);
        finalPos.x += sin(uTime * 4.0 + aRandom.z * 12.0) * uDissolveUp * 0.32;
        finalPos.z += cos(uTime * 3.4 + aRandom.x * 12.0) * uDissolveUp * 0.22;
      }

      finalPos.y += sin(uTime * 2.8 + aRandom.x * 14.0) * 0.005;

      // 3D rotation (spin Y + subtle perspective pitch X)
      float cs = cos(uSpinY);
      float sn = sin(uSpinY);
      finalPos.xz = mat2(cs, -sn, sn, cs) * finalPos.xz;

      float cx = cos(uTiltX);
      float sx = sin(uTiltX);
      finalPos.yz = mat2(cx, -sx, sx, cx) * finalPos.yz;

      vec4 mvPos = modelViewMatrix * vec4(finalPos, 1.0);
      gl_Position = projectionMatrix * mvPos;

      // Subtle 3D directional studio lighting (front-top-left bright, back-bottom rich shadow!)
      vec3 pseudoN = normalize(finalPos + vec3(0.0, 0.0, 0.45));
      float light = 0.72 + 0.42 * clamp(dot(pseudoN, normalize(vec3(0.35, 0.55, 0.85))), -0.3, 1.0);

      // Selective diamond glitter flash (top ~16% of particles sparkle brightly at any moment!)
      float wave = sin(uTime * (4.8 + aRandom.y * 5.8) + aRandom.x * 62.83);
      float glint = smoothstep(0.72, 0.99, wave);
      vGlint = glint;

      vec3 rawCol = mix(aColorA, aColorB, localMorph);
      // Preserve rich deep tones while lifting illuminated highlights & selective glitter sparks
      vColor = rawCol * light + vec3(1.0, 0.96, 0.82) * (glint * 0.42 + explode * 0.22);
      vAlpha = (0.90 + 0.10 * glint) * (1.0 - uScatter * 0.18) * (1.0 - uDissolveUp * 0.65) * mix(1.0, fountainFade, localMorph);

      float isFountain = (aPartB > 1.5) ? 1.25 : 1.0;
      float sizePx = (2.3 + aRandom.y * 2.5 + glint * 2.6) * uPointScale * isFountain;
      gl_PointSize = clamp(sizePx / max(0.8, -mvPos.z), 1.8, 22.0);
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vAlpha;
    varying float vGlint;

    void main() {
      if (vAlpha < 0.05) discard;
      vec2 uv = gl_PointCoord - vec2(0.5);
      float d = length(uv);
      if (d > 0.5) discard;

      // Crisp solid sequin/glitter bead disc (razor sharp!) + delicate star-flare on glinting particles
      float disc = smoothstep(0.46, 0.22, d);
      float spec = exp(-d * d * 34.0) * 0.45;
      float starFlare = (
        exp(-abs(uv.y) * 30.0) * exp(-abs(uv.x) * 7.0) +
        exp(-abs(uv.x) * 30.0) * exp(-abs(uv.y) * 7.0)
      ) * 0.72 * vGlint;

      float mask = clamp(disc + starFlare, 0.0, 1.0);
      if (mask < 0.14) discard; // Clean depth-tested cutout so particles overlap cleanly in 3D!

      vec3 col = vColor + vec3(1.0, 0.98, 0.90) * (spec * (0.28 + 0.65 * vGlint) + starFlare * 0.55);
      gl_FragColor = vec4(col, mask * vAlpha);
    }
  `,
});

const magicAnchor = new THREE.Group();
scene.add(magicAnchor);
magicAnchor.add(new THREE.Points(morphGeo, morphMaterial));

// === TREE ORNAMENT SPRITES (Shape 0) ===
const ornamentsGroup = new THREE.Group();
magicAnchor.add(ornamentsGroup);
const ornamentLayout = [
  { tex: texStar, pos: [0.0, 1.16, 0.05], scale: 0.36 },
  { tex: texCandyCane, pos: [-0.21, 0.58, 0.26], scale: 0.23 },
  { tex: texCandyCane, pos: [0.30, 0.04, 0.36], scale: 0.24 },
  { tex: texGoldBell, pos: [0.16, 0.38, 0.34], scale: 0.21 },
  { tex: texGoldBell, pos: [-0.34, -0.22, 0.36], scale: 0.22 },
  { tex: texMiniGift, pos: [-0.26, 0.16, 0.38], scale: 0.20 },
  { tex: texMiniGift, pos: [0.24, -0.34, 0.44], scale: 0.22 },
  { tex: texMiniGift, pos: [-0.04, -0.48, 0.56], scale: 0.21 },
];
const ornamentSprites = ornamentLayout.map((item) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: item.tex, transparent: true, depthWrite: false, opacity: 0.96 }));
  sp.position.set(...item.pos);
  sp.scale.set(item.scale, item.scale, 1);
  sp.userData = { baseScale: item.scale };
  ornamentsGroup.add(sp);
  return sp;
});

// Glowing rising star accent inside opened Gift Box + Bell accent on Wreath
const giftStarAccent = new THREE.Sprite(
  new THREE.SpriteMaterial({ map: texStar, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.95 })
);
giftStarAccent.visible = false;
magicAnchor.add(giftStarAccent);

const wreathBellAccent = new THREE.Sprite(
  new THREE.SpriteMaterial({ map: texGoldBell, transparent: true, depthWrite: false, opacity: 0.95 })
);
wreathBellAccent.position.set(0.0, 0.56, 0.30);
wreathBellAccent.visible = false;
magicAnchor.add(wreathBellAccent);

// === LUMINOUS GOLDEN PALM RING ===
const palmRingMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.70, 0.70),
  new THREE.MeshBasicMaterial({ map: texPalmRing, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.94 })
);
palmRingMesh.position.set(0.0, -1.04, 0.45);
scene.add(palmRingMesh);

// === AMBIENT FULL-SCREEN SNOW & STARDUST ===
const SNOW_COUNT = 540;
const snowPos = new Float32Array(SNOW_COUNT * 3);
const snowSpeed = new Float32Array(SNOW_COUNT * 3);
for (let i = 0; i < SNOW_COUNT; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 3.8;
  snowPos[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 2.8;
  snowSpeed[i * 3] = (Math.random() - 0.5) * 0.26;
  snowSpeed[i * 3 + 1] = 0.22 + Math.random() * 0.48;
  snowSpeed[i * 3 + 2] = Math.random() * Math.PI * 2;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const ambientSnow = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({ map: texSnow, size: 0.10, transparent: true, opacity: 0.76, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xf4fbff })
);
scene.add(ambientSnow);

// === STATE MACHINE ===
const state = {
  currentShape: INITIAL_SHAPE,
  targetShape: INITIAL_SHAPE,
  headwearMode: 'wreath', // Default to Video #2's iconic Sparkling Christmas Wreath Crown!
  morphProgress: 1.0,
  scatterAmount: 0.0,
  scatterTarget: 0.0,
  dissolveUp: 0.0,
  // Live Gift Box Hinged Lid state
  boxOpenTimer: 0.0,
  boxOpenVal: 0.0,
  boxAutoOpen: true,
  boxManualClosed: false,
  spinY: -0.35,
  tiltX: 0.16,
  stateTimer: 0.0,
  sleighFlightT: 0.0,
  palmTarget: new THREE.Vector2(0.0, -0.56),
  palmSmooth: new THREE.Vector2(0.0, -0.56),
  palmScale: 1.0,
  handDetected: true,
  isFist: false,
  manualFist: false,
  pointerFistActive: false,
  // Face / Head AR targets
  faceDetected: false,
  headPosTarget: new THREE.Vector3(0, 0.88, 0.22),
  headPosSmooth: new THREE.Vector3(0, 0.88, 0.22),
  headScaleTarget: 0.68,
  headScaleSmooth: 0.68,
  headRotTarget: new THREE.Euler(0.10, 0, 0),
  headRotSmooth: new THREE.Euler(0.10, 0, 0),
  prevHeadRoll: 0,
  nosePosTarget: new THREE.Vector3(0, 0.45, 0.4),
  nosePosSmooth: new THREE.Vector3(0, 0.45, 0.4),
  leftCheekTarget: new THREE.Vector3(-0.32, 0.40, 0.35),
  leftCheekSmooth: new THREE.Vector3(-0.32, 0.40, 0.35),
  rightCheekTarget: new THREE.Vector3(0.32, 0.40, 0.35),
  rightCheekSmooth: new THREE.Vector3(0.32, 0.40, 0.35),
  webcamActive: false,
  pointerHovering: false,
};

function startMorphTo(nextIdx) {
  const clamped = ((nextIdx % allShapes.length) + allShapes.length) % allShapes.length;
  const curPosAttr = morphGeo.getAttribute('position');
  const tgtPosAttr = morphGeo.getAttribute('aTarget');
  const curColAttr = morphGeo.getAttribute('aColorA');
  const tgtColAttr = morphGeo.getAttribute('aColorB');
  const partBAttr = morphGeo.getAttribute('aPartB');

  curPosAttr.array.set(tgtPosAttr.array);
  curColAttr.array.set(tgtColAttr.array);
  tgtPosAttr.array.set(allShapes[clamped].pos);
  tgtColAttr.array.set(allShapes[clamped].col);
  partBAttr.array.set(allShapes[clamped].part);

  curPosAttr.needsUpdate = true;
  tgtPosAttr.needsUpdate = true;
  curColAttr.needsUpdate = true;
  tgtColAttr.needsUpdate = true;
  partBAttr.needsUpdate = true;

  state.currentShape = state.targetShape;
  state.targetShape = clamped;
  state.morphProgress = 0.0;
  state.stateTimer = 0.0;
  state.scatterAmount = Math.max(state.scatterAmount, 0.78);
  state.dissolveUp = 0.0;

  // Reset Gift Box to CLOSED so the viewer watches the live hinged lid opening sequence every time!
  if (clamped === GIFT_INDEX) {
    state.boxOpenTimer = 0.0;
    state.boxOpenVal = 0.0;
    state.boxAutoOpen = true;
    state.boxManualClosed = false;
  }
  if (clamped === SLEIGH_INDEX) {
    state.sleighFlightT = 0.0;
  }
  updateShapeUI();
}

function updateShapeUI() {
  const meta = SHAPE_META[state.targetShape];
  shapeHint.textContent = meta.hint;
  Array.from(shapeButtonsRoot.children).forEach((btn, idx) => {
    btn.classList.toggle('active', idx === state.targetShape);
  });
}

function updateHeadwearUI() {
  Array.from(headwearButtonsRoot.children).forEach((btn, idx) => {
    btn.classList.toggle('active', HEADWEAR_MODES[idx].id === state.headwearMode);
  });
  headwearRig.setMode(state.headwearMode);
}

function updateFistButtonUI() {
  if (state.manualFist) {
    btnFistSim.textContent = '🖐️ Xòe tay & Biến hình tiếp';
    btnFistSim.classList.add('primary');
  } else {
    btnFistSim.textContent = '✊ Giả lập Nắm tay / Tan bụi';
    btnFistSim.classList.remove('primary');
  }
}

// Build 6 Headwear buttons
HEADWEAR_MODES.forEach((mode) => {
  const btn = document.createElement('button');
  btn.className = 'headwear-btn' + (mode.id === state.headwearMode ? ' active' : '');
  btn.textContent = mode.label;
  btn.addEventListener('click', () => {
    state.headwearMode = mode.id;
    updateHeadwearUI();
  });
  headwearButtonsRoot.appendChild(btn);
});

// Build 12 Shape selector buttons
SHAPE_META.forEach((meta, idx) => {
  const btn = document.createElement('button');
  btn.className = 'shape-btn' + (idx === state.targetShape ? ' active' : '');
  btn.textContent = meta.badge;
  btn.addEventListener('click', () => {
    state.manualFist = false;
    state.pointerFistActive = false;
    state.isFist = false;
    updateFistButtonUI();
    startMorphTo(idx);
  });
  shapeButtonsRoot.appendChild(btn);
});

// Dedicated Gift Box Open / Close replay button!
btnGiftOpen.addEventListener('click', () => {
  state.manualFist = false;
  state.pointerFistActive = false;
  state.isFist = false;
  updateFistButtonUI();
  if (state.targetShape !== GIFT_INDEX) {
    startMorphTo(GIFT_INDEX);
  } else {
    // Toggle between tightly closed and live hinged opening animation
    if (state.boxOpenVal > 0.5) {
      state.boxAutoOpen = false;
      state.boxManualClosed = true;
    } else {
      state.boxManualClosed = false;
      state.boxAutoOpen = true;
      state.boxOpenTimer = 0.72; // Start opening immediately!
    }
  }
});

btnFistSim.addEventListener('click', () => {
  state.manualFist = !state.manualFist;
  state.pointerFistActive = false;
  updateFistButtonUI();
  if (!state.manualFist) {
    startMorphTo(state.targetShape + 1);
  }
});

// Pointer interaction on the 9:16 stage (Demo Virtual Hand)
function updatePointerPalm(ev) {
  if (state.webcamActive) return;
  const rect = stageContainer.getBoundingClientRect();
  const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  const ny = -(((ev.clientY - rect.top) / rect.height) * 2 - 1);
  state.palmTarget.set(
    THREE.MathUtils.clamp(nx, -0.68, 0.68),
    THREE.MathUtils.clamp(ny, -0.82, 0.55)
  );
  state.pointerHovering = true;
}

stageContainer.addEventListener('pointermove', updatePointerPalm);
stageContainer.addEventListener('pointerdown', (ev) => {
  updatePointerPalm(ev);
  if (!state.webcamActive) state.pointerFistActive = true;
});
window.addEventListener('pointerup', () => {
  if (!state.webcamActive && state.pointerFistActive) {
    state.pointerFistActive = false;
    startMorphTo(state.targetShape + 1);
  }
});
stageContainer.addEventListener('pointerleave', () => {
  state.pointerHovering = false;
});

// === REAL-TIME WEBCAM + MEDIAPIPE HAND & FACE LANDMARKERS ===
let handLandmarker = null;
let faceLandmarker = null;
let lastVideoTime = -1;
let mediaStream = null;
let prevFistState = false;

function videoLandmarkToWorld(lmX, lmY, zPlane = 0.0) {
  const videoAspect = bgUniforms.uVideoAspect.value;
  const ratio = videoAspect / ASPECT;
  let sx = 1.0 - lmX;
  let sy = lmY;
  if (ratio > 1.0) sx = (sx - 0.5) * ratio + 0.5;
  else sy = (sy - 0.5) / ratio + 0.5;
  const ndcX = sx * 2.0 - 1.0;
  const ndcY = -(sy * 2.0 - 1.0);
  const scaleAtZ = (camera.position.z - zPlane) / camera.position.z;
  return new THREE.Vector3(ndcX * WORLD_HALF_W * scaleAtZ, ndcY * WORLD_HALF_H * scaleAtZ, zPlane);
}

async function initTrackers() {
  if (handLandmarker && faceLandmarker) return;
  trackingTelemetry.textContent = 'Đang tải MediaPipe Hand + Face AR...';
  const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
  const fileset = await vision.FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
  );
  const [hl, fl] = await Promise.all([
    vision.HandLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    }),
    vision.FaceLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numFaces: 1,
      minFaceDetectionConfidence: 0.5,
      minFacePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    }),
  ]);
  handLandmarker = hl;
  faceLandmarker = fl;
}

async function toggleWebcam() {
  if (state.webcamActive) {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    state.webcamActive = false;
    state.faceDetected = false;
    bgUniforms.uHasVideo.value = 0;
    btnWebcam.textContent = '📷 Bật Webcam (Hand + Head AR)';
    trackingTelemetry.textContent = 'Trạng thái: Chế độ Demo Studio';
    return;
  }

  try {
    btnWebcam.textContent = '⏳ Đang mở Camera...';
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    webcamVideo.srcObject = mediaStream;
    await webcamVideo.play();

    const videoTex = new THREE.VideoTexture(webcamVideo);
    videoTex.colorSpace = THREE.SRGBColorSpace;
    bgUniforms.uVideoTex.value = videoTex;
    bgUniforms.uVideoAspect.value = (webcamVideo.videoWidth || 1280) / Math.max(1, webcamVideo.videoHeight || 720);
    bgUniforms.uHasVideo.value = 1;
    state.webcamActive = true;
    btnWebcam.textContent = '⏹ Tắt Webcam (Về Demo)';

    try {
      await initTrackers();
      trackingTelemetry.textContent = 'Hand + Head AR: Đang hoạt động · Đội mũ/vòng & giơ tay đổi 12 hình!';
    } catch (mpErr) {
      console.warn('MediaPipe load error:', mpErr);
      trackingTelemetry.textContent = 'Camera đã bật (AI Tracking offline — dùng nút/chuột để điều khiển)';
    }
  } catch (err) {
    console.warn('Webcam unavailable:', err);
    btnWebcam.textContent = '📷 Bật Webcam (Hand + Head AR)';
    trackingTelemetry.textContent = 'Không truy cập được Webcam — tiếp tục ở chế độ Demo Studio';
  }
}
btnWebcam.addEventListener('click', toggleWebcam);

function detectTrackersFrame(nowMs) {
  if (!state.webcamActive || webcamVideo.readyState < 2) return;
  if (webcamVideo.currentTime === lastVideoTime) return;
  lastVideoTime = webcamVideo.currentTime;

  const statusParts = [];

  if (faceLandmarker) {
    const fRes = faceLandmarker.detectForVideo(webcamVideo, nowMs);
    if (fRes.faceLandmarks && fRes.faceLandmarks.length > 0) {
      const flm = fRes.faceLandmarks[0];
      const topForehead = videoLandmarkToWorld(flm[10].x, flm[10].y, 0.18);
      const leftTemple = videoLandmarkToWorld(flm[234].x, flm[234].y, 0.18);
      const rightTemple = videoLandmarkToWorld(flm[454].x, flm[454].y, 0.18);
      const noseTip = videoLandmarkToWorld(flm[1].x, flm[1].y, 0.42);
      const leftCheek = videoLandmarkToWorld(flm[50].x, flm[50].y, 0.34);
      const rightCheek = videoLandmarkToWorld(flm[280].x, flm[280].y, 0.34);

      const headWidth = leftTemple.distanceTo(rightTemple);
      const roll = Math.atan2(leftTemple.y - rightTemple.y, leftTemple.x - rightTemple.x);
      const midTempleX = (leftTemple.x + rightTemple.x) * 0.5;
      const yaw = THREE.MathUtils.clamp(((noseTip.x - midTempleX) / Math.max(0.2, headWidth)) * 1.45, -0.65, 0.65);

      const userYOffset = parseFloat(rngHeadOffset.value) * headWidth;
      const headScale = THREE.MathUtils.clamp(headWidth * 1.28, 0.35, 1.55);

      const upX = -Math.sin(roll);
      const upY = Math.cos(roll);
      const modeLift = state.headwearMode === 'wreath' ? 0.06 : state.headwearMode === 'earmuffs' ? -0.02 : 0.12;
      const lift = headWidth * modeLift + userYOffset;
      state.headPosTarget.set(topForehead.x + upX * lift, topForehead.y + upY * lift, 0.18);
      state.headScaleTarget = headScale;
      state.headRotTarget.set(state.headwearMode === 'wreath' ? 0.22 : 0.08, yaw, roll);
      state.nosePosTarget.copy(noseTip);
      state.leftCheekTarget.copy(leftCheek);
      state.rightCheekTarget.copy(rightCheek);
      state.faceDetected = true;
      statusParts.push('Đầu AR ✓');
    } else {
      state.faceDetected = false;
    }
  }

  if (handLandmarker) {
    const hRes = handLandmarker.detectForVideo(webcamVideo, nowMs);
    if (hRes.landmarks && hRes.landmarks.length > 0) {
      const lm = hRes.landmarks[0];
      const palmIdx = [0, 5, 9, 13, 17];
      let px = 0, py = 0;
      for (const id of palmIdx) { px += lm[id].x; py += lm[id].y; }
      px /= palmIdx.length;
      py /= palmIdx.length;

      const palmWorld = videoLandmarkToWorld(px, py, 0.0);
      state.palmTarget.set(palmWorld.x / WORLD_HALF_W, palmWorld.y / WORLD_HALF_H);

      const palmLen = Math.hypot(lm[9].x - lm[0].x, lm[9].y - lm[0].y) + 1e-4;
      state.palmScale = THREE.MathUtils.clamp(palmLen * 5.2, 0.65, 1.38);

      const tips = [8, 12, 16, 20];
      let avgTipDist = 0;
      for (const tid of tips) avgTipDist += Math.hypot(lm[tid].x - px, lm[tid].y - py);
      const openness = avgTipDist / tips.length / palmLen;

      state.handDetected = true;
      const fistNow = openness < 1.12;
      const openNow = openness > 1.48;
      if (fistNow && !prevFistState) {
        state.isFist = true;
        prevFistState = true;
      } else if (openNow && prevFistState) {
        state.isFist = false;
        prevFistState = false;
        startMorphTo(state.targetShape + 1);
      }
      statusParts.push(state.isFist ? 'Tay: Nắm ✊' : 'Tay: Xòe 🖐️');
    } else {
      state.handDetected = false;
    }
  }

  trackingTelemetry.textContent =
    statusParts.length > 0 ? `AR Tracking: ${statusParts.join(' · ')}` : 'AR Tracking: Đưa mặt & bàn tay vào khung hình...';
}

// === BUILT-IN 9:16 15-SECOND DEMO VIDEO RECORDER ===
let mediaRecorder = null;
let recordedChunks = [];
let recStartMs = 0;
let recInterval = null;

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
  clearInterval(recInterval);
  recInterval = null;
  btnRecord.classList.remove('recording');
  btnRecord.textContent = '⏺ Quay Video 9:16 (15s)';
  recTimerPill.style.display = 'none';
}

btnRecord.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    stopRecording();
    return;
  }
  if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
    trackingTelemetry.textContent = 'Trình duyệt không hỗ trợ MediaRecorder — hãy dùng Chrome/Edge.';
    return;
  }

  recordedChunks = [];
  const stream = canvas.captureStream(30);
  const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  mediaRecorder = new MediaRecorder(stream, chosenMime ? { mimeType: chosenMime } : undefined);

  mediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
  };
  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: chosenMime || 'video/webm' });
    const url = URL.createObjectURL(blob);
    const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurora-noel-magic-demo-9x16.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    trackingTelemetry.textContent = `Đã lưu video Demo 9:16 (aurora-noel-magic-demo-9x16.${ext})!`;
  };

  mediaRecorder.start(200);
  recStartMs = performance.now();
  btnRecord.classList.add('recording');
  btnRecord.textContent = '⏹ Dừng & Lưu Video';
  recTimerPill.style.display = 'inline-flex';
  recTimerText.textContent = '00:00 / 00:15';
  recInterval = setInterval(() => {
    const sec = Math.floor((performance.now() - recStartMs) / 1000);
    recTimerText.textContent = `00:${String(sec).padStart(2, '0')} / 00:15`;
    if (sec >= 15) stopRecording();
  }, 200);
});

// === MAIN ANIMATION LOOP ===
let prevTime = performance.now();
let frames = 0;
let fpsClock = prevTime;

function easeOutBack(t) {
  const c1 = 1.25;
  const c3 = c1 + 1.0;
  return 1.0 + c3 * Math.pow(t - 1.0, 3) + c1 * Math.pow(t - 1.0, 2);
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - prevTime) * 0.001, 0.05);
  prevTime = now;
  const elapsed = now * 0.001;

  frames++;
  if (now - fpsClock >= 600) {
    const fps = Math.round((frames * 1000) / (now - fpsClock));
    fpsCounter.textContent = `${fps} FPS · ${PARTICLE_COUNT.toLocaleString()} GPU Particles`;
    frames = 0;
    fpsClock = now;
  }

  // 1. Live MediaPipe tracking OR Studio Demo choreography
  if (state.webcamActive) {
    detectTrackersFrame(now);
  } else {
    if (!state.pointerHovering) {
      state.palmTarget.set(Math.sin(elapsed * 0.8) * 0.07, -0.58 + Math.cos(elapsed * 1.1) * 0.035);
      state.handDetected = true;
      state.palmScale = 1.0;
    }
    const userYOff = parseFloat(rngHeadOffset.value);
    const baseDemoY = state.headwearMode === 'wreath' ? 1.02 : state.headwearMode === 'earmuffs' ? 1.08 : 0.86;
    const demoHeadY = (state.targetShape === SLEIGH_INDEX ? 0.36 : baseDemoY) + userYOff * 0.65;
    state.headPosTarget.set(Math.sin(elapsed * 0.7) * 0.05, demoHeadY + Math.sin(elapsed * 1.8) * 0.025, 0.22);
    state.headScaleTarget = state.headwearMode === 'wreath' ? 0.78 : 0.66;
    state.headRotTarget.set(
      state.headwearMode === 'wreath' ? 0.24 : 0.10,
      Math.sin(elapsed * 0.9) * 0.22,
      Math.sin(elapsed * 1.2) * 0.07
    );
  }

  state.palmSmooth.lerp(state.palmTarget, 1.0 - Math.exp(-dt * 10.0));
  const activeFist = state.isFist || state.manualFist || state.pointerFistActive;

  // 2. Update 3D AR Headwear + Rudolph Nose + Rosy Cheek Sparkles
  const showHeadwear = state.headwearMode !== 'off' && (!state.webcamActive || state.faceDetected);
  headwearRig.root.visible = showHeadwear;
  if (showHeadwear) {
    const smoothK = 1.0 - Math.exp(-dt * 12.0);
    state.headPosSmooth.lerp(state.headPosTarget, smoothK);
    state.headScaleSmooth = THREE.MathUtils.lerp(state.headScaleSmooth, state.headScaleTarget, smoothK);
    state.headRotSmooth.x = THREE.MathUtils.lerp(state.headRotSmooth.x, state.headRotTarget.x, smoothK);
    state.headRotSmooth.y = THREE.MathUtils.lerp(state.headRotSmooth.y, state.headRotTarget.y, smoothK);
    state.headRotSmooth.z = THREE.MathUtils.lerp(state.headRotSmooth.z, state.headRotTarget.z, smoothK);

    const rollVel = (state.headRotSmooth.z - state.prevHeadRoll) / Math.max(0.008, dt);
    state.prevHeadRoll = state.headRotSmooth.z;

    headwearRig.root.position.copy(state.headPosSmooth);
    headwearRig.root.scale.setScalar(state.headScaleSmooth);
    headwearRig.root.rotation.copy(state.headRotSmooth);
    headwearRig.animateProps(elapsed, rollVel);
  }

  const showRudolph = chkRudolph.checked && state.webcamActive && state.faceDetected;
  headwearRig.rudolphNoseGroup.visible = showRudolph;
  if (showRudolph) {
    state.nosePosSmooth.lerp(state.nosePosTarget, 1.0 - Math.exp(-dt * 15.0));
    headwearRig.rudolphNoseGroup.position.copy(state.nosePosSmooth);
    headwearRig.rudolphNoseGroup.scale.setScalar(state.headScaleSmooth * 0.68);
  }

  const showBlush = chkBlush.checked && state.webcamActive && state.faceDetected;
  headwearRig.leftCheekGroup.visible = showBlush;
  headwearRig.rightCheekGroup.visible = showBlush;
  if (showBlush) {
    const k = 1.0 - Math.exp(-dt * 14.0);
    state.leftCheekSmooth.lerp(state.leftCheekTarget, k);
    state.rightCheekSmooth.lerp(state.rightCheekTarget, k);
    headwearRig.leftCheekGroup.position.copy(state.leftCheekSmooth);
    headwearRig.rightCheekGroup.position.copy(state.rightCheekSmooth);
    headwearRig.leftCheekGroup.scale.setScalar(state.headScaleSmooth * 0.82);
    headwearRig.rightCheekGroup.scale.setScalar(state.headScaleSmooth * 0.82);
  }

  // 3. Auto-cycle every 4.4s (gives the Gift Box plenty of time to form closed -> open wide -> burst!)
  state.stateTimer += dt;
  const cycleLimit = state.targetShape === GIFT_INDEX ? 4.8 : 3.8;
  if (chkAutoCycle.checked && !activeFist && state.stateTimer >= cycleLimit) {
    startMorphTo(state.targetShape + 1);
  }

  // 4. Morph progress, LIVE Hinged Gift Box Opening sequence & fist scatter
  state.morphProgress = Math.min(1.0, state.morphProgress + dt * 1.18);
  const isGift = state.targetShape === GIFT_INDEX;
  const isSleigh = state.targetShape === SLEIGH_INDEX;

  if (isGift && !activeFist) {
    if (state.boxManualClosed) {
      state.boxOpenVal = THREE.MathUtils.lerp(state.boxOpenVal, 0.0, dt * 7.5);
    } else if (state.boxAutoOpen) {
      state.boxOpenTimer += dt;
      // Hold tightly CLOSED for 0.75s after morphing, then smoothly swing open 0° -> 84° over 0.85s!
      const holdSec = 0.75;
      const openDur = 0.85;
      if (state.boxOpenTimer < holdSec) {
        state.boxOpenVal = THREE.MathUtils.lerp(state.boxOpenVal, 0.0, dt * 10.0);
      } else {
        const rawT = Math.min(1.0, (state.boxOpenTimer - holdSec) / openDur);
        state.boxOpenVal = Math.min(1.04, easeOutBack(rawT));
      }
    }
  } else {
    state.boxOpenVal = THREE.MathUtils.lerp(state.boxOpenVal, 0.0, dt * 8.0);
  }

  if (activeFist) {
    if (isSleigh) {
      state.dissolveUp = THREE.MathUtils.lerp(state.dissolveUp, 1.0, dt * 3.8);
      state.scatterTarget = 0.25;
    } else {
      state.scatterTarget = 1.0;
      state.dissolveUp = THREE.MathUtils.lerp(state.dissolveUp, 0.0, dt * 5.0);
    }
  } else {
    state.scatterTarget = 0.0;
    state.dissolveUp = THREE.MathUtils.lerp(state.dissolveUp, 0.0, dt * 6.0);
  }
  state.scatterAmount = THREE.MathUtils.lerp(state.scatterAmount, state.scatterTarget, dt * 5.2);

  // 5. Golden Palm Ring tracking
  const palmWorldX = state.palmSmooth.x * WORLD_HALF_W;
  const palmWorldY = state.palmSmooth.y * WORLD_HALF_H;
  palmRingMesh.visible = chkPalmRing.checked && state.handDetected;
  palmRingMesh.position.set(palmWorldX, palmWorldY, 0.45);
  const ringPulse = (1.0 + 0.06 * Math.sin(elapsed * 4.5) + state.scatterAmount * 0.18) * state.palmScale;
  palmRingMesh.scale.set(ringPulse, ringPulse, 1);
  palmRingMesh.rotation.z = elapsed * 0.42;

  // 6. Position & orient 3D Particle Shape
  if (isSleigh) {
    state.sleighFlightT = (state.sleighFlightT + dt * 0.24) % 1.0;
    const u = state.sleighFlightT;
    const fx = -0.34 + u * 0.68;
    const fy = (showHeadwear && !state.webcamActive ? 1.32 : 0.92) + Math.sin(u * Math.PI) * 0.22 + Math.sin(elapsed * 7.2) * 0.025;
    magicAnchor.position.lerp(new THREE.Vector3(fx, fy, 0.0), dt * 6.5);
    magicAnchor.scale.lerp(new THREE.Vector3(0.58, 0.58, 0.58), dt * 6.0);
    state.spinY = THREE.MathUtils.lerp(state.spinY, 0.14 * Math.sin(elapsed * 1.4), dt * 5.0);
    state.tiltX = THREE.MathUtils.lerp(state.tiltX, 0.04, dt * 5.0);
  } else {
    const hoverY = Math.sin(elapsed * 2.3) * 0.032;
    const liftAbovePalm = (showHeadwear && !state.webcamActive ? 0.68 : 0.80) * state.palmScale;
    magicAnchor.position.lerp(new THREE.Vector3(palmWorldX, palmWorldY + liftAbovePalm + hoverY, 0.05), dt * 8.5);
    const sc = (showHeadwear && !state.webcamActive ? 0.70 : 0.80) * state.palmScale;
    magicAnchor.scale.lerp(new THREE.Vector3(sc, sc, sc), dt * 6.0);

    // Keep Gift Box at a flattering 3/4 hero angle so the hinged opening faces the camera cleanly!
    if (isGift) {
      state.spinY = THREE.MathUtils.lerp(state.spinY, -0.34 + Math.sin(elapsed * 1.0) * 0.22, dt * 5.0);
      state.tiltX = THREE.MathUtils.lerp(state.tiltX, 0.20, dt * 5.0);
    } else if ([2, 5, 6, 7, 9, 10].includes(state.targetShape)) {
      // Face-forward gentle 3D sway so front details (door/windows/bow/face) always shine toward camera!
      state.spinY = THREE.MathUtils.lerp(state.spinY, Math.sin(elapsed * 1.1) * 0.42, dt * 5.0);
      state.tiltX = THREE.MathUtils.lerp(state.tiltX, 0.08, dt * 5.0);
    } else {
      // Full 360° smooth showcase rotation for Tree, Snowman, Gingerbread House, Snow Globe, Crystal Snowflake
      state.spinY += dt * 0.52;
      state.tiltX = THREE.MathUtils.lerp(state.tiltX, 0.08, dt * 5.0);
    }
  }

  // 7. Accent sprites (Tree Ornaments, Gift Box Rising Star when opened, Wreath Bell)
  const formWeight = !activeFist ? THREE.MathUtils.smoothstep(state.morphProgress, 0.45, 0.95) : 0.0;

  const treeWeight = state.targetShape === 0 ? formWeight : 0.0;
  ornamentsGroup.visible = treeWeight > 0.02;
  if (ornamentsGroup.visible) {
    ornamentsGroup.rotation.y = state.spinY;
    for (let i = 0; i < ornamentSprites.length; i++) {
      const sp = ornamentSprites[i];
      const pulse = 1.0 + 0.08 * Math.sin(elapsed * 4.0 + i * 1.3);
      const s = sp.userData.baseScale * treeWeight * pulse;
      sp.scale.set(s, s, 1);
      sp.material.opacity = treeWeight;
    }
  }

  // Rising golden star pops out of the Gift Box ONLY as the hinged lid swings open!
  const giftOpenVis = isGift && !activeFist ? THREE.MathUtils.smoothstep(state.boxOpenVal, 0.25, 0.92) * formWeight : 0.0;
  giftStarAccent.visible = giftOpenVis > 0.02;
  if (giftStarAccent.visible) {
    const riseY = 0.20 + giftOpenVis * 0.36 + Math.sin(elapsed * 4.0) * 0.04;
    giftStarAccent.position.set(0.02, riseY, 0.14);
    const s = 0.42 * giftOpenVis * (1.0 + 0.14 * Math.sin(elapsed * 5.2));
    giftStarAccent.scale.set(s, s, 1);
    giftStarAccent.material.opacity = giftOpenVis;
  }

  const wreathWeight = state.targetShape === 2 ? formWeight : 0.0;
  wreathBellAccent.visible = wreathWeight > 0.02;
  if (wreathBellAccent.visible) {
    wreathBellAccent.position.set(Math.sin(elapsed * 2.6) * 0.02, 0.56, 0.30);
    const s = 0.28 * wreathWeight;
    wreathBellAccent.scale.set(s, s, 1);
    wreathBellAccent.material.opacity = wreathWeight;
  }

  // 8. Ambient falling snow
  ambientSnow.visible = chkSnowBeauty.checked;
  if (ambientSnow.visible) {
    const arr = snowGeo.getAttribute('position').array;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const k = i * 3;
      arr[k] += (snowSpeed[k] + Math.sin(elapsed * 1.2 + snowSpeed[k + 2]) * 0.18) * dt;
      arr[k + 1] -= snowSpeed[k + 1] * dt;
      if (arr[k + 1] < -2.65) {
        arr[k + 1] = 2.65;
        arr[k] = (Math.random() - 0.5) * 3.8;
      }
      if (arr[k] > 1.95) arr[k] = -1.95;
      if (arr[k] < -1.95) arr[k] = 1.95;
    }
    snowGeo.getAttribute('position').needsUpdate = true;
  }

  // 9. Update uniforms & HUD badge
  const boldMul = parseFloat(rngBoldness.value || '1.15');
  boldnessVal.textContent = `${boldMul.toFixed(2)}x`;
  morphUniforms.uPointScale.value = renderer.getPixelRatio() * 2.85 * boldMul;

  bgUniforms.uTime.value = elapsed;
  bgUniforms.uBeauty.value = chkSnowBeauty.checked ? 1.0 : 0.0;

  morphUniforms.uMorph.value = state.morphProgress;
  morphUniforms.uScatter.value = state.scatterAmount;
  morphUniforms.uDissolveUp.value = state.dissolveUp;
  morphUniforms.uBoxOpen.value = Math.max(0.0, state.boxOpenVal);
  morphUniforms.uTime.value = elapsed;
  morphUniforms.uSpinY.value = state.spinY;
  morphUniforms.uTiltX.value = state.tiltX;

  const modeLabel = state.webcamActive ? 'Webcam AR' : 'Demo Studio';
  let shapeLabel = SHAPE_META[state.targetShape].name;
  if (isGift && !activeFist) {
    shapeLabel = state.boxOpenVal > 0.35 ? 'Hộp quà (Đang mở nắp ✨)' : 'Hộp quà (Đóng kín)';
  }
  gestureStatus.textContent = `${modeLabel} · ${activeFist ? 'Nắm tay (Tan bụi)' : shapeLabel}`;
  statusDot.classList.toggle('fist', activeFist);

  // 10. Render passes
  renderer.autoClear = false;
  renderer.clear();
  renderer.render(bgScene, bgCamera);
  renderer.clearDepth();
  renderer.render(scene, camera);
}

window.__auroraNoel = {
  selectShape: (idx) => {
    chkAutoCycle.checked = false;
    state.manualFist = false;
    state.pointerFistActive = false;
    state.isFist = false;
    updateFistButtonUI();
    startMorphTo(idx);
  },
  selectHeadwear: (modeId) => {
    state.headwearMode = modeId;
    updateHeadwearUI();
  },
  setGiftOpen: (open) => {
    state.boxAutoOpen = false;
    state.boxManualClosed = !open;
    state.boxOpenVal = open ? 1.0 : 0.0;
  },
};

updateShapeUI();
updateHeadwearUI();
requestAnimationFrame(animate);
