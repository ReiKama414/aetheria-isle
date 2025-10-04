import * as T from "three";
import { Sky } from "three/addons/objects/Sky.js";
import type { TimeMode } from "../../stores/useExperience";
const presets = {
  morning: {
    sun: new T.Vector3(-0.6, 0.8, 0.55).normalize(),
    sky: "#b1d5db",
    fog: "#b1d2d6",
    sunColor: "#fff2d8",
    ambient: "#d0e7e4",
    power: 2.7,
    exposure: 0.95,
    night: 0,
  },
  golden: {
    sun: new T.Vector3(-0.95, 0.22, 0.3).normalize(),
    sky: "#c8b4a1",
    fog: "#c7bba9",
    sunColor: "#ffbd75",
    ambient: "#c6cbdf",
    power: 3.0,
    exposure: 1.02,
    night: 0,
  },
  night: {
    sun: new T.Vector3(0.35, 0.65, -0.5).normalize(),
    sky: "#152b48",
    fog: "#182e46",
    sunColor: "#a0c0ec",
    ambient: "#7395c3",
    power: 0.45,
    exposure: 0.95,
    night: 1,
  },
};
export class Lighting {
  sun = new T.DirectionalLight();
  hemi = new T.HemisphereLight("#d0e7e4", "#9e9579", 2.0);
  sky = new Sky();
  direction = new T.Vector3().copy(presets.morning.sun);
  color = new T.Color(presets.morning.sky);
  night = 0;
  clouds = new T.Group();
  moon = new T.Mesh(
    new T.SphereGeometry(12, 24, 16),
    new T.MeshBasicMaterial({
      color: "#e1e5d5",
      transparent: true,
      opacity: 0,
    }),
  );
  stars: T.Points;
  constructor(
    public scene: T.Scene,
    public renderer: T.WebGLRenderer,
  ) {
    this.sky.scale.setScalar(8000);
    this.sky.material.uniforms.turbidity.value = 3;
    this.sky.material.uniforms.rayleigh.value = 1.1;
    this.sky.material.uniforms.mieCoefficient.value = 0.004;
    this.sky.material.uniforms.mieDirectionalG.value = 0.8;
    this.sky.material.uniforms.uNight = { value: 0 };
    this.sky.material.fragmentShader =
      "uniform float uNight;\n" +
      this.sky.material.fragmentShader.replace(
        "gl_FragColor = vec4( retColor, 1.0 );",
        "gl_FragColor = vec4( mix(retColor, vec3(0.006,0.013,0.028),uNight), 1.0 );",
      );
    scene.add(this.sky);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, {
      left: -150,
      right: 150,
      top: 150,
      bottom: -150,
      near: 1,
      far: 600,
    });
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.3;
    this.sun.shadow.radius = 2;
    this.sun.target.position.set(0, 0, 0);
    scene.add(this.sun, this.sun.target, this.hemi);
    scene.fog = new T.FogExp2(presets.morning.fog, 0.00085);
    scene.background = new T.Color(presets.morning.sky);
    const pmrem = new T.PMREMGenerator(renderer);
    this.sky.material.uniforms.sunPosition.value
      .copy(this.direction)
      .multiplyScalar(3000);
    const envScene = new T.Scene();
    const envSky = this.sky.clone();
    envScene.add(envSky);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
    scene.environmentIntensity = 0.45;
    const mat = new T.MeshBasicMaterial({
      color: "#f2eee0",
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    for (let i = 0; i < 10; i++) {
      const cloud = new T.Group();
      for (let j = 0; j < 4; j++) {
        const m = new T.Mesh(new T.SphereGeometry(28 + j * 5, 12, 8), mat);
        m.scale.set(1.8, 0.19, 0.7);
        m.position.set(j * 34, Math.sin(j) * 4, 0);
        cloud.add(m);
      }
      const a = i * 1.1;
      cloud.position.set(
        Math.cos(a) * 1100,
        175 + (i % 3) * 25,
        Math.sin(a) * 1100,
      );
      this.clouds.add(cloud);
    }
    scene.add(this.clouds);
    this.moon.position.set(800, 1250, -1200);
    scene.add(this.moon);
    const starPositions = new Float32Array(500 * 3);
    for (let i = 0; i < 500; i++) {
      const a = i * 2.399963,
        e = Math.acos(1 - (i + 0.5) / 500);
      starPositions[i * 3] = Math.sin(e) * Math.cos(a) * 3000;
      starPositions[i * 3 + 1] = Math.cos(e) * 3000;
      starPositions[i * 3 + 2] = Math.sin(e) * Math.sin(a) * 3000;
    }
    const starGeometry = new T.BufferGeometry();
    starGeometry.setAttribute(
      "position",
      new T.BufferAttribute(starPositions, 3),
    );
    this.stars = new T.Points(
      starGeometry,
      new T.PointsMaterial({
        color: "#d3dfed",
        size: 2.8,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    scene.add(this.stars);
  }
  update(dt: number, time: number, mode: TimeMode) {
    const p = presets[mode],
      s = 1 - Math.exp(-dt * 0.65);
    this.direction.lerp(p.sun, s).normalize();
    this.color.lerp(new T.Color(p.sky), s);
    this.night = T.MathUtils.lerp(this.night, p.night, s);
    this.sun.position.copy(this.direction).multiplyScalar(260);
    this.sun.color.lerp(new T.Color(p.sunColor), s);
    this.sun.intensity = T.MathUtils.lerp(this.sun.intensity, p.power, s);
    this.hemi.color.lerp(new T.Color(p.ambient), s);
    this.hemi.intensity = T.MathUtils.lerp(
      this.hemi.intensity,
      mode === "night" ? 0.55 : 1.25,
      s,
    );
    this.renderer.toneMappingExposure = T.MathUtils.lerp(
      this.renderer.toneMappingExposure,
      p.exposure,
      s,
    );
    const fog = this.scene.fog as T.FogExp2;
    fog.density = 0.00085;
    fog.color.lerp(new T.Color(p.fog), s);
    (this.scene.background as T.Color).copy(fog.color);
    this.sky.material.uniforms.sunPosition.value
      .copy(this.direction)
      .multiplyScalar(3000);
    this.sky.material.uniforms.rayleigh.value = T.MathUtils.lerp(
      this.sky.material.uniforms.rayleigh.value,
      mode === "golden" ? 2.8 : 1.1,
      s,
    );
    this.sky.material.uniforms.uNight.value = this.night;
    this.clouds.rotation.y = time * 0.0015;
    this.clouds.traverse((o) => {
      if (o instanceof T.Mesh)
        (o.material as T.MeshBasicMaterial).opacity = 0.32 * (1 - this.night);
    });
    this.moon.material.opacity = this.night;
    (this.stars.material as T.PointsMaterial).opacity = this.night * 0.75;
  }
}
