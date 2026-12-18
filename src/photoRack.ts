import * as THREE from 'three';
import piecesUrl from './assets/rail-pieces.webp';
import wallUrl from './assets/rail-wall.webp';
import { photoBox, photoLayout } from './photoLayout';
import { PHOTO_SCALE } from './rackTypes';
import type { PieceShape } from './CrochetArt';

// Distance from each opaque pixel to the nearest edge of its cutout. This gives
// the projected pieces rounded edges and real depth when they turn.
function edgeDistances(alpha: Uint8ClampedArray, width: number, height: number) {
  const distance = new Float32Array(width * height);
  for (let i = 0; i < distance.length; i++) distance[i] = alpha[i * 4 + 3] > 127 ? 10000 : 0;
  const diagonal = Math.SQRT2;
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const i = y * width + x;
    distance[i] = Math.min(distance[i], distance[i - 1] + 1, distance[i - width] + 1,
      distance[i - width - 1] + diagonal, distance[i - width + 1] + diagonal);
  }
  for (let y = height - 2; y > 0; y--) for (let x = width - 2; x > 0; x--) {
    const i = y * width + x;
    distance[i] = Math.min(distance[i], distance[i + 1] + 1, distance[i + width] + 1,
      distance[i + width - 1] + diagonal, distance[i + width + 1] + diagonal);
  }
  return distance;
}

export async function loadPhotoRack() {
  const loader = new THREE.TextureLoader();
  const loaded = await Promise.allSettled([loader.loadAsync(piecesUrl), loader.loadAsync(wallUrl)]);
  if (loaded.some(result => result.status === 'rejected')) {
    loaded.forEach(result => { if (result.status === 'fulfilled') result.value.dispose(); });
    throw new Error('The rail artwork could not be loaded.');
  }
  const atlas = (loaded[0] as PromiseFulfilledResult<THREE.Texture>).value;
  const wall = (loaded[1] as PromiseFulfilledResult<THREE.Texture>).value;
  try {
    atlas.colorSpace = wall.colorSpace = THREE.SRGBColorSpace;
    atlas.anisotropy = wall.anisotropy = 4;
    const { width, height } = photoLayout;
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas unavailable.');
    context.drawImage(atlas.image as CanvasImageSource, 0, 0);
    const distance = edgeDistances(context.getImageData(0, 0, width, height).data, width, height);
    // The artwork already contains lighting. A small diffuse component lets the
    // curved surface respond to the scene lights as it moves.
    const front = new THREE.MeshStandardMaterial({ map: atlas, color: '#555555',
      emissive: '#ffffff', emissiveMap: atlas, emissiveIntensity: .82, toneMapped: false,
      roughness: .95, alphaTest: .42, side: THREE.FrontSide });
    const back = new THREE.MeshStandardMaterial({ map: atlas, color: '#99869d',
      emissive: '#ffffff', emissiveMap: atlas, emissiveIntensity: .25,
      roughness: 1, alphaTest: .42, side: THREE.FrontSide });
    const depth = new THREE.MeshDepthMaterial({ map: atlas, alphaTest: .42, depthPacking: THREE.RGBADepthPacking });
    const clothTime = { value: 0 };
    // The hanger stays fixed at the pivot. The lower fabric trails it slightly.
    const addClothMotion = (shader: { uniforms: Record<string, unknown>; vertexShader: string }) => {
      shader.uniforms.uClothTime = clothTime;
      shader.vertexShader = 'uniform float uClothTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float hang = clamp((-position.y - 0.7) / 3.5, 0.0, 1.0);
        float phase = modelMatrix[3].x * 0.35;
        transformed.z += sin(uClothTime * 1.15 + position.y * 1.8 + position.x * 2.0 + phase) * 0.018 * hang * hang;
      `);
    };
    front.onBeforeCompile = back.onBeforeCompile = depth.onBeforeCompile = addClothMotion;

    function piece(shape: PieceShape): THREE.Group | null {
      const box = photoBox(shape);
      if (!box) return null;
      const group = new THREE.Group();
      const step = matchMedia('(pointer: coarse)').matches ? 5 : 3;
      const cols = Math.ceil(box.w / step), rows = Math.ceil(box.h / step);
      for (const side of [1, -1]) {
        const positions: number[] = [], uv: number[] = [], indices: number[] = [];
        for (let row = 0; row <= rows; row++) for (let col = 0; col <= cols; col++) {
          const x = col / cols * (box.w - 1), y = row / rows * (box.h - 1);
          const ax = box.ax + x, ay = box.ay + y;
          const ix = Math.min(width - 2, Math.floor(ax)), iy = Math.min(height - 2, Math.floor(ay));
          const fx = ax - ix, fy = ay - iy, i = iy * width + ix;
          const d = (distance[i] * (1 - fx) + distance[i + 1] * fx) * (1 - fy)
            + (distance[i + width] * (1 - fx) + distance[i + width + 1] * fx) * fy;
          const fullness = Math.sqrt(1 - Math.exp(-d / 17));
          const fold = Math.sin(x * .09 + y * .024) * .025 * fullness;
          const z = side > 0 ? .27 * fullness + fold : -.23 * fullness;
          positions.push((box.x + x - box.pivot) * PHOTO_SCALE,
            (205 - box.y - y) * PHOTO_SCALE, z);
          uv.push((ax + .5) / width, 1 - (ay + .5) / height);
          if (row < rows && col < cols) {
            const a = row * (cols + 1) + col, b = a + cols + 1;
            if (side > 0) indices.push(a, b, a + 1, a + 1, b, b + 1);
            else indices.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setIndex(indices);
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geometry.computeVertexNormals();
        const mesh = new THREE.Mesh(geometry, side > 0 ? front : back);
        mesh.castShadow = true; mesh.receiveShadow = true; mesh.customDepthMaterial = depth; group.add(mesh);
      }
      return group;
    }
    return { wall, piece, advance(dt: number) { clothTime.value += dt; },
      dispose() { front.dispose(); back.dispose(); depth.dispose(); atlas.dispose(); wall.dispose(); } };
  } catch (error) {
    atlas.dispose(); wall.dispose(); throw error;
  }
}
export type PhotoRack = Awaited<ReturnType<typeof loadPhotoRack>>;
