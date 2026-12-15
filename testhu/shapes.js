/**
 * shapes.js — Hyper-Detailed High-Density 3D Point-Cloud Samplers (up to 60,000 GPU particles!)
 * Designed for bold, jewel-toned NormalBlending rendering with crisp silhouettes,
 * deep shadows (true black charcoal, rich evergreen, velvet crimson, warm gingerbread),
 * gleaming metallic highlights, and live hinged Gift Box opening (Part 0/1/2).
 */

export const PARTICLE_COUNT = 45000;

export const SHAPE_META = [
  { id: 'tree', name: 'Cây thông Noel', badge: '🎄 Cây thông', hint: 'Cây thông 5 tầng siêu đậm nét · Xòe tay giữ, nắm tay nổ tan thành bụi sao' },
  { id: 'gift', name: 'Hộp quà Mở Nắp', badge: '🎁 Hộp quà Mở Nắp', hint: 'Hộp quà đóng kín → tự bật nắp bản lề 84° phun suối sao vàng như bản gốc!' },
  { id: 'wreath', name: 'Vòng nguyệt quế', badge: '🌿 Vòng nguyệt quế', hint: 'Vòng lá thông tuyết đậm nét, nơ nhung đỏ viền vàng & chuỗi đèn xoắn' },
  { id: 'sleigh', name: 'Ông già Noel & Tuần lộc', badge: '🛷 Xe tuần lộc', hint: 'Xe tuần lộc bay trên đầu · Nắm tay để tan thành bụi lấp lánh' },
  { id: 'snowman', name: 'Người tuyết khăn đỏ', badge: '⛄ Người tuyết', hint: 'Người tuyết đậm nét với mũ đen tuyền, khăn đỏ, mũi cà rốt & khuy than' },
  { id: 'bells', name: 'Đôi chuông vàng', badge: '🔔 Đôi chuông', hint: 'Đôi chuông vàng ánh kim đan chéo kết nơ đỏ, lá nhựa ruồi & sóng chuông' },
  { id: 'stocking', name: 'Tất quà Noel', badge: '🧦 Tất quà Noel', hint: 'Tất đỏ họa tiết tuyết trắng, cổ lông xù đầy ắp kẹo gậy & hộp quà' },
  { id: 'house', name: 'Ngôi nhà Bánh gừng', badge: '🏠 Nhà bánh gừng', hint: 'Nhà bánh gừng viền kem trắng, cửa sổ vàng rực, kẹo màu & ống khói tuyết' },
  { id: 'globe', name: 'Quả cầu tuyết Noel', badge: '🔮 Quả cầu tuyết', hint: 'Quả cầu pha lê chứa cây thông mini, nhà tuyết nhỏ & đế gỗ viền vàng' },
  { id: 'ginger', name: 'Người bánh gừng', badge: '🍪 Người bánh gừng', hint: 'Bánh quy gừng sắc nét với viền kem trắng, nơ đỏ & 3 nút kẹo màu' },
  { id: 'candyheart', name: 'Trái tim Kẹo gậy', badge: '🍬 Tim Kẹo gậy', hint: 'Đôi kẹo gậy sọc đỏ–trắng uốn tim đứng, nơ vàng & sao sáng ở giữa' },
  { id: 'snowflake', name: 'Bông tuyết Pha lê', badge: '❄️ Pha lê Cực quang', hint: 'Tinh thể tuyết 6 cánh sắc nét pha ánh xanh cực quang & vàng champagne' },
];

function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function setPt(pos, col, part, i, x, y, z, r, g, b, pTag = 0.0) {
  const k = i * 3;
  pos[k] = x;
  pos[k + 1] = y;
  pos[k + 2] = z;
  col[k] = r;
  col[k + 1] = g;
  col[k + 2] = b;
  part[i] = pTag;
}

function sampleSegment(rng, ax, ay, az, bx, by, bz, radius) {
  const t = rng();
  const ang = rng() * Math.PI * 2;
  const r = Math.sqrt(rng()) * radius;
  return [
    ax + (bx - ax) * t + Math.cos(ang) * r,
    ay + (by - ay) * t + Math.sin(ang) * r,
    az + (bz - az) * t + (rng() - 0.5) * radius * 1.25,
  ];
}

function sampleSphereSurface(rng, cx, cy, cz, rx, ry, rz, shell = 0.88) {
  const u = rng();
  const v = rng();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const rad = shell + (1 - shell) * Math.cbrt(rng());
  const sp = Math.sin(phi);
  return [
    cx + rx * rad * sp * Math.cos(theta),
    cy + ry * rad * Math.cos(phi),
    cz + rz * rad * sp * Math.sin(theta),
  ];
}

function sampleStarFilled(rng, cx, cy, cz, outerR, innerR, thickness = 0.04) {
  const ptIdx = Math.floor(rng() * 10);
  const a0 = Math.PI * 0.5 + (ptIdx * Math.PI) / 5;
  const a1 = Math.PI * 0.5 + (((ptIdx + 1) % 10) * Math.PI) / 5;
  const r0 = ptIdx % 2 === 0 ? outerR : innerR;
  const r1 = (ptIdx + 1) % 2 === 0 ? outerR : innerR;
  const t = rng();
  const edgeBias = rng() < 0.55 ? 0.88 + 0.12 * rng() : Math.sqrt(rng());
  const x = (r0 * Math.cos(a0) * (1 - t) + r1 * Math.cos(a1) * t) * edgeBias;
  const y = (r0 * Math.sin(a0) * (1 - t) + r1 * Math.sin(a1) * t) * edgeBias;
  const z = (1 - edgeBias) * (rng() < 0.5 ? 1 : -1) * thickness + (rng() - 0.5) * 0.014;
  return [cx + x, cy + y, cz + z, edgeBias];
}

/** Shape 0: Ultra-Dense Sparkling 5-Tier Christmas Tree */
function buildChristmasTree(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20261225);

  // Pre-generate 32 crisp 3D glossy ornament baubles spiraling around the pine tiers
  const baubles = [];
  const bCols = [
    [0.98, 0.10, 0.18], // Ruby red
    [1.00, 0.82, 0.18], // Metallic gold
    [0.95, 0.99, 1.00], // Silver pearl
    [0.18, 0.88, 1.00], // Aurora cyan
  ];
  for (let b = 0; b < 32; b++) {
    const t = (b + 0.4) / 32;
    const y = -0.60 + t * 1.54;
    const r = (1 - t) * 0.68 + 0.06;
    const a = t * Math.PI * 2 * 4.5;
    baubles.push([r * Math.cos(a), y, r * Math.sin(a), bCols[b % bCols.length]]);
  }

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.055) {
      // Sculpted radiant 3D golden 5-pointed star topper
      const [x, y, z, edge] = sampleStarFilled(rng, 0, 1.15, 0, 0.18, 0.072, 0.045);
      setPt(pos, col, part, i, x, y, z, 1.0, edge > 0.85 ? 0.96 : 0.84, edge > 0.85 ? 0.62 : 0.20);
    } else if (p < 0.095) {
      // Textured warm cedar trunk + golden skirt ring
      const h = rng() * 0.25 - 0.89;
      const ang = rng() * Math.PI * 2;
      const r = (0.09 + rng() * 0.025) * (0.75 + 0.25 * rng());
      setPt(pos, col, part, i, r * Math.cos(ang), h, r * Math.sin(ang), 0.48, 0.26, 0.12);
    } else if (p < 0.19) {
      // 32 Crisp 3D glossy spherical baubles embedded on the pine surface
      const b = baubles[Math.floor(rng() * baubles.length)];
      const [x, y, z] = sampleSphereSurface(rng, b[0], b[1], b[2], 0.052, 0.052, 0.052, 0.78);
      setPt(pos, col, part, i, x, y, z, b[3][0], b[3][1], b[3][2]);
    } else if (p < 0.32) {
      // Dense dual-helix golden fairy-light & ruby tinsel garlands
      const t = rng();
      const y = -0.66 + t * 1.70;
      const maxR = (1 - t) * 0.74 + 0.03;
      const strand = rng() < 0.55 ? 0 : Math.PI;
      const ang = t * Math.PI * 2 * 4.8 + strand + (rng() - 0.5) * 0.10;
      const r = maxR * (1.01 + (rng() - 0.5) * 0.04);
      const x = r * Math.cos(ang);
      const z = r * Math.sin(ang);
      if (strand === 0) setPt(pos, col, part, i, x, y, z, 1.0, 0.88, 0.28);
      else setPt(pos, col, part, i, x, y, z, 0.98, 0.12, 0.20);
    } else {
      // 5 Lush scalloped pine tiers with deep dark-emerald depth & crisp snow-frosted branch tips!
      const tier = Math.floor(Math.pow(rng(), 0.76) * 5);
      const tInTier = rng();
      const tierBottomY = -0.68 + tier * 0.33;
      const tierHeight = 0.44 - tier * 0.032;
      const y = tierBottomY + tInTier * tierHeight;
      const baseR = (0.76 - tier * 0.125) * (1 - tInTier * 0.68);
      const ang = rng() * Math.PI * 2;
      const fluteWave = Math.sin(ang * (9 - tier));
      const flute = 1.0 + 0.17 * (1 - tInTier) * fluteWave;
      const shellBias = rng() < 0.82 ? 0.90 + 0.10 * rng() : 0.45 + 0.55 * Math.sqrt(rng());
      const r = baseR * flute * shellBias;
      const x = r * Math.cos(ang);
      const z = r * Math.sin(ang);

      const isFrostTip = tInTier < 0.16 && shellBias > 0.92 && fluteWave > 0.15;
      const isDarkCore = shellBias < 0.78 || tInTier > 0.65;
      if (isFrostTip) {
        setPt(pos, col, part, i, x, y, z, 0.96, 0.99, 1.0);
      } else if (isDarkCore) {
        setPt(pos, col, part, i, x, y, z, 0.03, 0.36 + rng() * 0.14, 0.16);
      } else {
        setPt(pos, col, part, i, x, y, z, 0.08, 0.68 + rng() * 0.18, 0.28);
      }
    }
  }
  return { pos, col, part };
}

