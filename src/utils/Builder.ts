import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CollisionWorld } from "../physics/CollisionWorld";
export const palette = {
  ivory: "#f0e4cb",
  cream: "#e4d8bd",
  peach: "#dda18a",
  roof: "#ae563a",
  roofLight: "#c57350",
  stone: "#c6ba98",
  wood: "#79563d",
  darkWood: "#4b3e30",
  blue: "#5c9396",
  mint: "#a9bdb1",
  glass: "#8baeb0",
  linen: "#f5ecdb",
  brass: "#ad8d52",
  leaf: "#526344",
  sand: "#d8c79e",
  pink: "#bb5073",
  white: "#fff7e8",
  water: "#539d9b",
};
export class Builder {
  group = new T.Group();
  materials = new Map<string, T.MeshStandardMaterial>();
  batches = new Map<T.Material, T.BufferGeometry[]>();
  time = { value: 0 };
  constructor(public physics: CollisionWorld) {}
  mat(color: string, roughness = 0.8) {
    const key = color + roughness;
    if (!this.materials.has(key)) {
      const m = new T.MeshStandardMaterial({ color, roughness });
      const tiled = color === palette.cream || color === palette.stone;
      m.customProgramCacheKey = () =>
        `isle-surface-v2:${tiled}:${color === palette.water}`;
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uSurfaceTime = this.time;
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nvarying vec3 vSurface; varying vec3 vSurfaceNormal;",
          )
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvSurface = position; vSurfaceNormal=normal;",
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\nvarying vec3 vSurface; varying vec3 vSurfaceNormal; uniform float uSurfaceTime;",
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
          float grain=sin(dot(vSurface,vec3(0.71,0.93,1.13)))*sin(dot(vSurface,vec3(-1.17,0.63,0.85)));
          diffuseColor.rgb*=1.+grain*0.018;
          ${color === palette.water ? `float weave=sin(vSurface.x*3.2+sin(vSurface.z*2.1+uSurfaceTime*0.7))*sin(vSurface.z*3.4+sin(vSurface.x*1.9-uSurfaceTime*0.6));diffuseColor.rgb+=pow(1.-abs(weave),18.)*0.23;` : ""}
          ${tiled ? `vec2 grid=vSurface.xz/1.5;vec2 pixel=max(fwidth(grid),vec2(0.0001));vec2 line=abs(fract(grid-0.5)-0.5)/pixel;float joint=(1.-smoothstep(0.25,1.25,min(line.x,line.y)))*(1.-smoothstep(0.12,0.6,max(pixel.x,pixel.y)));float horizontal=smoothstep(0.9,0.99,abs(normalize(vSurfaceNormal).y));diffuseColor.rgb*=1.-joint*horizontal*0.12;` : ""}`,
          );
      };
      this.materials.set(key, m);
    }
    return this.materials.get(key)!;
  }
  shape(
    geo: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const m = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new T.Vector3(1, 1, 1),
    );
    geo.applyMatrix4(m);
    if (geo.index) {
      const g = geo.toNonIndexed();
      geo.dispose();
      geo = g;
    }
    geo.deleteAttribute("uv");
    geo.deleteAttribute("uv1");
    if (!this.batches.has(material)) this.batches.set(material, []);
    this.batches.get(material)!.push(geo);
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    solid = false,
    ry = 0,
  ) {
    this.shape(new T.BoxGeometry(w, h, d), this.mat(color), x, y, z, 0, ry);
    if (solid) this.physics.addBox(x, y, z, w, h, d);
  }
  cyl(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: string,
    top = r,
    segments = 12,
  ) {
    this.shape(
      new T.CylinderGeometry(top, r, h, segments),
      this.mat(color),
      x,
      y,
      z,
    );
  }
  sphere(
    x: number,
    y: number,
    z: number,
    r: number,
    color: string,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    const g = new T.SphereGeometry(r, 10, 7);
    g.scale(sx, sy, sz);
    this.shape(g, this.mat(color), x, y, z);
  }
  arch(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth: number,
    color: string,
    ry = 0,
  ) {
    const s = new T.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(-w / 2, h);
    s.lineTo(w / 2, h);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2 - 0.42, 0);
    const r = w / 2 - 0.42,
      spring = h - r - 0.34;
    s.lineTo(r, spring);
    s.absarc(0, spring, r, 0, Math.PI, false);
    s.lineTo(-r, 0);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: false,
      curveSegments: 16,
    });
    g.translate(0, 0, -depth / 2);
    this.shape(g, this.mat(color), x, y, z, 0, ry);
  }
  finish() {
    for (const [m, geos] of this.batches) {
      const g = mergeGeometries(geos);
      if (g) {
        const mesh = new T.Mesh(g, m);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.group.add(mesh);
      }
      geos.forEach((g) => g.dispose());
    }
    this.batches.clear();
    return this.group;
  }
}
