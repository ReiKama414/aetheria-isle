import * as T from "three";
import { Builder, palette as P } from "../../utils/Builder";
import { heightAt, random, coastRadius } from "../terrain/heightfield";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export class Nature {
  wind = { value: 0 };
  fish: T.InstancedMesh;
  birds = new T.Group();
  root = new T.Group();
  fishOrigins: T.Vector3[] = [];
  constructor(b: Builder) {
    const rng = random(8438),
      r = (a: number, c: number) => a + rng() * (c - a);
    const leaves = ["#4b664b", "#627953", "#78845a", "#3e604c"].map((c) =>
      b.mat(c),
    );
    for (const mat of leaves) {
      mat.customProgramCacheKey = () => "isle-wind-v2";
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uWind = this.wind;
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nuniform float uWind;",
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>\ntransformed.x += sin(uWind*1.15+position.x*0.19+position.z*0.13)*0.18; transformed.z += cos(uWind*0.8+position.x*0.17)*0.12;`,
          );
      };
    }
    const leaf = (
      g: T.BufferGeometry,
      x: number,
      y: number,
      z: number,
      index: number,
    ) => b.shape(g, leaves[index % 4], x, y, z);
    const palm = (x: number, z: number, scale = 1) => {
      const y = heightAt(x, z),
        h = r(9, 14) * scale,
        lean = r(-1.3, 1.3);
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(x, y, z),
        new T.Vector3(x + lean * 0.4, y + h * 0.5, z + 0.1),
        new T.Vector3(x + lean, y + h, z),
      ]);
      b.shape(
        new T.TubeGeometry(curve, 9, 0.27 * scale, 7, false),
        b.mat("#887154"),
        0,
        0,
        0,
      );
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9 + r(-0.15, 0.15),
          len = r(4.2, 6) * scale,
          geo = new T.BufferGeometry(),
          verts: number[] = [],
          ind: number[] = [];
        for (let j = 0; j <= 10; j++) {
          const t = j / 10,
            width = Math.sin(t * Math.PI) * 0.72 * scale;
          const reach = t * len,
            up = Math.sin(t * Math.PI) * 1.3 - t * t * 1.9;
          for (const side of [-1, 1])
            verts.push(
              x + lean + Math.cos(a) * reach + Math.sin(a) * width * side,
              y + h + up,
              z + Math.sin(a) * reach - Math.cos(a) * width * side,
            );
          if (j < 10) {
            const k = j * 2;
            ind.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
          }
        }
        geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
        geo.setIndex(ind);
        geo.computeVertexNormals();
        const material = leaves[i % 4];
        material.side = T.DoubleSide;
        b.shape(geo, material, 0, 0, 0);
      }
      for (let i = 0; i < 3; i++)
        b.sphere(
          x + lean + 0.3 * Math.cos(i * 2),
          y + h - 0.4,
          z + 0.3 * Math.sin(i * 2),
          0.28,
          P.wood,
        );
    };
    const olive = (x: number, z: number, s = 1) => {
      const y = heightAt(x, z),
        h = r(4, 6) * s;
      b.cyl(x, y + h / 2, z, 0.35 * s, h, "#7c735d", 0.22 * s, 7);
      for (let j = 0; j < 6; j++) {
        const a = j * 2.4,
          xx = x + Math.cos(a) * 1.8 * s,
          zz = z + Math.sin(a) * 1.8 * s,
          yy = y + h + r(-0.5, 1.2) * s;
        const branch = new T.CatmullRomCurve3([
          new T.Vector3(x, y + h * 0.65, z),
          new T.Vector3(xx, yy, zz),
        ]);
        b.shape(
          new T.TubeGeometry(branch, 1, 0.12 * s, 5, false),
          b.mat("#7c735d"),
          0,
          0,
          0,
        );
        const g = new T.IcosahedronGeometry(r(1.8, 2.6) * s, 1);
        g.scale(1, 0.75, 1);
        leaf(g, xx, yy, zz, j);
      }
    };
    // Curated hero silhouettes framing the architecture.
    for (const [x, z, s] of [
      [-40, 48, 1.1],
      [42, 48, 1.2],
      [-46, 35, 1],
      [49, 19, 0.95],
      [-26, -21, 1.1],
      [27, -21, 0.8],
      [-82, 34, 1],
      [76, -12, 1],
      [51, 111, 1.1],
      [20, 117, 0.9],
      [-65, 90, 1.1],
    ])
      palm(x, z, s);
    for (let i = 0; i < 110; i++) {
      const a = r(0, Math.PI * 2),
        radius = r(55, coastRadius(a) - 20),
        x = Math.cos(a) * radius,
        z = Math.sin(a) * radius,
        h = heightAt(x, z);
      if (
        h < 3 ||
        (Math.abs(x + 66) < 15 && Math.abs(z - 13) < 22) ||
        (Math.abs(x - 66) < 16 && Math.abs(z + 33) < 18) ||
        (Math.abs(x + 108) < 13 && Math.abs(z - 37) < 13) ||
        (Math.abs(x - (27 + Math.sin(((z - 30) / 1.4) * 0.065) * 12)) < 6 &&
          z > 30) ||
        (Math.abs(x + 57) < 8 && Math.abs(z + 63) < 8)
      )
        continue;
      if (i % 7 === 0) palm(x, z, r(0.8, 1.2));
      else if (i % 3 === 0) {
        const h = r(7, 12);
        b.cyl(x, heightAt(x, z) + 2, z, 0.2, 4, P.wood);
        for (let j = 0; j < 3; j++) {
          const g = new T.IcosahedronGeometry(1.6 - j * 0.25, 1);
          g.scale(1, h / 4, 1);
          leaf(g, x, heightAt(x, z) + h * 0.5 + j * 1.5, z, j);
        }
      } else olive(x, z, r(0.85, 1.3));
    }
    // Lavender and bougainvillea border the courtyard rather than filling it.
    for (let i = 0; i < 48; i++) {
      const a = i * 2.4,
        x = -30 + Math.cos(a) * r(5, 8),
        z = 27 + Math.sin(a) * r(5, 8),
        y = heightAt(x, z);
      b.sphere(
        x,
        y + 0.35,
        z,
        r(0.3, 0.65),
        i % 3 ? "#748164" : "#aa6e93",
        1,
        0.8,
        1,
      );
    }
    for (let i = 0; i < 95; i++) {
      const a = r(0, Math.PI * 2),
        rad = coastRadius(a) + r(-9, 10),
        x = Math.cos(a) * rad,
        z = Math.sin(a) * rad;
      if (z > 90 && Math.abs(x) < 70) continue;
      const y = heightAt(x, z),
        s = r(1.3, 5.5);
      let g = new T.IcosahedronGeometry(s, i % 2);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const f =
          0.85 + 0.25 * Math.sin(p.getX(j) * 2 + p.getY(j) * 3 + p.getZ(j));
        p.setXYZ(j, p.getX(j) * f, p.getY(j) * f * 0.8, p.getZ(j) * f);
      }
      g.computeVertexNormals();
      b.shape(
        g,
        b.mat(i % 3 ? "#aaa38c" : "#bfb69a"),
        x,
        y + 0.2,
        z,
        r(0, 1),
        r(0, 6),
        r(0, 1),
      );
      if (y > -1) b.physics.addBox(x, y + s * 0.25, z, s * 1.2, s, s * 1.2);
    }
    // Sparse shallow-water reefs, corals and eelgrass.
    for (let i = 0; i < 44; i++) {
      const a = r(-0.5, 2.5),
        rad = coastRadius(a) + r(5, 24),
        x = Math.cos(a) * rad,
        z = Math.sin(a) * rad,
        y = heightAt(x, z);
      if (y > -0.8) continue;
      if (i % 3 === 0) {
        for (let j = 0; j < 3; j++)
          b.sphere(
            x + r(-0.5, 0.5),
            y + 0.5,
            z + r(-0.5, 0.5),
            r(0.25, 0.6),
            i % 2 ? "#bf9b7e" : "#af8581",
            1,
            1.8,
            1,
          );
      } else
        for (let j = 0; j < 4; j++) {
          const g = new T.ConeGeometry(0.09, r(0.6, 1.3), 3);
          leaf(g, x + r(-0.4, 0.4), y + 0.6, z + r(-0.4, 0.4), j);
        }
    }
    const body = new T.SphereGeometry(0.3, 7, 5);
    body.scale(1, 0.45, 0.35);
    const tail = new T.ConeGeometry(0.18, 0.23, 3);
    tail.rotateZ(-Math.PI / 2);
    tail.scale(1, 1, 0.3);
    tail.translate(-0.33, 0, 0);
    const fishGeo = mergeGeometries([
      body.toNonIndexed(),
      tail.toNonIndexed(),
    ])!;
    body.dispose();
    tail.dispose();
    this.fish = new T.InstancedMesh(
      fishGeo,
      new T.MeshStandardMaterial({
        color: "#90a2a4",
        metalness: 0.4,
        roughness: 0.3,
      }),
      36,
    );
    for (let i = 0; i < 36; i++) {
      const a = 0.7 + i * 0.037,
        rad = coastRadius(a) + 16;
      this.fishOrigins.push(
        new T.Vector3(
          Math.cos(a) * rad,
          -1.8 - (i % 4) * 0.35,
          Math.sin(a) * rad,
        ),
      );
    }
    this.root.add(this.fish);
    for (let i = 0; i < 8; i++) {
      const g = new T.BufferGeometry().setFromPoints([
        new T.Vector3(-0.8, 0.1, 0),
        new T.Vector3(0, 0, 0),
        new T.Vector3(0.8, 0.1, 0),
      ]);
      this.birds.add(
        new T.Line(g, new T.LineBasicMaterial({ color: "#ddd9c8" })),
      );
    }
    this.root.add(this.birds);
  }
  update(t: number) {
    this.wind.value = t;
    const dummy = new T.Object3D();
    this.fishOrigins.forEach((p, i) => {
      dummy.position
        .copy(p)
        .add(
          new T.Vector3(
            Math.sin(t * 0.25 + i * 0.3) * 5,
            Math.sin(t + i) * 0.15,
            Math.cos(t * 0.25 + i * 0.3) * 3,
          ),
        );
      dummy.rotation.y = -t * 0.25 - i * 0.3;
      dummy.scale.setScalar(0.7 + (i % 5) * 0.13);
      dummy.updateMatrix();
      this.fish.setMatrixAt(i, dummy.matrix);
    });
    this.fish.instanceMatrix.needsUpdate = true;
    this.birds.children.forEach((bird, i) => {
      const a = t * 0.025 + i * 0.08;
      bird.position.set(Math.cos(a) * 130, 45 + i * 1.2, Math.sin(a) * 130);
      bird.rotation.y = -a;
      bird.scale.y = 0.7 + Math.sin(t * 2.3 + i) * 0.5;
    });
  }
}