/**
 * Shape 1: ULTRA-DENSE HINGED-OPENING LUXURY GIFT BOX (45,000 crisp particles!)
 *  - Part 0.0: Deep ruby & emerald tartan gift wrap body + razor-sharp white-silver beaded cube piping
 *              + bold raised metallic gold cross ribbons
 *  - Part 1.0: Hinged Lid + Lush 6-loop sculpted gold satin bow + wavy tails + holly (rotates 0° -> 84°!)
 *  - Part 2.0: Dense golden-white rising magic fountain erupting out of the opened box!
 */
function buildGiftBox(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20269911);

  const hx = 0.50, hy = 0.42, hz = 0.50;
  const bodyCenterY = -0.26;
  const lidBaseY = 0.16;

  const boxEdges = [
    [[-hx, -hy, -hz], [hx, -hy, -hz]], [[-hx, hy, -hz], [hx, hy, -hz]],
    [[-hx, -hy, hz], [hx, -hy, hz]], [[-hx, hy, hz], [hx, hy, hz]],
    [[-hx, -hy, -hz], [-hx, hy, -hz]], [[hx, -hy, -hz], [hx, hy, -hz]],
    [[-hx, -hy, hz], [-hx, hy, hz]], [[hx, -hy, hz], [hx, hy, hz]],
    [[-hx, -hy, -hz], [-hx, -hy, hz]], [[hx, -hy, -hz], [hx, -hy, hz]],
    [[-hx, hy, -hz], [-hx, hy, hz]], [[hx, hy, -hz], [hx, hy, hz]],
  ];

  const lxH = 0.54, ly0 = lidBaseY, ly1 = lidBaseY + 0.15, lz0 = -0.52, lz1 = 0.56;
  const midZ = (lz0 + lz1) * 0.5;
  const lidEdges = [
    [[-lxH, ly0, lz0], [lxH, ly0, lz0]], [[-lxH, ly1, lz0], [lxH, ly1, lz0]],
    [[-lxH, ly0, lz1], [lxH, ly0, lz1]], [[-lxH, ly1, lz1], [lxH, ly1, lz1]],
    [[-lxH, ly0, lz0], [-lxH, ly1, lz0]], [[lxH, ly0, lz0], [lxH, ly1, lz0]],
    [[-lxH, ly0, lz1], [-lxH, ly1, lz1]], [[lxH, ly0, lz1], [lxH, ly1, lz1]],
    [[-lxH, ly0, lz0], [-lxH, ly0, lz1]], [[lxH, ly0, lz0], [lxH, ly0, lz1]],
    [[-lxH, ly1, lz0], [-lxH, ly1, lz1]], [[lxH, ly1, lz0], [lxH, ly1, lz1]],
  ];

  for (let i = 0; i < count; i++) {
    const p = rng();

    if (p < 0.11) {
      // 1. Crisp frosted white-silver cube wireframe edges (bold outline like original!)
      const [a, b] = boxEdges[Math.floor(rng() * boxEdges.length)];
      const [x, y, z] = sampleSegment(rng, a[0], a[1] + bodyCenterY, a[2], b[0], b[1] + bodyCenterY, b[2], 0.016);
      setPt(pos, col, part, i, x, y, z, 0.99, 0.99, 1.0, 0.0);
    } else if (p < 0.26) {
      // 2. Bold raised metallic gold satin cross-ribbon bands (all 4 sides + horizontal wrap)
      const isHoriz = rng() < 0.35;
      const face = Math.floor(rng() * 4);
      const out = 0.016;
      if (isHoriz) {
        const u = (rng() * 2 - 1) * hx;
        const v = (rng() * 2 - 1) * 0.075;
        let x = 0, y = bodyCenterY + v, z = 0;
        if (face === 0) { x = u; z = hz + out; }
        else if (face === 1) { x = u; z = -hz - out; }
        else if (face === 2) { x = hx + out; z = u; }
        else { x = -hx - out; z = u; }
        const trim = Math.abs(v) > 0.058;
        setPt(pos, col, part, i, x, y, z, 1.0, trim ? 0.96 : 0.80, trim ? 0.68 : 0.16, 0.0);
      } else {
        const u = (rng() * 2 - 1) * 0.095;
        const v = (rng() * 2 - 1) * hy;
        let x = 0, y = bodyCenterY + v, z = 0;
        if (face === 0) { x = u; z = hz + out; }
        else if (face === 1) { x = u; z = -hz - out; }
        else if (face === 2) { x = hx + out; z = u; }
        else { x = -hx - out; z = u; }
        const trim = Math.abs(u) > 0.075;
        setPt(pos, col, part, i, x, y, z, 1.0, trim ? 0.96 : 0.80, trim ? 0.68 : 0.16, 0.0);
      }
    } else if (p < 0.49) {
      // 3. Saturated ruby velvet & festive emerald plaid box walls (rich solid density!)
      const face = Math.floor(rng() * 5);
      let x = 0, y = 0, z = 0, u = 0, v = 0;
      if (face < 4) {
        u = (rng() * 2 - 1) * hx;
        v = (rng() * 2 - 1) * hy;
        if (Math.abs(u) < 0.098 && Math.abs(v) > 0.075) u += u >= 0 ? 0.098 : -0.098;
        u = Math.max(-hx, Math.min(hx, u));
        if (face === 0) { x = u; y = bodyCenterY + v; z = hz; }
        else if (face === 1) { x = u; y = bodyCenterY + v; z = -hz; }
        else if (face === 2) { x = hx; y = bodyCenterY + v; z = u; }
        else { x = -hx; y = bodyCenterY + v; z = u; }
      } else {
        u = (rng() * 2 - 1) * hx;
        v = (rng() * 2 - 1) * hz;
        x = u; y = bodyCenterY - hy; z = v;
      }
      // Crisp holiday plaid pattern (rich crimson + dark emerald + fine gold pinstripe)
      const s1 = Math.sin((u + v) * 11.0);
      const s2 = Math.sin((u - v) * 11.0);
      if (Math.abs(s1) < 0.12 || Math.abs(s2) < 0.12) {
        setPt(pos, col, part, i, x, y, z, 1.0, 0.85, 0.30, 0.0);
      } else if (s1 > 0.0) {
        setPt(pos, col, part, i, x, y, z, 0.88, 0.06, 0.14, 0.0);
      } else {
        setPt(pos, col, part, i, x, y, z, 0.06, 0.56, 0.24, 0.0);
      }
    } else if (p < 0.56) {
      // 4. HINGED LID (Part 1.0): Crisp bright white-silver lid edge outlines
      const [a, b] = lidEdges[Math.floor(rng() * lidEdges.length)];
      const [x, y, z] = sampleSegment(rng, a[0], a[1], a[2], b[0], b[1], b[2], 0.015);
      setPt(pos, col, part, i, x, y, z, 0.99, 0.99, 1.0, 1.0);
    } else if (p < 0.69) {
      // 5. HINGED LID (Part 1.0): Lid top & 4 skirts w/ gleaming gold cross ribbons
      const lPart = rng();
      let lx = 0, ly = 0, lz = 0;
      if (lPart < 0.55) {
        lx = (rng() * 2 - 1) * lxH;
        ly = ly1;
        lz = lz0 + rng() * (lz1 - lz0);
      } else {
        const side = Math.floor(rng() * 4);
        const s = rng();
        const h = ly0 + rng() * (ly1 - ly0);
        if (side === 0) { lx = (s * 2 - 1) * lxH; ly = h; lz = lz1; }
        else if (side === 1) { lx = (s * 2 - 1) * lxH; ly = h; lz = lz0; }
        else if (side === 2) { lx = lxH; ly = h; lz = lz0 + s * (lz1 - lz0); }
        else { lx = -lxH; ly = h; lz = lz0 + s * (lz1 - lz0); }
      }
      const isRib = Math.abs(lx) < 0.098 || Math.abs(lz - midZ) < 0.098;
      if (isRib) setPt(pos, col, part, i, lx, ly, lz, 1.0, 0.82, 0.18, 1.0);
      else if (Math.sin((lx + lz) * 10.5) > 0) setPt(pos, col, part, i, lx, ly, lz, 0.88, 0.08, 0.16, 1.0);
      else setPt(pos, col, part, i, lx, ly, lz, 0.06, 0.58, 0.26, 1.0);
    } else if (p < 0.84) {
      // 6. HINGED LID (Part 1.0): Sculpted 6-loop Gold Satin Rosette Bow + Tails + Emerald Holly!
      const bp = rng();
      if (bp < 0.66) {
        const loop = Math.floor(rng() * 6);
        const baseA = (loop * Math.PI) / 3 + 0.16;
        const u = rng() * Math.PI * 2;
        const w = (rng() - 0.5) * 0.095;
        const loopLen = 0.28 + (loop % 2) * 0.05;
        const loopH = 0.21 + (loop % 2) * 0.04;
        const rLocal = Math.sin(u * 0.5) * loopLen;
        const yLocal = ly1 + 0.02 + Math.sin(u) * loopH * 0.54 + Math.sin(u * 0.5) * 0.08;
        const lx = rLocal * Math.cos(baseA) - w * Math.sin(baseA);
        const lz = midZ + rLocal * Math.sin(baseA) + w * Math.cos(baseA);
        const isEdge = Math.abs(w) > 0.036;
        setPt(pos, col, part, i, lx, yLocal, lz, 1.0, isEdge ? 0.97 : 0.80, isEdge ? 0.72 : 0.16, 1.0);
      } else if (bp < 0.84) {
        const side = rng() < 0.5 ? -1 : 1;
        const t = rng();
        const w = (rng() - 0.5) * 0.07;
        const lx = side * (0.07 + t * 0.39 + Math.sin(t * 4.5) * 0.04) + w * 0.5;
        const ly = ly1 + 0.02 - t * 0.05;
        const lz = midZ + 0.08 + t * 0.42;
        setPt(pos, col, part, i, lx, ly, lz, 1.0, 0.86, 0.24, 1.0);
      } else {
        const isBerry = rng() < 0.34;
        if (isBerry) {
          const idx = Math.floor(rng() * 3);
          const off = [[-0.06, 0.05, 0.12], [0.06, 0.05, 0.12], [0.0, 0.08, 0.08]][idx];
          const [bx, by, bz] = sampleSphereSurface(rng, off[0], ly1 + off[1], midZ + off[2], 0.038, 0.038, 0.038, 0.6);
          setPt(pos, col, part, i, bx, by, bz, 0.98, 0.08, 0.16, 1.0);
        } else {
          const side = rng() < 0.5 ? -1 : 1;
          const t = rng();
          const w = Math.sin(t * Math.PI) * 0.065;
          setPt(pos, col, part, i, side * (0.06 + t * 0.29), ly1 + 0.04 + t * 0.13 + (rng() * 2 - 1) * w, midZ + (rng() - 0.5) * 0.07, 0.08, 0.78, 0.30, 1.0);
        }
      }
    } else {
      // 7. INNER MAGIC FOUNTAIN (Part 2.0): Dense golden-white rising stardust fountain!
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * 0.38;
      const roll = rng();
      if (roll < 0.58) setPt(pos, col, part, i, rad * Math.cos(ang), -0.02 + rng() * 0.22, rad * Math.sin(ang), 1.0, 0.90, 0.38, 2.0);
      else if (roll < 0.88) setPt(pos, col, part, i, rad * Math.cos(ang), -0.02 + rng() * 0.22, rad * Math.sin(ang), 1.0, 0.99, 0.92, 2.0);
      else setPt(pos, col, part, i, rad * Math.cos(ang), -0.02 + rng() * 0.22, rad * Math.sin(ang), 0.36, 0.94, 1.0, 2.0);
    }
  }
  return { pos, col, part };
}

