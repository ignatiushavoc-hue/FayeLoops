import * as THREE from 'three';

export function reflectionMap(renderer: THREE.WebGLRenderer) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 128);
  gradient.addColorStop(0, '#d7d0c5'); gradient.addColorStop(.4, '#a59a8e');
  gradient.addColorStop(.55, '#665b50'); gradient.addColorStop(1, '#817468');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#fff3df'; ctx.fillRect(24, 15, 58, 43);
  ctx.fillStyle = '#e8e4dc'; ctx.fillRect(155, 19, 24, 55);
  const source = new THREE.CanvasTexture(canvas);
  source.colorSpace = THREE.SRGBColorSpace; source.mapping = THREE.EquirectangularReflectionMapping;
  const generator = new THREE.PMREMGenerator(renderer), target = generator.fromEquirectangular(source);
  source.dispose(); generator.dispose(); return target;
}

export function lightProductScene(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight('#fffaf5', '#d2c8d8', 2));
  const key = new THREE.DirectionalLight('#fff6eb', 2.7);
  key.position.set(-2, 3, 9); key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -4, near: .5, far: 20 });
  key.shadow.camera.updateProjectionMatrix(); key.shadow.bias = -.0005; key.shadow.normalBias = .025;
  scene.add(key);
  const fill = new THREE.DirectionalLight('#e3e7ff', 1); fill.position.set(4, 2, 4); scene.add(fill);
}
