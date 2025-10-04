import * as T from "three";
import {
  heightAt,
  terrainHeightAt,
  TERRAIN_SIZE,
  TERRAIN_SEGMENTS,
} from "./heightfield";
export function createTerrain() {
  const n = TERRAIN_SEGMENTS,
    g = new T.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, n, n);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position,
    colors = new Float32Array(pos.count * 3),
    c = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = heightAt(x, z);
    pos.setY(i, h);
    const delta = Math.max(
      Math.abs(heightAt(x + 1, z) - h),
      Math.abs(heightAt(x, z + 1) - h),
    );
    if (h < 2.5) c.set("#d7c69f");
    else if (delta > 0.72) c.set("#a49c80");
    else
      c.set("#82916a").lerp(
        new T.Color("#a5a67a"),
        (Math.sin(x * 0.11 + z * 0.08) + 1) * 0.25,
      );
    if (h > 2.5 && h < 6) c.lerp(new T.Color("#d7c69f"), (6 - h) / 3.5);
    c.multiplyScalar(0.97 + 0.04 * Math.sin(x * 0.67) * Math.sin(z * 0.61));
    c.toArray(colors, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
  });
  const time = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTerrain;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvTerrain = position;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uTime; varying vec3 vTerrain;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      float ripple=sin(vTerrain.x*1.7+sin(vTerrain.z*1.4+uTime*0.6))*sin(vTerrain.z*1.9+sin(vTerrain.x*1.3-uTime*0.5));
      float caustic=pow(1.0-abs(ripple),12.0)*0.22;
      if(vTerrain.y<0.4) diffuseColor.rgb+=caustic*exp(vTerrain.y*0.08);`,
      );
  };
  const mesh = new T.Mesh(g, material);
  mesh.receiveShadow = true;
  mesh.name = "Sculpted island and seabed";
  const size = 512,
    data = new Float32Array(size * size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++)
      data[j * size + i] = terrainHeightAt(
        (i / (size - 1) - 0.5) * TERRAIN_SIZE,
        (j / (size - 1) - 0.5) * TERRAIN_SIZE,
      );
  const depth = new T.DataTexture(data, size, size, T.RedFormat, T.FloatType);
  depth.minFilter = T.LinearFilter;
  depth.magFilter = T.LinearFilter;
  depth.needsUpdate = true;
  return {
    mesh,
    depth,
    update: (t: number) => {
      time.value = t;
    },
  };
}