/** Shape 2: Ultra-Lush 3D Christmas Wreath (Vòng nguyệt quế Noel) */
function buildChristmasWreath(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20269902);
  const cy = 0.08;
  const majorR = 0.64;

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.54) {
      const u = rng() * Math.PI * 2;
      const v = rng() * Math.PI * 2;
      const tuft = 1.0 + 0.25 * Math.sin(u * 24.0) * Math.cos(v * 3.0);
      const minorR = (0.08 + 0.125 * Math.sqrt(rng())) * tuft;
      const x = (majorR + minorR * Math.cos(v)) * Math.cos(u);
      const y = cy + (majorR + minorR * Math.cos(v)) * Math.sin(u);
      const z = minorR * Math.sin(v) * 0.85;
      if (minorR > 0.19 && rng() < 0.52) setPt(pos, col, part, i, x, y, z, 0.96, 0.99, 1.0);
      else if (minorR < 0.13) setPt(pos, col, part, i, x, y, z, 0.03, 0.38, 0.16);
      else setPt(pos, col, part, i, x, y, z, 0.08, 0.72 + rng() * 0.16, 0.28);
    } else if (p < 0.67) {
      const t = rng();
      const u = t * Math.PI * 2;
      const wrap = t * Math.PI * 2 * 8.0;
      const rTube = 0.21 + (rng() - 0.5) * 0.022;
      setPt(pos, col, part, i, (majorR + rTube * Math.cos(wrap)) * Math.cos(u), cy + (majorR + rTube * Math.cos(wrap)) * Math.sin(u), rTube * Math.sin(wrap) * 0.88 + 0.05, 1.0, 0.88, 0.26);
    } else if (p < 0.79) {
      const idx = Math.floor(rng() * 12);
      const ang = (idx * Math.PI * 2) / 12 + 0.26;
      const [x, y, z] = sampleSphereSurface(rng, majorR * Math.cos(ang), cy + majorR * Math.sin(ang), 0.16, 0.072, 0.072, 0.068, 0.75);
      if (idx % 2 === 0) setPt(pos, col, part, i, x, y, z, 0.96, 0.08, 0.16);
      else setPt(pos, col, part, i, x, y, z, 1.0, 0.82, 0.18);
    } else {
      const bowY = cy + majorR + 0.04;
      const bp = rng();
      if (bp < 0.14) {
        const [x, y, z] = sampleSphereSurface(rng, 0, bowY, 0.20, 0.10, 0.09, 0.08, 0.75);
        setPt(pos, col, part, i, x, y, z, 0.92, 0.06, 0.14);
      } else if (bp < 0.64) {
        const side = rng() < 0.5 ? -1 : 1;
        const t = rng() * Math.PI * 2;
        const w = (rng() - 0.5) * 0.12;
        const lx = side * (0.17 + Math.cos(t) * 0.19);
        const ly = bowY + 0.04 + Math.sin(t) * 0.13 + side * lx * 0.18 + w * 0.45;
        const lz = 0.21 + Math.sin(t * 2.0) * 0.04 + (rng() - 0.5) * 0.03;
        if (Math.abs(w) > 0.046) setPt(pos, col, part, i, lx, ly, lz, 1.0, 0.86, 0.28);
        else setPt(pos, col, part, i, lx, ly, lz, 0.94, 0.07, 0.15);
      } else {
        const side = rng() < 0.5 ? -1 : 1;
        const t = rng();
        const w = (rng() - 0.5) * (0.075 + t * 0.04);
        const lx = side * (0.06 + t * 0.22 + Math.sin(t * 3.8) * 0.03) + w;
        const ly = bowY - 0.05 - t * 0.44;
        const lz = 0.22 + Math.sin(t * Math.PI) * 0.04;
        const isTrim = Math.abs(w) > (0.030 + t * 0.016) || t > 0.93;
        if (isTrim) setPt(pos, col, part, i, lx, ly, lz, 1.0, 0.86, 0.26);
        else setPt(pos, col, part, i, lx, ly, lz, 0.92, 0.06, 0.15);
      }
    }
  }
  return { pos, col, part };
}

