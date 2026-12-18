import { useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import * as THREE from 'three';
import { makeRackAssets } from './rackModels';
import { rackPositions, RAIL_WIDTH, RAIL_Y } from './rackTypes';
import type { RackItem } from './rackTypes';
import type { PieceShape } from './CrochetArt';
import { loadPhotoRack } from './photoRack';
import type { PhotoRack } from './photoRack';

type Props = {
  items: RackItem[];
  active: PieceShape | null;
  paused: boolean;
  gust: MutableRefObject<number>;
  onReady: () => void;
  onUnavailable: () => void;
};
type Pendulum = {
  id: PieceShape; group: THREE.Group; angle: number; velocity: number; depth: number; depthVelocity: number; length: number; x: number;
};

function reflectionMap(renderer: THREE.WebGLRenderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 128);
  gradient.addColorStop(0, '#d7d0c5'); gradient.addColorStop(.4, '#a59a8e');
  gradient.addColorStop(.55, '#665b50'); gradient.addColorStop(1, '#817468');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#fff3df'; ctx.fillRect(24, 15, 58, 43);
  ctx.fillStyle = '#e8e4dc'; ctx.fillRect(155, 19, 24, 55);
  const source = new THREE.CanvasTexture(canvas);
  source.colorSpace = THREE.SRGBColorSpace;
  source.mapping = THREE.EquirectangularReflectionMapping;
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromEquirectangular(source);
  source.dispose(); generator.dispose();
  return target;
}

function disposeGroup(group: THREE.Group) {
  group.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
}

export default function RackScene(props: Props) {
  const [photo, setPhoto] = useState<PhotoRack | null>(null);
  const { onUnavailable } = props;
  useEffect(() => {
    let cancelled = false, loaded: PhotoRack | undefined;
    loadPhotoRack().then(result => {
      if (cancelled) { result.dispose(); return; }
      loaded = result; setPhoto(result);
    }).catch(() => { if (!cancelled) onUnavailable(); });
    return () => { cancelled = true; loaded?.dispose(); };
  }, [onUnavailable]);
  return photo ? <SceneCanvas {...props} photo={photo} /> : null;
}

