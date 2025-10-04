import { test } from "node:test";
import assert from "node:assert/strict";
import {
  heightAt,
  terrainHeightAt,
  coastRadius,
} from "../src/world/terrain/heightfield";
import { CollisionWorld } from "../src/physics/CollisionWorld";
import { Builder } from "../src/utils/Builder";
import { Architecture } from "../src/world/buildings/Architecture";
import {
  Vector3,
  Raycaster,
  ShaderMaterial,
  PerspectiveCamera,
  Mesh,
  BoxGeometry,
  MeshBasicMaterial,
  Vector4,
  Scene,
  type WebGLRenderer,
} from "three";
import { viewQuaternion } from "../src/camera/math";
import { createTerrain } from "../src/world/terrain/Terrain";
import { WaterReflection } from "../src/world/ocean/WaterReflection";

function fixture() {
  const physics = new CollisionWorld(),
    builder = new Builder(physics),
    architecture = new Architecture(builder);
  return { physics, architecture, builder };
}
function walk(
  physics: CollisionWorld,
  p: { x: number; y: number; z: number },
  tx: number,
  tz: number,
) {
  const motion = { velocityY: 0, grounded: true };
  for (let i = 0; i < 6000; i++) {
    const dx = tx - p.x,
      dz = tz - p.z,
      dist = Math.hypot(dx, dz);
    if (dist < 0.09) break;
    const stride = Math.min(0.065, dist);
    assert.equal(
      physics.stepCharacter(
        p,
        motion,
        (dx / dist) * stride,
        (dz / dist) * stride,
        1 / 60,
      ),
      true,
    );
  }
}
test("coastline is irregular, beach reaches sea level, seabed deepens offshore", () => {
  const radii = Array.from({ length: 60 }, (_, i) =>
    coastRadius((i * Math.PI) / 30),
  );
  assert.ok(Math.max(...radii) - Math.min(...radii) > 40);
  const a = 1.2,
    r = coastRadius(a);
  assert.ok(Math.abs(heightAt(Math.cos(a) * r, Math.sin(a) * r)) < 0.01);
  assert.ok(heightAt(Math.cos(a) * (r + 30), Math.sin(a) * (r + 30)) < -5);
  assert.ok(heightAt(-57, -63) > 30);
  assert.ok(heightAt(0, 42) < 12.5, "pool terrain must be excavated");
});
test("a body already inside a wall is pushed clear and can move away", () => {
  const physics = new CollisionWorld();
  physics.addBox(0, 16, 0, 0.5, 4, 6);
  const p = { x: 0, y: 14, z: 0 },
    motion = { velocityY: 0, grounded: true };
  assert.ok(physics.blocked(p.x, p.y, p.z));
  assert.equal(physics.stepCharacter(p, motion, 0, 0, 1 / 60), true);
  assert.equal(physics.blocked(p.x, p.y, p.z), false);
  const previous = p.x;
  physics.stepCharacter(p, motion, Math.sign(p.x) * 0.2, 0, 1 / 30);
  assert.ok(Math.abs(p.x) > Math.abs(previous) + 0.1);
});
test("closing the front door around a player cannot trap all movement", () => {
  const { physics, architecture } = fixture(),
    p = { x: 0, y: 14, z: 14 },
    motion = { velocityY: 0, grounded: true };
  architecture.doors[0].open = true;
  for (let i = 0; i < 100; i++) architecture.update(1 / 60, 0);
  architecture.doors[0].open = false;
  for (let i = 0; i < 180; i++) {
    architecture.update(1 / 60, 0);
    assert.equal(physics.stepCharacter(p, motion, 0, 0, 1 / 60), true);
  }
  assert.equal(physics.blocked(p.x, p.y, p.z), false);
  const before = p.z;
  physics.stepCharacter(p, motion, 0, p.z > 14 ? 0.3 : -0.3, 1 / 30);
  assert.ok(Math.abs(p.z - before) > 0.2);
});
test("collision height matches the rendered triangles at cliffs, paths and pool edges", () => {
  const { mesh, depth } = createTerrain();
  mesh.updateMatrixWorld();
  const ray = new Raycaster(),
    samples = [
      [13.3, 35.1],
      [-125.4, -71.6],
      [-118.2, -83.8],
      [40.3, 98.7],
      [-62.4, -60.8],
      [-74.4, 6.8],
      [65.8, -39.4],
    ];
  for (let i = 0; i < 25; i++)
    samples.push([Math.sin(i * 2.39) * 170, Math.cos(i * 1.81) * 143]);
  for (const [x, z] of samples) {
    ray.set(new Vector3(x, 200, z), new Vector3(0, -1, 0));
    const hit = ray.intersectObject(mesh)[0];
    assert.ok(hit);
    assert.ok(
      Math.abs(hit.point.y - terrainHeightAt(x, z)) < 0.0001,
      `mesh floor mismatch at ${x},${z}`,
    );
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
  depth.dispose();
});
test("ground recovery lifts a player buried beneath the actual terrain mesh", () => {
  const physics = new CollisionWorld(),
    p = { x: -118.2, y: -10, z: -83.8 },
    motion = { velocityY: 0, grounded: false };
  assert.equal(physics.stepCharacter(p, motion, 0, 0, 1 / 60), true);
  assert.ok(p.y >= terrainHeightAt(p.x, p.z) - 0.0001);
});
test("large villa floor surfaces meet at an edge rather than fighting at the same depth", () => {
  const { builder } = fixture();
  const surfaces: Array<{
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  }> = [];
  for (const geos of builder.batches.values())
    for (const geo of geos) {
      const positions = geo.attributes.position,
        normals = geo.attributes.normal;
      const points: number[][] = [];
      for (let i = 0; i < positions.count; i++)
        if (normals.getY(i) > 0.99 && Math.abs(positions.getY(i) - 14) < 0.0001)
          points.push([positions.getX(i), positions.getZ(i)]);
      if (!points.length) continue;
      const surface = {
        minX: Math.min(...points.map((p) => p[0])),
        maxX: Math.max(...points.map((p) => p[0])),
        minZ: Math.min(...points.map((p) => p[1])),
        maxZ: Math.max(...points.map((p) => p[1])),
      };
      if ((surface.maxX - surface.minX) * (surface.maxZ - surface.minZ) > 100)
        surfaces.push(surface);
    }
  assert.equal(surfaces.length, 2);
  const [a, b] = surfaces;
  const overlap =
    Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX)) *
    Math.max(0, Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ));
  assert.equal(overlap, 0);
});
test("building pads keep terrain below the visible guest and main villa floors", () => {
  for (const [cx, cz, w, d] of [
    [0, 9, 44, 48],
    [-66, 16.5, 18, 20],
    [66, -29.5, 18, 20],
  ]) {
    const floor = heightAt(cx, cz) + 0.15;
    for (let i = 0; i <= 6; i++)
      for (let j = 0; j <= 6; j++) {
        const x = cx - w / 2 + (w * i) / 6,
          z = cz - d / 2 + (d * j) / 6;
        assert.ok(
          terrainHeightAt(x, z) <= floor + 0.001,
          `terrain above floor at ${x},${z}`,
        );
      }
  }
});
test("shader variants for stone joints, water caustics and plaster have separate program keys", () => {
  const b = new Builder(new CollisionWorld());
  assert.notEqual(
    b.mat("#c6ba98").customProgramCacheKey(),
    b.mat("#8baeb0").customProgramCacheKey(),
  );
  assert.notEqual(
    b.mat("#539d9b").customProgramCacheKey(),
    b.mat("#8baeb0").customProgramCacheKey(),
  );
});
test("reflection sampling is disabled until a valid frame is rendered, including after resize", () => {
  const reflection = new WaterReflection(0.3),
    material = new ShaderMaterial(),
    camera = new PerspectiveCamera();
  camera.position.set(0, 20, 30);
  reflection.bind(material);
  reflection.prepare(camera);
  assert.equal(material.uniforms.uReflectionEnabled.value, 0);
  assert.equal(reflection.needsUpdate(camera, 1, 4), true);
  reflection.resize(256);
  reflection.prepare(camera);
  assert.equal(material.uniforms.uReflectionEnabled.value, 0);
  reflection.dispose();
  material.dispose();
});
test('a failed reflection pass restores water visibility and the main render state',()=>{
  const reflection=new WaterReflection(0.3),camera=new PerspectiveCamera();camera.position.set(0,20,30);
  const water=new Mesh(new BoxGeometry(),new MeshBasicMaterial()),hidden=new Mesh();hidden.visible=false;
  const originalTarget={name:'main'},originalViewport=new Vector4(0,0,740,715),originalScissor=new Vector4(1,2,730,700);
  let target:unknown=originalTarget,viewport=originalViewport.clone(),scissor=originalScissor.clone(),scissorTest=true;
  const renderer={shadowMap:{autoUpdate:true},xr:{enabled:true},getRenderTarget:()=>target,getViewport:(v:Vector4)=>v.copy(viewport),getScissor:(v:Vector4)=>v.copy(scissor),getScissorTest:()=>scissorTest,setRenderTarget:(v:unknown)=>{target=v;},setViewport:(v:Vector4)=>{viewport.copy(v);},setScissor:(v:Vector4)=>{scissor.copy(v);},setScissorTest:(v:boolean)=>{scissorTest=v;}};
  reflection.reflector.onBeforeRender=()=>{assert.equal(water.visible,false);renderer.shadowMap.autoUpdate=false;renderer.xr.enabled=false;target={name:'reflection'};viewport.set(0,0,512,512);scissor.set(0,0,512,512);scissorTest=false;throw new Error('simulated reflection failure');};
  assert.throws(()=>reflection.update(renderer as unknown as WebGLRenderer,new Scene(),camera,[water,hidden]),/simulated reflection failure/);
  assert.equal(water.visible,true);assert.equal(hidden.visible,false);assert.equal(target,originalTarget);assert.ok(viewport.equals(originalViewport));assert.ok(scissor.equals(originalScissor));assert.equal(scissorTest,true);assert.equal(renderer.shadowMap.autoUpdate,true);assert.equal(renderer.xr.enabled,true);
  reflection.dispose();water.geometry.dispose();(water.material as MeshBasicMaterial).dispose();
});
test("the closed front door blocks walking and the opened leaf clears the doorway", () => {
  const { physics, architecture } = fixture(),
    p = { x: 0, y: 14, z: 27 };
  walk(physics, p, 0, 10);
  assert.ok(p.z > 14.3 && p.z < 14.7, `closed door: ${JSON.stringify(p)}`);
  architecture.doors[0].open = true;
  for (let i = 0; i < 100; i++) architecture.update(1 / 60, 0);
  walk(physics, p, 0, 9);
  assert.ok(Math.abs(p.z - 9) < 0.1, "open doorway must admit the player");
  assert.equal(
    architecture.doors[0].collider.enabled,
    true,
    "open door leaf retains collision",
  );
});
test("continuous ground-floor to upstairs route uses the actual stair opening", () => {
  const { physics, architecture } = fixture(),
    p = { x: 0, y: 14, z: 27 };
  architecture.doors[0].open = true;
  for (let i = 0; i < 100; i++) architecture.update(1 / 60, 0);
  walk(physics, p, 0, 9);
  walk(physics, p, 12, 9);
  walk(physics, p, 12, -10);
  assert.ok(p.y > 19.8, `stairs reach upstairs: ${JSON.stringify(p)}`);
  walk(physics, p, 5, -10);
  walk(physics, p, 2, -10);
  walk(physics, p, 2, 8);
  walk(physics, p, 0, 8);
  walk(physics, p, 0, 15);
  assert.ok(
    p.z > 14.5 && p.y > 19.8,
    `balcony is connected: ${JSON.stringify(p)}`,
  );
});
test("walls and the sofa remain solid under large horizontal movement", () => {
  const { physics } = fixture();
  const p = { x: 0, y: 14, z: 8 };
  physics.move(p, 80, 0);
  assert.ok(p.x < 18, "outer wall prevents tunnelling");
  assert.ok(physics.blocked(-9, 14, 5), "sofa is collidable");
  assert.equal(physics.blocked(0, 14, 5), false, "central passage is clear");
});
test("stone path links the beach to the central plateau without a teleport", () => {
  const { physics } = fixture();
  const path = (z: number) => 27 + Math.sin(((z - 30) / 1.4) * 0.065) * 12;
  let z = 135;
  const p = { x: path(z), y: heightAt(path(z), z) + 0.2, z };
  for (z = 134; z >= 32; z -= 1) walk(physics, p, path(z), z);
  assert.ok(p.z < 33 && p.y > 13.5, `beach route: ${JSON.stringify(p)}`);
});
test("third-person camera faces the player rather than the opposite direction", () => {
  const eye = new Vector3(12, 21.68, -5),
    camera = new Vector3(12, 23, 0);
  const q = viewQuaternion(camera, eye);
  const actualForward = new Vector3(0, 0, -1).applyQuaternion(q),
    expected = eye.clone().sub(camera).normalize();
  assert.ok(actualForward.dot(expected) > 0.9999);
});
