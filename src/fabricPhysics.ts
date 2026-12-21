import * as THREE from 'three';

export type Point = [number, number, number];
type Link = [number, number, number, number];
export type Panel = { nodes: number[]; cols: number; rows: number; geometry: THREE.BufferGeometry };
type Trim = { nodes: number[]; radius: number; geometry: THREE.BufferGeometry };
type Ornament = { panel: Panel; u: number; v: number; offset: number; object: THREE.Group };

// A small position-based cloth solver. Structural, shear and bending links
// keep the crochet together while pinned stitches follow the hanger.
export class Fabric {
  readonly group = new THREE.Group();
  private rest: number[] = [];
  private pinned = new Set<number>();
  private links: Link[] = [];
  private tethers: Link[] = [];
  private layers: [number, number, number][] = [];
  private panels: Panel[] = [];
  private trims: Trim[] = [];
  private ornaments: Ornament[] = [];
  private positions = new Float32Array();
  private previous = new Float32Array();
  private original = new Float32Array();
  private fixed = new Uint8Array();
  private time = 0;
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly c = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly forward = new THREE.Vector3(0, 0, 1);
  private readonly tangent = new THREE.Vector3();
  private readonly axis = new THREE.Vector3();
  private readonly other = new THREE.Vector3();

  grid(cols: number, rows: number, point: (u: number, v: number) => Point,
    material: THREE.Material, options: {
      pin?: (u: number, v: number) => boolean; closed?: boolean; bend?: number;
      uv?: [number, number]; tint?: (u: number, v: number) => number;
    } = {}): Panel {
    const nodes: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = [];
    const positions: number[] = [];
    for (let row = 0; row <= rows; row++) for (let col = 0; col <= cols; col++) {
      const u = col / cols, v = row / rows, p = point(u, v), id = this.rest.length / 3;
      this.rest.push(...p); nodes.push(id); positions.push(...p);
      if (options.pin?.(u, v)) this.pinned.add(id);
      uv.push(u * (options.uv?.[0] ?? 1), v * (options.uv?.[1] ?? 1));
      const tint = options.tint?.(u, v) ?? 1;
      colors.push(tint, tint, tint);
      if (row < rows && col < cols) {
        const a = row * (cols + 1) + col, b = a + cols + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const at = (x: number, y: number) => nodes[y * (cols + 1) + x];
    for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) {
      if (x < cols) this.connect(at(x, y), at(x + 1, y), 1);
      if (y < rows) this.connect(at(x, y), at(x, y + 1), 1);
      if (x < cols && y < rows) {
        this.connect(at(x, y), at(x + 1, y + 1), .75);
        this.connect(at(x + 1, y), at(x, y + 1), .75);
      }
      if (x + 2 <= cols) this.connect(at(x, y), at(x + 2, y), options.bend ?? .18);
      if (y + 2 <= rows) this.connect(at(x, y), at(x, y + 2), options.bend ?? .18);
    }
    if (options.closed) for (let y = 0; y <= rows; y++) this.connect(at(0, y), at(cols, y), 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    this.group.add(mesh);
    const panel = { nodes, cols, rows, geometry };
    this.panels.push(panel); return panel;
  }

  node(panel: Panel, x: number, y: number) { return panel.nodes[y * (panel.cols + 1) + x]; }
  connect(a: number, b: number, stiffness = 1) {
    const i = a * 3, j = b * 3;
    const length = Math.hypot(this.rest[i] - this.rest[j], this.rest[i + 1] - this.rest[j + 1], this.rest[i + 2] - this.rest[j + 2]);
    this.links.push([a, b, length, stiffness]);
  }
  sew(a: Panel, b: Panel, pairs: [number, number, number, number][]) {
    for (const [ax, ay, bx, by] of pairs) this.connect(this.node(a, ax, ay), this.node(b, bx, by), 1);
  }
  separate(front: number, back: number, distance = .045) { this.layers.push([front, back, distance]); }
  seam(nodes: number[], radius: number, material: THREE.Material) {
    if (nodes.length < 2) return;
    const sides = 6, positions = new Float32Array(nodes.length * sides * 3);
    const uv: number[] = [], indices: number[] = [];
    for (let i = 0; i < nodes.length; i++) for (let s = 0; s < sides; s++) {
      uv.push(s / sides * .12, i / (nodes.length - 1) * 1.5);
      if (i < nodes.length - 1) {
        const a = i * sides + s, b = i * sides + (s + 1) % sides;
        indices.push(a, a + sides, b, b, a + sides, b + sides);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(positions.length), 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false; mesh.castShadow = true; this.group.add(mesh);
    this.trims.push({ nodes, radius, geometry });
  }
  attach(panel: Panel, u: number, v: number, object: THREE.Group, offset = .025) {
    this.group.add(object); this.ornaments.push({ panel, u, v, object, offset });
  }
  finish(pose: THREE.Quaternion) {
    this.original = new Float32Array(this.rest);
    this.positions = new Float32Array(this.original.length);
    this.previous = new Float32Array(this.original.length);
    this.fixed = new Uint8Array(this.original.length / 3);
    for (const id of this.pinned) this.fixed[id] = 1;
    // Long-range attachments limit stretch without fixing the free fabric.
    for (let n = 0; n < this.fixed.length; n++) {
      if (this.fixed[n]) continue;
      let nearest = -1, distance = Infinity;
      for (const pin of this.pinned) {
        const i = n * 3, j = pin * 3;
        const d = Math.hypot(this.original[i] - this.original[j], this.original[i + 1] - this.original[j + 1], this.original[i + 2] - this.original[j + 2]);
        if (d < distance) { distance = d; nearest = pin; }
      }
      if (nearest >= 0) this.tethers.push([n, nearest, distance * 1.06, .75]);
    }
    this.reset(pose);
  }
  reset(pose: THREE.Quaternion) {
    for (let i = 0; i < this.original.length; i += 3) {
      this.a.fromArray(this.original, i).applyQuaternion(pose).toArray(this.positions, i);
    }
    this.previous.set(this.positions); this.sync();
  }
  step(dt: number, pose: THREE.Quaternion) {
    // Fixed-size substeps keep gravity and the links stable at low frame rates.
    const steps = Math.max(1, Math.ceil(Math.min(dt, .05) / (1 / 60)));
    const h = Math.min(dt, .05) / steps, h2 = h * h;
    const p = this.positions, prev = this.previous, fixed = this.fixed;
    const facing = this.forward.clone().applyQuaternion(pose);
    const capsules = [
      [[-.76, -.7, 0], [0, -.34, 0]], [[0, -.34, 0], [.76, -.7, 0]], [[-.73, -.72, 0], [.73, -.72, 0]],
    ].map(([a, b]) => ({
      a: new THREE.Vector3(...a).applyQuaternion(pose), b: new THREE.Vector3(...b).applyQuaternion(pose),
    }));
    for (let sub = 0; sub < steps; sub++) {
      this.time += h;
      for (let n = 0; n < fixed.length; n++) {
        const i = n * 3;
        if (fixed[n]) {
          this.a.fromArray(this.original, i).applyQuaternion(pose).toArray(p, i);
          prev[i] = p[i]; prev[i + 1] = p[i + 1]; prev[i + 2] = p[i + 2];
        } else {
          const x = p[i], y = p[i + 1], z = p[i + 2];
          p[i] += (x - prev[i]) * .985 + .24 * Math.sin(this.time * .8 + y * .7) * h2;
          p[i + 1] += (y - prev[i + 1]) * .985 - 7.5 * h2;
          p[i + 2] += (z - prev[i + 2]) * .985 + .32 * Math.sin(this.time * .7 + x) * h2;
          prev[i] = x; prev[i + 1] = y; prev[i + 2] = z;
        }
      }
      for (let iteration = 0; iteration < 5; iteration++) {
        for (const [a, b, length, stiffness] of this.links) {
          const wa = 1 - fixed[a], wb = 1 - fixed[b], sum = wa + wb;
          if (!sum) continue;
          const i = a * 3, j = b * 3;
          const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2];
          const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (distance < .000001) continue;
          const correction = (distance - length) / distance * stiffness / sum;
          p[i] += dx * correction * wa; p[i + 1] += dy * correction * wa; p[i + 2] += dz * correction * wa;
          p[j] -= dx * correction * wb; p[j + 1] -= dy * correction * wb; p[j + 2] -= dz * correction * wb;
        }
        if (iteration === 1 || iteration === 4) for (const [a, b, length, stiffness] of this.tethers) {
          const i = a * 3, j = b * 3;
          const dx = p[i] - p[j], dy = p[i + 1] - p[j + 1], dz = p[i + 2] - p[j + 2];
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d > length && d > 0) {
            const k = (d - length) / d * stiffness;
            p[i] -= dx * k; p[i + 1] -= dy * k; p[i + 2] -= dz * k;
          }
        }
        for (const [front, back, gap] of this.layers) {
          const i = front * 3, j = back * 3;
          const distance = (p[i] - p[j]) * facing.x + (p[i + 1] - p[j + 1]) * facing.y + (p[i + 2] - p[j + 2]) * facing.z;
          if (distance < gap) {
            const k = (gap - distance) / 2;
            if (!fixed[front]) { p[i] += facing.x * k; p[i + 1] += facing.y * k; p[i + 2] += facing.z * k; }
            if (!fixed[back]) { p[j] -= facing.x * k; p[j + 1] -= facing.y * k; p[j + 2] -= facing.z * k; }
          }
        }
        // Keep loose hems in front of the wall and below the rail.
        for (let n = 0; n < fixed.length; n++) if (!fixed[n]) {
          const i = n * 3;
          if (p[i + 2] < -.72) p[i + 2] = -.72;
          if (p[i + 1] > -.13) p[i + 1] = -.13;
          if (iteration !== 4 || p[i + 1] < -1) continue;
          for (const { a, b } of capsules) {
            const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
            const t = Math.max(0, Math.min(1, ((p[i] - a.x) * dx + (p[i + 1] - a.y) * dy + (p[i + 2] - a.z) * dz) / (dx * dx + dy * dy + dz * dz)));
            const x = p[i] - a.x - t * dx, y = p[i + 1] - a.y - t * dy, z = p[i + 2] - a.z - t * dz;
            const d = Math.sqrt(x * x + y * y + z * z);
            if (d > .0001 && d < .065) {
              const k = (.065 - d) / d; p[i] += x * k; p[i + 1] += y * k; p[i + 2] += z * k;
            }
          }
        }
      }
    }
    this.sync();
  }
  private read(id: number, target: THREE.Vector3) { return target.fromArray(this.positions, id * 3); }
  private sync() {
    for (const panel of this.panels) {
      const attr = panel.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let n = 0; n < panel.nodes.length; n++) {
        const i = panel.nodes[n] * 3;
        attr.setXYZ(n, this.positions[i], this.positions[i + 1], this.positions[i + 2]);
      }
      attr.needsUpdate = true; panel.geometry.computeVertexNormals();
    }
    for (const trim of this.trims) {
      const pos = trim.geometry.getAttribute('position') as THREE.BufferAttribute;
      const norm = trim.geometry.getAttribute('normal') as THREE.BufferAttribute;
      for (let i = 0; i < trim.nodes.length; i++) {
        this.read(trim.nodes[Math.max(0, i - 1)], this.a);
        this.read(trim.nodes[Math.min(trim.nodes.length - 1, i + 1)], this.b);
        this.tangent.subVectors(this.b, this.a).normalize();
        this.axis.set(0, 0, 1);
        if (Math.abs(this.tangent.z) > .9) this.axis.set(0, 1, 0);
        this.axis.cross(this.tangent).normalize(); this.other.crossVectors(this.tangent, this.axis).normalize();
        this.read(trim.nodes[i], this.c);
        for (let side = 0; side < 6; side++) {
          const angle = side / 6 * Math.PI * 2;
          this.normal.copy(this.axis).multiplyScalar(Math.cos(angle)).addScaledVector(this.other, Math.sin(angle));
          const n = i * 6 + side;
          pos.setXYZ(n, this.c.x + this.normal.x * trim.radius, this.c.y + this.normal.y * trim.radius, this.c.z + this.normal.z * trim.radius);
          norm.setXYZ(n, this.normal.x, this.normal.y, this.normal.z);
        }
      }
      pos.needsUpdate = norm.needsUpdate = true;
    }
    for (const item of this.ornaments) {
      const { panel, u, v, object, offset } = item;
      const x = Math.round(u * panel.cols), y = Math.round(v * panel.rows);
      this.read(this.node(panel, x, y), this.a);
      this.read(this.node(panel, Math.min(panel.cols, x + 1), y), this.b);
      this.read(this.node(panel, x, Math.min(panel.rows, y + 1)), this.c);
      this.b.sub(this.a); this.c.sub(this.a); this.normal.crossVectors(this.c, this.b).normalize();
      if (!this.normal.lengthSq()) this.normal.copy(this.forward);
      object.position.copy(this.a).addScaledVector(this.normal, offset);
      object.quaternion.setFromUnitVectors(this.forward, this.normal);
    }
  }
  dispose() {
    this.group.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
  }
}
