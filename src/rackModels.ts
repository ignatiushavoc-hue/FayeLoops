import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PieceShape } from './CrochetArt';
import { RAIL_Y } from './rackTypes';

type Point = [number, number, number];
const vec = (p: Point) => new THREE.Vector3(...p);
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

function canvasTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 4;
  return texture;
}

// A tile of interlocking yarn loops, with a fine strand running through each loop.
function yarnTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const random = seeded(481);
  ctx.fillStyle = '#e0e0e0';
  ctx.fillRect(0, 0, 256, 256);
  ctx.lineCap = 'round';
  for (let row = -1; row < 9; row++) {
    for (let col = -1; col < 9; col++) {
      const x = col * 32 + (row % 2 ? 16 : 0), y = row * 32;
      const loop = (dx: number, dy: number) => {
        ctx.beginPath();
        ctx.moveTo(x - 5 + dx, y + 2 + dy);
        ctx.bezierCurveTo(x + 1 + dx, y - 2 + dy, x + 10 + dx, y + 9 + dy, x + 16 + dx, y + 23 + dy);
        ctx.bezierCurveTo(x + 21 + dx, y + 12 + dy, x + 27 + dx, y + 3 + dy, x + 36 + dx, y + 1 + dy);
      };
      loop(0, 2); ctx.strokeStyle = '#9b9b9b'; ctx.lineWidth = 9; ctx.stroke();
      loop(0, 0); ctx.strokeStyle = '#d4d4d4'; ctx.lineWidth = 7; ctx.stroke();
      loop(-1, -1); ctx.strokeStyle = '#f6f6f6'; ctx.lineWidth = 2.5; ctx.stroke();
      for (let n = 0; n < 5; n++) {
        loop((random() - .5) * 3, (random() - .5) * 4);
        ctx.strokeStyle = n % 2 ? '#ffffff66' : '#77777744'; ctx.lineWidth = .65; ctx.stroke();
      }
    }
  }
  const color = canvasTexture(canvas, 4, 3.5);
  const pixels = ctx.getImageData(0, 0, 256, 256).data;
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = normalCanvas.height = 256;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normals = normalCtx.createImageData(256, 256);
  const value = (x: number, y: number) => pixels[(((y + 256) % 256) * 256 + (x + 256) % 256) * 4] / 255;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const nx = (value(x - 1, y) - value(x + 1, y)) * 2.8;
    const ny = (value(x, y + 1) - value(x, y - 1)) * 2.8;
    const length = Math.sqrt(nx * nx + ny * ny + 1), i = (y * 256 + x) * 4;
    normals.data.set([(nx / length * .5 + .5) * 255, (ny / length * .5 + .5) * 255,
      (1 / length * .5 + .5) * 255, 255], i);
  }
  normalCtx.putImageData(normals, 0, 0);
  const normal = canvasTexture(normalCanvas, 4, 3.5);
  normal.colorSpace = THREE.NoColorSpace;
  return { color, normal };
}

function woodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const ctx = canvas.getContext('2d')!, random = seeded(54);
  ctx.fillStyle = '#e2d1b9'; ctx.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 180; i++) {
    const y = random() * 64;
    ctx.beginPath(); ctx.moveTo(0, y);
    ctx.bezierCurveTo(65, y + random() * 7 - 3, 160, y + random() * 7 - 3, 256, y);
    ctx.strokeStyle = i % 3 ? '#79513b35' : '#fff2d14a';
    ctx.lineWidth = .4 + random() * .7; ctx.stroke();
  }
  return canvasTexture(canvas, 2, 1);
}

function plasterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const random = seeded(1729);
  ctx.fillStyle = '#a39c91'; ctx.fillRect(0, 0, 512, 512);
  // Broad limewash marks under a layer of fine plaster grain.
  for (const size of [16, 48, 128]) {
    const layer = document.createElement('canvas');
    layer.width = layer.height = size;
    const brush = layer.getContext('2d')!;
    const pixels = brush.createImageData(size, size);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = 112 + random() * 80;
      pixels.data.set([v + 8, v + 3, v - 5, 255], i);
    }
    brush.putImageData(pixels, 0, 0);
    ctx.globalAlpha = size === 16 ? .43 : .18;
    ctx.drawImage(layer, 0, 0, 512, 512);
  }
  ctx.globalAlpha = 1;
  const grain = ctx.getImageData(0, 0, 512, 512);
  for (let i = 0; i < grain.data.length; i += 4) {
    const d = (random() - .5) * 13;
    grain.data[i] += d; grain.data[i + 1] += d; grain.data[i + 2] += d;
  }
  ctx.putImageData(grain, 0, 0);
  return canvasTexture(canvas, 3, 2);
}