/** Shape 3: Ultra-Detailed Flying Santa Sleigh + Gift Sack + Leaping Reindeer */
function buildSantaSleigh(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20261227);

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.21) {
      // Crimson sleigh w/ golden border filigree
      const u = rng();
      const x = -1.04 + u * 0.78;
      const wall = rng();
      let y, z;
      if (wall < 0.55) {
        y = -0.06 + rng() * 0.29 + (u < 0.22 ? (0.22 - u) * 0.75 : 0);
        z = (rng() < 0.5 ? -0.18 : 0.18) + (rng() - 0.5) * 0.03;
      } else {
        y = -0.06 + rng() * 0.12;
        z = (rng() - 0.5) * 0.36;
      }
      const isTrim = y > 0.19 || Math.abs(y + 0.06) < 0.035;
      setPt(pos, col, part, i, x, y, z, isTrim ? 1.0 : 0.90, isTrim ? 0.84 : 0.08, isTrim ? 0.22 : 0.15);
    } else if (p < 0.29) {
      // Sweeping metallic gold runners + struts
      const rz = rng() < 0.5 ? -0.18 : 0.18;
      const u = rng();
      const x = -1.12 + u * 1.04;
      const curl = u > 0.80 ? Math.pow((u - 0.80) / 0.20, 2) * 0.24 : 0;
      setPt(pos, col, part, i, x, -0.18 + curl + (rng() - 0.5) * 0.022, rz + (rng() - 0.5) * 0.022, 1.0, 0.86, 0.24);
    } else if (p < 0.35) {
      // Overflowing festive brown gift sack behind Santa!
      const [x, y, z] = sampleSphereSurface(rng, -0.84, 0.28, 0, 0.17, 0.19, 0.16, 0.78);
      setPt(pos, col, part, i, x, y, z, 0.68, 0.42, 0.18);
    } else if (p < 0.50) {
      // Detailed Santa Claus (red coat, black belt & gold buckle, rosy face, fluffy beard, cap)
      const rp = rng();
      if (rp < 0.40) {
        const [x, y, z] = sampleSphereSurface(rng, -0.56, 0.24, 0, 0.18, 0.20, 0.16, 0.78);
        const isBelt = Math.abs(y - 0.18) < 0.036;
        const isBuckle = isBelt && x > -0.42 && Math.abs(z) < 0.05;
        if (isBuckle) setPt(pos, col, part, i, x, y, z, 1.0, 0.88, 0.22);
        else if (isBelt) setPt(pos, col, part, i, x, y, z, 0.10, 0.10, 0.14);
        else setPt(pos, col, part, i, x, y, z, 0.94, 0.08, 0.14);
      } else if (rp < 0.60) {
        const [x, y, z] = sampleSphereSurface(rng, -0.53, 0.49, 0, 0.11, 0.11, 0.11, 0.78);
        setPt(pos, col, part, i, x, y, z, 1.0, 0.80, 0.68);
      } else if (rp < 0.78) {
        const [x, y, z] = sampleSphereSurface(rng, -0.44, 0.42, 0, 0.095, 0.115, 0.10, 0.70);
        setPt(pos, col, part, i, x, y, z, 0.99, 0.99, 1.0);
      } else {
        const t = rng();
        const r = (1 - t) * 0.125;
        const a = rng() * Math.PI * 2;
        const x = -0.55 - t * 0.14 + r * Math.cos(a);
        const y = 0.57 + t * 0.22;
        const z = r * Math.sin(a);
        const white = t < 0.16 || t > 0.84;
        setPt(pos, col, part, i, x, y, z, white ? 0.99 : 0.94, white ? 0.99 : 0.08, white ? 1.0 : 0.14);
      }
    } else if (p < 0.55) {
      const side = rng() < 0.5 ? -0.07 : 0.07;
      const [x, y, z] = sampleSegment(rng, -0.38, 0.24, side, 0.48, 0.20, side * 0.6, 0.014);
      setPt(pos, col, part, i, x, y, z, 1.0, 0.88, 0.30);
    } else if (p < 0.89) {
      // Sculpted leaping chestnut reindeer with cream belly, dark hooves, golden antlers & Rudolph nose!
      const rp = rng();
      if (rp < 0.35) {
        const [x, y, z] = sampleSphereSurface(rng, 0.56, 0.14, 0, 0.30, 0.15, 0.13, 0.76);
        const belly = y < 0.06;
        setPt(pos, col, part, i, x, y, z, belly ? 0.92 : 0.68, belly ? 0.78 : 0.38, belly ? 0.58 : 0.16);
      } else if (rp < 0.48) {
        const [x, y, z] = sampleSegment(rng, 0.74, 0.22, 0, 0.94, 0.48, 0, 0.08);
        setPt(pos, col, part, i, x, y, z, 0.72, 0.42, 0.18);
      } else if (rp < 0.61) {
        const [x, y, z] = sampleSphereSurface(rng, 1.00, 0.50, 0, 0.14, 0.09, 0.08, 0.76);
        if (x > 1.08) setPt(pos, col, part, i, x, y, z, 1.0, 0.10, 0.14);
        else setPt(pos, col, part, i, x, y, z, 0.78, 0.50, 0.24);
      } else if (rp < 0.76) {
        const side = rng() < 0.5 ? -0.07 : 0.07;
        const [x, y, z] = rng() < 0.6
          ? sampleSegment(rng, 0.94, 0.58, side, 0.92, 0.89, side * 2.2, 0.017)
          : sampleSegment(rng, 0.93, 0.74, side * 1.6, 1.06, 0.87, side * 2.4, 0.014);
        setPt(pos, col, part, i, x, y, z, 0.96, 0.82, 0.48);
      } else {
        const leg = Math.floor(rng() * 4);
        const side = leg % 2 === 0 ? -0.08 : 0.08;
        const [x, y, z] = leg < 2
          ? sampleSegment(rng, 0.74, 0.08, side, 1.02, -0.15, side, 0.032)
          : sampleSegment(rng, 0.36, 0.08, side, 0.12, -0.17, side, 0.034);
        const hoof = y < -0.11;
        setPt(pos, col, part, i, x, y, z, hoof ? 0.14 : 0.64, hoof ? 0.10 : 0.34, hoof ? 0.08 : 0.14);
      }
    } else {
      const t = rng();
      setPt(pos, col, part, i, -1.12 - t * 0.52, 0.05 + Math.sin(t * 7.0) * 0.12 + (rng() - 0.5) * 0.18, (rng() - 0.5) * 0.20, 1.0, 0.90, 0.45);
    }
  }
  return { pos, col, part };
}

