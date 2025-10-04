import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
/** An oblique-clipped planar pass. No reflector mesh is drawn in the world. */
export class WaterReflection {
  reflector: Reflector;
  matrix = new T.Matrix4();
  enabled = true;
  private ready = false;
  private materials: T.ShaderMaterial[] = [];
  private lastPosition = new T.Vector3(Infinity, Infinity, Infinity);
  private lastQuaternion = new T.Quaternion();
  constructor(y: number, size = 512) {
    this.reflector = new Reflector(new T.PlaneGeometry(2, 2), {
      textureWidth: size,
      textureHeight: size,
      clipBias: 0.003,
      multisample: 0,
    });
    this.reflector.rotation.x = -Math.PI / 2;
    this.reflector.position.y = y;
    this.reflector.updateMatrixWorld();
  }
  bind(material: T.ShaderMaterial) {
    material.uniforms.uReflectionMap = {
      value: this.reflector.getRenderTarget().texture,
    };
    material.uniforms.uReflectionMatrix = { value: this.matrix };
    material.uniforms.uReflectionEnabled = { value: 0 };
    this.materials.push(material);
  }
  resize(size: number) {
    this.reflector.getRenderTarget().setSize(size, size);
    this.ready = false;
    this.materials.forEach((m) => (m.uniforms.uReflectionEnabled.value = 0));
  }
  needsUpdate(camera: T.PerspectiveCamera, frame: number, period: number) {
    return (
      !this.ready ||
      camera.position.distanceToSquared(this.lastPosition) > 0.0001 ||
      Math.abs(camera.quaternion.dot(this.lastQuaternion)) < 0.999999 ||
      frame % period === 0
    );
  }
  prepare(camera: T.PerspectiveCamera, visible = true) {
    const use =
      this.enabled &&
      this.ready &&
      visible &&
      camera.position.y > this.reflector.position.y + 0.05;
    this.materials.forEach(
      (m) => (m.uniforms.uReflectionEnabled.value = use ? 1 : 0),
    );
  }
  update(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    water: T.Object3D[],
  ) {
    if (
      !this.enabled ||
      camera.position.y <= this.reflector.position.y + 0.05
    ) {
      this.prepare(camera, false);
      return;
    }
    camera.updateMatrixWorld();
    const visibility = water.map((o) => o.visible);
    const renderTarget = renderer.getRenderTarget();
    const viewport = renderer.getViewport(new T.Vector4());
    const scissor = renderer.getScissor(new T.Vector4());
    const scissorTest = renderer.getScissorTest();
    const shadows = renderer.shadowMap.autoUpdate,
      xr = renderer.xr.enabled;
    water.forEach((o) => (o.visible = false));
    try {
      this.reflector.onBeforeRender(
        renderer,
        scene,
        camera,
        this.reflector.geometry,
        this.reflector.material as T.Material,
        null as unknown as T.Group,
      );
      const material = this.reflector.material as T.ShaderMaterial;
      this.matrix
        .copy(material.uniforms.textureMatrix.value)
        .multiply(new T.Matrix4().copy(this.reflector.matrixWorld).invert());
      this.lastPosition.copy(camera.position);
      this.lastQuaternion.copy(camera.quaternion);
      this.ready = true;
    } finally {
      water.forEach((o, i) => (o.visible = visibility[i]));
      renderer.shadowMap.autoUpdate = shadows;
      renderer.xr.enabled = xr;
      renderer.setRenderTarget(renderTarget);
      renderer.setViewport(viewport);
      renderer.setScissor(scissor);
      renderer.setScissorTest(scissorTest);
    }
    this.prepare(camera);
  }
  dispose() {
    this.reflector.geometry.dispose();
    this.reflector.dispose();
  }
}
