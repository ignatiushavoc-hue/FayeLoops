import * as THREE from 'three';
import { makeRackAssets } from './rackModels';
import { createCraftPiece } from './craftPieces';
import { lightProductScene, reflectionMap } from './sceneLighting';
import type { PieceShape } from './CrochetArt';

export type PreviewSettings = { shape: PieceShape; color: string; accent: string; weight: number; interactive: boolean };
export type PreviewHandle = ReturnType<typeof mountPreview>;
type Entry = {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; scene: THREE.Scene;
  piece: ReturnType<typeof createCraftPiece>; yaw: number; targetYaw: number; speed: number;
  swing: number; swingSpeed: number; hover: boolean; interactive: boolean; dirty: boolean;
  lastMotion: number; colorMoving: boolean; ready: () => void;
};

// One WebGL context serves every preview. Each visible preview receives a
// copied frame, and still thumbnails stop rendering once their motion settles.
let pool: ReturnType<typeof createPool> | undefined;
function createPool() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(480, 480, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const environment = reflectionMap(renderer), kit = makeRackAssets();
  const camera = new THREE.OrthographicCamera(-2.15, 2.15, 2.15, -2.15, .1, 30);
  camera.position.set(0, .35, 12); camera.lookAt(0, 0, 0);
  const entries = new Set<Entry>(), pose = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, last = 0;
  function request() { if (!frame && !document.hidden) frame = requestAnimationFrame(draw); }
  function draw(now: number) {
    frame = 0;
    if (last && now - last < 32) { request(); return; }
    const dt = last ? Math.min((now - last) / 1000, .05) : 1 / 30; last = now;
    let more = false;
    for (const entry of entries) {
      if (!entry.dirty && !entry.colorMoving && now - entry.lastMotion > 1600) continue;
      const steps = Math.ceil(dt / (1 / 60)), h = dt / steps;
      if (reduced.matches) { entry.yaw = entry.targetYaw; entry.swing = entry.speed = entry.swingSpeed = 0; }
      else for (let i = 0; i < steps; i++) {
        entry.speed += (18 * (entry.targetYaw - entry.yaw) - 7 * entry.speed) * h;
        entry.yaw += entry.speed * h;
        entry.swingSpeed += (-3 * Math.sin(entry.swing) - .65 * entry.swingSpeed + entry.speed * .09) * h;
        entry.swing += entry.swingSpeed * h;
      }
      euler.set(0, entry.yaw, entry.swing, 'YXZ'); pose.setFromEuler(euler);
      entry.piece.suspended.quaternion.copy(pose);
      if (reduced.matches) entry.piece.fabric.reset(pose); else entry.piece.fabric.step(dt, pose);
      entry.colorMoving = entry.piece.updateAppearance(reduced.matches ? 1 : dt);
      renderer.render(entry.scene, camera);
      entry.ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
      entry.ctx.drawImage(renderer.domElement, 0, 0, entry.canvas.width, entry.canvas.height);
      if (entry.dirty) { entry.dirty = false; entry.ready(); }
      if (entry.colorMoving || now - entry.lastMotion <= 1600) more = true;
    }
    if (more) request();
  }
  const visibility = () => { last = 0; if (!document.hidden) { entries.forEach(e => { e.dirty = true; }); request(); } };
  document.addEventListener('visibilitychange', visibility);
  return { entries, kit, environment, request, dispose() {
    if (frame) cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', visibility);
    environment.dispose(); kit.dispose(); renderer.dispose(); pool = undefined;
  } };
}

export function mountPreview(canvas: HTMLCanvasElement, settings: PreviewSettings, ready: () => void) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Preview canvas unavailable.');
  const current = pool ?? (pool = createPool());
  const scene = new THREE.Scene(); scene.environment = current.environment.texture; scene.environmentIntensity = .75;
  lightProductScene(scene);
  const piece = createCraftPiece(settings.shape, current.kit, settings.color, settings.accent);
  piece.root.position.y = 1.45; scene.add(piece.root);
  piece.appearance(settings.color, settings.accent, settings.weight);
  const entry: Entry = { canvas, ctx, scene, piece, yaw: .18, targetYaw: .18, speed: 0, swing: 0, swingSpeed: 0,
    hover: false, interactive: settings.interactive, dirty: true,
    lastMotion: performance.now() - (settings.interactive ? 0 : 2000), colorMoving: false, ready };
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, entry.yaw, 0, 'YXZ'));
  piece.suspended.quaternion.copy(q); piece.fabric.reset(q);
  current.entries.add(entry); current.request();
  function wake() { entry.lastMotion = performance.now(); entry.dirty = true; current.request(); }
  return {
    update(color: string, accent: string, weight: number) {
      piece.appearance(color, accent, weight); entry.colorMoving = true; wake();
    },
    turn(delta: number) { entry.targetYaw += delta; wake(); },
    reset() { entry.targetYaw = .18 + Math.round((entry.targetYaw - .18) / (Math.PI * 2)) * Math.PI * 2; wake(); },
    hover(value: boolean) {
      if (entry.interactive) return;
      entry.hover = value; entry.targetYaw = value ? -.48 : .18; wake();
    },
    dispose() {
      current.entries.delete(entry); piece.dispose();
      scene.traverse(object => { if (object instanceof THREE.DirectionalLight) object.shadow.dispose(); });
      if (!current.entries.size) current.dispose();
    },
  };
}