function tube(points: Point[], radius: number, material: THREE.Material, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(vec), closed, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, points.length * 5), radius, 8, closed), material);
}

function ellipsoid(position: Point, scale: Point, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material);
  mesh.position.set(...position); mesh.scale.set(...scale);
  return mesh;
}

// A UV-mapped surface with a closed seam. v runs from the bottom to the top.
function surface(cols: number, rows: number, point: (u: number, v: number) => Point) {
  const positions: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      positions.push(...point(i / cols, j / rows)); uv.push(i / cols, j / rows);
      if (j < rows && i < cols) {
        const a = j * (cols + 1) + i, b = a + cols + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(index); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}

function superEllipse(a: number, power: number) {
  return Math.sign(a) * Math.pow(Math.abs(a), power);
}

function bagBody(material: THREE.Material, top = -1.27, bottom = -2.75, width = .72, depth = .24) {
  const shape = (u: number, v: number): Point => {
    const a = u * Math.PI * 2;
    const taper = .86 + .15 * Math.sin(Math.PI * v) - .13 * Math.pow(v, 3);
    const ripple = .055 * Math.sin(a * 7 + v * 2.5) * Math.sin(Math.PI * v);
    return [width * taper * superEllipse(Math.cos(a), .55) + .045 * Math.sin(Math.PI * v),
      bottom + (top - bottom) * v - .18 * Math.pow(v, 5) * Math.abs(Math.sin(a)),
      (depth * taper + ripple) * superEllipse(Math.sin(a), .7)];
  };
  const group = new THREE.Group();
  group.add(new THREE.Mesh(surface(48, 16, shape), material));
  const rim = Array.from({ length: 40 }, (_, i) => shape(i / 40, 1));
  const base = Array.from({ length: 40 }, (_, i) => shape(i / 40, 0));
  group.add(tube(rim, .042, material, true), tube(base, .035, material, true));
  group.add(ellipsoid([0, bottom + .025, 0], [width * .78, .06, depth * .8], material));
  return group;
}

function straps(material: THREE.Material, width: number, top: number) {
  const group = new THREE.Group();
  for (const z of [-.14, .14]) {
    const curve = new THREE.CatmullRomCurve3([[-width, top, z], [-width * .75, -.72, z], [-.2, -.3, z],
      [.04, -.25, z], [width * .72, -.72, z], [width, top, z]].map(p => vec(p as Point)));
    const ribbon = surface(8, 64, (u, v) => {
      const point = curve.getPoint(v), tangent = curve.getTangent(v);
      const side = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
      point.addScaledVector(side, (u - .5) * .15);
      point.z += .018 * Math.sin(u * Math.PI);
      return [point.x, point.y, point.z];
    });
    const uv = ribbon.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * .08);
    group.add(new THREE.Mesh(ribbon, material));
  }
  return group;
}

function hanger(wood: THREE.Material, metal: THREE.Material) {
  const group = new THREE.Group();
  group.add(tube([[-.055, -.28, 0], [-.065, -.05, .01], [-.07, .09, .01],
    [.02, .16, .01], [.10, .1, .01], [.10, .01, .01]], .023, metal));
  group.add(tube([[-.78, -.72, 0], [-.58, -.59, 0], [-.23, -.38, 0],
    [0, -.29, 0], [.23, -.38, 0], [.58, -.59, 0], [.78, -.72, 0]], .059, wood));
  group.add(tube([[-.75, -.72, 0], [0, -.73, 0], [.75, -.72, 0]], .035, wood));
  return group;
}

function flower(material: THREE.Material, center: THREE.Material, x: number, y: number, z: number, size: number) {
  const group = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const petal = ellipsoid([x + Math.sin(a) * size * .62, y + Math.cos(a) * size * .62, z],
      [size * .23, size * .48, size * .18], material);
    petal.rotation.z = -a; group.add(petal);
  }
  group.add(ellipsoid([x, y, z + size * .15], [size * .3, size * .3, size * .22], center));
  return group;
}