/** Shape 4: Ultra-Crisp 3D Snowman (True Jet-Black Top Hat, Coal Eyes/Smile, Vivid Red Scarf, Carrot Nose!) */
function buildSnowman(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20261228);

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.32) {
      const [x, y, z] = sampleSphereSurface(rng, 0, -0.46, 0, 0.44, 0.38, 0.44, 0.86);
      const shade = 0.84 + 0.16 * Math.max(0, y + 0.84);
      setPt(pos, col, part, i, x, y, z, 0.90 * shade, 0.95 * shade, 1.0);
    } else if (p < 0.56) {
      if (rng() < 0.10) {
        // Crisp jet-black charcoal belly buttons!
        const bIdx = Math.floor(rng() * 3);
        const [x, y, z] = sampleSphereSurface(rng, 0, 0.18 - bIdx * 0.13, 0.33, 0.040, 0.040, 0.036, 0.5);
        setPt(pos, col, part, i, x, y, z, 0.08, 0.09, 0.13);
      } else {
        const [x, y, z] = sampleSphereSurface(rng, 0, 0.08, 0, 0.33, 0.29, 0.33, 0.86);
        setPt(pos, col, part, i, x, y, z, 0.93, 0.97, 1.0);
      }
    } else if (p < 0.74) {
      const rp = rng();
      if (rp < 0.14) {
        // Vivid textured orange carrot nose!
        const t = rng();
        const rad = (1 - t) * 0.048;
        const a = rng() * Math.PI * 2;
        setPt(pos, col, part, i, rad * Math.cos(a), 0.51 + rad * Math.sin(a), 0.22 + t * 0.25, 1.0, 0.42 + t * 0.15, 0.04);
      } else if (rp < 0.22) {
        // Crisp black coal eyes
        const side = rng() < 0.5 ? -0.09 : 0.09;
        const [x, y, z] = sampleSphereSurface(rng, side, 0.59, 0.22, 0.034, 0.034, 0.030, 0.5);
        setPt(pos, col, part, i, x, y, z, 0.06, 0.07, 0.10);
      } else if (rp < 0.28) {
        // Cute curved coal dot smile!
        const dIdx = Math.floor(rng() * 5);
        const ang = -0.65 + (dIdx / 4) * 1.30;
        const [x, y, z] = sampleSphereSurface(rng, Math.sin(ang) * 0.12, 0.44 + (1 - Math.cos(ang)) * 0.06, 0.225, 0.020, 0.020, 0.020, 0.5);
        setPt(pos, col, part, i, x, y, z, 0.08, 0.09, 0.12);
      } else {
        const [x, y, z] = sampleSphereSurface(rng, 0, 0.52, 0, 0.24, 0.22, 0.24, 0.86);
        setPt(pos, col, part, i, x, y, z, 0.95, 0.98, 1.0);
      }
    } else if (p < 0.86) {
      // Bold crimson velvet knit scarf w/ golden fringe tassels!
      if (rng() < 0.68) {
        const ang = rng() * Math.PI * 2;
        const phi = rng() * Math.PI * 2;
        const R = 0.24, r = 0.068 * Math.sqrt(rng());
        setPt(pos, col, part, i, (R + r * Math.cos(phi)) * Math.cos(ang), 0.33 + r * Math.sin(phi), (R + r * Math.cos(phi)) * Math.sin(ang), 0.94, 0.08, 0.16);
      } else {
        const t = rng();
        const x = 0.19 + t * 0.13 + (rng() - 0.5) * 0.085;
        const y = 0.30 - t * 0.36;
        const z = 0.19 + (rng() - 0.5) * 0.04;
        setPt(pos, col, part, i, x, y, z, t > 0.84 ? 1.0 : 0.94, t > 0.84 ? 0.84 : 0.08, t > 0.84 ? 0.22 : 0.16);
      }
    } else if (p < 0.95) {
      // Jet-black top hat w/ vibrant ruby ribbon & frosted snow brim highlight!
      const t = rng();
      if (t < 0.30) {
        const ang = rng() * Math.PI * 2;
        const r = Math.sqrt(rng()) * 0.31;
        setPt(pos, col, part, i, r * Math.cos(ang), 0.74 + (rng() - 0.5) * 0.03, r * Math.sin(ang), 0.10, 0.11, 0.16);
      } else {
        const h = (t - 0.30) / 0.70;
        const ang = rng() * Math.PI * 2;
        const r = 0.18 + h * 0.025;
        const y = 0.75 + h * 0.31;
        if (h < 0.24) setPt(pos, col, part, i, r * Math.cos(ang), y, r * Math.sin(ang), 0.96, 0.10, 0.18);
        else if (h > 0.92) setPt(pos, col, part, i, r * Math.cos(ang), y, r * Math.sin(ang), 0.94, 0.98, 1.0); // Dusting of snow on hat crown!
        else setPt(pos, col, part, i, r * Math.cos(ang), y, r * Math.sin(ang), 0.10, 0.12, 0.18);
      }
    } else {
      const side = rng() < 0.5 ? -1 : 1;
      const [x, y, z] = rng() < 0.78
        ? sampleSegment(rng, side * 0.30, 0.16, 0, side * 0.68, 0.42, 0.05, 0.026)
        : sampleSegment(rng, side * 0.54, 0.32, 0.03, side * 0.64, 0.52, 0.05, 0.016);
      setPt(pos, col, part, i, x, y, z, 0.52, 0.30, 0.14);
    }
  }
  return { pos, col, part };
}

/** Shape 5: Bold Metallic Twin Crossed Golden Christmas Bells */
function buildChristmasBells(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20269905);

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.62) {
      const side = rng() < 0.5 ? -1 : 1;
      const tilt = -side * 0.36;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      const t = rng();
      const ly = 0.42 - t * 0.78;
      const rad = 0.08 + 0.20 * Math.sin(t * Math.PI * 0.5) + 0.19 * Math.pow(t, 2.8);
      const ang = rng() * Math.PI * 2;
      const shell = 0.94 + 0.06 * rng();
      const lx = rad * shell * Math.cos(ang);
      const lz = rad * shell * Math.sin(ang);
      const wx = side * 0.30 + lx * ct - ly * st;
      const wy = -0.02 + lx * st + ly * ct;
      const spec = Math.exp(-Math.pow((ang - 1.1) / 0.45, 2));
      if (t > 0.90 || spec > 0.65) setPt(pos, col, part, i, wx, wy, lz, 1.0, 0.96, 0.62);
      else if (t > 0.78 && t < 0.86) setPt(pos, col, part, i, wx, wy, lz, 0.80, 0.54, 0.08); // Engraved band
      else setPt(pos, col, part, i, wx, wy, lz, 1.0, 0.76, 0.14);
    } else if (p < 0.69) {
      const side = rng() < 0.5 ? -1 : 1;
      const [x, y, z] = sampleSphereSurface(rng, side * 0.44, -0.44, 0, 0.095, 0.095, 0.095, 0.75);
      setPt(pos, col, part, i, x, y, z, 0.84, 0.56, 0.10);
    } else if (p < 0.88) {
      const topY = 0.46;
      if (rng() < 0.62) {
        const side = rng() < 0.5 ? -1 : 1;
        const t = rng() * Math.PI * 2;
        setPt(pos, col, part, i, side * (0.19 + Math.cos(t) * 0.19), topY + 0.06 + Math.sin(t) * 0.13 + (rng() - 0.5) * 0.04, 0.12 + (rng() - 0.5) * 0.05, 0.95, 0.08, 0.16);
      } else {
        const side = rng() < 0.5 ? -1 : 1;
        const t = rng();
        setPt(pos, col, part, i, side * (0.05 + t * 0.18) + (rng() - 0.5) * 0.06, topY - 0.04 - t * 0.39, 0.14 + (rng() - 0.5) * 0.04, 0.94, 0.08, 0.16);
      }
    } else if (p < 0.95) {
      const side = rng() < 0.5 ? -1 : 1;
      const t = rng();
      const w = Math.sin(t * Math.PI) * 0.09;
      setPt(pos, col, part, i, side * (0.14 + t * 0.35), 0.34 + (rng() * 2 - 1) * w - t * 0.08, 0.08 + (rng() - 0.5) * 0.04, 0.06, 0.72, 0.26);
    } else {
      const side = rng() < 0.5 ? -1 : 1;
      const ang = (rng() - 0.5) * 1.4 + (side > 0 ? 0.0 : Math.PI);
      const r = 0.72 + (rng() < 0.5 ? 0.0 : 0.16);
      setPt(pos, col, part, i, r * Math.cos(ang), -0.18 + r * Math.sin(ang) * 0.65, 0.05, 1.0, 0.94, 0.54);
    }
  }
  return { pos, col, part };
}

