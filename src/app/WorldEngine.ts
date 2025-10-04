import * as T from "three";
import { createTerrain } from "../world/terrain/Terrain";
import { Ocean } from "../world/ocean/Ocean";
import { WaterReflection } from "../world/ocean/WaterReflection";
import { Architecture } from "../world/buildings/Architecture";
import { Nature } from "../world/vegetation/Nature";
import { Lighting } from "../world/environment/Lighting";
import { Builder } from "../utils/Builder";
import { CollisionWorld } from "../physics/CollisionWorld";
import { Exploration } from "../camera/Exploration";
import { useExperience } from "../stores/useExperience";
import type { Quality } from "../stores/useExperience";
export class WorldEngine {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(46, 1, 0.12, 10000);
  renderer: T.WebGLRenderer;
  physics = new CollisionWorld();
  terrain;
  ocean: Ocean;
  architecture: Architecture;
  nature: Nature;
  lighting: Lighting;
  controls: Exploration;
  private frame = 0;
  private disposed = false;
  private last = 0;
  private time = 0;
  private statsTime = 0;
  private frames = 0;
  private cpu = 0;
  private quality: Quality = "medium";
  private resizeObserver: ResizeObserver;
  private renderCount = 0;
  private reflection = new WaterReflection(0.3);
  private poolReflection = new WaterReflection(13.65);
  private slowSeconds = 0;
  private fastSeconds = 0;
  private maxDpr = 1;
  constructor(public host: HTMLElement) {
    useExperience.getState().set({ready:false,error:''});
    this.renderer = new T.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
      logarithmicDepthBuffer: true,
    });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.domElement.setAttribute(
      "aria-label",
      "Live 3D Aetheria island. Use the controls to explore.",
    );
    this.renderer.domElement.tabIndex = 0;
    host.appendChild(this.renderer.domElement);
    this.lighting = new Lighting(this.scene, this.renderer);
    this.terrain = createTerrain();
    this.scene.add(this.terrain.mesh);
    this.ocean = new Ocean(this.terrain.depth);
    this.scene.add(this.ocean.mesh);
    const b = new Builder(this.physics);
    this.architecture = new Architecture(b);
    this.nature = new Nature(b);
    this.scene.add(b.finish(), this.architecture.root, this.nature.root);
    this.scene.add(this.ocean.pool(0, 13.65, 42, 26.5, 13.5));
    this.reflection.bind(this.ocean.mesh.material);
    this.poolReflection.bind(this.ocean.pools[0].material as T.ShaderMaterial);
    this.renderer.info.autoReset = false;
    this.controls = new Exploration(
      this.camera,
      this.renderer.domElement,
      this.physics,
      this.architecture,
    );
    this.scene.add(this.controls.avatar.root);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();
    this.applyQuality("medium");
    this.renderer.domElement.addEventListener(
      "webglcontextlost",
      this.contextLost,
    );
    // Compile actual shaders before signalling readiness; there is no simulated loading progress.
    this.renderer.compile(this.scene, this.camera);
    this.renderer.render(this.scene, this.camera);
    void this.controls.avatar.ready.then(()=>{if(!this.disposed){this.renderer.compile(this.scene,this.camera);useExperience.getState().set({ready:true,error:''});}}).catch(error=>{if(!this.disposed)useExperience.getState().set({error:`角色模型載入失敗：${String(error)}`});});
    this.frame = requestAnimationFrame(this.tick);
    if (import.meta.env.DEV)
      (window as unknown as { __aetheria: WorldEngine }).__aetheria = this;
  }
  private contextLost = (e: Event) => {
    e.preventDefault();
    useExperience.getState().set({
      error:
        "The graphics context was interrupted. Reload to return to the island.",
    });
  };
  private resize() {
    const w = this.host.clientWidth,
      h = this.host.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
  private applyQuality(q: Quality) {
    this.quality = q;
    const params = {
      low: { dpr: 0.85, shadow: 1024, segments: 160 },
      medium: { dpr: 1.35, shadow: 2048, segments: 260 },
      ultra: { dpr: 2, shadow: 4096, segments: 380 },
    }[q];
    this.maxDpr = Math.min(window.devicePixelRatio, params.dpr);
    this.renderer.setPixelRatio(this.maxDpr);
    this.slowSeconds = 0;
    this.fastSeconds = 0;
    this.lighting.sun.shadow.mapSize.set(params.shadow, params.shadow);
    this.lighting.sun.shadow.map?.dispose();
    this.lighting.sun.shadow.map = null;
    const g = new T.PlaneGeometry(4000, 4000, params.segments, params.segments);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 2000,
        z = p.getZ(i) / 2000;
      p.setX(i, Math.sign(x) * Math.pow(Math.abs(x), 2.5) * 2000);
      p.setZ(i, Math.sign(z) * Math.pow(Math.abs(z), 2.5) * 2000);
    }
    this.ocean.mesh.geometry.dispose();
    this.ocean.mesh.geometry = g;
    this.renderer.shadowMap.enabled = q !== "low";
    this.resize();
    this.reflection.resize(q === "ultra" ? 1024 : 512);
    this.poolReflection.resize(q === "ultra" ? 1024 : 512);
    this.reflection.enabled = q !== "low";
    this.poolReflection.enabled = q !== "low";
    this.reflection.prepare(this.camera);
    this.poolReflection.prepare(this.camera);
  }
  private tick = (now: number) => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.tick);
    const wallDelta = this.last ? (now - this.last) / 1000 : 0.016,
      dt = Math.min(wallDelta, 0.05);
    this.last = now;
    if (document.hidden) return;
    const start = performance.now();
    this.renderer.info.reset();
    this.time += dt;
    const s = useExperience.getState();
    if (this.quality !== s.quality) this.applyQuality(s.quality);
    this.controls.update(dt, this.time, s.entered);
    this.lighting.update(dt, this.time, s.time);
    this.terrain.update(this.time);
    this.ocean.update(
      this.time,
      this.lighting.direction,
      this.lighting.color,
      this.lighting.night,
    );
    this.architecture.update(dt, this.lighting.night);
    this.nature.update(this.time);
    if (this.camera.position.y < 0.25) {
      const fog = this.scene.fog as T.FogExp2;
      fog.color.set("#276963");
      fog.density = 0.045;
    }
    const waters = [this.ocean.mesh, ...this.ocean.pools];
    this.renderCount++;
    if (s.quality !== "low" && this.camera.position.y > 0.4) {
      if (
        this.reflection.needsUpdate(
          this.camera,
          this.renderCount,
          s.quality === "ultra" ? 2 : 4,
        )
      )
        this.reflection.update(this.renderer, this.scene, this.camera, waters);
      if (
        this.poolReflection.needsUpdate(this.camera, this.renderCount, 2) &&
        this.camera.position.distanceTo(new T.Vector3(0, 14, 42)) < 130
      )
        this.poolReflection.update(
          this.renderer,
          this.scene,
          this.camera,
          waters,
        );
    }
    this.reflection.prepare(this.camera);
    this.poolReflection.prepare(
      this.camera,
      this.camera.position.distanceTo(new T.Vector3(0, 14, 42)) < 130,
    );
    this.renderer.render(this.scene, this.camera);
    this.cpu += performance.now() - start;
    this.frames++;
    this.statsTime += wallDelta;
    if (this.statsTime >= 1) {
      const fps = Math.round(this.frames / this.statsTime);
      this.slowSeconds = fps < 28 ? this.slowSeconds + 1 : 0;
      this.fastSeconds = fps > 55 ? this.fastSeconds + 1 : 0;
      if (this.slowSeconds >= 5) {
        this.renderer.setPixelRatio(
          Math.max(0.65, this.renderer.getPixelRatio() * 0.85),
        );
        this.slowSeconds = 0;
        this.resize();
      }
      if (
        this.fastSeconds >= 12 &&
        this.renderer.getPixelRatio() < this.maxDpr
      ) {
        this.renderer.setPixelRatio(
          Math.min(this.maxDpr, this.renderer.getPixelRatio() + 0.1),
        );
        this.fastSeconds = 0;
        this.resize();
      }
      const forward = this.camera.getWorldDirection(new T.Vector3());
      s.set({
        fps,
        frameMs: this.cpu / this.frames,
        calls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        heading: (Math.atan2(forward.x, -forward.z) * 180) / Math.PI,
        dpr: this.renderer.getPixelRatio(),
      });
      this.statsTime = 0;
      this.frames = 0;
      this.cpu = 0;
    }
  };
  screenshot() {
    const anchor = document.createElement("a");
    anchor.download = `aetheria-isle-${new Date().toISOString().replace(/[:.]/g, "-")}.png`;
    this.renderer.render(this.scene, this.camera);
    anchor.href = this.renderer.domElement.toDataURL("image/png");
    anchor.click();
  }
  enter(walk: boolean) {
    if (walk) this.controls.resetPlayer();
    useExperience.getState().set({
      entered: true,
      mode: "orbit",
      panel: null,
    });
  }
  home() {
    const s = useExperience.getState();
    s.set({ entered: false, mode: "orbit", panel: null });
    this.controls.bestView();
  }
  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.reflection.dispose();
    this.poolReflection.dispose();
    this.renderer.domElement.removeEventListener(
      "webglcontextlost",
      this.contextLost,
    );
    const geometries = new Set<T.BufferGeometry>(),
      materials = new Set<T.Material>(),
      textures = new Set<T.Texture>();
    this.scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
        geometries.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          materials.add(m);
      }
    });
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    if (this.scene.environment) textures.add(this.scene.environment);
    textures.add(this.terrain.depth);
    textures.add(this.ocean.normals);
    textures.forEach((t) => t.dispose());
    this.lighting.sun.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