function SceneCanvas({ items, active, paused, gust, onReady, onUnavailable, photo }: Props & { photo: PhotoRack }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ items, active, paused, onReady, onUnavailable });
  const refresh = useRef<() => void>(() => {});
  const replace = useRef<(next: RackItem[]) => void>(() => {});

  useEffect(() => {
    latest.current = { items, active, paused, onReady, onUnavailable };
    refresh.current();
  }, [items, active, paused, onReady, onUnavailable]);
  useEffect(() => { replace.current(items); }, [items]);

  useEffect(() => {
    const element = canvas.current!;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: element, antialias: true, powerPreference: 'high-performance' });
    } catch {
      latest.current.onUnavailable();
      return;
    }
    let assets: ReturnType<typeof makeRackAssets>;
    let environment: THREE.WebGLRenderTarget;
    try {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.VSMShadowMap;
      renderer.shadowMap.autoUpdate = false;
      assets = makeRackAssets(photo.wall);
      environment = reflectionMap(renderer);
    } catch {
      renderer.dispose(); latest.current.onUnavailable(); return;
    }
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#a39c91');
    scene.environment = environment.texture;
    scene.environmentIntensity = .8;
    scene.add(assets.scenery);
    const camera = new THREE.OrthographicCamera(-RAIL_WIDTH / 2, RAIL_WIDTH / 2, 3, -3, .1, 50);
    camera.position.set(0, .4, 18); camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight('#fffaf5', '#c8c3c0', 1.4));
    const key = new THREE.DirectionalLight('#fffaf3', 2.6);
    key.position.set(-2, 4, 14); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 5; key.shadow.blurSamples = 8;
    key.shadow.camera.left = -10; key.shadow.camera.right = 10;
    key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
    key.shadow.camera.near = .5; key.shadow.camera.far = 30;
    key.shadow.bias = -.0005; key.shadow.normalBias = .025;
    scene.add(key);
    const fill = new THREE.DirectionalLight('#e2e6ff', .75);
    fill.position.set(5, 3, 5); scene.add(fill);

    const pieces = new THREE.Group();
    scene.add(pieces);
    let pendulums: Pendulum[] = [];
    function setPieces(next: RackItem[]) {
      for (const p of pendulums) { pieces.remove(p.group); disposeGroup(p.group); }
      const positions = rackPositions(next.length);
      pendulums = next.map((item, i) => {
        const group = photo.piece(item.id) || assets.piece(item.id, item.color);
        const x = positions[i];
        group.position.set(x, RAIL_Y, .06); pieces.add(group);
        return { id: item.id, group, x, angle: (i % 2 ? 1 : -1) * .035,
          velocity: 0, depth: 0, depthVelocity: 0, length: item.id === 'hat' ? 1.3 : 1.85 };
      });
      renderer.shadowMap.needsUpdate = true;
      request();
    }
    let frame = 0, last = 0, tick = 0, visible = true, ready = false, stopped = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function request() {
      if (!frame && !stopped && visible && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      if (stopped || !visible || document.hidden) return;
      // Limit rendering to 40 fps. Integrate gravity and damping in small steps.
      if (last && now - last < 25) { request(); return; }
      const dt = last ? Math.min((now - last) / 1000, .05) : 1 / 40;
      last = now;
      const moving = !latest.current.paused && !reduced.matches;
      if (moving) photo.advance(dt);
      let settling = false;
      for (const p of pendulums) {
        if (moving) {
          const steps = Math.ceil(dt / .0125), h = dt / steps;
          const nearby = Math.max(0, 1 - Math.abs(p.x - pointerX) / 3);
          const impulse = THREE.MathUtils.clamp(gust.current, -12, 12) * .0016 * nearby;
          p.velocity += impulse;
          p.depthVelocity += impulse * .18;
          for (let i = 0; i < steps; i++) {
            const wind = .035 * Math.sin(now * .0007 + p.x * .2);
            p.velocity += (-3.5 / p.length * Math.sin(p.angle) - .38 * p.velocity + wind) * h;
            p.angle += p.velocity * h;
            p.depthVelocity += (-3.5 / p.length * Math.sin(p.depth) - .5 * p.depthVelocity) * h;
            p.depth += p.depthVelocity * h;
          }
        } else if (reduced.matches) {
          p.angle = 0; p.depth = 0;
        }
        const inspecting = latest.current.active === p.id;
        const targetYaw = inspecting ? 0 : (p.x < 0 ? -.18 : .18);
        const ease = reduced.matches ? 1 : 1 - Math.exp(-dt * 10);
        if (Math.abs(targetYaw - p.group.rotation.y) > .0005 || Math.abs((inspecting ? 1.035 : 1) - p.group.scale.x) > .0005
          || Math.abs((inspecting ? .18 : .06) - p.group.position.z) > .0005) settling = true;
        p.group.rotation.z = p.angle;
        p.group.rotation.x = p.depth;
        p.group.rotation.y += (targetYaw - p.group.rotation.y) * ease;
        const scale = THREE.MathUtils.lerp(p.group.scale.x, inspecting ? 1.035 : 1, ease);
        p.group.scale.setScalar(scale);
        p.group.position.z = THREE.MathUtils.lerp(p.group.position.z, inspecting ? .18 : .06, ease);
      }
      gust.current *= .3;
      if ((moving || settling) && tick++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      if (!ready && pendulums.length) { ready = true; latest.current.onReady(); }
      if (moving || settling) request();
    }
    let pointerX = 0;
    // The overlay sends pointer impulses in pixels. Map the pointer position to rail space.
    const pointerMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / rect.width - .5) * RAIL_WIDTH;
    };
    const host = element.parentElement!;
    host.addEventListener('pointermove', pointerMove);
    function resize() {
      const width = Math.max(1, element.clientWidth), height = Math.max(1, element.clientHeight);
      const halfHeight = RAIL_WIDTH / (width / height) / 2;
      camera.top = halfHeight; camera.bottom = -halfHeight; camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.shadowMap.needsUpdate = true; request();
    }
    const size = new ResizeObserver(resize); size.observe(element);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { last = 0; request(); }
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    });
    intersection.observe(element);
    function visibility() {
      if (document.hidden && frame) { cancelAnimationFrame(frame); frame = 0; }
      else { last = 0; request(); }
    }
    const lost = (event: Event) => {
      event.preventDefault(); stopped = true;
      if (frame) cancelAnimationFrame(frame);
      latest.current.onUnavailable();
    };
    document.addEventListener('visibilitychange', visibility);
    reduced.addEventListener('change', request);
    element.addEventListener('webglcontextlost', lost);
    refresh.current = () => { last = 0; renderer.shadowMap.needsUpdate = true; request(); }; replace.current = setPieces;
    resize(); setPieces(latest.current.items);
    return () => {
      stopped = true; if (frame) cancelAnimationFrame(frame);
      size.disconnect(); intersection.disconnect();
      host.removeEventListener('pointermove', pointerMove);
      document.removeEventListener('visibilitychange', visibility);
      reduced.removeEventListener('change', request);
      element.removeEventListener('webglcontextlost', lost);
      pendulums.forEach(p => disposeGroup(p.group));
      assets.dispose(); environment.dispose(); renderer.dispose();
      refresh.current = () => {}; replace.current = () => {};
    };
  }, [gust, photo]);
  return <canvas ref={canvas} className="rack-canvas" aria-hidden="true" />;
}