/** Shape 6: Ultra-Detailed Ruby Christmas Stocking w/ Nordic Snowflake Knit Band */
function buildChristmasStocking(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20269906);

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.38) {
      const t = rng();
      const y = -0.32 + t * 0.82;
      const ang = rng() * Math.PI * 2;
      const r = (0.24 + t * 0.04) * (0.90 + 0.10 * rng());
      const x = 0.10 - t * 0.10 + r * Math.cos(ang);
      const z = r * Math.sin(ang);
      const isNordic = (Math.abs(y - 0.16) < 0.08 && Math.sin(ang * 10.0) * Math.sin((y - 0.16) * 45.0) > 0.15) || Math.abs(Math.abs(y - 0.16) - 0.10) < 0.018;
      if (isNordic) setPt(pos, col, part, i, x, y, z, 0.99, 0.98, 0.92);
      else setPt(pos, col, part, i, x, y, z, 0.92, 0.07, 0.15);
    } else if (p < 0.62) {
      const fp = rng();
      if (fp < 0.26) {
        const [x, y, z] = sampleSphereSurface(rng, 0.15, -0.44, 0, 0.24, 0.22, 0.22, 0.80);
        setPt(pos, col, part, i, x, y, z, 1.0, 0.82, 0.20);
      } else if (fp < 0.54) {
        const [x, y, z] = sampleSphereSurface(rng, -0.38, -0.52, 0, 0.22, 0.21, 0.21, 0.80);
        setPt(pos, col, part, i, x, y, z, 1.0, 0.82, 0.20);
      } else {
        const t = rng();
        const ang = rng() * Math.PI * 2;
        const r = 0.22 * (0.90 + 0.10 * rng());
        setPt(pos, col, part, i, 0.10 - t * 0.44, -0.44 - t * 0.08 + r * Math.sin(ang), r * Math.cos(ang), 0.92, 0.07, 0.15);
      }
    } else if (p < 0.79) {
      const t = rng();
      const ang = rng() * Math.PI * 2;
      const r = 0.31 * (1.0 + 0.11 * Math.sin(ang * 10.0)) * (0.86 + 0.14 * rng());
      setPt(pos, col, part, i, -0.02 + r * Math.cos(ang), 0.48 + t * 0.24, r * Math.sin(ang), 0.97, 0.99, 1.0);
    } else if (p < 0.90) {
      const face = Math.floor(rng() * 5);
      const h = 0.165;
      const u = (rng() * 2 - 1) * h;
      const v = (rng() * 2 - 1) * h;
      let gx = 0, gy = 0, gz = 0;
      if (face === 0) { gx = u; gy = v; gz = h; }
      else if (face === 1) { gx = u; gy = v; gz = -h; }
      else if (face === 2) { gx = h; gy = v; gz = u; }
      else if (face === 3) { gx = -h; gy = v; gz = u; }
      else { gx = u; gy = h; gz = v; }
      const c = Math.cos(0.28), s = Math.sin(0.28);
      const isRib = Math.abs(u) < 0.038 || Math.abs(v) < 0.038;
      setPt(pos, col, part, i, -0.14 + gx * c - gy * s, 0.84 + gx * s + gy * c, gz, isRib ? 1.0 : 0.08, isRib ? 0.84 : 0.74, isRib ? 0.18 : 0.32);
    } else {
      const t = rng();
      let cx, cy;
      if (t < 0.65) {
        const s = t / 0.65;
        cx = 0.16 + s * 0.06;
        cy = 0.72 + s * 0.34;
      } else {
        const ang = ((t - 0.65) / 0.35) * Math.PI;
        cx = 0.32 - Math.cos(ang) * 0.10;
        cy = 1.06 + Math.sin(ang) * 0.10;
      }
      const a = rng() * Math.PI * 2;
      const rad = 0.044 * Math.sqrt(rng());
      const isRed = Math.sin(t * 28.0) > 0;
      setPt(pos, col, part, i, cx + rad * Math.cos(a), cy + rad * Math.sin(a), (rng() - 0.5) * 0.06, isRed ? 0.96 : 0.98, isRed ? 0.08 : 0.99, isRed ? 0.16 : 1.0);
    }
  }
  return { pos, col, part };
}

/** Shape 7: Storybook Gingerbread House w/ White Icing Trim, Warm Paned Windows & Mini Pines */
function buildGingerbreadHouse(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20269907);

  const hx = 0.50, hy = 0.36, hz = 0.42;
  const wallBaseY = -0.56;

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.34) {
      // Rich baked cookie walls + crisp white icing frames + glowing amber door & cross-paned windows!
      const face = Math.floor(rng() * 4);
      const wHalf = face < 2 ? hx : hz;
      const u = (rng() * 2 - 1) * wHalf;
      const v = rng() * (hy * 2);
      let x = 0, y = wallBaseY + v, z = 0;
      if (face === 0) { x = u; z = hz; }
      else if (face === 1) { x = u; z = -hz; }
      else if (face === 2) { x = hx; z = u; }
      else { x = -hx; z = u; }

      const doorD = v < 0.28 ? Math.abs(u) : Math.hypot(u, v - 0.28);
      const isDoor = face === 0 && doorD < 0.135 && v < 0.415;
      const isDoorIcing = face === 0 && doorD >= 0.135 && doorD < 0.168 && v < 0.448;
      const isWinFront = face === 0 && Math.abs(Math.abs(u) - 0.31) < 0.095 && Math.abs(v - 0.44) < 0.095;
      const isWinIcing = face === 0 && !isWinFront && Math.abs(Math.abs(u) - 0.31) < 0.122 && Math.abs(v - 0.44) < 0.122;
      const isSideWin = face >= 2 && Math.abs(u) < 0.13 && Math.abs(v - 0.38) < 0.11;
      const isCornerCandy = Math.abs(u) > wHalf - 0.052;

      if (isDoor) {
        const knob = Math.hypot(u - 0.07, v - 0.19) < 0.025;
        setPt(pos, col, part, i, x, y, z + 0.015, knob ? 1.0 : 0.62, knob ? 0.88 : 0.28, knob ? 0.20 : 0.12);
      } else if (isDoorIcing || isWinIcing) {
        setPt(pos, col, part, i, x, y, z + 0.016, 0.99, 0.99, 1.0);
      } else if (isWinFront || isSideWin) {
        const mullion = (isWinFront && (Math.abs(v - 0.44) < 0.016 || Math.abs(Math.abs(u) - 0.31) < 0.016)) ||
                        (isSideWin && (Math.abs(v - 0.38) < 0.016 || Math.abs(u) < 0.016));
        setPt(pos, col, part, i, x, y, z + (face === 0 ? 0.015 : 0), 1.0, mullion ? 0.99 : 0.88, mullion ? 1.0 : 0.26);
      } else if (isCornerCandy) {
        const redStripe = Math.sin(v * 28.0) > 0;
        setPt(pos, col, part, i, x, y, z, redStripe ? 0.96 : 0.99, redStripe ? 0.08 : 0.99, redStripe ? 0.16 : 1.0);
      } else {
        setPt(pos, col, part, i, x, y, z, 0.72, 0.40, 0.16);
      }
    } else if (p < 0.43) {
      const side = rng() < 0.5 ? hz : -hz;
      const h = rng();
      const x = (rng() * 2 - 1) * hx * (1 - h);
      const y = wallBaseY + hy * 2 + h * 0.55;
      const dAttic = Math.hypot(x, y - (wallBaseY + hy * 2 + 0.21));
      if (side > 0 && dAttic < 0.095) setPt(pos, col, part, i, x, y, side + 0.014, 1.0, 0.90, 0.28);
      else if (side > 0 && dAttic < 0.122) setPt(pos, col, part, i, x, y, side + 0.014, 0.99, 0.99, 1.0);
      else setPt(pos, col, part, i, x, y, side, 0.72, 0.40, 0.16);
    } else if (p < 0.74) {
      // Thick scalloped snow-frosting roof + vibrant candy gumdrops + crystal icicles!
      const side = rng() < 0.5 ? -1 : 1;
      const t = rng();
      const z = (rng() * 2 - 1) * (hz + 0.10);
      const x = side * t * (hx + 0.15);
      const y = (wallBaseY + hy * 2 + 0.58) - t * 0.64 + (rng() - 0.5) * 0.036;
      if (t > 0.92 && Math.sin(z * 18.0) > 0.30) {
        setPt(pos, col, part, i, x, y - rng() * 0.15, z, 0.64, 0.95, 1.0);
      } else if (t < 0.08 || (Math.abs(Math.sin(t * 15.0)) > 0.88 && Math.abs(Math.sin(z * 13.0)) > 0.80)) {
        const c = Math.abs(Math.floor((t * 6 + z * 5 + 10))) % 3;
        if (c === 0) setPt(pos, col, part, i, x, y + 0.025, z, 0.98, 0.10, 0.18);
        else if (c === 1) setPt(pos, col, part, i, x, y + 0.025, z, 0.08, 0.84, 0.36);
        else setPt(pos, col, part, i, x, y + 0.025, z, 1.0, 0.84, 0.18);
      } else {
        setPt(pos, col, part, i, x, y, z, 0.96, 0.99, 1.0);
      }
    } else if (p < 0.85) {
      if (rng() < 0.62) {
        const f = Math.floor(rng() * 4);
        const w = 0.095;
        const u = (rng() * 2 - 1) * w;
        const v = rng() * 0.34;
        const cx = 0.30, cy = 0.36 + v, cz = -0.10;
        const x = f < 2 ? cx + u : cx + (f === 2 ? w : -w);
        const z = f >= 2 ? cz + u : cz + (f === 0 ? w : -w);
        setPt(pos, col, part, i, x, cy, z, v > 0.28 ? 0.99 : 0.92, v > 0.28 ? 0.99 : 0.12, v > 0.28 ? 1.0 : 0.18);
      } else {
        const t = rng();
        const ang = t * 6.0 + rng() * 6.28;
        const r = (0.04 + t * 0.13) * Math.sqrt(rng());
        setPt(pos, col, part, i, 0.30 + t * 0.12 + r * Math.cos(ang), 0.72 + t * 0.44, -0.10 + r * Math.sin(ang), 0.92, 0.97, 1.0);
      }
    } else if (p < 0.93) {
      // Two cute frosted mini pine trees flanking the gingerbread cottage!
      const side = rng() < 0.5 ? -0.66 : 0.66;
      const t = rng();
      const rad = (1 - t) * 0.16;
      const a = rng() * Math.PI * 2;
      setPt(pos, col, part, i, side + rad * Math.cos(a), wallBaseY + t * 0.46, 0.24 + rad * Math.sin(a), t > 0.78 ? 0.97 : 0.08, t > 0.78 ? 0.99 : 0.72, t > 0.78 ? 1.0 : 0.30);
    } else {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * 0.80;
      setPt(pos, col, part, i, rad * Math.cos(ang), wallBaseY - 0.02 + (rng() - 0.5) * 0.03, rad * Math.sin(ang), 0.95, 0.99, 1.0);
    }
  }
  return { pos, col, part };
}

