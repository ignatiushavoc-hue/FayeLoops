import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

function tube(points: Point[], radius: number, material: THREE.Material, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(vec), closed, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, points.length * 5), radius, 8, closed), material);
}

function ellipsoid(position: Point, scale: Point, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material);
  mesh.position.set(...position); mesh.scale.set(...scale);
  return mesh;
}

function woodenShoulders(wood: THREE.Material, metal: THREE.Material) {
  const group = new THREE.Group();
  const outline = new THREE.Shape();
  outline.moveTo(-.8, -.72);
  outline.quadraticCurveTo(-.78, -.62, -.56, -.54);
  outline.quadraticCurveTo(-.25, -.43, -.13, -.31);
  outline.quadraticCurveTo(0, -.23, .13, -.31);
  outline.quadraticCurveTo(.25, -.43, .56, -.54);
  outline.quadraticCurveTo(.78, -.62, .8, -.72);
  outline.lineTo(.73, -.74);
  outline.quadraticCurveTo(.36, -.59, 0, -.42);
  outline.quadraticCurveTo(-.36, -.59, -.73, -.74);
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, { depth: .07, bevelEnabled: true,
    bevelThickness: .018, bevelSize: .018, bevelSegments: 3, curveSegments: 16 });
  geometry.translate(0, 0, -.035);
  group.add(new THREE.Mesh(geometry, wood));
  group.add(tube([[-.75, -.715, 0], [0, -.73, 0], [.75, -.715, 0]], .028, wood));
  group.add(tube([[0, -.31, 0], [0, -.25, 0]], .022, metal));
  return batch(group);
}

function railHook(metal: THREE.Material) {
  return batch(new THREE.Group().add(tube([[0, -.26, 0], [0, -.15, 0], [0, -.08, .105],
    [.07, .035, .13], [0, .12, .045], [-.065, .11, -.07], [-.07, .035, -.13]], .021, metal)));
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

export function makeRackAssets() {
  const yarn = yarnTexture(), woodGrain = woodTexture();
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
    color: '#a57450', map: woodGrain, bumpMap: woodGrain, bumpScale: .015, roughness: .7,
  }));
  const eye = remember(new THREE.MeshStandardMaterial({ color: '#392b42', roughness: .32 }));
  const cream = wool('#f3dfbc'), pollen = wool('#dca85b');
  return {
    makeHanger: () => woodenShoulders(wood, metal),
    makeHook: () => railHook(metal),
    makeFlower: (petals: THREE.Material = cream, center: THREE.Material = pollen) => batch(flower(petals, center, 0, 0, 0, .17)),
    makeButton: () => batch(new THREE.Group().add(ellipsoid([0, 0, 0], [.055, .055, .022], brass))),
    makeEye: () => batch(new THREE.Group()
      .add(ellipsoid([0, 0, 0], [.115, .115, .065], cream))
      .add(ellipsoid([0, 0, .055], [.058, .065, .035], eye))),
    makeSmile: () => batch(new THREE.Group().add(tube([[-.2, .025, 0], [0, -.045, .025], [.2, .025, 0]], .022, wool('#778952')))),
    makeFabricMaterial(color: string) {
      const map = yarn.color.clone(), normalMap = yarn.normal.clone();
      const material = new THREE.MeshStandardMaterial({ color, map, normalMap,
        normalScale: new THREE.Vector2(1.5, 1.5), roughness: .98, side: THREE.DoubleSide });
      return { material, setWeight(weight: number) {
        const scale = THREE.MathUtils.clamp(weight, .65, 1.5);
        map.repeat.set(4 / scale, 3.5 / scale); normalMap.repeat.copy(map.repeat);
      }, dispose() { material.dispose(); map.dispose(); normalMap.dispose(); } };
    },
    dispose() {
      materials.forEach(m => m.dispose()); yarn.color.dispose(); yarn.normal.dispose();
      woodGrain.dispose();
    },
  };
}

export type CraftKit = ReturnType<typeof makeRackAssets>;