function stripeGeometry(g: THREE.BufferGeometry, low: THREE.Color, high: THREE.Color) {
  const position = g.getAttribute('position');
  const colors: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const band = (position.getY(i) + 3) * 8.5;
    const mix = THREE.MathUtils.smoothstep(Math.sin(band * Math.PI), -.75, .75);
    const c = low.clone().lerp(high, mix);
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

function cardigan(stripes: THREE.Material, trim: THREE.Material, button: THREE.Material) {
  const group = new THREE.Group();
  const low = new THREE.Color('#78588d'), high = new THREE.Color('#d3a9c9');
  const torso = surface(64, 64, (u, v) => {
    const a = u * Math.PI * 2;
    const shoulder = THREE.MathUtils.smoothstep(v, .72, 1);
    const width = .49 + .08 * Math.cos(v * Math.PI * 2) + .07 * shoulder;
    const front = Math.max(0, Math.sin(a));
    const neckline = .32 * Math.pow(front, 12) * Math.pow(v, 8);
    return [width * Math.cos(a), -2.48 + v * 1.84 - neckline,
      (.21 + .025 * Math.sin(v * Math.PI)) * Math.sin(a)];
  });
  group.add(new THREE.Mesh(stripeGeometry(torso, low, high), stripes));
  for (const side of [-1, 1]) {
    const sleeve = surface(32, 40, (u, v) => {
      const a = u * Math.PI * 2;
      const x = side * (1.03 - .42 * v + .05 * Math.sin(v * Math.PI * 1.5));
      const r = .17 + .055 * Math.sin(v * Math.PI);
      return [x + r * Math.cos(a), -2.5 + 1.8 * v, r * .95 * Math.sin(a)];
    });
    group.add(new THREE.Mesh(stripeGeometry(sleeve, low, high), stripes));
    group.add(tube([[side * .88, -2.48, .02], [side * 1.03, -2.51, .17], [side * 1.19, -2.48, .02]], .055, trim));
    group.add(tube([[side * .39, -.7, .18], [side * .28, -1.02, .23], [side * .06, -1.42, .24],
      [side * .055, -2.42, .21]], .045, trim));
  }
  group.add(tube([[-.5, -2.43, .02], [0, -2.49, .21], [.5, -2.43, .02]], .065, trim));
  for (const y of [-1.55, -1.82, -2.09, -2.36]) {
    group.add(ellipsoid([.04, y, .255], [.055, .055, .025], button));
  }
  return group;
}

function hat(wool: THREE.Material, trim: THREE.Material) {
  const group = new THREE.Group();
  const crown = (u: number, v: number): Point => {
    const a = u * Math.PI * 2;
    const r = .62 * Math.sqrt(Math.max(.0001, 1 - v * v));
    return [r * Math.cos(a), -1.87 + v * 1.12, r * .74 * Math.sin(a)];
  };
  const brim = (u: number, v: number): Point => {
    const a = u * Math.PI * 2, r = .87 - .27 * v;
    return [r * Math.cos(a), -2.07 + .23 * v + .075 * Math.cos(a * 8) * (1 - v),
      r * .74 * Math.sin(a)];
  };
  group.add(new THREE.Mesh(surface(64, 28, crown), wool), new THREE.Mesh(surface(64, 10, brim), wool));
  group.add(tube(Array.from({ length: 64 }, (_, i) => brim(i / 64, 0)), .038, trim, true));
  group.add(tube(Array.from({ length: 48 }, (_, i) => crown(i / 48, .16)), .045, trim, true));
  group.add(tube([[0, -.24, 0], [0, -.52, .03], [-.12, -.79, .03]], .05, wool));
  return group;
}

function bunny(wool: THREE.Material, light: THREE.Material, eye: THREE.Material) {
  const group = new THREE.Group();
  group.add(ellipsoid([0, -2.25, 0], [.39, .52, .32], wool));
  group.add(ellipsoid([0, -1.68, .02], [.47, .42, .36], wool));
  for (const side of [-1, 1]) {
    const ear = ellipsoid([side * .23, -1.02, -.01], [.14, .43, .14], wool);
    ear.rotation.z = -side * .22; group.add(ear);
    const inner = ellipsoid([side * .23, -1.01, .105], [.074, .32, .035], light);
    inner.rotation.z = -side * .22; group.add(inner);
    group.add(ellipsoid([side * .36, -2.19, .04], [.16, .25, .16], wool));
    group.add(ellipsoid([side * .21, -2.65, .13], [.19, .15, .21], wool));
    group.add(ellipsoid([side * .19, -1.65, .34], [.047, .058, .035], eye));
  }
  group.add(ellipsoid([0, -1.79, .38], [.07, .045, .035], light));
  group.add(tube([[-.1, -1.85, .35], [0, -1.89, .38], [.1, -1.85, .35]], .014, eye));
  return group;
}

function frog(wool: THREE.Material, cream: THREE.Material, eye: THREE.Material, smile: THREE.Material) {
  const group = new THREE.Group();
  group.add(tube([[-.38, -1.65, 0], [-.29, -.78, 0], [0, -.28, 0], [.29, -.78, 0], [.38, -1.65, 0]], .035, wool));
  group.add(ellipsoid([0, -2.04, 0], [.47, .56, .31], wool));
  group.add(ellipsoid([0, -1.7, .03], [.49, .3, .32], wool));
  for (const side of [-1, 1]) {
    group.add(ellipsoid([side * .29, -1.45, .04], [.18, .19, .18], wool));
    group.add(ellipsoid([side * .29, -1.44, .19], [.12, .12, .08], cream));
    group.add(ellipsoid([side * .29, -1.44, .255], [.065, .075, .035], eye));
    group.add(tube([[side * .38, -1.89, 0], [side * .58, -2.02, .04], [side * .62, -2.2, .08]], .065, wool));
    group.add(ellipsoid([side * .63, -2.22, .08], [.1, .09, .1], wool));
    group.add(tube([[side * .19, -2.45, 0], [side * .24, -2.65, .02], [side * .26, -2.8, .07]], .065, wool));
    group.add(ellipsoid([side * .29, -2.82, .09], [.14, .075, .13], wool));
  }
  group.add(tube([[-.23, -1.74, .31], [0, -1.83, .35], [.23, -1.74, .31]], .024, smile));
  return group;
}

function scarf(wool: THREE.Material, trim: THREE.Material) {
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const sheet = surface(16, 40, (u, v) => {
      const x = side * .31 + (u - .5) * .55 + .08 * Math.sin(v * 5 + side);
      return [x, -2.7 + v * 2.02, .15 + .07 * Math.cos(u * Math.PI * 2) + .06 * Math.sin(v * 5)];
    });
    group.add(new THREE.Mesh(sheet, wool));
    for (let i = 0; i < 9; i++) {
      const x = side * .31 + (i / 8 - .5) * .52;
      group.add(tube([[x, -2.68, .16], [x + .02 * side, -2.85, .15]], .018, trim));
    }
  }
  group.add(tube([[-.56, -.76, .03], [-.26, -.63, .12], [.23, -.63, .12], [.56, -.76, .03]], .13, wool));
  return group;
}