/** Shape 8: Ultra-Detailed Magic Christmas Snow Globe (Quả cầu tuyết Noel) */
function buildSnowGlobe(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20269908);
  const globeCY = 0.24;
  const globeR = 0.68;

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.28) {
      // Crisp crystal glass dome rim + gleaming curved specular glass highlight!
      const u = rng();
      const v = rng();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const y = globeCY + globeR * Math.cos(phi);
      if (y < -0.26) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng()) * 0.52;
        setPt(pos, col, part, i, r * Math.cos(a), -0.24 + (rng() - 0.5) * 0.035, r * Math.sin(a), 0.97, 0.99, 1.0);
      } else {
        const sp = Math.sin(phi);
        const x = globeR * sp * Math.cos(theta);
        const z = globeR * sp * Math.sin(theta);
        const isSpec = Math.abs(x + 0.34) < 0.11 && y > 0.36 && z > 0.32;
        setPt(pos, col, part, i, x, y, z, isSpec ? 1.0 : 0.46, isSpec ? 1.0 : 0.90, 1.0);
      }
    } else if (p < 0.52) {
      // Ornate glossy mahogany-red & gleaming gold banded pedestal base
      const t = rng();
      const y = -0.68 + t * 0.42;
      const rad = 0.62 - t * 0.12;
      const ang = rng() * Math.PI * 2;
      const isGold = t < 0.15 || t > 0.84 || Math.abs(t - 0.5) < 0.075;
      setPt(pos, col, part, i, rad * Math.cos(ang), y, rad * Math.sin(ang), isGold ? 1.0 : 0.78, isGold ? 0.84 : 0.07, isGold ? 0.20 : 0.14);
    } else if (p < 0.86) {
      // Lush interior scene: mini 3-tier Christmas tree + golden star + tiny red-roofed snow cottage!
      const ip = rng();
      if (ip < 0.12) {
        const [x, y, z] = sampleStarFilled(rng, -0.10, 0.64, 0.0, 0.11, 0.044, 0.02);
        setPt(pos, col, part, i, x, y, z, 1.0, 0.92, 0.34);
      } else if (ip < 0.68) {
        const t = rng();
        const y = -0.22 + t * 0.78;
        const r = ((1 - t) * 0.34 + 0.02) * (0.82 + 0.18 * rng());
        const ang = rng() * Math.PI * 2;
        const roll = rng();
        if (roll < 0.68) setPt(pos, col, part, i, -0.10 + r * Math.cos(ang), y, r * Math.sin(ang), 0.08, 0.76, 0.32);
        else if (roll < 0.84) setPt(pos, col, part, i, -0.10 + r * Math.cos(ang), y, r * Math.sin(ang), 0.98, 0.12, 0.18);
        else setPt(pos, col, part, i, -0.10 + r * Math.cos(ang), y, r * Math.sin(ang), 1.0, 0.88, 0.28);
      } else {
        // Tiny red-roofed cottage with glowing window inside the globe right beside the tree!
        const cx = 0.28, cz = 0.06;
        if (rng() < 0.55) {
          const u = (rng() * 2 - 1) * 0.13;
          const v = rng() * 0.20;
          const isWin = Math.abs(u) < 0.045 && Math.abs(v - 0.10) < 0.045;
          setPt(pos, col, part, i, cx + u, -0.22 + v, cz + (rng() < 0.5 ? 0.11 : -0.11), isWin ? 1.0 : 0.94, isWin ? 0.90 : 0.96, isWin ? 0.26 : 1.0);
        } else {
          const t = rng();
          const side = rng() < 0.5 ? -1 : 1;
          setPt(pos, col, part, i, cx + side * t * 0.17, 0.12 - t * 0.15, cz + (rng() * 2 - 1) * 0.13, 0.96, 0.12, 0.18);
        }
      }
    } else {
      const [x, y, z] = sampleSphereSurface(rng, 0, globeCY, 0, globeR * 0.84, globeR * 0.84, globeR * 0.84, 0.1);
      setPt(pos, col, part, i, x, Math.max(-0.20, y), z, 1.0, 0.99, 0.96);
    }
  }
  return { pos, col, part };
}

