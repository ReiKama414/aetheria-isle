import { terrainHeightAt } from "../world/terrain/heightfield";
type Position = { x: number; y: number; z: number };
type Motion = { velocityY: number; grounded: boolean };
export type Solid = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  enabled: boolean;
  stepable?: boolean;
};
export type Surface = {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  endY?: number;
  axis?: "x" | "z";
};
export class CollisionWorld {
  solids: Solid[] = [];
  surfaces: Surface[] = [];
  addBox(x: number, y: number, z: number, w: number, h: number, d: number): Solid {
    const s: Solid = { x, y, z, w, h, d, enabled: true };
    this.solids.push(s);
    return s;
  }
  addFloor(x: number, z: number, w: number, d: number, y: number) {
    this.surfaces.push({ x, z, w, d, y });
  }
  addRamp(
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    endY: number,
    axis: "x" | "z" = "z",
  ) {
    this.surfaces.push({ x, z, w, d, y, endY, axis });
  }
  ground(x: number, z: number, feet: number, step = 0.48) {
    let ground = terrainHeightAt(x, z);
    for (const f of this.surfaces)
      if (Math.abs(x - f.x) <= f.w / 2 && Math.abs(z - f.z) <= f.d / 2) {
        let h = f.y;
        if (f.endY !== undefined) {
          const t =
            f.axis === "x" ? (x - f.x) / f.w + 0.5 : (z - f.z) / f.d + 0.5;
          h += (f.endY - f.y) * t;
        }
        if (h <= feet + step) ground = Math.max(ground, h);
      }
    return ground;
  }
  blocked(x: number, y: number, z: number, r = 0.32, h = 1.75) {
    return this.solids.some(
      (b) =>
        b.enabled &&
        (x - Math.max(b.x - b.w / 2, Math.min(x, b.x + b.w / 2))) ** 2 +
          (z - Math.max(b.z - b.d / 2, Math.min(z, b.z + b.d / 2))) ** 2 <
          r * r &&
        y + h > b.y - b.h / 2 + 0.06 &&
        y < b.y + b.h / 2 - (b.stepable===false?0:0.48),
    );
  }
  /** Release a body caught by a closing door or an already overlapping collider. */
  depenetrate(p: Position, r = 0.32, h = 1.75) {
    p.y = Math.max(p.y, this.ground(p.x, p.z, p.y));
    for (let pass = 0; pass < 12; pass++) {
      if (!this.blocked(p.x, p.y, p.z, r, h)) return true;
      let changed = false;
      for (const b of this.solids) {
        if (
          !b.enabled ||
          p.y + h <= b.y - b.h / 2 + 0.06 ||
          p.y >= b.y + b.h / 2 - (b.stepable===false?0:0.48)
        )
          continue;
        const nearX = Math.max(b.x - b.w / 2, Math.min(p.x, b.x + b.w / 2));
        const nearZ = Math.max(b.z - b.d / 2, Math.min(p.z, b.z + b.d / 2));
        const dx = p.x - nearX,
          dz = p.z - nearZ,
          dist = Math.hypot(dx, dz);
        if (dist >= r) continue;
        const candidates: Position[] = [];
        if (dist > 0.00001)
          candidates.push({
            x: p.x + (dx / dist) * (r - dist + 0.005),
            y: p.y,
            z: p.z + (dz / dist) * (r - dist + 0.005),
          });
        candidates.push(
          { x: b.x - b.w / 2 - r - 0.005, y: p.y, z: p.z },
          { x: b.x + b.w / 2 + r + 0.005, y: p.y, z: p.z },
          { x: p.x, y: p.y, z: b.z - b.d / 2 - r - 0.005 },
          { x: p.x, y: p.y, z: b.z + b.d / 2 + r + 0.005 },
        );
        candidates.sort(
          (a, c) =>
            Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z),
        );
        const target =
          candidates.find(
            (c) =>
              !this.blocked(c.x, c.y, c.z, r, h) &&
              this.ground(c.x, c.z, c.y) <= c.y + 0.48,
          ) ?? candidates[0];
        p.x = target.x;
        p.z = target.z;
        changed = true;
      }
      if (!changed) break;
    }
    return !this.blocked(p.x, p.y, p.z, r, h);
  }
  move(p: Position, dx: number, dz: number) {
    // Axis-separated capsule approximation and bounded substeps prevent tunnelling.
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
    for (let i = 0; i < n; i++) {
      const nx = p.x + dx / n,
        nz = p.z + dz / n;
      if (
        !this.blocked(nx, p.y, p.z) &&
        this.ground(nx, p.z, p.y) <= p.y + 0.48
      )
        p.x = nx;
      if (
        !this.blocked(p.x, p.y, nz) &&
        this.ground(p.x, nz, p.y) <= p.y + 0.48
      )
        p.z = nz;
      // Step height is measured per substep, including upward terrain slopes.
      p.y = Math.max(p.y, this.ground(p.x, p.z, p.y));
    }
  }
  /** The runtime and regression tests share the same fixed-step motion path. */
  stepCharacter(
    p: Position,
    motion: Motion,
    dx: number,
    dz: number,
    dt: number,
    dive = false,
  ) {
    if (!this.depenetrate(p)) return false;
    const count = Math.max(1, Math.ceil(dt / (1 / 120))),
      step = dt / count;
    for (let i = 0; i < count; i++) {
      const wasGrounded = motion.grounded;
      this.move(p, dx / count, dz / count);
      motion.velocityY -= 18 * step;
      const ground = this.ground(p.x, p.z, p.y);
      const next = p.y + motion.velocityY * step;
      if (motion.velocityY > 0 && this.blocked(p.x, next, p.z))
        motion.velocityY = 0;
      else p.y = next;
      if (
        p.y <= ground ||
        (wasGrounded && motion.velocityY <= 0 && p.y - ground < 0.3)
      ) {
        p.y = ground;
        motion.velocityY = 0;
        motion.grounded = true;
      } else motion.grounded = false;
      if (ground < -1.5 && p.y < -1.45) {
        const target = dive ? Math.max(ground, -4) : -1.45;
        p.y += (target - p.y) * (1 - Math.exp(-4 * step));
        motion.velocityY = Math.max(motion.velocityY, -0.2);
        motion.grounded = true;
      }
    }
    return true;
  }
}
