import * as THREE from 'three';
import { Fabric } from './fabricPhysics';
import type { Panel, Point } from './fabricPhysics';
import type { CraftKit } from './rackModels';
import type { PieceShape } from './CrochetArt';

const line = (panel: Panel, row: number) => Array.from({ length: panel.cols + 1 }, (_, x) => panel.nodes[row * (panel.cols + 1) + x]);
const edge = (panel: Panel, col: number) => Array.from({ length: panel.rows + 1 }, (_, y) => panel.nodes[y * (panel.cols + 1) + col]);
const pairs = (n: number, fn: (i: number) => [number, number, number, number]) => Array.from({ length: n + 1 }, (_, i) => fn(i));
const sin = Math.sin, cos = Math.cos, pi = Math.PI;

// All cloth is built from surfaces with sewn edges and pinned stitches. The
// hanger and hardware remain rigid while the surfaces are solved separately.
export function createCraftPiece(shape: PieceShape, kit: CraftKit, color: string, accent = '#efddc3') {
  const root = new THREE.Group(), suspended = new THREE.Group(), fabric = new Fabric();
  const body = kit.makeFabricMaterial(color), trim = kit.makeFabricMaterial(accent), binding = kit.makeFabricMaterial(color);
  body.material.vertexColors = true; body.material.needsUpdate = true;
  const target = new THREE.Color(color), targetAccent = new THREE.Color(accent);
  const bindingTarget = target.clone().multiplyScalar(.8);
  binding.material.color.copy(bindingTarget);
  let weight = 1, targetWeight = 1;
  root.add(kit.makeHook(), suspended, fabric.group);
  suspended.add(kit.makeHanger());
  const main = body.material, border = trim.material;
  const seam = (nodes: number[], radius = .018) => fabric.seam(nodes, radius * .78, binding.material);
  const topPin = (u: number, v: number) => v === 0;

  function handle(front: Panel, back: Panel, width: number, top: number) {
    for (const [panel, z] of [[front, .11], [back, -.11]] as [Panel, number][]) {
      const strap = fabric.grid(2, 20, (u, v) => {
        const x = -width * .78 * cos(pi * v);
        const y = top + (-.33 - top) * sin(pi * v);
        const dx = width * .78 * pi * sin(pi * v), dy = (-.33 - top) * pi * cos(pi * v);
        const d = Math.hypot(dx, dy) || 1;
        return [x - dy / d * (u - .5) * .13, y + dx / d * (u - .5) * .13,
          z * (1 - sin(pi * v)) + .015 * sin(pi * u)];
      }, main, { pin: (u, v) => Math.abs(v - .5) < .026, uv: [.1, 1.3], bend: .35 });
      fabric.sew(strap, panel, pairs(2, i => [i, 0, 1, 0]));
      fabric.sew(strap, panel, pairs(2, i => [i, 20, 11, 0]));
      seam(edge(strap, 0), .012); seam(edge(strap, 2), .012);
    }
  }

  if (['tote', 'slouch-tote', 'flower-tote', 'pouch'].includes(shape)) {
    const pouch = shape === 'pouch', slouch = shape === 'slouch-tote' || shape === 'tote';
    const width = pouch ? .55 : shape === 'flower-tote' ? .77 : .67;
    const top = pouch ? -1.78 : -1.43, bottom = pouch ? -2.55 : -2.95;
    const bag = (sign: number) => fabric.grid(12, pouch ? 10 : 16, (u, v): Point => {
      const taper = .88 + .12 * sin(pi * v), x = (u * 2 - 1) * width * taper;
      const sag = slouch ? .24 * sin(pi * u) * Math.pow(1 - v, 4) : .035 * sin(pi * u) * (1 - v);
      const y = top + (bottom - top) * v - sag;
      const fullness = sin(pi * u) * sin(pi * (.08 + .84 * v));
      const z = sign * (.035 + (.20 + .045 * sin(7 * pi * u + v * 3)) * fullness);
      return [x, y, z];
    }, main, { uv: [pouch ? .72 : 1, pouch ? .55 : 1], bend: .16 });
    const front = bag(1), back = bag(-1), rows = front.rows;
    fabric.sew(front, back, [...pairs(rows, i => [0, i, 0, i]), ...pairs(rows, i => [12, i, 12, i]),
      ...pairs(12, i => [i, rows, i, rows])]);
    for (let y = 2; y < rows - 1; y += 2) for (let x = 2; x < 12; x += 2)
      fabric.separate(fabric.node(front, x, y), fabric.node(back, x, y));
    seam(line(front, 0)); seam(line(back, 0)); seam(line(front, rows), .03);
    seam(edge(front, 0), .025); seam(edge(front, 12), .025);
    handle(front, back, width, top);
    if (shape === 'flower-tote') {
      for (const u of [.17, .5, .83]) for (const v of [.2, .5, .8]) {
        fabric.attach(front, u, v, kit.makeFlower(border), .035);
      }
      // Raised rows between the nine granny squares.
      for (const row of [5, 11]) seam(line(front, row), .014);
      for (const col of [4, 8]) seam(edge(front, col), .014);
    } else if (pouch) {
      fabric.attach(front, .5, .48, kit.makeFlower(border), .035);
    }
  } else if (shape === 'cardigan') {
    const cols = 12, rows = 24;
    const tint = (_u: number, v: number) => THREE.MathUtils.smoothstep(Math.sin(v * 16 * pi), -.45, .45);
    main.onBeforeCompile = shader => {
      shader.uniforms.uYarnAccent = { value: border.color };
      shader.fragmentShader = 'uniform vec3 uYarnAccent;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
        #ifdef USE_COLOR
          diffuseColor.rgb = mix(diffuseColor.rgb, uYarnAccent * sampledDiffuseColor.rgb, vColor.r);
        #endif
      `);
    };
    const back = fabric.grid(cols, rows, (u, v): Point => {
      const x = (u * 2 - 1) * (.60 + .035 * Math.cos(v * pi * 2));
      const y = -.56 - .13 * Math.abs(u * 2 - 1) - 1.92 * v;
      return [x, y, -.06 - .15 * sin(pi * u) * sin(pi * (.08 + .84 * v))];
    }, main, { pin: (u, v) => v === 0 && (u < .22 || u > .78), tint, bend: .2 });
    for (const side of [-1, 1]) {
      const front = fabric.grid(6, rows, (u, v): Point => {
        const gap = .33 * Math.pow(Math.max(0, 1 - v / .57), 1.2) + .018;
        const x = side < 0 ? -.61 + u * (.61 - gap) : gap + u * (.61 - gap);
        const y = -.56 - .13 * Math.abs(x / .61) - 1.92 * v;
        const z = .05 + .16 * sin(pi * (x / 1.3 + .5)) * sin(pi * (.08 + .84 * v))
          + .022 * sin(x * 22 + v * 4) * sin(pi * v);
        return [x, y, z];
      }, main, { pin: (u, v) => v === 0 && (side < 0 ? u < .3 : u > .7),
        tint, uv: [.5, 1.3], bend: .22 });
      const outer = side < 0 ? 0 : 6, inner = side < 0 ? 6 : 0, backCol = side < 0 ? 0 : cols;
      fabric.sew(front, back, pairs(rows, i => [outer, i, backCol, i]));
      for (let i = 0; i <= 6; i++) {
        const x = side < 0 ? -.61 + i / 6 * (.61 - .348) : .348 + i / 6 * (.61 - .348);
        const bx = Math.round(THREE.MathUtils.clamp((x / .635 + 1) * 6, 0, 12));
        fabric.connect(fabric.node(front, i, 0), fabric.node(back, bx, 0));
      }
      for (let y = 2; y < rows; y += 2) for (let x = 1; x < 6; x++) {
        const v = y / rows, gap = .33 * Math.pow(Math.max(0, 1 - v / .57), 1.2) + .018;
        const fx = side < 0 ? -.61 + x / 6 * (.61 - gap) : gap + x / 6 * (.61 - gap);
        const bx = Math.round(THREE.MathUtils.clamp((fx / (.60 + .035 * cos(v * pi * 2)) + 1) * 6, 0, 12));
        fabric.separate(fabric.node(front, x, y), fabric.node(back, bx, y));
      }
      seam(edge(front, inner), .035); seam(line(front, rows), .035);
      if (side > 0) for (const v of [.52, .65, .78, .91]) fabric.attach(front, .1, v, kit.makeButton(), .025);
      const sleeve = fabric.grid(12, 16, (u, v): Point => {
        const a = u * 2 * pi, r = .19 - .025 * v + .025 * sin(pi * v);
        return [side * (.62 + .38 * v) + r * cos(a), -.71 - 1.83 * v, r * sin(a)];
      }, main, { closed: true, tint, uv: [.55, 1.2], bend: .22 });
      for (let u = 0; u <= 12; u++) {
        const frontFacing = sin(u / 12 * 2 * pi) > 0;
        fabric.connect(fabric.node(sleeve, u, 0), frontFacing ? fabric.node(front, outer, 0) : fabric.node(back, backCol, 0));
      }
      seam(line(sleeve, 16), .042);
    }
    seam(line(back, rows), .035);
  } else if (shape === 'hat') {
    const crown = fabric.grid(20, 10, (u, v): Point => {
      const a = u * 2 * pi, r = .34 + .23 * Math.sin(Math.min(1, v * 2) * pi / 2);
      return [r * cos(a), -1.02 - .72 * v, r * .83 * sin(a)];
    }, main, { closed: true, bend: .45, uv: [1, .6] });
    const brim = fabric.grid(20, 5, (u, v): Point => {
      const a = u * 2 * pi, r = .57 + .27 * v;
      return [r * cos(a), -1.74 - .27 * v + .07 * Math.cos(a * 7) * v, r * .83 * sin(a)];
    }, main, { closed: true, bend: .22, uv: [1.25, .35] });
    const top = fabric.grid(20, 5, (u, v): Point => {
      const a = u * 2 * pi, r = .015 + .325 * v;
      return [r * cos(a), -1.02 + .025 * (1 - v), r * .83 * sin(a)];
    }, main, { closed: true, bend: .4, uv: [.7, .3] });
    fabric.sew(top, crown, pairs(20, i => [i, 5, i, 0]));
    fabric.sew(crown, brim, pairs(20, i => [i, 10, i, 0]));
    for (const y of [2, 5, 8]) for (let u = 0; u < 10; u += 2)
      fabric.connect(fabric.node(crown, u, y), fabric.node(crown, u + 10, y), .65);
    const loop = fabric.grid(2, 10, (u, v): Point => [(u - .5) * .1, -.33 - .69 * v, .02], main,
      { pin: topPin, uv: [.1, .5] });
    fabric.sew(loop, top, pairs(2, i => [i, 10, 4 + i, 0]));
    seam(line(brim, 5), .035); seam(line(crown, 9), .03);
  } else if (shape === 'frog' || shape === 'bunny') {
    const bodyPanel = fabric.grid(20, 14, (u, v): Point => {
      const a = (u - .5) * 2 * pi, r = Math.max(.06, Math.sin(pi * v));
      return [.45 * r * sin(a), -1.48 - 1.06 * v, .32 * r * cos(a)];
    }, main, { closed: true, bend: .4, uv: [1.2, .8] });
    for (let y = 3; y < 12; y += 3) for (let x = 0; x < 10; x += 3) {
      fabric.connect(fabric.node(bodyPanel, x, y), fabric.node(bodyPanel, x + 10, y), .65);
    }
    const loop = fabric.grid(2, 12, (u, v): Point => [(u - .5) * .09, -.33 - 1.16 * v, .01], main,
      { pin: topPin, uv: [.1, .7] });
    fabric.sew(loop, bodyPanel, pairs(2, i => [i, 12, 9 + i, 0]));
    for (const u of [.43, .57]) fabric.attach(bodyPanel, u, .28, kit.makeEye(), .045);
    fabric.attach(bodyPanel, .5, .49, kit.makeSmile(), .035);
    for (const side of [-1, 1]) {
      const leg = fabric.grid(3, 8, (u, v): Point => [side * (.17 + .05 * v) + (u - .5) * .12, -2.35 - .43 * v, .01], main,
        { uv: [.15, .4], bend: .3 });
      fabric.sew(leg, bodyPanel, pairs(3, i => [i, 0, side < 0 ? 7 : 13, 12]));
      const arm = fabric.grid(3, 8, (u, v): Point => [side * (.32 + .3 * v) + (u - .5) * .13, -1.9 - .33 * v, .01], main,
        { uv: [.15, .4], bend: .3 });
      fabric.sew(arm, bodyPanel, pairs(3, i => [i, 0, side < 0 ? 6 : 14, 6]));
    }
  } else {
    for (const side of [-1, 1]) {
      const scarf = fabric.grid(7, 24, (u, v): Point => [
        side * .22 + (u - .5) * .43 + .05 * sin(v * 4),
        -.7 - (side < 0 ? 2.45 : 2.13) * v,
        side * .09 + .05 * Math.cos(u * pi * 2) + .04 * sin(v * 5),
      ], main, { pin: topPin, uv: [.4, 1.7], bend: .12 });
      seam(edge(scarf, 0), .012); seam(edge(scarf, 7), .012);
      for (let x = 0; x <= 7; x++) {
        const fringe = fabric.grid(1, 4, (u, v): Point => [
          side * .22 + (x / 7 - .5) * .43 + .05 * sin(4) + (u - .5) * .025,
          -.7 - (side < 0 ? 2.45 : 2.13) - .22 * v, side * .09 + .05 * Math.cos(x / 7 * pi * 2) + .04 * sin(5),
        ], main, { uv: [.04, .25], bend: .3 });
        fabric.sew(fringe, scarf, pairs(1, i => [i, 0, x, 24]));
      }
    }
  }
  fabric.finish(new THREE.Quaternion());
  return {
    root, suspended, fabric,
    appearance(nextColor: string, nextAccent = accent, nextWeight = 1) {
      target.set(nextColor); targetAccent.set(nextAccent); targetWeight = nextWeight;
    },
    updateAppearance(dt: number) {
      const ease = 1 - Math.exp(-dt * 10);
      main.color.lerp(target, ease); border.color.lerp(targetAccent, ease);
      bindingTarget.copy(target).multiplyScalar(.8); binding.material.color.lerp(bindingTarget, ease);
      const next = THREE.MathUtils.lerp(weight, targetWeight, ease);
      if (Math.abs(next - weight) > .0001) { weight = next; body.setWeight(weight); trim.setWeight(weight); binding.setWeight(weight); }
      return Math.abs(main.color.r - target.r) + Math.abs(main.color.g - target.g) + Math.abs(main.color.b - target.b)
        + Math.abs(border.color.r - targetAccent.r) + Math.abs(border.color.g - targetAccent.g)
        + Math.abs(border.color.b - targetAccent.b) + Math.abs(weight - targetWeight) > .001;
    },
    dispose() {
      root.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
      body.dispose(); trim.dispose(); binding.dispose();
    },
  };
}
export type CraftPiece = ReturnType<typeof createCraftPiece>;