/** Shape 9: Ultra-Cute Detailed Gingerbread Man (Người bánh gừng) */
function buildGingerbreadMan(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20269909);

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.26) {
      const hp = rng();
      if (hp < 0.12) {
        // Glossy dark chocolate eyes with bright white catchlight dot!
        const side = rng() < 0.5 ? -0.10 : 0.10;
        const [x, y, z] = sampleSphereSurface(rng, side, 0.68, 0.12, 0.042, 0.042, 0.032, 0.6);
        const catchlight = y > 0.695 && x * side < 0.095;
        setPt(pos, col, part, i, x, y, z, catchlight ? 1.0 : 0.10, catchlight ? 1.0 : 0.07, catchlight ? 1.0 : 0.06);
      } else if (hp < 0.21) {
        // Thick bright white icing smile!
        const a = Math.PI * (0.14 + rng() * 0.72);
        const r = 0.12 + (rng() - 0.5) * 0.02;
        setPt(pos, col, part, i, Math.cos(a) * r, 0.59 - Math.sin(a) * 0.095, 0.132, 1.0, 0.99, 1.0);
      } else if (hp < 0.28) {
        // Cute rosy pink sugar cheeks
        const side = rng() < 0.5 ? -0.155 : 0.155;
        const [x, y, z] = sampleSphereSurface(rng, side, 0.57, 0.115, 0.045, 0.032, 0.025, 0.5);
        setPt(pos, col, part, i, x, y, z, 1.0, 0.34, 0.48);
      } else {
        const [x, y, z] = sampleSphereSurface(rng, 0, 0.62, 0, 0.28, 0.26, 0.12, 0.80);
        const isIcingEdge = Math.hypot(x, y - 0.62) > 0.252;
        setPt(pos, col, part, i, x, y, z, isIcingEdge ? 0.99 : 0.78, isIcingEdge ? 0.99 : 0.44, isIcingEdge ? 1.0 : 0.16);
      }
    } else if (p < 0.49) {
      const [x, y, z] = sampleSphereSurface(rng, 0, 0.06, 0, 0.29, 0.36, 0.12, 0.82);
      setPt(pos, col, part, i, x, y, z, 0.78, 0.44, 0.16);
    } else if (p < 0.67) {
      const side = rng() < 0.5 ? -1 : 1;
      const t = rng();
      const ax = side * (0.20 + t * 0.46);
      const ay = 0.24 + t * 0.16;
      const ang = rng() * Math.PI * 2;
      const r = 0.105 * (0.80 + 0.20 * rng());
      const isCuff = Math.abs(t - 0.74 + Math.sin(ang * 4.0) * 0.035) < 0.065;
      setPt(pos, col, part, i, ax, ay + r * Math.sin(ang), r * Math.cos(ang) * 0.75, isCuff ? 0.99 : 0.78, isCuff ? 0.99 : 0.44, isCuff ? 1.0 : 0.16);
    } else if (p < 0.85) {
      const side = rng() < 0.5 ? -1 : 1;
      const t = rng();
      const lx = side * (0.14 + t * 0.24);
      const ly = -0.22 - t * 0.44;
      const ang = rng() * Math.PI * 2;
      const r = 0.115 * (0.80 + 0.20 * rng());
      const isCuff = Math.abs(t - 0.74 + Math.sin(ang * 4.0) * 0.035) < 0.065;
      setPt(pos, col, part, i, lx + r * Math.cos(ang), ly, r * Math.sin(ang) * 0.75, isCuff ? 0.99 : 0.78, isCuff ? 0.99 : 0.44, isCuff ? 1.0 : 0.16);
    } else if (p < 0.92) {
      const side = rng() < 0.5 ? -1 : 1;
      const t = rng();
      setPt(pos, col, part, i, side * (0.02 + t * 0.16), 0.36 + (rng() * 2 - 1) * (0.025 + t * 0.06), 0.13 + (rng() - 0.5) * 0.03, 0.96, 0.08, 0.16);
    } else {
      const bIdx = Math.floor(rng() * 3);
      const [x, y, z] = sampleSphereSurface(rng, 0, 0.18 - bIdx * 0.16, 0.13, 0.056, 0.056, 0.042, 0.65);
      const cols = [[0.08, 0.84, 0.38], [0.98, 0.10, 0.18], [1.0, 0.84, 0.18]][bIdx];
      setPt(pos, col, part, i, x, y, z, cols[0], cols[1], cols[2]);
    }
  }
  return { pos, col, part };
}

/** Shape 10: Bold Upright Candy Cane Heart (Trái tim Kẹo gậy) */
function buildCandyCaneHeart(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20269910);

  for (let i = 0; i < count; i++) {
    const p = rng();
    if (p < 0.72) {
      const side = rng() < 0.5 ? -1 : 1;
      const t = rng();
      const ang = Math.PI * t;
      const hx = side * 0.72 * Math.pow(Math.sin(ang), 3);
      const hy = 0.16 + (0.56 * Math.cos(ang) - 0.22 * Math.cos(2 * ang) - 0.09 * Math.cos(3 * ang));
      const a = rng() * Math.PI * 2;
      const rad = 0.092 * (0.78 + 0.22 * Math.sqrt(rng()));
      const x = hx + rad * Math.cos(a) * 0.75;
      const y = hy + rad * Math.sin(a) * 0.75;
      const z = rad * Math.sin(a + 0.8);
      const stripe = Math.sin(t * 38.0 + a * 1.4);
      if (stripe > 0) setPt(pos, col, part, i, x, y, z, 0.96, 0.08, 0.16);
      else setPt(pos, col, part, i, x, y, z, 0.98, 0.99, 1.0);
    } else if (p < 0.86) {
      // Sculpted golden satin ribbon bow tying the two canes at the bottom point!
      const side = rng() < 0.5 ? -1 : 1;
      const t = rng() * Math.PI * 2;
      const lx = side * (0.15 + Math.cos(t) * 0.15);
      const ly = -0.52 + Math.sin(t) * 0.095 + (rng() - 0.5) * 0.04;
      setPt(pos, col, part, i, lx, ly, 0.09 + (rng() - 0.5) * 0.04, 1.0, 0.84, 0.20);
    } else if (p < 0.96) {
      // Solid-glitter golden 5-pointed star nestled in the heart center!
      const [x, y, z, edge] = sampleStarFilled(rng, 0, 0.18, 0.04, 0.22, 0.088, 0.04);
      setPt(pos, col, part, i, x, y, z, 1.0, edge > 0.82 ? 0.96 : 0.84, edge > 0.82 ? 0.58 : 0.20);
    } else {
      const a = rng() * Math.PI * 2;
      const r = 0.65 + rng() * 0.25;
      setPt(pos, col, part, i, r * Math.cos(a), 0.10 + r * Math.sin(a), (rng() - 0.5) * 0.22, 1.0, 0.56, 0.72);
    }
  }
  return { pos, col, part };
}

/** Shape 11: Razor-Sharp 3D Hexagonal Aurora Crystal Snowflake */
function buildCrystalSnowflake(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const part = new Float32Array(count);
  const rng = makeRng(20261229);

  for (let i = 0; i < count; i++) {
    const p = rng();
    const arm = Math.floor(rng() * 6);
    const ang = (arm * Math.PI) / 3;
    const ca = Math.cos(ang), sa = Math.sin(ang);

    if (p < 0.20) {
      const u = rng();
      const a1 = ((arm + 1) * Math.PI) / 3;
      const rad = rng() < 0.55 ? 0.30 : 0.16;
      const x = rad * (ca * (1 - u) + Math.cos(a1) * u) + (rng() - 0.5) * 0.018;
      const y = 0.08 + rad * (sa * (1 - u) + Math.sin(a1) * u) + (rng() - 0.5) * 0.018;
      const z = (rng() - 0.5) * 0.08;
      if (rad > 0.22) setPt(pos, col, part, i, x, y, z, 1.0, 0.86, 0.30);
      else setPt(pos, col, part, i, x, y, z, 0.24, 0.88, 1.0);
    } else if (p < 0.54) {
      const t = rng();
      const dist = 0.12 + t * 0.84;
      const spread = (1 - t * 0.45) * 0.036;
      const px = dist * ca + (rng() - 0.5) * spread;
      const py = 0.08 + dist * sa + (rng() - 0.5) * spread;
      const pz = (rng() - 0.5) * 0.08 * (1 - t * 0.5);
      if (t > 0.88) setPt(pos, col, part, i, px, py, pz, 1.0, 0.88, 0.36);
      else setPt(pos, col, part, i, px, py, pz, 0.94, 0.99, 1.0);
    } else if (p < 0.90) {
      const level = rng() < 0.55 ? 0 : 1;
      const baseDist = level === 0 ? 0.44 : 0.68;
      const branchLen = level === 0 ? 0.33 : 0.23;
      const side = rng() < 0.5 ? -1 : 1;
      const bAng = ang + side * (Math.PI / 3);
      const t = rng();
      const bx = baseDist * ca + t * branchLen * Math.cos(bAng) + (rng() - 0.5) * 0.018;
      const by = 0.08 + baseDist * sa + t * branchLen * Math.sin(bAng) + (rng() - 0.5) * 0.018;
      setPt(pos, col, part, i, bx, by, (rng() - 0.5) * 0.05, 0.26 + t * 0.68, 0.88 + t * 0.10, 1.0);
    } else {
      const a = rng() * Math.PI * 2;
      const r = 0.48 + rng() * 0.46;
      const c = rng() < 0.5 ? [0.28, 0.92, 1.0] : [1.0, 0.86, 0.36];
      setPt(pos, col, part, i, r * Math.cos(a), 0.08 + r * Math.sin(a), (rng() - 0.5) * 0.26, c[0], c[1], c[2]);
    }
  }
  return { pos, col, part };
}

export function buildAllShapes(count = PARTICLE_COUNT) {
  return [
    buildChristmasTree(count),
    buildGiftBox(count),
    buildChristmasWreath(count),
    buildSantaSleigh(count),
    buildSnowman(count),
    buildChristmasBells(count),
    buildChristmasStocking(count),
    buildGingerbreadHouse(count),
    buildSnowGlobe(count),
    buildGingerbreadMan(count),
    buildCandyCaneHeart(count),
    buildCrystalSnowflake(count),
  ];
}