// Batch each piece by material so a detailed flower still costs only a few draws.
function batch(group: THREE.Group) {
  group.updateMatrixWorld(true);
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  group.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    const material = object.material as THREE.Material;
    const transformed = object.geometry.clone().applyMatrix4(object.matrixWorld);
    const flat = transformed.index ? transformed.toNonIndexed() : transformed;
    if (flat !== transformed) transformed.dispose();
    const list = byMaterial.get(material) || [];
    list.push(flat); byMaterial.set(material, list);
    object.geometry.dispose();
  });
  const result = new THREE.Group();
  for (const [material, geometries] of byMaterial) {
    const merged = mergeGeometries(geometries, false);
    geometries.forEach(g => g.dispose());
    if (merged) {
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = true; mesh.receiveShadow = true; result.add(mesh);
    }
  }
  return result;
}

export function makeRackAssets(wallPhoto?: THREE.Texture) {
  const yarn = yarnTexture(), wall = wallPhoto || plasterTexture(), woodGrain = woodTexture();
  if (wallPhoto) {
    wallPhoto.wrapS = wallPhoto.wrapT = THREE.RepeatWrapping;
    wallPhoto.repeat.set(40 / 16.4, 20 / 8.2);
  }
  const materials: THREE.Material[] = [];
  const remember = <T extends THREE.Material>(m: T) => { materials.push(m); return m; };
  const woolCache = new Map<string, THREE.MeshStandardMaterial>();
  const wool = (color: string) => {
    let material = woolCache.get(color);
    if (!material) {
      material = remember(new THREE.MeshStandardMaterial({
        color, map: yarn.color, normalMap: yarn.normal, normalScale: new THREE.Vector2(1.5, 1.5),
        roughness: .96, side: THREE.DoubleSide,
      }));
      woolCache.set(color, material);
    }
    return material;
  };
  const metal = remember(new THREE.MeshStandardMaterial({ color: '#bdbbb5', metalness: .8, roughness: .22 }));
  const brass = remember(new THREE.MeshStandardMaterial({ color: '#a98b5e', metalness: .58, roughness: .31 }));
  const wood = remember(new THREE.MeshStandardMaterial({
    color: '#b78459', map: woodGrain, bumpMap: woodGrain, bumpScale: .015, roughness: .6,
  }));
  const eye = remember(new THREE.MeshStandardMaterial({ color: '#392b42', roughness: .32 }));
  const stripe = remember(new THREE.MeshStandardMaterial({
    color: '#ffffff', vertexColors: true, map: yarn.color, normalMap: yarn.normal,
    normalScale: new THREE.Vector2(1.5, 1.5), roughness: .96, side: THREE.DoubleSide,
  }));
  const cream = wool('#f3dfbc'), pollen = wool('#dca85b'), trim = wool('#9271a7');
  const wallMaterial = remember(new THREE.MeshStandardMaterial({
    color: wallPhoto ? '#d4d3d5' : '#b8b5b2', map: wall, bumpMap: wall, bumpScale: .008, roughness: 1,
  }));
  const scenery = new THREE.Group();
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), wallMaterial);
  backdrop.position.z = -.8; backdrop.receiveShadow = true; scenery.add(backdrop);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.095, .095, 14.8, 32), metal);
  rod.rotation.z = Math.PI / 2; rod.position.set(0, RAIL_Y, 0); rod.castShadow = true; scenery.add(rod);
  for (const x of [-7.35, 7.35]) {
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, .09, 32), brass);
    mount.rotation.x = Math.PI / 2; mount.position.set(x, RAIL_Y, -.75); scenery.add(mount);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .75, 16), metal);
    arm.rotation.x = Math.PI / 2; arm.position.set(x, RAIL_Y, -.38); arm.castShadow = true; scenery.add(arm);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .13, 24), brass);
    cap.rotation.z = Math.PI / 2; cap.position.set(x, RAIL_Y, 0); scenery.add(cap);
    for (const dy of [-.14, .14]) {
      scenery.add(ellipsoid([x, RAIL_Y + dy, -.69], [.035, .035, .025], metal));
    }
  }
  function piece(shape: PieceShape, color: string) {
    const fabric = wool(color);
    const assembly = shape === 'hat' || shape === 'frog' ? new THREE.Group() : hanger(wood, metal);
    if (shape === 'tote' || shape === 'slouch-tote' || shape === 'flower-tote') {
      const floral = shape === 'flower-tote';
      assembly.add(bagBody(fabric, -1.32, -2.78, floral ? .82 : .72, .25), straps(fabric, floral ? .54 : .49, -1.36));
      if (floral) {
        for (const x of [-.48, 0, .48]) for (const y of [-1.62, -2.06, -2.5]) {
          assembly.add(flower(cream, pollen, x, y, .31, .18));
        }
      }
    } else if (shape === 'cardigan') {
      assembly.add(cardigan(stripe, trim, brass));
    } else if (shape === 'hat') {
      // A hat hangs by its loop from the hook.
      assembly.add(tube([[-.055, -.28, 0], [-.065, -.05, .01], [-.07, .09, .01],
        [.02, .16, .01], [.10, .1, .01], [.10, .01, .01]], .023, metal));
      assembly.add(hat(fabric, trim));
    } else if (shape === 'pouch') {
      assembly.add(bagBody(fabric, -1.63, -2.47, .57, .18), straps(fabric, .38, -1.66));
      assembly.add(flower(cream, pollen, 0, -2.06, .2, .28));
    } else if (shape === 'bunny') {
      assembly.add(bunny(fabric, wool('#d9a9c1'), eye));
    } else if (shape === 'frog') {
      assembly.add(tube([[-.055, -.28, 0], [-.065, -.05, .01], [-.07, .09, .01],
        [.02, .16, .01], [.10, .1, .01], [.10, .01, .01]], .023, metal));
      assembly.add(frog(fabric, cream, eye, wool('#839858')));
    } else {
      assembly.add(scarf(fabric, trim));
    }
    return batch(assembly);
  }
  return {
    scenery, piece,
    dispose() {
      scenery.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      materials.forEach(m => m.dispose()); yarn.color.dispose(); yarn.normal.dispose();
      if (!wallPhoto) wall.dispose();
      woodGrain.dispose();
    },
  };
}
